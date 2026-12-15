import { randomUUID } from "node:crypto";
import { Router } from "express";

import { logActivity } from "../activity.js";
import { nowIso, pool, toSql, transaction } from "../db.js";
import { HttpError, wrap } from "../http.js";
import { loadProjects } from "../mappers.js";
import { idParam, projectInput, withId } from "../validation.js";

async function saveMembers(db, projectId, input) {
  // The owner always belongs to the project team.
  const memberIds = [...new Set([input.ownerId, ...input.memberIds])];
  await db.query("DELETE FROM project_members WHERE project_id = ?", [projectId]);
  for (const userId of memberIds) {
    await db.query("INSERT INTO project_members (project_id, user_id) VALUES (?, ?)", [projectId, userId]);
  }
}

async function findProject(db, id) {
  const [project] = await loadProjects(db, id);
  if (!project) throw new HttpError(404, "That project no longer exists.");
  return project;
}

export const projectsRouter = Router();

projectsRouter.get(
  "/",
  wrap(async (_req, res) => {
    res.json(await loadProjects(pool));
  }),
);

projectsRouter.get(
  "/:id",
  wrap(async (req, res) => {
    res.json(await findProject(pool, idParam.parse(req.params.id)));
  }),
);

projectsRouter.post(
  "/",
  wrap(async (req, res) => {
    const { id = randomUUID(), ...input } = withId(projectInput).parse(req.body);
    const at = nowIso();
    const project = await transaction(async (db) => {
      await db.query(
        "INSERT INTO projects (id, name, description, owner_id, deadline, created_at) VALUES (?, ?, ?, ?, ?, ?)",
        [id, input.name, input.description, input.ownerId, input.deadline, toSql(at)],
      );
      await saveMembers(db, id, input);
      await logActivity(db, req.user, [{ type: "project_created", text: `created the project “${input.name}”` }], at);
      return findProject(db, id);
    });
    res.status(201).json(project);
  }),
);

projectsRouter.put(
  "/:id",
  wrap(async (req, res) => {
    const id = idParam.parse(req.params.id);
    const input = projectInput.parse(req.body);
    const project = await transaction(async (db) => {
      await findProject(db, id);
      await db.query("UPDATE projects SET name = ?, description = ?, owner_id = ?, deadline = ? WHERE id = ?", [
        input.name,
        input.description,
        input.ownerId,
        input.deadline,
        id,
      ]);
      await saveMembers(db, id, input);
      await logActivity(db, req.user, [{ type: "project_updated", text: `updated the project “${input.name}”` }], nowIso());
      return findProject(db, id);
    });
    res.json(project);
  }),
);

projectsRouter.delete(
  "/:id",
  wrap(async (req, res) => {
    const id = idParam.parse(req.params.id);
    await transaction(async (db) => {
      const project = await findProject(db, id);
      // Tasks outlive their project: the foreign key clears their project_id.
      await db.query("DELETE FROM projects WHERE id = ?", [id]);
      await logActivity(db, req.user, [{ type: "project_deleted", text: `deleted the project “${project.name}”` }], nowIso());
    });
    res.status(204).end();
  }),
);
