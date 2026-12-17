import fs from 'node:fs';
import path from 'node:path';
import mysql from 'mysql2/promise';
import { env } from './environment.js';

let pool = null;

export function sslOptions() {
  if (!env.db.ssl.enabled) return undefined;

  const options = { rejectUnauthorized: env.db.ssl.rejectUnauthorized };
  const ca = env.db.ssl.ca?.trim();
  if (ca) {
    const caPath = path.isAbsolute(ca) ? ca : path.join(env.serverRoot, ca);
    options.ca = fs.existsSync(caPath) ? fs.readFileSync(caPath, 'utf8') : ca.replace(/\\n/g, '\n');
  }
  return options;
}

export function connectionConfig(overrides = {}) {
  return {
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    charset: 'utf8mb4',
    timezone: 'local',
    dateStrings: false,
    connectTimeout: 10000,
    ...(env.db.ssl.enabled ? { ssl: sslOptions() } : {}),
    ...overrides,
  };
}

export function getPool() {
  if (!pool) {
    pool = mysql.createPool(connectionConfig({
      database: env.db.name,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
    }));
  }
  return pool;
}

export async function query(sql, params = []) {
  const [rows] = await getPool().execute(sql, params);
  return rows;
}

export async function queryOne(sql, params = []) {
  const rows = await query(sql, params);
  return rows[0] || null;
}

export async function transaction(callback) {
  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    const result = await callback(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function testConnection() {
  const connection = await getPool().getConnection();
  try {
    await connection.ping();
    const [rows] = await connection.query('SELECT DATABASE() AS database_name, VERSION() AS version');
    return rows[0];
  } finally {
    connection.release();
  }
}

export async function healthCheck() {
  const info = await testConnection();
  return {
    status: info?.database_name ? 'ok' : 'error',
    connected: Boolean(info?.database_name),
    time: new Date().toISOString(),
  };
}

export function databaseErrorMessage(error) {
  if (error?.code === 'ECONNREFUSED' || error?.code === 'ER_BAD_DB_ERROR' || error?.code === 'ER_ACCESS_DENIED_ERROR') {
    return env.nodeEnv === 'production'
      ? 'Database connection failed. Verify the database environment variables and SSL configuration.'
      : 'Database connection failed. Start XAMPP MySQL and verify DB settings in server/.env, then run npm run db:setup.';
  }
  return env.nodeEnv === 'production' ? 'Database connection failed.' : error?.message || 'Database error';
}
