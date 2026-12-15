import { randomUUID } from "node:crypto";
import { Router } from "express";

import { logActivity } from "../activity.js";
import { nowIso, pool, toSql, transaction } from "../db.js";
import { HttpError, wrap } from "../http.js";
import { toTask } from "../mappers.js";
import { idParam, taskInput, taskStatus, withId } from "../validation.js";

const STATUS_LABELS = { todo: "To Do", in_progress: "In Progress", completed: "Completed" };

async function memberName(db, id) {
  if (id === null) return null;
  const [rows] = await db.query("SELECT name FROM users WHERE id = ?", [id]);
  return rows[0]?.name ?? null;
}

async function findTask(db, id) {
  const [rows] = await db.query("SELECT * FROM tasks WHERE id = ?", [id]);
  if (rows.length === 0) throw new HttpError(404, "That task no longer exists.");
  return rows[0];
}

/** Applies changes to one task and records what changed in the activity feed. */
async function changeTask(db, actor, id, changes) {
  const before = toTask(await findTask(db, id));
  const after = { ...before, ...changes };
  const at = nowIso();
  after.completedAt = after.status === "completed" ? (before.completedAt ?? at) : null;

  await db.query(
    `UPDATE tasks SET title = ?, description = ?, status = ?, priority = ?, assignee_id = ?, project_id = ?,
       due_date = ?, completed_at = ? WHERE id = ?`,
    [
      after.title,
      after.description,
      after.status,
      after.priority,
      after.assigneeId,
      after.projectId,
      after.dueDate,
      after.completedAt === null ? null : toSql(after.completedAt),
      id,
    ],
  );

  const entries = [];
  const assignee = await memberName(db, after.assigneeId);
  if (after.assigneeId !== before.assigneeId && assignee !== null) {
    entries.push({ type: "task_assigned", text: `assigned “${after.title}” to ${assignee}` });
  }
  if (after.status !== before.status) {
    entries.push(
      after.status === "completed"
        ? { type: "task_completed", text: `completed “${after.title}”` }
        : { type: "task_updated", text: `moved “${after.title}” to ${STATUS_LABELS[after.status]}` },
    );
  }
  if (entries.length === 0) entries.push({ type: "task_updated", text: `updated “${after.title}”` });
  await logActivity(db, actor, entries, at);
  return toTask(await findTask(db, id));
}

export const tasksRouter = Router();

tasksRouter.get(
  "/",
  wrap(async (_req, res) => {
    const [rows] = await pool.query("SELECT * FROM tasks ORDER BY created_at DESC, id");
    res.json(rows.map(toTask));
  }),
);

tasksRouter.get(
  "/:id",
  wrap(async (req, res) => {
    res.json(toTask(await findTask(pool, idParam.parse(req.params.id))));
  }),
);

tasksRouter.post(
  "/",
  wrap(async (req, res) => {
    const { id = randomUUID(), ...input } = withId(taskInput).parse(req.body);
    const at = nowIso();
    const task = await transaction(async (db) => {
      await db.query(
        `INSERT INTO tasks (id, title, description, status, priority, assignee_id, project_id, due_date, created_at, completed_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          input.title,
          input.description,
          input.status,
          input.priority,
          input.assigneeId,
          input.projectId,
          input.dueDate,
          toSql(at),
          input.status === "completed" ? toSql(at) : null,
        ],
      );
      const entries = [{ type: "task_created", text: `created “${input.title}”` }];
      const assignee = await memberName(db, input.assigneeId);
      if (assignee !== null) {
        entries.push({ type: "task_assigned", text: `assigned “${input.title}” to ${assignee}` });
      }
      if (input.status === "completed") {
        entries.push({ type: "task_completed", text: `completed “${input.title}”` });
      }
      await logActivity(db, req.user, entries, at);
      return toTask(await findTask(db, id));
    });
    res.status(201).json(task);
  }),
);

tasksRouter.put(
  "/:id",
  wrap(async (req, res) => {
    const id = idParam.parse(req.params.id);
    const input = taskInput.parse(req.body);
    res.json(await transaction((db) => changeTask(db, req.user, id, input)));
  }),
);

tasksRouter.patch(
  "/:id/status",
  wrap(async (req, res) => {
    const id = idParam.parse(req.params.id);
    const status = taskStatus.parse(req.body?.status);
    const task = await transaction(async (db) => {
      const current = toTask(await findTask(db, id));
      return current.status === status ? current : changeTask(db, req.user, id, { status });
    });
    res.json(task);
  }),
);

tasksRouter.delete(
  "/:id",
  wrap(async (req, res) => {
    const id = idParam.parse(req.params.id);
    await transaction(async (db) => {
      const task = await findTask(db, id);
      await db.query("DELETE FROM tasks WHERE id = ?", [id]);
      await logActivity(db, req.user, [{ type: "task_deleted", text: `deleted “${task.title}”` }], nowIso());
    });
    res.status(204).end();
  }),
);
