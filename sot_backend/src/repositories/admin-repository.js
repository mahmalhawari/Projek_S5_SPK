import { pool } from '../config/database.js';

export async function findAdminByEmail(email) {
  const [rows] = await pool.execute(`SELECT id, email, name, password_hash AS passwordHash, role, is_active AS isActive
    FROM admin_users WHERE email = ? LIMIT 1`, [email]);
  return rows[0] ?? null;
}

export async function createAdminUser({ id, email, name, passwordHash }) {
  await pool.execute(
    `INSERT INTO admin_users (id, email, name, password_hash, role, is_active)
     VALUES (?, ?, ?, ?, 'admin', TRUE)`,
    [id, email, name, passwordHash],
  );
  return { id, email, name, role: 'admin', isActive: true };
}
