import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { config } from '../config/env.js';
import { AppError, notFound } from '../domain/errors.js';
import { validateLaptopId } from '../domain/laptop.js';
import * as repo from '../repositories/laptop-repository.js';

const storageDir = path.resolve(config.imageStorageDir);
const publicBase = config.imagePublicBaseUrl.replace(/\/+$/, '');
const publicPrefix = `${publicBase}/api/v1/media/laptops/`;

function identifyImage(file) {
  if (!file?.buffer) throw new AppError(400, 'BAD_REQUEST', 'File gambar pada field image wajib diisi.');
  const bytes = file.buffer;
  if (bytes.length > 5 * 1024 * 1024) throw new AppError(413, 'PAYLOAD_TOO_LARGE', 'Ukuran gambar maksimal 5 MB.');
  let type;
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) type = 'image/jpeg';
  else if (bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) type = 'image/png';
  else if (bytes.length >= 12 && bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP') type = 'image/webp';
  if (!type || file.mimetype !== type) throw new AppError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Format gambar harus JPG, PNG, atau WebP yang valid.');
  return { type, ext: type === 'image/jpeg' ? '.jpg' : type === 'image/png' ? '.png' : '.webp' };
}

function filenameFromUrl(imageUrl) {
  if (typeof imageUrl !== 'string' || !imageUrl.startsWith(publicPrefix)) return null;
  const filename = imageUrl.slice(publicPrefix.length);
  return /^[0-9a-f-]{36}\.(?:jpg|png|webp)$/.test(filename) ? filename : null;
}

export async function removeImageUrl(imageUrl) {
  const filename = filenameFromUrl(imageUrl);
  if (!filename) return;
  try { await unlink(path.join(storageDir, filename)); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
}

export async function replaceLaptopImage(id, file) {
  validateLaptopId(id);
  const current = await repo.getLaptop(id);
  if (!current) throw notFound();
  const { ext } = identifyImage(file);
  const filename = `${randomUUID()}${ext}`;
  const target = path.join(storageDir, filename);
  await mkdir(storageDir, { recursive: true });
  await writeFile(target, file.buffer, { flag: 'wx', mode: 0o644 });
  const imageUrl = `${publicPrefix}${filename}`;
  try {
    await repo.updateLaptopImage(id, imageUrl);
  } catch (error) {
    await removeImageUrl(imageUrl);
    throw error;
  }
  await removeImageUrl(current.imageUrl);
  return { imageUrl };
}

export async function deleteLaptopImage(id) {
  validateLaptopId(id);
  const current = await repo.getLaptop(id);
  if (!current) throw notFound();
  if (!current.imageUrl) return;
  await repo.updateLaptopImage(id, null);
  await removeImageUrl(current.imageUrl);
}
