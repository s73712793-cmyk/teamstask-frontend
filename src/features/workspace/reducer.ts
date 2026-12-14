import type {
  Activity,
  ActivityType,
  MemberInput,
  NotificationPrefs,
  ProjectInput,
  Task,
  TaskInput,
  TaskStatus,
  WorkspaceInfo,
  WorkspaceState,
} from "./types";
import { STATUS_LABELS } from "./types";

const MAX_ACTIVITIES = 200;
const AVATAR_COLORS = 6;

export type WorkspaceAction =
  | { type: "hydrate"; state: WorkspaceState }
  | { type: "task_added"; id: string; input: TaskInput; at: string }
  | { type: "task_updated"; id: string; input: TaskInput; at: string }
  | { type: "task_status_set"; id: string; status: TaskStatus; at: string }
  | { type: "task_deleted"; id: string; at: string }
  | { type: "project_added"; id: string; input: ProjectInput; at: string }
  | { type: "project_updated"; id: string; input: ProjectInput; at: string }
  | { type: "project_deleted"; id: string; at: string }
  | { type: "member_added"; id: string; input: MemberInput; at: string }
  | { type: "member_removed"; id: string; at: string }
  | { type: "member_updated"; id: string; input: MemberInput }
  | { type: "profile_updated"; input: MemberInput }
  | { type: "notifications_updated"; value: NotificationPrefs }
  | { type: "workspace_updated"; value: WorkspaceInfo; at: string }
  | { type: "notifications_read"; at: string };

type Entry = { type: ActivityType; text: string };

function withActivity(
  state: WorkspaceState,
  at: string,
  entries: ReadonlyArray<Entry>,
): WorkspaceState {
  if (entries.length === 0) return state;
  const actor = state.members.find((member) => member.id === state.currentUserId);
  const created: Activity[] = entries.map((entry, index) => ({
    id: `activity-${state.activitySeq + index + 1}`,
    type: entry.type,
    actorId: actor?.id ?? null,
    actorName: actor?.name ?? "Someone",
    text: entry.text,
    createdAt: at,
  }));
  return {
    ...state,
    activitySeq: state.activitySeq + entries.length,
    // Newest first.
    activities: [...created.toReversed(), ...state.activities].slice(0, MAX_ACTIVITIES),
  };
}

function memberName(state: WorkspaceState, id: string | null): string | null {
  if (id === null) return null;
  return state.members.find((member) => member.id === id)?.name ?? null;
}

function cleanTaskInput(input: TaskInput): TaskInput {
  return { ...input, title: input.title.trim(), description: input.description.trim() };
}

/** Applies a change to one task and records what changed in the activity feed. */
function changeTask(
  state: WorkspaceState,
  id: string,
  changes: Partial<TaskInput>,
  at: string,
): WorkspaceState {
  const before = state.tasks.find((task) => task.id === id);
  if (!before) return state;
  const merged = { ...before, ...changes };
  const completedAt = merged.status === "completed" ? (before.completedAt ?? at) : null;
  const after: Task = { ...merged, completedAt };

  const entries: Entry[] = [];
  const assignee = memberName(state, after.assigneeId);
  if (after.assigneeId !== before.assigneeId && assignee !== null) {
    entries.push({ type: "task_assigned", text: `assigned “${after.title}” to ${assignee}` });
  }
  if (after.status !== before.status) {
    entries.push(
      after.status === "completed"
        ? { type: "task_completed", text: `completed “${after.title}”` }
        : {
            type: "task_updated",
            text: `moved “${after.title}” to ${STATUS_LABELS[after.status]}`,
          },
    );
  }
  if (entries.length === 0) {
    entries.push({ type: "task_updated", text: `updated “${after.title}”` });
  }

  const next = { ...state, tasks: state.tasks.map((task) => (task.id === id ? after : task)) };
  return withActivity(next, at, entries);
}

export function workspaceReducer(state: WorkspaceState, action: WorkspaceAction): WorkspaceState {
  switch (action.type) {
    case "hydrate":
      return action.state;

    case "task_added": {
      const input = cleanTaskInput(action.input);
      const task: Task = {
        ...input,
        id: action.id,
        createdAt: action.at,
        completedAt: input.status === "completed" ? action.at : null,
      };
      const entries: Entry[] = [{ type: "task_created", text: `created “${task.title}”` }];
      const assignee = memberName(state, task.assigneeId);
      if (assignee !== null) {
        entries.push({ type: "task_assigned", text: `assigned “${task.title}” to ${assignee}` });
      }
      if (task.status === "completed") {
        entries.push({ type: "task_completed", text: `completed “${task.title}”` });
      }
      return withActivity({ ...state, tasks: [task, ...state.tasks] }, action.at, entries);
    }

    case "task_updated":
      return changeTask(state, action.id, cleanTaskInput(action.input), action.at);

    case "task_status_set": {
      const current = state.tasks.find((task) => task.id === action.id);
      if (!current || current.status === action.status) return state;
      return changeTask(state, action.id, { status: action.status }, action.at);
    }

    case "task_deleted": {
      const task = state.tasks.find((item) => item.id === action.id);
      if (!task) return state;
      return withActivity(
        { ...state, tasks: state.tasks.filter((item) => item.id !== action.id) },
        action.at,
        [{ type: "task_deleted", text: `deleted “${task.title}”` }],
      );
    }

    case "project_added": {
      const name = action.input.name.trim();
      const project = {
        ...action.input,
        name,
        description: action.input.description.trim(),
        id: action.id,
        createdAt: action.at,
      };
      return withActivity({ ...state, projects: [project, ...state.projects] }, action.at, [
        { type: "project_created", text: `created the project “${name}”` },
      ]);
    }

    case "project_updated": {
      const name = action.input.name.trim();
      if (!state.projects.some((project) => project.id === action.id)) return state;
      const projects = state.projects.map((project) =>
        project.id === action.id
          ? { ...project, ...action.input, name, description: action.input.description.trim() }
          : project,
      );
      return withActivity({ ...state, projects }, action.at, [
        { type: "project_updated", text: `updated the project “${name}”` },
      ]);
    }

    case "project_deleted": {
      const project = state.projects.find((item) => item.id === action.id);
      if (!project) return state;
      return withActivity(
        {
          ...state,
          projects: state.projects.filter((item) => item.id !== action.id),
          // Tasks outlive their project; they just lose the link.
          tasks: state.tasks.map((task) =>
            task.projectId === action.id ? { ...task, projectId: null } : task,
          ),
        },
        action.at,
        [{ type: "project_deleted", text: `deleted the project “${project.name}”` }],
      );
    }

    case "member_added": {
      const member = {
        id: action.id,
        name: action.input.name.trim(),
        role: action.input.role.trim(),
        email: action.input.email.trim().toLowerCase(),
        avatarColor: state.members.length % AVATAR_COLORS,
      };
      return withActivity({ ...state, members: [...state.members, member] }, action.at, [
        { type: "member_added", text: `added ${member.name} to the team` },
      ]);
    }

    case "member_removed": {
      const member = state.members.find((item) => item.id === action.id);
      if (!member || member.id === state.currentUserId) return state;
      return withActivity(
        {
          ...state,
          members: state.members.filter((item) => item.id !== action.id),
          tasks: state.tasks.map((task) =>
            task.assigneeId === action.id ? { ...task, assigneeId: null } : task,
          ),
          projects: state.projects.map((project) => ({
            ...project,
            ownerId: project.ownerId === action.id ? null : project.ownerId,
            memberIds: project.memberIds.filter((id) => id !== action.id),
          })),
        },
        action.at,
        [{ type: "member_removed", text: `removed ${member.name} from the team` }],
      );
    }

    case "member_updated":
    case "profile_updated": {
      const targetId = action.type === "member_updated" ? action.id : state.currentUserId;
      return {
        ...state,
        members: state.members.map((member) =>
          member.id === targetId
            ? {
                ...member,
                name: action.input.name.trim(),
                role: action.input.role.trim(),
                email: action.input.email.trim().toLowerCase(),
              }
            : member,
        ),
      };
    }

    case "notifications_updated":
      return { ...state, notifications: action.value };

    case "workspace_updated":
      return withActivity(
        {
          ...state,
          workspace: {
            name: action.value.name.trim(),
            description: action.value.description.trim(),
          },
        },
        action.at,
        [{ type: "project_updated", text: "updated the workspace details" }],
      );

    case "notifications_read":
      return { ...state, notificationsReadAt: action.at };

    default:
      return state;
  }
}
