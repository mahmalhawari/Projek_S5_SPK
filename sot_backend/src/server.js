import { app } from './app.js';
import { config } from './config/env.js';
import { pool } from './config/database.js';

const server = app.listen(config.port, () => process.stdout.write(`LaptopRank backend listening on port ${config.port}\n`));
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.close(async () => { await pool.end(); process.exit(0); }));
}
