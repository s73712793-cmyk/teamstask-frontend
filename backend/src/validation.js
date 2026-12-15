import { z } from "zod";

const id = z.string().trim().min(1).max(36).regex(/^[A-Za-z0-9_-]+$/, "Invalid id");
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a valid date.");
const email = z.string().trim().toLowerCase().max(255).email("Enter a valid email address.");

export const idParam = id;
export const taskStatus = z.enum(["todo", "in_progress", "completed"]);

export const taskInput = z.object({
  title: z.string().trim().min(3, "The title needs at least 3 characters.").max(120, "Keep the title under 120 characters."),
  description: z.string().trim().max(500, "Keep the description under 500 characters.").default(""),
  status: taskStatus.default("todo"),
  priority: z.enum(["low", "medium", "high"]).default("medium"),
  assigneeId: id.nullable().default(null),
  projectId: id.nullable().default(null),
  dueDate: date.nullable().default(null),
});

export const projectInput = z.object({
  name: z.string().trim().min(3, "The name needs at least 3 characters.").max(80, "Keep the name under 80 characters."),
  description: z.string().trim().min(1, "Add a short description.").max(300, "Keep the description under 300 characters."),
  ownerId: id,
  memberIds: z.array(id).max(200).default([]),
  deadline: date,
});

export const memberInput = z.object({
  name: z.string().trim().min(2, "Enter a full name.").max(120),
  role: z.string().trim().min(1, "Enter a role.").max(120),
  email,
});

export const withId = (schema) => schema.extend({ id: id.optional() });

export const registerInput = z.object({
  name: z.string().trim().min(2, "Enter your full name.").max(120),
  role: z.string().trim().max(120).default(""),
  email,
  password: z.string().min(8, "Use at least 8 characters for the password.").max(72, "Keep the password under 72 characters."),
});

export const loginInput = z.object({ email, password: z.string().min(1, "Enter your password.").max(72) });

export const notificationPrefs = z.object({
  taskAssigned: z.boolean(),
  dueReminders: z.boolean(),
  projectUpdates: z.boolean(),
  weeklyDigest: z.boolean(),
});

export const workspaceInput = z.object({
  name: z.string().trim().min(2, "Enter a workspace name.").max(120),
  description: z.string().trim().max(200, "Keep the description under 200 characters.").default(""),
});
