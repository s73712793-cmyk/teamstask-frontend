// Creates the database named in DB_NAME (if needed) and the TeamSync tables.
import { readFile } from "node:fs/promises";
import mysql from "mysql2/promise";

import { config } from "../src/config.js";

const { database, ...server } = config.db;
if (!/^[A-Za-z0-9_]+$/.test(database)) {
  throw new Error("DB_NAME may only contain letters, numbers and underscores.");
}

const connection = await mysql.createConnection({ ...server, multipleStatements: true });
try {
  await connection.query(
    `CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
  );
  await connection.query(`USE \`${database}\``);
  await connection.query(await readFile(new URL("../sql/schema.sql", import.meta.url), "utf8"));
  console.log(`Database "${database}" is ready.`);
} finally {
  await connection.end();
}
