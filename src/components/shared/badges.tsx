import {
  PRIORITY_LABELS,
  STATUS_LABELS,
  type TaskPriority,
  type TaskStatus,
} from "@/features/workspace/types";
import { cn } from "@/lib/utils";

const PILL = "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap";

export const STATUS_TONES: Record<TaskStatus, string> = {
  todo: "bg-muted text-muted-foreground",
  in_progress: "bg-primary/10 text-primary",
  completed: "bg-success/12 text-success-foreground",
};

export const STATUS_DOTS: Record<TaskStatus, string> = {
  todo: "bg-muted-foreground/60",
  in_progress: "bg-primary",
  completed: "bg-success",
};

const PRIORITY_TONES: Record<TaskPriority, string> = {
  low: "bg-muted text-muted-foreground",
  medium: "bg-warning/15 text-warning-foreground",
  high: "bg-destructive/10 text-destructive",
};

export function StatusBadge({ status }: { status: TaskStatus }) {
  return (
    <span className={cn(PILL, STATUS_TONES[status])}>
      <span className={cn("size-1.5 rounded-full", STATUS_DOTS[status])} />
      {STATUS_LABELS[status]}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: TaskPriority }) {
  return <span className={cn(PILL, PRIORITY_TONES[priority])}>{PRIORITY_LABELS[priority]}</span>;
}
