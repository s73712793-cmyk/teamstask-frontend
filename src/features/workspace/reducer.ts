import { canChangeMember, canManageTeam } from "./permissions";
import { isChannel } from "./selectors";
import type {
  AccessRole,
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
import { ACCESS_LABELS, STATUS_LABELS } from "./types";

const MAX_ACTIVITIES = 200;
const MAX_MESSAGES = 1000;
const MAX_TEXT = 2000;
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
  | { type: "member_access_set"; id: string; access: AccessRole; at: string }
  | { type: "comment_added"; id: string; taskId: string; text: string; at: string }
  | { type: "message_sent"; id: string; channelId: string; text: string; at: string }
  | { type: "profile_updated"; input: MemberInput }
  | { type: "notifications_updated"; value: NotificationPrefs }
  | { type: "workspace_updated"; value: WorkspaceInfo; at: string }
  | { type: "notifications_read"; at: string };

type Entry = { type: ActivityType; text: string; taskId?: string };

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
    taskId: entry.taskId ?? null,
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
  return withActivity(
    next,
    at,
    entries.map((entry) => ({ ...entry, taskId: id })),
  );
}

function currentMember(state: WorkspaceState) {
  return state.members.find((member) => member.id === state.currentUserId) ?? null;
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
      return withActivity(
        { ...state, tasks: [task, ...state.tasks] },
        action.at,
        entries.map((entry) => ({ ...entry, taskId: task.id })),
      );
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
        {
          ...state,
          tasks: state.tasks.filter((item) => item.id !== action.id),
          comments: state.comments.filter((comment) => comment.taskId !== action.id),
        },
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
          // The project's chat channel goes with it.
          messages: state.messages.filter(
            (message) => message.channelId !== `project:${action.id}`,
          ),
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
      if (!canManageTeam(currentMember(state))) return state;
      const member = {
        id: action.id,
        name: action.input.name.trim(),
        role: action.input.role.trim(),
        email: action.input.email.trim().toLowerCase(),
        avatarColor: state.members.length % AVATAR_COLORS,
        // Owners are not invited; a team has the one who created it.
        access: action.input.access === "admin" ? ("admin" as const) : ("member" as const),
        presence: "invited" as const,
      };
      return withActivity({ ...state, members: [...state.members, member] }, action.at, [
        {
          type: "member_added",
          text: `invited ${member.name} to the team as ${ACCESS_LABELS[member.access]}`,
        },
      ]);
    }

    case "member_removed": {
      const member = state.members.find((item) => item.id === action.id);
      if (!member || !canChangeMember(currentMember(state), member)) return state;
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

    case "member_access_set": {
      const member = state.members.find((item) => item.id === action.id);
      if (!member || action.access === "owner" || member.access === action.access) return state;
      if (!canChangeMember(currentMember(state), member)) return state;
      return withActivity(
        {
          ...state,
          members: state.members.map((item) =>
            item.id === action.id ? { ...item, access: action.access } : item,
          ),
        },
        action.at,
        [
          {
            type: "member_role_changed",
            text: `changed ${member.name}'s role to ${ACCESS_LABELS[action.access]}`,
          },
        ],
      );
    }

    case "comment_added": {
      const task = state.tasks.find((item) => item.id === action.taskId);
      const text = action.text.trim().slice(0, MAX_TEXT);
      if (!task || text === "") return state;
      const author = currentMember(state);
      const comment = {
        id: action.id,
        taskId: task.id,
        authorId: author?.id ?? null,
        authorName: author?.name ?? "Someone",
        text,
        createdAt: action.at,
      };
      return withActivity({ ...state, comments: [...state.comments, comment] }, action.at, [
        { type: "task_commented", text: `commented on “${task.title}”`, taskId: task.id },
      ]);
    }

    case "message_sent": {
      const text = action.text.trim().slice(0, MAX_TEXT);
      if (text === "" || !isChannel(action.channelId, state.projects)) return state;
      const author = currentMember(state);
      const message = {
        id: action.id,
        channelId: action.channelId,
        authorId: author?.id ?? null,
        authorName: author?.name ?? "Someone",
        text,
        createdAt: action.at,
      };
      // Oldest first; the oldest drop off once the history is full.
      return { ...state, messages: [...state.messages, message].slice(-MAX_MESSAGES) };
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
