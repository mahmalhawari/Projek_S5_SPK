import { pool } from '../config/database.js';

export async function listCriteria() {
  const [rows] = await pool.execute(`SELECT id, code, name, direction, unit, description,
    default_weight_percent AS defaultWeight, source_order AS sourceOrder
    FROM criteria ORDER BY source_order`);
  return rows;
}

export async function getWeights(executor = pool, lock = false) {
  const [rows] = await executor.execute(`SELECT c.id, w.weight_percent AS weight
    FROM criteria c JOIN criterion_weights w ON w.criterion_id = c.id
    ORDER BY c.source_order${lock ? ' FOR UPDATE' : ''}`);
  return Object.fromEntries(rows.map(({ id, weight }) => [id, Number(weight)]));
}

export async function replaceWeights(weights, executor) {
  for (const [id, weight] of Object.entries(weights)) {
    await executor.execute('UPDATE criterion_weights SET weight_percent = ? WHERE criterion_id = ?', [weight, id]);
  }
}
