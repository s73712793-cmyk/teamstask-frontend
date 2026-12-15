import { useEffect, useMemo, useReducer, useState, type ReactNode } from "react";

import { createSeedState } from "./seed";
import { toDateKey } from "./selectors";
import { loadStore, saveStore } from "./storage";
import { EMPTY_STORE, getActiveState, storeReducer } from "./teams";
import { WorkspaceContext, type WorkspaceActions } from "./workspace-context";

type Clock = { ready: boolean; today: string; now: string };

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [store, dispatch] = useReducer(storeReducer, EMPTY_STORE);
  const [clock, setClock] = useState<Clock>({ ready: false, today: "", now: "" });

  // Saved data is read after mount: the server has no access to the browser's storage.
  useEffect(() => {
    const date = new Date();
    dispatch({
      type: "store_loaded",
      store: loadStore() ?? {
        version: 2,
        activeTeamId: "team-1",
        teams: [{ id: "team-1", state: createSeedState(date) }],
      },
    });
    setClock({ ready: true, today: toDateKey(date), now: date.toISOString() });
  }, []);

  useEffect(() => {
    if (clock.ready) saveStore(store);
  }, [store, clock.ready]);

  const actions = useMemo<WorkspaceActions>(() => {
    const stamp = () => {
      const date = new Date();
      setClock({ ready: true, today: toDateKey(date), now: date.toISOString() });
      return date.toISOString();
    };
    const newId = () => crypto.randomUUID();
    return {
      addTask: (input) => dispatch({ type: "task_added", id: newId(), input, at: stamp() }),
      updateTask: (id, input) => dispatch({ type: "task_updated", id, input, at: stamp() }),
      setTaskStatus: (id, status) => dispatch({ type: "task_status_set", id, status, at: stamp() }),
      deleteTask: (id) => dispatch({ type: "task_deleted", id, at: stamp() }),
      addProject: (input) => dispatch({ type: "project_added", id: newId(), input, at: stamp() }),
      updateProject: (id, input) => dispatch({ type: "project_updated", id, input, at: stamp() }),
      deleteProject: (id) => dispatch({ type: "project_deleted", id, at: stamp() }),
      addMember: (input) => dispatch({ type: "member_added", id: newId(), input, at: stamp() }),
      updateMember: (id, input) => dispatch({ type: "member_updated", id, input }),
      removeMember: (id) => dispatch({ type: "member_removed", id, at: stamp() }),
      setMemberAccess: (id, access) =>
        dispatch({ type: "member_access_set", id, access, at: stamp() }),
      addComment: (taskId, text) =>
        dispatch({ type: "comment_added", id: newId(), taskId, text, at: stamp() }),
      sendMessage: (channelId, text) =>
        dispatch({ type: "message_sent", id: newId(), channelId, text, at: stamp() }),
      createTeam: (name) => dispatch({ type: "team_created", id: newId(), name, at: stamp() }),
      switchTeam: (id) => {
        stamp();
        dispatch({ type: "team_switched", id });
      },
      updateProfile: (input) => dispatch({ type: "profile_updated", input }),
      updateNotifications: (value) => dispatch({ type: "notifications_updated", value }),
      updateWorkspace: (value) => dispatch({ type: "workspace_updated", value, at: stamp() }),
      markNotificationsRead: () => dispatch({ type: "notifications_read", at: stamp() }),
      resetData: () => {
        stamp();
        dispatch({ type: "hydrate", state: createSeedState(new Date()) });
      },
    };
  }, []);

  const value = useMemo(() => {
    const state = getActiveState(store);
    return {
      state,
      teams: store.teams.map((team) => ({
        id: team.id,
        name: team.state.workspace.name || "Untitled team",
        memberCount: team.state.members.length,
      })),
      activeTeamId: store.activeTeamId,
      ready: clock.ready,
      today: clock.today,
      now: clock.now,
      currentUser: state.members.find((member) => member.id === state.currentUserId) ?? null,
      actions,
    };
  }, [store, clock, actions]);

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}
