const multer = require('multer');
const { AppError } = require('./errorHandler');

const ALLOWED_MIME_TYPES = new Set([
    'application/pdf',
    'text/plain',
    'text/markdown',
    'text/csv',
    'application/csv',
    'application/json',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/rtf'
]);

const ALLOWED_EXTENSIONS = new Set([
    '.pdf',
    '.txt',
    '.md',
    '.csv',
    '.json',
    '.doc',
    '.docx',
    '.ppt',
    '.pptx',
    '.xls',
    '.xlsx',
    '.rtf'
]);

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50 MB

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_FILE_SIZE },
    fileFilter: (_req, file, cb) => {
        const dotIndex = file.originalname ? file.originalname.lastIndexOf('.') : -1;
        const extension = dotIndex >= 0 ? file.originalname.slice(dotIndex).toLowerCase() : '';

        if (file.mimetype.startsWith('image/') || ALLOWED_MIME_TYPES.has(file.mimetype) || ALLOWED_EXTENSIONS.has(extension)) {
            cb(null, true);
        } else {
            cb(new AppError(
                'Unsupported file type. Upload PDFs, images, Word, PowerPoint, Excel, CSV, JSON, Markdown, RTF, or text files.',
                400,
                'UNSUPPORTED_FILE_TYPE'
            ));
        }
    }
});

module.exports = upload;
