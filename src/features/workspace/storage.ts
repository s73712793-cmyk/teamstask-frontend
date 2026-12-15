import { workspaceStateSchema, type WorkspaceState } from "./types";

/**
 * The only place that knows where workspace data lives. Today that is the browser's
 * localStorage; a REST API can replace these two functions without touching the UI.
 */
const STORAGE_KEY = "teamsync.workspace.v1";

export function loadWorkspace(): WorkspaceState | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) return null;
    const parsed = workspaceStateSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** Returns false when the browser refused the write (storage full or blocked). */
export function saveWorkspace(state: WorkspaceState): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
