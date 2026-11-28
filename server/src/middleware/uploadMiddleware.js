/**
 * Upload Middleware
 * Configures Multer with memory storage, strict PDF file filtering, and 5MB size limit.
 */

const multer = require('multer');
const path = require('path');

// Use memoryStorage for secure in-memory processing without saving unvetted files to disk
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const mime = (file.mimetype || '').toLowerCase();

  const isPdfExt = ext === '.pdf';
  const isPdfMime = mime === 'application/pdf' || mime === 'application/x-pdf';

  if (isPdfExt && isPdfMime) {
    cb(null, true);
  } else if (!isPdfExt) {
    const err = new Error('Invalid file type: Only PDF files (.pdf) are accepted.');
    err.code = 'INVALID_FILE_TYPE';
    cb(err, false);
  } else {
    const err = new Error('Invalid MIME type: Uploaded file must be application/pdf.');
    err.code = 'INVALID_FILE_TYPE';
    cb(err, false);
  }
};

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter
});

/**
 * Express wrapper middleware that intercepts Multer errors and returns consistent JSON
 */
const uploadSinglePdf = (fieldName = 'resume') => {
  const multerMiddleware = upload.single(fieldName);

  return (req, res, next) => {
    multerMiddleware(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({
            success: false,
            message: 'File size exceeds the 5MB limit. Please upload a smaller PDF resume.'
          });
        }
        return res.status(400).json({
          success: false,
          message: `Upload error: ${err.message}`
        });
      } else if (err) {
        return res.status(400).json({
          success: false,
          message: err.message || 'File upload failed'
        });
      }
      next();
    });
  };
};

module.exports = upload;
module.exports.uploadSinglePdf = uploadSinglePdf;
