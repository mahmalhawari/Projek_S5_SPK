import multer from 'multer';
import { AppError } from '../domain/errors.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 0 },
});

export function uploadLaptopImage(req, res, next) {
  upload.single('image')(req, res, (error) => {
    if (!error) return next();
    if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
      return next(new AppError(413, 'PAYLOAD_TOO_LARGE', 'Ukuran gambar maksimal 5 MB.'));
    }
    return next(new AppError(400, 'BAD_REQUEST', 'Kirim satu file pada field multipart bernama image.'));
  });
}
