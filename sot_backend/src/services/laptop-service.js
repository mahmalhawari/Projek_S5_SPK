import { randomUUID } from 'node:crypto';
import { withTransaction } from '../config/database.js';
import * as repo from '../repositories/laptop-repository.js';
import { validateLaptop, validateLaptopId } from '../domain/laptop.js';
import { badRequest, notFound } from '../domain/errors.js';
import { removeImageUrl } from './laptop-image-storage.js';

function parseInteger(value, field, min, max) {
  if (value === undefined) return undefined;
  if (!/^\d+$/.test(String(value))) throw badRequest(`Parameter ${field} tidak valid.`, [{ field, message: 'Harus berupa bilangan bulat.' }]);
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < min || number > max) throw badRequest(`Parameter ${field} tidak valid.`, [{ field, message: `Nilai harus antara ${min} dan ${max}.` }]);
  return number;
}

export async function list(query) {
  const q = query.q;
  const brand = query.brand;
  if (q !== undefined && (typeof q !== 'string' || q.length > 100)) throw badRequest('Parameter q tidak valid.', [{ field: 'q', message: 'Maksimal 100 karakter.' }]);
  if (brand !== undefined && (typeof brand !== 'string' || brand.length > 100)) throw badRequest('Parameter brand tidak valid.');
  const filters = {
    q: q?.trim() || undefined, brand: brand?.trim() || undefined,
    minPrice: parseInteger(query.minPrice, 'minPrice', 0, 1000000000),
    maxPrice: parseInteger(query.maxPrice, 'maxPrice', 0, 1000000000),
    ram: parseInteger(query.ram, 'ram', 1, 2048), ssd: parseInteger(query.ssd, 'ssd', 1, 100000),
    page: parseInteger(query.page, 'page', 1, 1000000) ?? 1,
    pageSize: parseInteger(query.pageSize, 'pageSize', 1, 100) ?? 20,
  };
  if (filters.minPrice !== undefined && filters.maxPrice !== undefined && filters.minPrice > filters.maxPrice) throw badRequest('Rentang harga tidak valid.');
  const { rows, total } = await repo.listLaptops(filters);
  return { data: rows, meta: { page: filters.page, pageSize: filters.pageSize, totalItems: total, totalPages: Math.ceil(total / filters.pageSize) } };
}

export async function get(id) {
  validateLaptopId(id);
  const row = await repo.getLaptop(id);
  if (!row) throw notFound();
  return row;
}

export async function create(data) {
  validateLaptop(data);
  const id = data.id ?? randomUUID().replaceAll('-', '');
  return withTransaction((connection) => repo.createLaptop(id, data, connection));
}

export async function update(id, data) {
  validateLaptopId(id);
  validateLaptop(data);
  return withTransaction(async (connection) => {
    const current = await repo.getLaptop(id, connection);
    if (!current) throw notFound();
    return repo.updateLaptop(id, data, connection);
  });
}

export async function remove(id) {
  validateLaptopId(id);
  const current = await repo.getLaptop(id);
  if (!current) throw notFound();
  const deleted = await withTransaction((connection) => repo.deleteLaptop(id, connection));
  if (!deleted) throw notFound();
  await removeImageUrl(current.imageUrl);
}
