import { MemberAvatar } from "@/components/shared/MemberAvatar";
import { PriorityBadge } from "@/components/shared/badges";
import type { Task } from "@/features/workspace/types";
import { useWorkspace } from "@/features/workspace/workspace-context";
import { cn } from "@/lib/utils";

import { CompleteToggle, DueDate, TaskMenu, TaskStatusSelect, type TaskHandlers } from "./TaskParts";

const COLUMNS =
  "md:grid-cols-[auto_minmax(0,1.7fr)_minmax(0,1fr)_6.5rem_5rem_9rem_2rem]";

export function TaskList({ tasks, onEdit, onDelete }: TaskHandlers & { tasks: ReadonlyArray<Task> }) {
  const { state, today } = useWorkspace();
  const members = new Map(state.members.map((member) => [member.id, member]));
  const projects = new Map(state.projects.map((project) => [project.id, project.name]));

  return (
    <div>
      <div
        className={cn(
          "hidden items-center gap-x-4 border-b border-border px-5 py-2.5 text-xs font-medium text-muted-foreground md:grid",
          COLUMNS,
        )}
      >
        <span className="w-5" />
        <span>Task</span>
        <span>Assigned to</span>
        <span>Due</span>
        <span>Priority</span>
        <span>Status</span>
        <span />
      </div>
      <ul className="divide-y divide-border">
        {tasks.map((task) => {
          const assignee = task.assigneeId === null ? null : (members.get(task.assigneeId) ?? null);
          const project = task.projectId === null ? null : (projects.get(task.projectId) ?? null);
          return (
            <li
              key={task.id}
              className={cn(
                "grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 px-4 py-3.5 transition-colors hover:bg-muted/40 sm:px-5",
                COLUMNS,
              )}
            >
              <CompleteToggle task={task} />
              <div className="min-w-0">
                <p
                  className={cn(
                    "truncate text-sm font-medium text-foreground",
                    task.status === "completed" && "text-muted-foreground line-through",
                  )}
                >
                  {task.title}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {project ?? "No project"}
                  {task.description && ` · ${task.description}`}
                </p>
              </div>
              <div className="md:order-last">
                <TaskMenu task={task} onEdit={onEdit} onDelete={onDelete} />
              </div>
              <div className="col-span-3 flex flex-wrap items-center gap-x-4 gap-y-2 pl-9 md:contents">
                <span className="flex min-w-0 items-center gap-2">
                  <MemberAvatar member={assignee} size="sm" />
                  <span className="truncate text-sm text-foreground">{assignee?.name ?? "Unassigned"}</span>
                </span>
                <DueDate task={task} today={today} />
                <span>
                  <PriorityBadge priority={task.priority} />
                </span>
                <TaskStatusSelect task={task} className="w-36 md:w-full" />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
