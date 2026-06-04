const { AppError } = require('../middleware/errorHandler');
const { parseJsonStrict } = require('../utils/json.utils');
const { DEFAULT_STUDY_ASSISTANT_SYSTEM_PROMPT } = require('../utils/aiPrompts');

const DEFAULT_GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta';
const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const readAiConfig = () => ({
  apiKey: process.env.GEMINI_API_KEY,
  baseUrl: process.env.GEMINI_BASE_URL || DEFAULT_GEMINI_BASE_URL,
  model: process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL,
  timeoutMs: Number(process.env.GEMINI_TIMEOUT_MS || 30000),
  temperature: Number(process.env.GEMINI_TEMPERATURE || 0.3),
  maxRetries: Number(process.env.GEMINI_MAX_RETRIES || 1)
});

const assertConfigured = (config) => {
  if (!config.apiKey) {
    throw new AppError(
      'Gemini API key is not configured.',
      500,
      'AI_NOT_CONFIGURED',
      { env: 'GEMINI_API_KEY' }
    );
  }
};

const normalizeParts = (parts) => {
  if (typeof parts === 'string') return [{ text: parts }];
  if (Array.isArray(parts)) return parts;
  return [{ text: String(parts || '') }];
};

const buildPayload = ({
  prompt,
  contents,
  systemInstruction = DEFAULT_STUDY_ASSISTANT_SYSTEM_PROMPT,
  generationConfig = {},
  responseMimeType
}) => {
  const config = readAiConfig();
  const finalGenerationConfig = {
    temperature: config.temperature,
    ...generationConfig
  };

  if (responseMimeType) {
    finalGenerationConfig.responseMimeType = responseMimeType;
  }

  return {
    systemInstruction: systemInstruction
      ? { parts: [{ text: systemInstruction }] }
      : undefined,
    contents: contents || [
      {
        role: 'user',
        parts: normalizeParts(prompt)
      }
    ],
    generationConfig: finalGenerationConfig
  };
};

const extractText = (responseJson) => {
  const parts = responseJson?.candidates?.[0]?.content?.parts || [];
  const text = parts.map((part) => part.text).filter(Boolean).join('\n').trim();

  if (!text) {
    throw new AppError(
      'AI returned an empty response.',
      502,
      'AI_EMPTY_RESPONSE',
      { finishReason: responseJson?.candidates?.[0]?.finishReason }
    );
  }

  return text;
};

const callGemini = async (payload, options = {}) => {
  const config = readAiConfig();
  assertConfigured(config);

  const model = options.model || config.model;
  const modelPath = model.startsWith('models/') ? model : `models/${model}`;
  const url = `${config.baseUrl.replace(/\/$/, '')}/${modelPath}:generateContent`;
  const timeoutMs = options.timeoutMs || config.timeoutMs;
  const maxRetries = options.maxRetries ?? config.maxRetries;

  let lastError;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': config.apiKey
        },
        body: JSON.stringify(payload),
        signal: controller.signal
      });

      const responseText = await response.text();
      let responseJson = null;

      try {
        responseJson = responseText ? JSON.parse(responseText) : null;
      } catch {
        responseJson = { raw: responseText };
      }

      if (!response.ok) {
        const status = response.status;
        const message = responseJson?.error?.message || 'Gemini request failed.';
        const retryable = status === 429 || status >= 500;

        if (retryable && attempt < maxRetries) {
          await sleep(400 * (attempt + 1));
          continue;
        }

        throw new AppError(message, 502, 'AI_PROVIDER_ERROR', {
          providerStatus: status,
          providerError: responseJson?.error || responseJson
        });
      }

      return responseJson;
    } catch (err) {
      lastError = err;

      if (err.name === 'AbortError') {
        lastError = new AppError('Gemini request timed out.', 504, 'AI_TIMEOUT');
      }

      if (attempt < maxRetries && !(lastError instanceof AppError && lastError.errorCode === 'AI_PROVIDER_ERROR')) {
        await sleep(400 * (attempt + 1));
        continue;
      }

      throw lastError;
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError;
};

const generateText = async (options) => {
  const payload = buildPayload(options);
  const responseJson = await callGemini(payload, options);

  return {
    text: extractText(responseJson),
    raw: responseJson
  };
};

const generateJson = async (options) => {
  const result = await generateText({
    ...options,
    responseMimeType: 'application/json'
  });

  return {
    data: parseJsonStrict(result.text),
    text: result.text,
    raw: result.raw
  };
};

module.exports = {
  buildPayload,
  callGemini,
  extractText,
  generateJson,
  generateText,
  readAiConfig
};
