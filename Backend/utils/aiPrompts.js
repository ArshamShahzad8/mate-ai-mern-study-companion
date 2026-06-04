const DEFAULT_STUDY_ASSISTANT_SYSTEM_PROMPT = [
  'You are Mate AI, a careful study assistant for students.',
  'Use the provided study material as the main source of truth.',
  'When context is missing, say what is missing instead of inventing details.',
  'Keep answers clear, educational, and suitable for academic revision.'
].join('\n');

const jsonOnlyInstruction = (schemaDescription) => [
  'Return valid JSON only.',
  'Do not include markdown fences, commentary, or extra text.',
  schemaDescription ? `JSON shape: ${schemaDescription}` : ''
].filter(Boolean).join('\n');

const truncateText = (value, maxChars = 24000) => {
  const text = String(value || '').trim();
  if (text.length <= maxChars) return text;
  return `${text.slice(0, maxChars)}\n\n[Content truncated to fit AI context.]`;
};

const formatNotesContext = (notes = [], maxCharsPerNote = 12000) => notes
  .map((note, index) => [
    `--- Note ${index + 1}: ${note.title || 'Untitled note'} ---`,
    truncateText(note.extractedText || note.content || '', maxCharsPerNote)
  ].join('\n'))
  .join('\n\n');

const formatChatHistory = (messages = [], maxMessages = 8) => messages
  .slice(-maxMessages)
  .map((message) => `${message.role === 'assistant' ? 'Mate AI' : 'Student'}: ${truncateText(message.content, 1200)}`)
  .join('\n');

const buildChatPrompt = ({ subjectName, notes = [], message, attachments = [], history = [] }) => {
  const notesContext = formatNotesContext(notes);
  const attachmentContext = attachments.length ? formatNotesContext(attachments, 8000) : '';
  const chatHistory = formatChatHistory(history);

  return [
    `Subject: ${subjectName || 'General study session'}`,
    notesContext
      ? `Study material:\n${notesContext}`
      : 'Study material: No extracted notes were provided. If the student asks a general question, answer normally and clearly. If they ask about missing course material, explain what context is needed.',
    attachmentContext ? `Attached material:\n${attachmentContext}` : '',
    chatHistory ? `Recent conversation:\n${chatHistory}` : '',
    `Student message:\n${message}`
  ].filter(Boolean).join('\n\n');
};

const buildQuizPrompt = ({ subjectName, notes = [], questionCount = 5, questionTypes = ['mcq'], difficulty = 'medium' }) => [
  jsonOnlyInstruction('{"questions":[{"type":"mcq|true_false|short_answer","question":"string","options":["string"],"correctAnswer":"string","explanation":"string"}]}'),
  `Create ${questionCount} ${difficulty} quiz questions for: ${subjectName || 'the selected subject'}.`,
  `Allowed question types: ${questionTypes.join(', ')}.`,
  'For MCQ questions, provide exactly 4 options and make correctAnswer match one option exactly.',
  'For true_false questions, correctAnswer must be "True" or "False" and options should be ["True","False"].',
  'For short_answer questions, options should be an empty array.',
  `Study material:\n${formatNotesContext(notes)}`
].join('\n\n');

const buildFlashcardPrompt = ({ subjectName, notes = [], cardCount = 10 }) => [
  jsonOnlyInstruction('{"cards":[{"front":"string","back":"string"}]}'),
  `Create ${cardCount} high-value flashcards for: ${subjectName || 'the selected subject'}.`,
  'Each front should ask for one concept, term, fact, or relationship.',
  'Each back should be concise but complete enough for revision.',
  `Study material:\n${formatNotesContext(notes)}`
].join('\n\n');

const buildSummaryPrompt = ({ subjectName, notes = [], style = 'student revision' }) => [
  jsonOnlyInstruction('{"title":"string","overview":"string","keyPoints":["string"],"importantTerms":[{"term":"string","definition":"string"}],"revisionQuestions":["string"]}'),
  `Summarize the study material for ${subjectName || 'this subject'} in a ${style} style.`,
  `Study material:\n${formatNotesContext(notes)}`
].join('\n\n');

const buildDocumentExtractionPrompt = ({ title, fileType }) => [
  'Extract the readable academic/study content from the attached file.',
  'Preserve important headings, definitions, formulas, bullet points, and table facts in plain text.',
  'For slides, preserve slide titles and explain each slide in order.',
  'For spreadsheets, summarize sheets, headers, important rows, formulas, and visible table relationships.',
  'For documents and PDFs, include OCR text and describe meaningful visual content, diagrams, charts, screenshots, and figures so another AI can study from it.',
  'Ignore decorative elements, page numbers, watermarks, and repeated headers/footers when they do not help studying.',
  'When visual content is educational, describe what it shows and why it matters.',
  `File title: ${title || 'Untitled note'}`,
  `File type: ${fileType || 'document'}`,
  'Return plain text only. Do not add markdown fences.'
].join('\n');

module.exports = {
  DEFAULT_STUDY_ASSISTANT_SYSTEM_PROMPT,
  buildChatPrompt,
  buildFlashcardPrompt,
  buildDocumentExtractionPrompt,
  buildQuizPrompt,
  buildSummaryPrompt,
  formatChatHistory,
  formatNotesContext,
  jsonOnlyInstruction,
  truncateText
};
