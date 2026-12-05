import multer from 'multer';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      const err = new Error(
        'Only JPG, PNG, and WebP images are allowed. Videos, audio, and PDFs are rejected.'
      );
      err.status = 400;
      return cb(err);
    }
    return cb(null, true);
  }
});

/**
 * Verifies real image magic bytes (prevents renamed .mp4/.exe/.pdf uploads).
 */
export function detectImageSignature(buffer) {
  if (!buffer || buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }

  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }

  return null;
}

export function uploadSingleEvidenceImage(req, res, next) {
  upload.single('image')(req, res, (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: 'Image size must not exceed 5 MB.' });
      }
      return res.status(err.status || 400).json({ error: err.message });
    }

    if (!req.file) {
      return res.status(400).json({
        error: 'Mandatory image evidence (JPG, PNG, or WebP) is required.'
      });
    }

    const detectedMime = detectImageSignature(req.file.buffer);
    if (!detectedMime) {
      return res.status(400).json({
        error: 'Uploaded file failed image signature verification. Please upload a valid JPG, PNG, or WebP image.'
      });
    }

    req.file.verifiedMime = detectedMime;
    return next();
  });
}
