import { createContext, useContext } from "react";

import type {
  AccessRole,
  Member,
  MemberInput,
  NotificationPrefs,
  ProjectInput,
  TaskInput,
  TaskStatus,
  WorkspaceInfo,
  WorkspaceState,
} from "./types";

export type WorkspaceActions = {
  addTask: (input: TaskInput) => void;
  updateTask: (id: string, input: TaskInput) => void;
  setTaskStatus: (id: string, status: TaskStatus) => void;
  deleteTask: (id: string) => void;
  addProject: (input: ProjectInput) => void;
  updateProject: (id: string, input: ProjectInput) => void;
  deleteProject: (id: string) => void;
  addMember: (input: MemberInput) => void;
  updateMember: (id: string, input: MemberInput) => void;
  removeMember: (id: string) => void;
  setMemberAccess: (id: string, access: AccessRole) => void;
  addComment: (taskId: string, text: string) => void;
  sendMessage: (channelId: string, text: string) => void;
  createTeam: (name: string) => void;
  switchTeam: (id: string) => void;
  updateProfile: (input: MemberInput) => void;
  updateNotifications: (value: NotificationPrefs) => void;
  updateWorkspace: (value: WorkspaceInfo) => void;
  markNotificationsRead: () => void;
  resetData: () => void;
};

export type TeamSummary = { id: string; name: string; memberCount: number };

export type WorkspaceContextValue = {
  /** The active team's data. */
  state: WorkspaceState;
  teams: ReadonlyArray<TeamSummary>;
  activeTeamId: string;
  /** False until saved data has been read from the browser. */
  ready: boolean;
  /** Local calendar date, yyyy-MM-dd. */
  today: string;
  /** ISO timestamp of the last load or change, for relative times. */
  now: string;
  currentUser: Member | null;
  actions: WorkspaceActions;
};

export const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function useWorkspace(): WorkspaceContextValue {
  const value = useContext(WorkspaceContext);
  if (value === null) throw new Error("useWorkspace must be used inside WorkspaceProvider");
  return value;
}
