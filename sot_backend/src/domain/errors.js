export class AppError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const badRequest = (message = 'Permintaan tidak valid.', details) => new AppError(400, 'BAD_REQUEST', message, details);
export const validationError = (details) => new AppError(422, 'VALIDATION_ERROR', 'Data tidak valid.', details);
export const notFound = () => new AppError(404, 'NOT_FOUND', 'Data tidak ditemukan.');
