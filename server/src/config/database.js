import mysql from 'mysql2/promise';
import { env } from './environment.js';

let pool = null;

export function getPool() {
  if (!pool) {
    pool = mysql.createPool({
      host: env.db.host,
      port: env.db.port,
      user: env.db.user,
      password: env.db.password,
      database: env.db.name,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      charset: 'utf8mb4',
      timezone: 'local',
      dateStrings: false,
    });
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

export function databaseErrorMessage(error) {
  if (error?.code === 'ECONNREFUSED' || error?.code === 'ER_BAD_DB_ERROR' || error?.code === 'ER_ACCESS_DENIED_ERROR') {
    return 'Database connection failed. Start XAMPP MySQL and verify DB settings in server/.env, then run npm run db:setup.';
  }
  return error?.message || 'Database error';
}
