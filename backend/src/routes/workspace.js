import { Router } from "express";

import { pool, toIso } from "../db.js";
import { wrap } from "../http.js";
import { loadProjects, toActivity, toMember, toTask, USER_COLUMNS } from "../mappers.js";
import { workspaceInput } from "../validation.js";

const MAX_ACTIVITIES = 200;
const ACTIVITY_GROUPS = { tasks: "task_%", projects: "project_%", team: "member_%" };

export const workspaceRouter = Router();

/** Everything the app shows, in one request, for the signed-in user. */
workspaceRouter.get(
  "/",
  wrap(async (req, res) => {
    const [[members], [tasks], projects, [activities], [[me]], [[workspace]], [[{ total }]]] = await Promise.all([
      pool.query(`SELECT ${USER_COLUMNS} FROM users ORDER BY created_at, id`),
      pool.query("SELECT * FROM tasks ORDER BY created_at DESC, id"),
      loadProjects(pool),
      pool.query("SELECT * FROM activities ORDER BY id DESC LIMIT ?", [MAX_ACTIVITIES]),
      pool.query("SELECT * FROM users WHERE id = ?", [req.user.id]),
      pool.query("SELECT name, description FROM workspace WHERE id = 1"),
      pool.query("SELECT COUNT(*) AS total FROM activities"),
    ]);
    res.json({
      version: 1,
      currentUserId: req.user.id,
      activitySeq: total,
      members: members.map(toMember),
      tasks: tasks.map(toTask),
      projects,
      activities: activities.map(toActivity),
      notifications: {
        taskAssigned: me.notify_task_assigned === 1,
        dueReminders: me.notify_due_reminders === 1,
        projectUpdates: me.notify_project_updates === 1,
        weeklyDigest: me.notify_weekly_digest === 1,
      },
      workspace: workspace ?? { name: "", description: "" },
      notificationsReadAt: toIso(me.notifications_read_at) ?? "",
    });
  }),
);

workspaceRouter.put(
  "/",
  wrap(async (req, res) => {
    const input = workspaceInput.parse(req.body);
    await pool.query(
      `INSERT INTO workspace (id, name, description) VALUES (1, ?, ?)
       ON DUPLICATE KEY UPDATE name = VALUES(name), description = VALUES(description)`,
      [input.name, input.description],
    );
    res.json(input);
  }),
);

export const activitiesRouter = Router();

/** The activity timeline, newest first. Optional ?show=tasks|projects|team and ?limit=. */
activitiesRouter.get(
  "/",
  wrap(async (req, res) => {
    const pattern = ACTIVITY_GROUPS[String(req.query.show ?? "")] ?? "%";
    const requested = Number.parseInt(String(req.query.limit ?? ""), 10);
    const limit = Number.isFinite(requested) ? Math.min(Math.max(requested, 1), MAX_ACTIVITIES) : 50;
    const [rows] = await pool.query("SELECT * FROM activities WHERE type LIKE ? ORDER BY id DESC LIMIT ?", [
      pattern,
      limit,
    ]);
    res.json(rows.map(toActivity));
  }),
);
