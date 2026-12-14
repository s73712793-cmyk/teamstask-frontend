import { app } from "./app.js";
import { config } from "./config.js";
import { pool } from "./db.js";

try {
  await pool.query("SELECT 1");
  console.log(`Connected to MySQL database "${config.db.database}" at ${config.db.host}:${config.db.port}`);
} catch (error) {
  console.error(`Could not connect to MySQL: ${error.message}`);
  console.error("Check DB_HOST, DB_PORT, DB_USER, DB_PASSWORD and DB_NAME in backend/.env, then run: npm run db:setup");
  process.exit(1);
}

app.listen(config.port, () => {
  console.log(`TeamSync API listening on http://localhost:${config.port}`);
});
