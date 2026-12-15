import { formatDistance, parseISO } from "date-fns";
import {
  CheckCircle2,
  FolderKanban,
  FolderPlus,
  Pencil,
  PlusCircle,
  Trash2,
  UserMinus,
  UserPlus,
  UserRoundCheck,
  type LucideIcon,
} from "lucide-react";

import type { Activity, ActivityType } from "@/features/workspace/types";
import { cn } from "@/lib/utils";

export const ACTIVITY_ICONS: Record<ActivityType, { icon: LucideIcon; tone: string }> = {
  task_created: { icon: PlusCircle, tone: "bg-primary/10 text-primary" },
  task_assigned: { icon: UserRoundCheck, tone: "bg-chart-3/12 text-chart-3" },
  task_completed: { icon: CheckCircle2, tone: "bg-success/12 text-success-foreground" },
  task_updated: { icon: Pencil, tone: "bg-muted text-muted-foreground" },
  task_deleted: { icon: Trash2, tone: "bg-destructive/10 text-destructive" },
  project_created: { icon: FolderPlus, tone: "bg-primary/10 text-primary" },
  project_updated: { icon: FolderKanban, tone: "bg-warning/15 text-warning-foreground" },
  project_deleted: { icon: Trash2, tone: "bg-destructive/10 text-destructive" },
  member_added: { icon: UserPlus, tone: "bg-chart-1/12 text-chart-1" },
  member_removed: { icon: UserMinus, tone: "bg-destructive/10 text-destructive" },
  member_role_changed: { icon: UserRoundCheck, tone: "bg-primary/10 text-primary" },
  task_commented: { icon: Pencil, tone: "bg-muted text-muted-foreground" },
};

export function timeAgo(iso: string, now: string): string {
  return formatDistance(parseISO(iso), parseISO(now), { addSuffix: true });
}

type Props = { activity: Activity; now: string; unread?: boolean };

export function ActivityItem({ activity, now, unread = false }: Props) {
  const { icon: Icon, tone } = ACTIVITY_ICONS[activity.type];
  return (
    <div className="flex items-start gap-3">
      <span className={cn("mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full", tone)}>
        <Icon className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm leading-snug text-foreground">
          <span className="font-medium">{activity.actorName}</span>{" "}
          <span className="text-muted-foreground">{activity.text}</span>
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">{timeAgo(activity.createdAt, now)}</p>
      </div>
      {unread && <span className="mt-2 size-2 shrink-0 rounded-full bg-primary" aria-label="Unread" />}
    </div>
  );
}
