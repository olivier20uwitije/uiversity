import fs from 'node:fs/promises';
import path from 'node:path';
import mysql from 'mysql2/promise';
import { env } from '../src/config/environment.js';

const escapeIdentifier = (value) => `\`${String(value).replace(/`/g, '``')}\``;

const runStatements = async (connection, sql) => {
  for (const statement of sql.split(';')) {
    const trimmed = statement.trim();
    if (trimmed) {
      await connection.query(trimmed);
    }
  }
};

const connection = await mysql.createConnection({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  multipleStatements: false,
});

try {
  if (process.argv.includes('--fresh')) {
    await connection.query(`DROP DATABASE IF EXISTS ${escapeIdentifier(env.db.name)}`);
  }
  await connection.query(
    `CREATE DATABASE IF NOT EXISTS ${escapeIdentifier(env.db.name)} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
  );
  await connection.query(`USE ${escapeIdentifier(env.db.name)}`);
  const schema = await fs.readFile(path.join(env.serverRoot, 'database', 'schema.sql'), 'utf8');
  await runStatements(connection, schema);
  console.log(`UNI360 database ready: ${env.db.name}`);
  console.log('Run npm run db:seed to load demo data.');
} catch (error) {
  console.error('Database setup failed:', error.message);
  process.exitCode = 1;
} finally {
  await connection.end();
}
