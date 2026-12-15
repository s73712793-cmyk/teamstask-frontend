import { toIso } from "./db.js";

export const USER_COLUMNS = "id, name, role, email, avatar_color";

export const toMember = (row) => ({
  id: row.id,
  name: row.name,
  role: row.role,
  email: row.email,
  avatarColor: row.avatar_color,
});

export const toTask = (row) => ({
  id: row.id,
  title: row.title,
  description: row.description,
  status: row.status,
  priority: row.priority,
  assigneeId: row.assignee_id,
  projectId: row.project_id,
  dueDate: row.due_date,
  createdAt: toIso(row.created_at),
  completedAt: toIso(row.completed_at),
});

export const toProject = (row, memberIds) => ({
  id: row.id,
  name: row.name,
  description: row.description,
  ownerId: row.owner_id,
  memberIds,
  deadline: row.deadline,
  createdAt: toIso(row.created_at),
});

export const toActivity = (row) => ({
  id: `activity-${row.id}`,
  type: row.type,
  actorId: row.actor_id,
  actorName: row.actor_name,
  text: row.text,
  createdAt: toIso(row.created_at),
});

/** Loads projects with the ids of their team members. */
export async function loadProjects(db, projectId = null) {
  const [rows] = await db.query(
    `SELECT * FROM projects ${projectId === null ? "" : "WHERE id = ?"} ORDER BY created_at DESC`,
    projectId === null ? [] : [projectId],
  );
  const [links] = await db.query("SELECT project_id, user_id FROM project_members");
  const byProject = new Map();
  for (const link of links) {
    byProject.set(link.project_id, [...(byProject.get(link.project_id) ?? []), link.user_id]);
  }
  return rows.map((row) => toProject(row, byProject.get(row.id) ?? []));
}
