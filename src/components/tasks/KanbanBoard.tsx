import { Plus } from "lucide-react";
import { useState, type DragEvent } from "react";

import { MemberAvatar } from "@/components/shared/MemberAvatar";
import { PriorityBadge, STATUS_DOTS } from "@/components/shared/badges";
import { Button } from "@/components/ui/button";
import {
  STATUS_LABELS,
  TASK_STATUSES,
  type Task,
  type TaskStatus,
} from "@/features/workspace/types";
import { useWorkspace } from "@/features/workspace/workspace-context";
import { cn } from "@/lib/utils";

import { DueDate, TaskMenu, TaskStatusSelect, type TaskHandlers } from "./TaskParts";

type Props = TaskHandlers & {
  tasks: ReadonlyArray<Task>;
  onAdd: (status: TaskStatus) => void;
};

/** Three columns; cards move by dragging or with the status menu on each card. */
export function KanbanBoard({ tasks, onAdd, onEdit, onDelete }: Props) {
  const { actions } = useWorkspace();
  const [dragging, setDragging] = useState<string | null>(null);
  const [over, setOver] = useState<TaskStatus | null>(null);

  const drop = (status: TaskStatus) => (event: DragEvent) => {
    event.preventDefault();
    const id = event.dataTransfer.getData("text/plain") || dragging;
    if (id) actions.setTaskStatus(id, status);
    setDragging(null);
    setOver(null);
  };

  return (
    <div className="grid gap-4 md:grid-cols-3">
      {TASK_STATUSES.map((status) => {
        const items = tasks.filter((task) => task.status === status);
        return (
          <section key={status} aria-label={`${STATUS_LABELS[status]} column`}>
            <div
              data-testid={`column-${status}`}
              onDragOver={(event) => {
                event.preventDefault();
                setOver(status);
              }}
              onDragLeave={() => setOver((current) => (current === status ? null : current))}
              onDrop={drop(status)}
              className={cn(
                "flex h-full min-h-40 flex-col rounded-lg border border-transparent bg-muted/70 p-3 transition-colors",
                over === status && dragging !== null && "border-primary/40 bg-accent",
              )}
            >
              <header className="mb-3 flex items-center gap-2 px-1">
                <span className={cn("size-2 rounded-full", STATUS_DOTS[status])} />
                <h2 className="text-sm font-semibold text-foreground">{STATUS_LABELS[status]}</h2>
                <span className="rounded-full bg-card px-2 py-0.5 text-xs font-medium text-muted-foreground">
                  {items.length}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="ml-auto size-7 text-muted-foreground"
                  aria-label={`Add task to ${STATUS_LABELS[status]}`}
                  onClick={() => onAdd(status)}
                >
                  <Plus />
                </Button>
              </header>
              <div className="flex flex-1 flex-col gap-3">
                {items.length === 0 && (
                  <p className="rounded-md border border-dashed border-input px-3 py-8 text-center text-xs text-muted-foreground">
                    Nothing here. Drag a task in or add one.
                  </p>
                )}
                {items.map((task) => (
                  <KanbanCard
                    key={task.id}
                    task={task}
                    dragging={dragging === task.id}
                    onDragStart={() => setDragging(task.id)}
                    onDragEnd={() => {
                      setDragging(null);
                      setOver(null);
                    }}
                    onEdit={onEdit}
                    onDelete={onDelete}
                  />
                ))}
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}

type CardProps = TaskHandlers & {
  task: Task;
  dragging: boolean;
  onDragStart: () => void;
  onDragEnd: () => void;
};

function KanbanCard({ task, dragging, onDragStart, onDragEnd, onEdit, onDelete }: CardProps) {
  const { state, today } = useWorkspace();
  const assignee = state.members.find((member) => member.id === task.assigneeId) ?? null;
  const project = state.projects.find((item) => item.id === task.projectId)?.name ?? "No project";

  return (
    <article>
      <div
        draggable
        onDragStart={(event) => {
          event.dataTransfer.setData("text/plain", task.id);
          event.dataTransfer.effectAllowed = "move";
          onDragStart();
        }}
        onDragEnd={onDragEnd}
        className={cn(
          "cursor-grab rounded-lg border border-border bg-card p-3.5 shadow-card active:cursor-grabbing",
          dragging && "opacity-50",
        )}
      >
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted-foreground">{project}</p>
            <h3 className="mt-0.5 text-sm leading-snug font-medium text-foreground">
              {task.title}
            </h3>
          </div>
          <TaskMenu task={task} onEdit={onEdit} onDelete={onDelete} />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
          <PriorityBadge priority={task.priority} />
          <DueDate task={task} today={today} />
          <MemberAvatar member={assignee} size="sm" className="ml-auto" />
        </div>
        <TaskStatusSelect task={task} className="mt-3 w-full" />
      </div>
    </article>
  );
}
