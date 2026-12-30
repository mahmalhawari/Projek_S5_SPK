import { pool } from '../config/database.js';
import { CRITERIA } from '../domain/criteria.js';
import { WRITABLE_FIELDS } from '../domain/laptop.js';
import { buildCatalogWhere } from './catalog-query.js';

const SELECT = `SELECT id, is_demo AS isDemo, data_status AS dataStatus, research_eligible AS researchEligible,
 source_order AS sourceOrder, brand, model, sku, price, price_source_url AS priceSourceUrl,
 processor_name AS processorName, processor_benchmark AS processorBenchmark, processor_score AS processorScore,
 ram_gb AS ram, ssd_gb AS ssd, battery_mah AS batteryMah, battery_voltage AS batteryVoltage,
 battery_wh AS batteryWh, weight_kg AS weight, resolution_score AS resolutionScore, panel_score AS panelScore,
 brightness_score AS brightnessScore, display_score AS displayScore, screen_resolution AS screenResolution,
 panel_type AS panelType, screen_brightness AS screenBrightness, color_coverage AS colorCoverage,
 benchmark_source AS benchmarkSource, benchmark_verified_at AS benchmarkVerifiedAt,
 source_url AS sourceUrl, description, ports, screen, verified_at AS verifiedAt,
 price_verified_at AS priceVerifiedAt, image_url AS imageUrl
 FROM laptops`;

export async function listLaptops(filters) {
  const { clause, values } = buildCatalogWhere(filters);
  const [[count]] = await pool.execute(`SELECT COUNT(*) AS total FROM laptops${clause}`, values);
   const offset = (filters.page - 1) * filters.pageSize;
  const limitInt = Math.max(1, Math.min(1000, Number(filters.pageSize) || 100));
  const offsetInt = Math.max(0, Number(offset) || 0);
  const [rows] = await pool.execute(`${SELECT}${clause} ORDER BY source_order, id LIMIT ${limitInt} OFFSET ${offsetInt}`, values);

  return { rows, total: Number(count.total) };
}

export async function getLaptop(id, executor = pool) {
  const [rows] = await executor.execute(`${SELECT} WHERE id = ? LIMIT 1`, [id]);
  return rows[0] ?? null;
}

export async function allRankingCandidates(executor = pool) {
  const fields = CRITERIA.map(({ key, column }) => `${column} AS ${key}`).join(', ');
  const [rows] = await executor.execute(`SELECT id, brand, model, is_demo AS isDemo, research_eligible AS researchEligible, source_order AS sourceOrder, ${fields} FROM laptops WHERE is_demo = FALSE AND research_eligible = TRUE ORDER BY source_order, id`);
  return rows;
}

export async function createLaptop(id, data, executor = pool) {
  const keys = Object.keys(WRITABLE_FIELDS);
  const columns = keys.map((key) => WRITABLE_FIELDS[key]);
  const values = keys.map((key) => data[key] ?? null);
  await executor.execute(`INSERT INTO laptops (id, ${columns.join(', ')}) VALUES (?, ${keys.map(() => '?').join(', ')})`, [id, ...values]);
  return getLaptop(id, executor);
}

export async function updateLaptop(id, data, executor = pool) {
  const keys = Object.keys(WRITABLE_FIELDS);
  const assignments = keys.map((key) => `${WRITABLE_FIELDS[key]} = ?`).join(', ');
  await executor.execute(`UPDATE laptops SET ${assignments} WHERE id = ?`, [...keys.map((key) => data[key] ?? null), id]);
  return getLaptop(id, executor);
}

export async function deleteLaptop(id, executor = pool) {
  const [result] = await executor.execute('DELETE FROM laptops WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

export async function updateLaptopImage(id, imageUrl, executor = pool) {
  await executor.execute('UPDATE laptops SET image_url = ? WHERE id = ?', [imageUrl, id]);
  return getLaptop(id, executor);
}
