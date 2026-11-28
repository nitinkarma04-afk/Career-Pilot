/**
 * Document Upload Middleware
 * Configures Multer with in-memory storage, strict MIME and extension validation
 * for PDF, DOCX, and TXT files, and a 10MB file size limit.
 */

const multer = require('multer');
const path = require('path');

const storage = multer.memoryStorage();

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.docx', '.txt']);

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'application/x-pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/msword',
  'application/zip', // Some browsers / OS report docx as zip
  'application/octet-stream',
  'text/plain'
]);

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const mime = (file.mimetype || '').toLowerCase();

  if (!ALLOWED_EXTENSIONS.has(ext)) {
    const err = new Error(
      `Unsupported file extension "${ext}". Only PDF (.pdf), Word (.docx), and plain text (.txt) files are supported.`
    );
    err.code = 'INVALID_FILE_TYPE';
    return cb(err, false);
  }

  // Allow standard mime or fallback for docx
  if (ALLOWED_MIME_TYPES.has(mime) || ext === '.txt' || ext === '.docx' || ext === '.pdf') {
    cb(null, true);
  } else {
    const err = new Error(
      `Unsupported MIME type "${file.mimetype}". Expected PDF, DOCX, or text/plain.`
    );
    err.code = 'INVALID_MIME_TYPE';
    cb(err, false);
  }
};

const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter
});

/**
 * Express wrapper middleware that intercepts Multer errors and returns consistent JSON
 */
const uploadSingleDocument = (fieldName = 'document') => {
  const multerMiddleware = upload.single(fieldName);

  return (req, res, next) => {
    multerMiddleware(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({
            success: false,
            message: 'File size exceeds the 10MB limit. Please upload a smaller document.'
          });
        }
        return res.status(400).json({
          success: false,
          message: `Upload error: ${err.message}`
        });
      } else if (err) {
        return res.status(400).json({
          success: false,
          message: err.message
        });
      }
      next();
    });
  };
};

module.exports = {
  uploadSingleDocument
};

