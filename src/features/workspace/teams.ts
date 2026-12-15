import { z } from "zod";

import { workspaceReducer, type WorkspaceAction } from "./reducer";
import { EMPTY_STATE } from "./seed";
import { workspaceStateSchema, type WorkspaceState } from "./types";

/** Every team is a workspace of its own: its people, tasks, projects, activity and chat. */
export const teamStoreSchema = z.object({
  version: z.literal(2),
  activeTeamId: z.string(),
  teams: z.array(z.object({ id: z.string(), state: workspaceStateSchema })),
});
export type TeamStore = z.infer<typeof teamStoreSchema>;

export const EMPTY_STORE: TeamStore = { version: 2, activeTeamId: "", teams: [] };

export type StoreAction =
  | WorkspaceAction
  | { type: "store_loaded"; store: TeamStore }
  | { type: "team_created"; id: string; name: string; at: string }
  | { type: "team_switched"; id: string };

export function getActiveState(store: TeamStore): WorkspaceState {
  return store.teams.find((team) => team.id === store.activeTeamId)?.state ?? EMPTY_STATE;
}

export function isValidTeamName(name: string): boolean {
  const length = name.trim().length;
  return length >= 2 && length <= 60;
}

export function storeReducer(store: TeamStore, action: StoreAction): TeamStore {
  switch (action.type) {
    case "store_loaded":
      return action.store;

    case "team_switched":
      return store.teams.some((team) => team.id === action.id)
        ? { ...store, activeTeamId: action.id }
        : store;

    case "team_created": {
      const current = getActiveState(store);
      const creator = current.members.find((member) => member.id === current.currentUserId);
      if (!creator || !isValidTeamName(action.name)) return store;
      const name = action.name.trim();
      // Whoever creates a team owns it, whatever their role is elsewhere.
      const state: WorkspaceState = {
        ...EMPTY_STATE,
        currentUserId: creator.id,
        members: [{ ...creator, access: "owner", presence: "active", avatarColor: 0 }],
        notifications: current.notifications,
        workspace: { name, description: "" },
        notificationsReadAt: action.at,
        activitySeq: 1,
        activities: [
          {
            id: "activity-1",
            type: "member_added",
            actorId: creator.id,
            actorName: creator.name,
            text: `created the team “${name}”`,
            createdAt: action.at,
            taskId: null,
          },
        ],
      };
      return {
        ...store,
        activeTeamId: action.id,
        teams: [...store.teams, { id: action.id, state }],
      };
    }

    case "profile_updated":
      // The signed-in person is the same in every team they belong to.
      return {
        ...store,
        teams: store.teams.map((team) => ({
          ...team,
          state: workspaceReducer(team.state, action),
        })),
      };

    default:
      return {
        ...store,
        teams: store.teams.map((team) =>
          team.id === store.activeTeamId
            ? { ...team, state: workspaceReducer(team.state, action) }
            : team,
        ),
      };
  }
}
