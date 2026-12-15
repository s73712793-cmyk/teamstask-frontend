import { CalendarDays, Check, MoreHorizontal, Pencil, Trash2 } from "lucide-react";

import { OptionSelect } from "@/components/shared/form";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatDueDate, isOverdue } from "@/features/workspace/selectors";
import { parseStatus, type Task } from "@/features/workspace/types";
import { useWorkspace } from "@/features/workspace/workspace-context";
import { cn } from "@/lib/utils";

import { STATUS_OPTIONS } from "./TaskFormDialog";

export type TaskHandlers = { onEdit: (task: Task) => void; onDelete: (task: Task) => void };

export function TaskMenu({ task, onEdit, onDelete }: TaskHandlers & { task: Task }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="size-8 shrink-0 text-muted-foreground"
          aria-label={`Actions for ${task.title}`}
        >
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => onEdit(task)}>
          <Pencil /> Edit
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() => onDelete(task)}
          className="text-destructive focus:text-destructive"
        >
          <Trash2 /> Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Changes a task's status in place, from a list row or a board card. */
export function TaskStatusSelect({ task, className }: { task: Task; className?: string }) {
  const { actions } = useWorkspace();
  return (
    <OptionSelect
      id={`task-status-${task.id}`}
      name={`task-status-${task.id}`}
      value={task.status}
      onChange={(value) => {
        const status = parseStatus(value);
        if (status) actions.setTaskStatus(task.id, status);
      }}
      options={STATUS_OPTIONS}
      ariaLabel={`Status of ${task.title}`}
      className={cn("h-8 text-xs", className)}
    />
  );
}

export function CompleteToggle({ task }: { task: Task }) {
  const { actions } = useWorkspace();
  const done = task.status === "completed";
  return (
    <button
      type="button"
      onClick={() => actions.setTaskStatus(task.id, done ? "todo" : "completed")}
      aria-label={done ? `Reopen ${task.title}` : `Complete ${task.title}`}
      aria-pressed={done}
      className={cn(
        "flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden",
        done
          ? "border-success bg-success text-primary-foreground"
          : "border-input bg-card text-transparent hover:border-success hover:text-success",
      )}
    >
      <Check className="size-3" strokeWidth={3} />
    </button>
  );
}

export function DueDate({ task, today }: { task: Task; today: string }) {
  if (task.dueDate === null) return <span className="text-xs text-muted-foreground">No due date</span>;
  const overdue = isOverdue(task, today);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-xs whitespace-nowrap",
        overdue ? "font-medium text-destructive" : "text-muted-foreground",
      )}
    >
      <CalendarDays className="size-3.5" />
      {formatDueDate(task.dueDate, today)}
      {overdue && <span className="sr-only">, overdue</span>}
    </span>
  );
}
