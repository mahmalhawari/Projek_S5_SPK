import { AppError } from '../domain/errors.js';

export function notFoundHandler(req, res, next) {
  next(new AppError(404, 'NOT_FOUND', 'Endpoint tidak ditemukan.'));
}

export function errorHandler(error, req, res, _next) {
  if (res.headersSent) return;
  const known = error instanceof AppError;
  const duplicate = error?.code === 'ER_DUP_ENTRY';
  const malformed = error?.type === 'entity.parse.failed' || error instanceof SyntaxError;
  const tooLarge = error?.type === 'entity.too.large';
  const status = known ? error.status : duplicate ? 409 : malformed ? 400 : tooLarge ? 413 : 500;
  const code = known ? error.code : duplicate ? 'CONFLICT' : malformed ? 'BAD_REQUEST' : tooLarge ? 'PAYLOAD_TOO_LARGE' : 'INTERNAL_ERROR';
  const message = known ? error.message : duplicate ? 'Data bertabrakan dengan data yang sudah ada.' : malformed ? 'JSON tidak valid.' : tooLarge ? 'Ukuran body melewati batas.' : 'Terjadi kesalahan internal.';
  res.status(status).json({ error: { code, message, ...(known && error.details ? { details: error.details } : {}), requestId: req.requestId } });
}
