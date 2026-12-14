import mysql from "mysql2/promise";

import { config } from "./config.js";

// Dates come back as strings so nothing is shifted between time zones:
// DATE as yyyy-MM-dd, DATETIME as "yyyy-MM-dd HH:mm:ss.SSS" in UTC.
export const pool = mysql.createPool({
  ...config.db,
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: true,
  timezone: "Z",
  charset: "utf8mb4",
});

/** Runs `work` inside a transaction and rolls back if it throws. */
export async function transaction(work) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await work(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

/** ISO timestamp -> the UTC string MySQL stores. */
export function toSql(iso) {
  return iso.slice(0, 23).replace("T", " ");
}

/** The UTC string MySQL returns -> ISO timestamp. */
export function toIso(value) {
  return value === null || value === undefined ? null : `${String(value).replace(" ", "T")}Z`;
}

export function nowIso() {
  return new Date().toISOString();
}
