import { format, parseISO, subDays } from "date-fns";

import { GENERAL_CHANNEL } from "./types";
import type { Member, Project, Task, TaskPriority, TaskStatus } from "./types";

export function toDateKey(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

export function isOverdue(task: Task, today: string): boolean {
  return task.status !== "completed" && task.dueDate !== null && task.dueDate < today;
}

export type TaskStats = {
  total: number;
  completed: number;
  inProgress: number;
  todo: number;
  overdue: number;
};

export function getTaskStats(tasks: ReadonlyArray<Task>, today: string): TaskStats {
  const stats: TaskStats = {
    total: tasks.length,
    completed: 0,
    inProgress: 0,
    todo: 0,
    overdue: 0,
  };
  for (const task of tasks) {
    if (task.status === "completed") stats.completed += 1;
    else if (task.status === "in_progress") stats.inProgress += 1;
    else stats.todo += 1;
    if (isOverdue(task, today)) stats.overdue += 1;
  }
  return stats;
}

export type ProjectProgress = { total: number; completed: number; percent: number };

export function getProjectProgress(projectId: string, tasks: ReadonlyArray<Task>): ProjectProgress {
  const own = tasks.filter((task) => task.projectId === projectId);
  const completed = own.filter((task) => task.status === "completed").length;
  const percent = own.length === 0 ? 0 : Math.round((completed / own.length) * 100);
  return { total: own.length, completed, percent };
}

export type WorkloadLevel = "Light" | "Balanced" | "Heavy";
export type Workload = {
  assigned: number;
  open: number;
  completed: number;
  level: WorkloadLevel;
  percent: number;
};

/** Open tasks drive the workload: up to 2 is light, 3 to 4 balanced, 5 or more heavy. */
export function getMemberWorkload(memberId: string, tasks: ReadonlyArray<Task>): Workload {
  const own = tasks.filter((task) => task.assigneeId === memberId);
  const completed = own.filter((task) => task.status === "completed").length;
  const open = own.length - completed;
  const level: WorkloadLevel = open >= 5 ? "Heavy" : open >= 3 ? "Balanced" : "Light";
  return { assigned: own.length, open, completed, level, percent: Math.min(100, open * 20) };
}

export type DayProgress = { date: string; label: string; completed: number };

/** Tasks completed on each of the 7 days ending today. */
export function getWeeklyProgress(tasks: ReadonlyArray<Task>, today: string): DayProgress[] {
  const end = parseISO(today);
  const counts = new Map<string, number>();
  for (const task of tasks) {
    if (task.completedAt === null) continue;
    const key = toDateKey(parseISO(task.completedAt));
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return Array.from({ length: 7 }, (_, index) => {
    const day = subDays(end, 6 - index);
    const date = toDateKey(day);
    return { date, label: format(day, "EEE"), completed: counts.get(date) ?? 0 };
  });
}

export type TaskFilters = {
  query: string;
  status: TaskStatus | null;
  priority: TaskPriority | null;
};

export function filterTasks(
  tasks: ReadonlyArray<Task>,
  filters: TaskFilters,
  members: ReadonlyArray<Member> = [],
): Task[] {
  const query = filters.query.trim().toLowerCase();
  const names = new Map(members.map((member) => [member.id, member.name.toLowerCase()]));
  return tasks.filter((task) => {
    if (filters.status !== null && task.status !== filters.status) return false;
    if (filters.priority !== null && task.priority !== filters.priority) return false;
    if (query === "") return true;
    const assignee = task.assigneeId === null ? "" : (names.get(task.assigneeId) ?? "");
    return (
      task.title.toLowerCase().includes(query) ||
      task.description.toLowerCase().includes(query) ||
      assignee.includes(query)
    );
  });
}

export function getUpcomingDeadlines(
  tasks: ReadonlyArray<Task>,
  today: string,
  limit: number,
): Task[] {
  return tasks
    .filter((task) => task.status !== "completed" && task.dueDate !== null && task.dueDate >= today)
    .toSorted((a, b) => (a.dueDate ?? "").localeCompare(b.dueDate ?? ""))
    .slice(0, limit);
}

export function formatDate(date: string): string {
  return format(parseISO(date), "MMM d, yyyy");
}

export function formatDueDate(date: string, today: string): string {
  if (date === today) return "Today";
  const todayDate = parseISO(today);
  if (date === toDateKey(subDays(todayDate, -1))) return "Tomorrow";
  if (date === toDateKey(subDays(todayDate, 1))) return "Yesterday";
  return format(parseISO(date), "MMM d");
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "?";
  const last = parts.length > 1 ? (parts.at(-1)?.[0] ?? "") : "";
  return (first + last).toUpperCase();
}

/** Open, not yet late, and due today or within the next two days. */
export function isDueSoon(task: Task, today: string): boolean {
  if (task.status === "completed" || task.dueDate === null || task.dueDate < today) return false;
  return task.dueDate <= toDateKey(subDays(parseISO(today), -2));
}

export type ProjectStatus = "active" | "completed" | "overdue";

/** Completed once every task is done; overdue when the deadline passed before that. */
export function getProjectStatus(
  project: Project,
  tasks: ReadonlyArray<Task>,
  today: string,
): ProjectStatus {
  const progress = getProjectProgress(project.id, tasks);
  if (progress.total > 0 && progress.percent === 100) return "completed";
  return project.deadline < today ? "overdue" : "active";
}

export type Channel = { id: string; name: string; projectId: string | null };

function slug(name: string): string {
  const value = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return value === "" ? "project" : value;
}

/** #general plus one channel per project; channels are never stored on their own. */
export function getChannels(projects: ReadonlyArray<Project>): Channel[] {
  return [
    { id: GENERAL_CHANNEL, name: "general", projectId: null },
    ...projects.map((project) => ({
      id: `project:${project.id}`,
      name: slug(project.name),
      projectId: project.id,
    })),
  ];
}

export function isChannel(channelId: string, projects: ReadonlyArray<Project>): boolean {
  return getChannels(projects).some((channel) => channel.id === channelId);
}
