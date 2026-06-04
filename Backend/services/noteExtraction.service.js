const { AppError } = require('../middleware/errorHandler');
const { generateText, readAiConfig } = require('./ai.service');
const { buildDocumentExtractionPrompt } = require('../utils/aiPrompts');

const MAX_EXTRACTED_TEXT_CHARS = 120000;

const normalizeExtractedText = (value) => {
  const text = String(value || '')
    .replace(/\r\n/g, '\n')
    .replace(/\n{4,}/g, '\n\n\n')
    .trim();

  return text.slice(0, MAX_EXTRACTED_TEXT_CHARS);
};

const extractTextFromPlainText = (buffer) => {
  const text = normalizeExtractedText(buffer.toString('utf8'));

  if (!text) {
    throw new AppError('The uploaded text file is empty.', 422, 'NO_EXTRACTABLE_TEXT');
  }

  return text;
};

const textLikeMimeTypes = new Set([
  'text/plain',
  'text/markdown',
  'text/csv',
  'application/csv',
  'application/json'
]);

const buildInlineFilePart = ({ buffer, mimeType }) => ({
  inlineData: {
    mimeType,
    data: buffer.toString('base64')
  }
});

const extractTextWithGemini = async ({ buffer, mimeType, title, fileType }) => {
  const config = readAiConfig();

  if (!config.apiKey) {
    throw new AppError(
      'Gemini API key is required to extract text from rich documents, PDFs, spreadsheets, presentations, and images.',
      500,
      'AI_NOT_CONFIGURED',
      { env: 'GEMINI_API_KEY' }
    );
  }

  const prompt = buildDocumentExtractionPrompt({ title, fileType });
  const result = await generateText({
    prompt: [
      buildInlineFilePart({ buffer, mimeType }),
      { text: prompt }
    ],
    generationConfig: {
      temperature: 0.1
    }
  });

  const text = normalizeExtractedText(result.text);

  if (!text) {
    throw new AppError('No readable text could be extracted from this file.', 422, 'NO_EXTRACTABLE_TEXT');
  }

  return text;
};

const extractNoteText = async ({ buffer, mimeType, fileType, title }) => {
  if (fileType === 'text' || textLikeMimeTypes.has(mimeType)) {
    return extractTextFromPlainText(buffer);
  }

  return extractTextWithGemini({ buffer, mimeType, title, fileType });
};

module.exports = {
  MAX_EXTRACTED_TEXT_CHARS,
  extractNoteText,
  extractTextFromPlainText,
  extractTextWithGemini
};
