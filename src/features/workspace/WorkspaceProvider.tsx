import { useEffect, useMemo, useReducer, useState, type ReactNode } from "react";

import { workspaceReducer } from "./reducer";
import { createSeedState, EMPTY_STATE } from "./seed";
import { toDateKey } from "./selectors";
import { loadWorkspace, saveWorkspace } from "./storage";
import { WorkspaceContext, type WorkspaceActions } from "./workspace-context";

type Clock = { ready: boolean; today: string; now: string };

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(workspaceReducer, EMPTY_STATE);
  const [clock, setClock] = useState<Clock>({ ready: false, today: "", now: "" });

  // Saved data is read after mount: the server has no access to the browser's storage.
  useEffect(() => {
    const date = new Date();
    dispatch({ type: "hydrate", state: loadWorkspace() ?? createSeedState(date) });
    setClock({ ready: true, today: toDateKey(date), now: date.toISOString() });
  }, []);

  useEffect(() => {
    if (clock.ready) saveWorkspace(state);
  }, [state, clock.ready]);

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

  const value = useMemo(
    () => ({
      state,
      ready: clock.ready,
      today: clock.today,
      now: clock.now,
      currentUser: state.members.find((member) => member.id === state.currentUserId) ?? null,
      actions,
    }),
    [state, clock, actions],
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}
