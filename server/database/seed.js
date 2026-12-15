import fs from 'node:fs/promises';
import path from 'node:path';
import mysql from 'mysql2/promise';
import { env } from '../src/config/environment.js';

const escapeIdentifier = (value) => `\`${String(value).replace(/`/g, '``')}\``;

const connection = await mysql.createConnection({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.name,
});

try {
  await connection.query('SET FOREIGN_KEY_CHECKS = 0');
  const [tables] = await connection.query('SHOW TABLES');
  const tableKey = Object.keys(tables[0] || {})[0];
  for (const row of tables) {
    await connection.query(`TRUNCATE TABLE ${escapeIdentifier(row[tableKey])}`);
  }
  await connection.query('SET FOREIGN_KEY_CHECKS = 1');
  const seed = await fs.readFile(path.join(env.serverRoot, 'database', 'seed.sql'), 'utf8');
  for (const statement of seed.split(';')) {
    const trimmed = statement.trim();
    if (trimmed) {
      await connection.query(trimmed);
    }
  }
  console.log('UNI360 demo data loaded. All accounts use password Demo@123.');
} catch (error) {
  console.error('Seed failed:', error.message);
  process.exitCode = 1;
} finally {
  await connection.end();
}
