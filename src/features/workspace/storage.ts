import { teamStoreSchema, type TeamStore } from "./teams";
import { workspaceStateSchema, type WorkspaceState } from "./types";

/**
 * The only place that knows where workspace data lives. Today that is the browser's
 * localStorage; a REST API can replace these two functions without touching the UI.
 */
const STORAGE_KEY = "teamsync.teams.v2";
/** Saved before teams existed: one workspace, now loaded as the first team. */
const LEGACY_KEY = "teamsync.workspace.v1";

/** Data saved before roles existed has no owner: the person using it becomes one. */
function withOwner(state: WorkspaceState): WorkspaceState {
  if (state.members.some((member) => member.access === "owner")) return state;
  return {
    ...state,
    members: state.members.map((member) =>
      member.id === state.currentUserId ? { ...member, access: "owner" as const } : member,
    ),
  };
}

export function loadStore(): TeamStore | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw !== null) {
      const parsed = teamStoreSchema.safeParse(JSON.parse(raw));
      if (parsed.success && parsed.data.teams.length > 0) {
        const teams = parsed.data.teams.map((team) => ({ ...team, state: withOwner(team.state) }));
        const activeTeamId = teams.some((team) => team.id === parsed.data.activeTeamId)
          ? parsed.data.activeTeamId
          : (teams[0]?.id ?? "");
        return { version: 2, activeTeamId, teams };
      }
    }
    const legacy = window.localStorage.getItem(LEGACY_KEY);
    if (legacy === null) return null;
    const parsed = workspaceStateSchema.safeParse(JSON.parse(legacy));
    if (!parsed.success) return null;
    return {
      version: 2,
      activeTeamId: "team-1",
      teams: [{ id: "team-1", state: withOwner(parsed.data) }],
    };
  } catch {
    return null;
  }
}

/** Returns false when the browser refused the write (storage full or blocked). */
export function saveStore(store: TeamStore): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    return true;
  } catch {
    return false;
  }
}
