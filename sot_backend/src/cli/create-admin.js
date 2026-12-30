import { randomUUID } from 'node:crypto';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import bcrypt from 'bcryptjs';
import { pool } from '../config/database.js';
import { createAdminUser, findAdminByEmail } from '../repositories/admin-repository.js';

function readArg(flag) {
  const index = process.argv.indexOf(flag);
  if (index === -1) return undefined;
  return process.argv[index + 1];
}

async function resolveInput() {
  const email = (readArg('--email') ?? process.env.ADMIN_EMAIL ?? '').trim().toLowerCase();
  const name = (readArg('--name') ?? process.env.ADMIN_NAME ?? '').trim();
  let password = process.env.ADMIN_PASSWORD ?? '';

  if (!password && input.isTTY) {
    const rl = readline.createInterface({ input, output });
    try {
      password = await rl.question('Admin password (min 12 chars): ');
    } finally {
      rl.close();
    }
  }

  return { email, name, password };
}

function validateAdminInput({ email, name, password }) {
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Email admin tidak valid.');
  }
  if (!name || name.length > 150) {
    throw new Error('Nama admin wajib diisi (maksimal 150 karakter).');
  }
  if (typeof password !== 'string' || password.length < 12 || password.length > 128) {
    throw new Error('Password admin harus 12-128 karakter.');
  }
}

async function main() {
  const data = await resolveInput();
  validateAdminInput(data);

  const existing = await findAdminByEmail(data.email);
  if (existing) {
    throw new Error('Akun admin dengan email tersebut sudah terdaftar.');
  }

  const passwordHash = await bcrypt.hash(data.password, 12);
  const created = await createAdminUser({
    id: randomUUID(),
    email: data.email,
    name: data.name,
    passwordHash,
  });

  process.stdout.write(`Admin created: id=${created.id} email=${created.email} role=${created.role}\n`);
}

try {
  await main();
} catch (error) {
  process.stderr.write(`Failed to create admin: ${error.message}\n`);
  process.exitCode = 1;
} finally {
  await pool.end();
}
