import type {
  Activity,
  ActivityType,
  Member,
  MemberInput,
  Project,
  ProjectInput,
  Task,
  TaskInput,
  TaskPriority,
  TaskStatus,
  WorkspaceState,
} from "./types";
import { createSeedState } from "./seed";

const API_BASE = (import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL || "https://teamstask-backend.onrender.com/api/v1").replace(/\/+$/, "");
const TOKEN_KEY = "teamsync_auth_token";

const DEFAULT_DEMO_LOGIN = {
  email: "soniya@teamstask.local",
  password: "Password123",
};

type ApiEnvelope<T> = {
  success: boolean;
  message: string;
  data: T;
};

async function request<T>(
  path: string,
  options: { method?: string; body?: unknown; token?: string | null } = {},
): Promise<T> {
  const token = options.token !== undefined ? options.token : localStorage.getItem(TOKEN_KEY);
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method: options.method ?? "GET",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const payload = (await res.json()) as ApiEnvelope<T>;
  if (!res.ok || !payload.success) {
    throw new Error(payload.message || `API error (${res.status})`);
  }
  return payload.data;
}

function consumeHashToken(): string | null {
  if (typeof window === "undefined") return null;
  const match = window.location.hash.match(/[#&]token=([^&]+)/);
  if (!match) return null;
  const token = decodeURIComponent(match[1]);
  localStorage.setItem(TOKEN_KEY, token);
  window.history.replaceState(null, "", window.location.pathname + window.location.search);
  return token;
}

export async function ensureAuthToken(): Promise<string> {
  const hashToken = consumeHashToken();
  const existing = hashToken || localStorage.getItem(TOKEN_KEY);
  if (existing) {
    try {
      await request("/auth/me", { token: existing });
      return existing;
    } catch {
      localStorage.removeItem(TOKEN_KEY);
    }
  }

  throw new Error("NOT_AUTHENTICATED");
}

function toFrontendStatus(dbStatus: string): TaskStatus {
  if (dbStatus === "done" || dbStatus === "review") return "completed";
  if (dbStatus === "in_progress") return "in_progress";
  return "todo";
}

function toBackendStatus(uiStatus: TaskStatus): "todo" | "in_progress" | "done" {
  if (uiStatus === "completed") return "done";
  return uiStatus;
}

function toFrontendPriority(dbPriority: string): TaskPriority {
  if (dbPriority === "urgent" || dbPriority === "high") return "high";
  if (dbPriority === "low") return "low";
  return "medium";
}

function formatDateOnly(raw: string | null | undefined, fallback = "2026-12-31"): string {
  if (!raw) return fallback;
  return String(raw).slice(0, 10);
}

function mapActionType(actionType: string): ActivityType {
  switch (actionType) {
    case "TASK_CREATED":
      return "task_created";
    case "TASK_ASSIGNED":
      return "task_assigned";
    case "TASK_STATUS_CHANGED":
      return "task_completed";
    case "TASK_UPDATED":
      return "task_updated";
    case "TASK_DELETED":
      return "task_deleted";
    case "PROJECT_CREATED":
      return "project_created";
    case "PROJECT_UPDATED":
    case "PROJECT_MEMBER_ASSIGNED":
    case "PROJECT_MEMBER_REMOVED":
      return "project_updated";
    case "TEAM_MEMBER_ADDED":
    case "TEAM_MEMBER_ROLE_UPDATED":
      return "member_added";
    case "TEAM_MEMBER_REMOVED":
      return "member_removed";
    default:
      return "task_updated";
  }
}

export type BackendSession = {
  teamId: number;
  defaultProjectId: number | null;
  state: WorkspaceState;
};

export async function fetchWorkspaceFromBackend(now: Date): Promise<BackendSession> {
  const token = await ensureAuthToken();
  const baseSeed = createSeedState(now);

  const meData = await request<{ user: { id: number } }>("/auth/me", { token });
  const teamsData = await request<{
    teams: Array<{ id: number; name: string; description: string | null }>;
  }>("/teams", { token });

  const activeTeam = teamsData.teams[0];
  if (!activeTeam) {
    return { teamId: 1, defaultProjectId: null, state: baseSeed };
  }

  const teamDetailData = await request<{
    team: {
      id: number;
      name: string;
      description: string | null;
      members: Array<{
        user_id: number;
        full_name: string;
        email: string;
        job_title: string | null;
        role: string;
      }>;
    };
  }>(`/teams/${activeTeam.id}`, { token });

  const members: Member[] = teamDetailData.team.members.map((m, idx) => ({
    id: String(m.user_id),
    name: m.full_name,
    role: m.job_title ? `${m.job_title} (${m.role})` : m.role,
    email: m.email,
    avatarColor: idx % 6,
  }));

  const projectsListData = await request<{
    projects: Array<{ id: number }>;
  }>(`/teams/${activeTeam.id}/projects`, { token });

  const detailedProjects = await Promise.all(
    projectsListData.projects.map((p) =>
      request<{
        project: {
          id: number;
          name: string;
          description: string | null;
          created_by: number;
          due_date: string | null;
          created_at: string;
          members: Array<{ user_id: number }>;
        };
      }>(`/projects/${p.id}`, { token }),
    ),
  );

  const projects: Project[] = detailedProjects.map(({ project }) => ({
    id: String(project.id),
    name: project.name,
    description: project.description ?? "",
    ownerId: project.created_by ? String(project.created_by) : null,
    memberIds: project.members.map((pm) => String(pm.user_id)),
    deadline: formatDateOnly(project.due_date, "2027-02-15"),
    createdAt: project.created_at ?? now.toISOString(),
  }));

  const taskArrays = await Promise.all(
    projects.map((proj) =>
      request<{
        tasks: Array<{
          id: number;
          project_id: number;
          title: string;
          description: string | null;
          status: string;
          priority: string;
          due_date: string | null;
          assigned_to: number | null;
          created_at: string;
          updated_at: string;
        }>;
      }>(`/projects/${proj.id}/tasks`, { token }),
    ),
  );

  const tasks: Task[] = taskArrays.flatMap(({ tasks: projTasks }) =>
    projTasks.map((t) => {
      const status = toFrontendStatus(t.status);
      return {
        id: String(t.id),
        title: t.title,
        description: t.description ?? "",
        status,
        priority: toFrontendPriority(t.priority),
        assigneeId: t.assigned_to !== null ? String(t.assigned_to) : null,
        projectId: String(t.project_id),
        dueDate: t.due_date ? formatDateOnly(t.due_date) : null,
        createdAt: t.created_at ?? now.toISOString(),
        completedAt: status === "completed" ? (t.updated_at ?? now.toISOString()) : null,
      };
    }),
  );

  const activityData = await request<{
    activity: Array<{
      id: number;
      actor_id: number | null;
      actor_name: string | null;
      action_type: string;
      description: string;
      created_at: string;
    }>;
  }>(`/teams/${activeTeam.id}/activity?limit=50`, { token });

  const activities: Activity[] = activityData.activity.map((a) => ({
    id: String(a.id),
    type: mapActionType(a.action_type),
    actorId: a.actor_id !== null ? String(a.actor_id) : null,
    actorName: a.actor_name ?? "Team Member",
    text: a.description,
    createdAt: a.created_at ?? now.toISOString(),
  }));

  return {
    teamId: activeTeam.id,
    defaultProjectId: projects[0] ? Number(projects[0].id) : null,
    state: {
      ...baseSeed,
      currentUserId: String(meData.user.id),
      activitySeq: activities.length,
      members,
      projects,
      tasks,
      activities,
      workspace: {
        name: teamDetailData.team.name,
        description: teamDetailData.team.description ?? "",
      },
    },
  };
}

export async function apiCreateTask(
  defaultProjectId: number | null,
  input: TaskInput,
): Promise<void> {
  const targetProjectId = input.projectId ? Number(input.projectId) : defaultProjectId;
  if (!targetProjectId) {
    throw new Error("Create a project first before adding tasks.");
  }

  await request(`/projects/${targetProjectId}/tasks`, {
    method: "POST",
    body: {
      title: input.title,
      description: input.description || null,
      status: toBackendStatus(input.status),
      priority: input.priority,
      due_date: input.dueDate || null,
      assigned_to: input.assigneeId ? Number(input.assigneeId) : null,
    },
  });
}

export async function apiUpdateTask(taskId: string, input: Partial<TaskInput>): Promise<void> {
  const body: Record<string, unknown> = {};
  if (input.title !== undefined) body.title = input.title;
  if (input.description !== undefined) body.description = input.description || null;
  if (input.status !== undefined) body.status = toBackendStatus(input.status);
  if (input.priority !== undefined) body.priority = input.priority;
  if (input.dueDate !== undefined) body.due_date = input.dueDate || null;
  if (input.assigneeId !== undefined) {
    body.assigned_to = input.assigneeId ? Number(input.assigneeId) : null;
  }

  await request(`/tasks/${Number(taskId)}`, {
    method: "PATCH",
    body,
  });
}

export async function apiDeleteTask(taskId: string): Promise<void> {
  await request(`/tasks/${Number(taskId)}`, { method: "DELETE" });
}

export async function apiCreateProject(teamId: number, input: ProjectInput): Promise<void> {
  const created = await request<{ project: { id: number } }>(`/teams/${teamId}/projects`, {
    method: "POST",
    body: {
      name: input.name,
      description: input.description || null,
      status: "active",
      due_date: input.deadline || null,
    },
  });

  const projectId = created.project.id;
  for (const memberId of input.memberIds) {
    await request(`/projects/${projectId}/members`, {
      method: "POST",
      body: { user_id: Number(memberId) },
    }).catch(() => {});
  }
}

export async function apiUpdateProject(projectId: string, input: ProjectInput): Promise<void> {
  await request(`/projects/${Number(projectId)}`, {
    method: "PATCH",
    body: {
      name: input.name,
      description: input.description || null,
      due_date: input.deadline || null,
    },
  });
}

export async function apiAddTeamMember(teamId: number, input: MemberInput): Promise<void> {
  const role =
    input.role === "Admin" || input.role === "Team Leader" || input.role === "Member"
      ? input.role
      : "Member";

  await request(`/teams/${teamId}/members`, {
    method: "POST",
    body: {
      email: input.email,
      role,
    },
  });
}

export async function apiRemoveTeamMember(teamId: number, userId: string): Promise<void> {
  await request(`/teams/${teamId}/members/${Number(userId)}`, {
    method: "DELETE",
  });
}

export async function apiUpdateTeam(
  teamId: number,
  value: { name: string; description: string },
): Promise<void> {
  await request(`/teams/${teamId}`, {
    method: "PATCH",
    body: value,
  });
}
