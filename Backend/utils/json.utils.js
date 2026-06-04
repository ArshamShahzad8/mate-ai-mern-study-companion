const { AppError } = require('../middleware/errorHandler');

const stripJsonFence = (value) => {
  const text = String(value || '').trim();
  const fenced = text.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced ? fenced[1].trim() : text;
};

const extractJsonCandidate = (value) => {
  const text = stripJsonFence(value);
  if (!text) return text;

  const firstObject = text.indexOf('{');
  const firstArray = text.indexOf('[');

  if (firstObject === -1 && firstArray === -1) return text;

  const start = firstObject === -1
    ? firstArray
    : firstArray === -1
      ? firstObject
      : Math.min(firstObject, firstArray);

  const opener = text[start];
  const closer = opener === '{' ? '}' : ']';
  const end = text.lastIndexOf(closer);

  if (end <= start) return text;
  return text.slice(start, end + 1).trim();
};

const parseJsonStrict = (value, errorCode = 'AI_INVALID_JSON') => {
  const candidate = extractJsonCandidate(value);

  try {
    return JSON.parse(candidate);
  } catch (err) {
    throw new AppError(
      'AI returned invalid JSON.',
      502,
      errorCode,
      { parseError: err.message }
    );
  }
};

const requireObject = (value, label = 'AI response') => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new AppError(`${label} must be a JSON object.`, 502, 'AI_SCHEMA_MISMATCH');
  }

  return value;
};

const requireArray = (value, label = 'AI response') => {
  if (!Array.isArray(value)) {
    throw new AppError(`${label} must be a JSON array.`, 502, 'AI_SCHEMA_MISMATCH');
  }

  return value;
};

module.exports = {
  extractJsonCandidate,
  parseJsonStrict,
  requireArray,
  requireObject,
  stripJsonFence
};
