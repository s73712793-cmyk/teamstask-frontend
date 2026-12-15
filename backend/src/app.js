import cors from "cors";
import express from "express";

import { authRouter, requireAuth } from "./auth.js";
import { config } from "./config.js";
import { pool } from "./db.js";
import { errorHandler, notFound, wrap } from "./http.js";
import { membersRouter, usersRouter } from "./routes/members.js";
import { projectsRouter } from "./routes/projects.js";
import { tasksRouter } from "./routes/tasks.js";
import { activitiesRouter, workspaceRouter } from "./routes/workspace.js";

export const app = express();

app.disable("x-powered-by");
app.use(cors({ origin: config.corsOrigins }));
app.use(express.json({ limit: "100kb" }));

// Public: confirms the API is up and can reach MySQL. Returns no data.
app.get(
  "/api/health",
  wrap(async (_req, res) => {
    await pool.query("SELECT 1");
    res.json({ status: "ok", database: "connected" });
  }),
);

app.use("/api/auth", authRouter);

// Everything below needs a signed-in user.
app.use("/api", requireAuth);
app.use("/api/users", usersRouter);
app.use("/api/members", membersRouter);
app.use("/api/tasks", tasksRouter);
app.use("/api/projects", projectsRouter);
app.use("/api/activities", activitiesRouter);
app.use("/api/workspace", workspaceRouter);

app.use(notFound);
app.use(errorHandler);
