import { toSql } from "./db.js";

/** Records what a signed-in user did. `entries` is a list of { type, text }. */
export async function logActivity(db, actor, entries, at) {
  for (const entry of entries) {
    await db.query(
      "INSERT INTO activities (type, actor_id, actor_name, text, created_at) VALUES (?, ?, ?, ?, ?)",
      [entry.type, actor.id, actor.name, entry.text, toSql(at)],
    );
  }
}
