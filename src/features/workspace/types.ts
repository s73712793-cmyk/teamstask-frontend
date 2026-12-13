import { z } from "zod";

export const TASK_STATUSES = ["todo", "in_progress", "completed"] as const;
export const taskStatusSchema = z.enum(TASK_STATUSES);
export type TaskStatus = z.infer<typeof taskStatusSchema>;

export const TASK_PRIORITIES = ["low", "medium", "high"] as const;
export const taskPrioritySchema = z.enum(TASK_PRIORITIES);
export type TaskPriority = z.infer<typeof taskPrioritySchema>;

export const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: "To Do",
  in_progress: "In Progress",
  completed: "Completed",
};

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

export const memberSchema = z.object({
  id: z.string(),
  name: z.string(),
  role: z.string(),
  email: z.string(),
  avatarColor: z.number(),
});
export type Member = z.infer<typeof memberSchema>;

export const taskSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  status: taskStatusSchema,
  priority: taskPrioritySchema,
  assigneeId: z.string().nullable(),
  projectId: z.string().nullable(),
  /** Local calendar date, yyyy-MM-dd. */
  dueDate: z.string().nullable(),
  createdAt: z.string(),
  completedAt: z.string().nullable(),
});
export type Task = z.infer<typeof taskSchema>;

export const projectSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  ownerId: z.string().nullable(),
  memberIds: z.array(z.string()),
  /** Local calendar date, yyyy-MM-dd. */
  deadline: z.string(),
  createdAt: z.string(),
});
export type Project = z.infer<typeof projectSchema>;

export const ACTIVITY_TYPES = [
  "task_created",
  "task_assigned",
  "task_completed",
  "task_updated",
  "task_deleted",
  "project_created",
  "project_updated",
  "project_deleted",
  "member_added",
  "member_removed",
] as const;
export const activityTypeSchema = z.enum(ACTIVITY_TYPES);
export type ActivityType = z.infer<typeof activityTypeSchema>;

export const activitySchema = z.object({
  id: z.string(),
  type: activityTypeSchema,
  actorId: z.string().nullable(),
  actorName: z.string(),
  text: z.string(),
  createdAt: z.string(),
});
export type Activity = z.infer<typeof activitySchema>;

export const notificationPrefsSchema = z.object({
  taskAssigned: z.boolean(),
  dueReminders: z.boolean(),
  projectUpdates: z.boolean(),
  weeklyDigest: z.boolean(),
});
export type NotificationPrefs = z.infer<typeof notificationPrefsSchema>;

export const workspaceInfoSchema = z.object({
  name: z.string(),
  description: z.string(),
});
export type WorkspaceInfo = z.infer<typeof workspaceInfoSchema>;

export const workspaceStateSchema = z.object({
  version: z.literal(1),
  currentUserId: z.string(),
  activitySeq: z.number(),
  members: z.array(memberSchema),
  tasks: z.array(taskSchema),
  projects: z.array(projectSchema),
  activities: z.array(activitySchema),
  notifications: notificationPrefsSchema,
  workspace: workspaceInfoSchema,
  notificationsReadAt: z.string(),
});
export type WorkspaceState = z.infer<typeof workspaceStateSchema>;

/** What the forms collect. Ids and timestamps are added by the store. */
export type TaskInput = Pick<
  Task,
  "title" | "description" | "status" | "priority" | "assigneeId" | "projectId" | "dueDate"
>;
export type ProjectInput = Pick<
  Project,
  "name" | "description" | "ownerId" | "memberIds" | "deadline"
>;
export type MemberInput = Pick<Member, "name" | "role" | "email">;

export function parseStatus(value: string): TaskStatus | null {
  const result = taskStatusSchema.safeParse(value);
  return result.success ? result.data : null;
}

export function parsePriority(value: string): TaskPriority | null {
  const result = taskPrioritySchema.safeParse(value);
  return result.success ? result.data : null;
}
