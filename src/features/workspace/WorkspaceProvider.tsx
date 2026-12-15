import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";

import {
  apiAddTeamMember,
  apiCreateProject,
  apiCreateTask,
  apiDeleteTask,
  apiRemoveTeamMember,
  apiUpdateProject,
  apiUpdateTask,
  apiUpdateTeam,
  fetchWorkspaceFromBackend,
} from "./api";
import { workspaceReducer } from "./reducer";
import { createSeedState, EMPTY_STATE } from "./seed";
import { toDateKey } from "./selectors";
import { useAuth } from "../auth/AuthProvider";
import { WorkspaceContext, type WorkspaceActions } from "./workspace-context";

type Clock = { ready: boolean; today: string; now: string };

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { token, loadingSession } = useAuth();
  const [state, dispatch] = useReducer(workspaceReducer, EMPTY_STATE);
  const [clock, setClock] = useState<Clock>({ ready: false, today: "", now: "" });
  const sessionRef = useRef<{ teamId: number; defaultProjectId: number | null }>({
    teamId: 1,
    defaultProjectId: null,
  });

  const syncFromBackend = useCallback(async () => {
    const date = new Date();
    if (!token) {
      dispatch({ type: "hydrate", state: createSeedState(date) });
      setClock({ ready: true, today: toDateKey(date), now: date.toISOString() });
      return;
    }
    try {
      const session = await fetchWorkspaceFromBackend(date);
      sessionRef.current = {
        teamId: session.teamId,
        defaultProjectId: session.defaultProjectId,
      };
      dispatch({ type: "hydrate", state: session.state });
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Could not reach backend API";
      if (msg !== "NOT_AUTHENTICATED") {
        toast.error(`Backend sync failed: ${msg}`);
      }
      dispatch({ type: "hydrate", state: createSeedState(date) });
    } finally {
      setClock({ ready: true, today: toDateKey(date), now: date.toISOString() });
    }
  }, [token]);

  useEffect(() => {
    if (loadingSession) return;
    void syncFromBackend();
  }, [loadingSession, syncFromBackend]);

  const actions = useMemo<WorkspaceActions>(() => {
    const stamp = () => {
      const date = new Date();
      setClock({ ready: true, today: toDateKey(date), now: date.toISOString() });
      return date.toISOString();
    };
    const newId = () => crypto.randomUUID();

    const runAndSync = (fn: () => Promise<void>, successMessage?: string) => {
      void fn()
        .then(async () => {
          if (successMessage) toast.success(successMessage);
          await syncFromBackend();
        })
        .catch((error: unknown) => {
          const msg = error instanceof Error ? error.message : "Action failed";
          toast.error(msg);
          void syncFromBackend();
        });
    };

    return {
      addTask: (input) => {
        dispatch({ type: "task_added", id: newId(), input, at: stamp() });
        runAndSync(() => apiCreateTask(sessionRef.current.defaultProjectId, input));
      },
      updateTask: (id, input) => {
        dispatch({ type: "task_updated", id, input, at: stamp() });
        runAndSync(() => apiUpdateTask(id, input));
      },
      setTaskStatus: (id, status) => {
        dispatch({ type: "task_status_set", id, status, at: stamp() });
        runAndSync(() => apiUpdateTask(id, { status }));
      },
      deleteTask: (id) => {
        dispatch({ type: "task_deleted", id, at: stamp() });
        runAndSync(() => apiDeleteTask(id));
      },
      addProject: (input) => {
        dispatch({ type: "project_added", id: newId(), input, at: stamp() });
        runAndSync(() => apiCreateProject(sessionRef.current.teamId, input));
      },
      updateProject: (id, input) => {
        dispatch({ type: "project_updated", id, input, at: stamp() });
        runAndSync(() => apiUpdateProject(id, input));
      },
      deleteProject: (id) => {
        dispatch({ type: "project_deleted", id, at: stamp() });
        toast.info("Project deletion is not enabled on the backend yet.");
      },
      addMember: (input) => {
        dispatch({ type: "member_added", id: newId(), input, at: stamp() });
        runAndSync(() => apiAddTeamMember(sessionRef.current.teamId, input));
      },
      updateMember: (id, input) => {
        dispatch({ type: "member_updated", id, input });
      },
      removeMember: (id) => {
        dispatch({ type: "member_removed", id, at: stamp() });
        runAndSync(() => apiRemoveTeamMember(sessionRef.current.teamId, id));
      },
      updateProfile: (input) => dispatch({ type: "profile_updated", input }),
      updateNotifications: (value) => dispatch({ type: "notifications_updated", value }),
      updateWorkspace: (value) => {
        dispatch({ type: "workspace_updated", value, at: stamp() });
        runAndSync(() => apiUpdateTeam(sessionRef.current.teamId, value));
      },
      markNotificationsRead: () => dispatch({ type: "notifications_read", at: stamp() }),
      resetData: () => {
        void syncFromBackend();
      },
    };
  }, [syncFromBackend]);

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
