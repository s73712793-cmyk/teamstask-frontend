import { randomUUID } from "node:crypto";
import { Router } from "express";

import { logActivity } from "../activity.js";
import { nowIso, pool, toSql, transaction } from "../db.js";
import { HttpError, wrap } from "../http.js";
import { toMember, USER_COLUMNS } from "../mappers.js";
import { idParam, memberInput, notificationPrefs, withId } from "../validation.js";

const AVATAR_COLORS = 6;

async function findMember(db, id) {
  const [rows] = await db.query(`SELECT ${USER_COLUMNS} FROM users WHERE id = ?`, [id]);
  if (rows.length === 0) throw new HttpError(404, "That person is no longer on the team.");
  return toMember(rows[0]);
}

async function updateMember(db, id, input) {
  await findMember(db, id);
  const [taken] = await db.query("SELECT id FROM users WHERE email = ? AND id <> ?", [input.email, id]);
  if (taken.length > 0) throw new HttpError(409, "Someone on the team already uses this email.");
  await db.query("UPDATE users SET name = ?, role = ?, email = ? WHERE id = ?", [
    input.name,
    input.role,
    input.email,
    id,
  ]);
  return findMember(db, id);
}

/** Team members: /api/members */
export const membersRouter = Router();

membersRouter.get(
  "/",
  wrap(async (_req, res) => {
    const [rows] = await pool.query(`SELECT ${USER_COLUMNS} FROM users ORDER BY created_at, id`);
    res.json(rows.map(toMember));
  }),
);

membersRouter.get(
  "/:id",
  wrap(async (req, res) => {
    res.json(await findMember(pool, idParam.parse(req.params.id)));
  }),
);

membersRouter.post(
  "/",
  wrap(async (req, res) => {
    const { id = randomUUID(), ...input } = withId(memberInput).parse(req.body);
    const at = nowIso();
    const member = await transaction(async (db) => {
      const [taken] = await db.query("SELECT id FROM users WHERE email = ?", [input.email]);
      if (taken.length > 0) throw new HttpError(409, "Someone on the team already uses this email.");
      const [[{ total }]] = await db.query("SELECT COUNT(*) AS total FROM users");
      await db.query(
        "INSERT INTO users (id, name, role, email, avatar_color, created_at) VALUES (?, ?, ?, ?, ?, ?)",
        [id, input.name, input.role, input.email, total % AVATAR_COLORS, toSql(at)],
      );
      await logActivity(db, req.user, [{ type: "member_added", text: `added ${input.name} to the team` }], at);
      return findMember(db, id);
    });
    res.status(201).json(member);
  }),
);

membersRouter.put(
  "/:id",
  wrap(async (req, res) => {
    const id = idParam.parse(req.params.id);
    const input = memberInput.parse(req.body);
    res.json(await transaction((db) => updateMember(db, id, input)));
  }),
);

membersRouter.delete(
  "/:id",
  wrap(async (req, res) => {
    const id = idParam.parse(req.params.id);
    if (id === req.user.id) throw new HttpError(400, "You can't remove yourself from the team.");
    await transaction(async (db) => {
      const member = await findMember(db, id);
      // Foreign keys unassign their tasks and take them off their projects.
      await db.query("DELETE FROM users WHERE id = ?", [id]);
      await logActivity(db, req.user, [{ type: "member_removed", text: `removed ${member.name} from the team` }], nowIso());
    });
    res.status(204).end();
  }),
);

/** The signed-in user: /api/users/me */
export const usersRouter = Router();

usersRouter.get(
  "/me",
  wrap(async (req, res) => {
    res.json(req.user);
  }),
);

usersRouter.put(
  "/me",
  wrap(async (req, res) => {
    const input = memberInput.parse(req.body);
    res.json(await transaction((db) => updateMember(db, req.user.id, input)));
  }),
);

usersRouter.put(
  "/me/notifications",
  wrap(async (req, res) => {
    const prefs = notificationPrefs.parse(req.body);
    await pool.query(
      `UPDATE users SET notify_task_assigned = ?, notify_due_reminders = ?, notify_project_updates = ?,
         notify_weekly_digest = ? WHERE id = ?`,
      [prefs.taskAssigned, prefs.dueReminders, prefs.projectUpdates, prefs.weeklyDigest, req.user.id],
    );
    res.json(prefs);
  }),
);

usersRouter.post(
  "/me/notifications/read",
  wrap(async (req, res) => {
    const at = nowIso();
    await pool.query("UPDATE users SET notifications_read_at = ? WHERE id = ?", [toSql(at), req.user.id]);
    res.json({ notificationsReadAt: at });
  }),
);
