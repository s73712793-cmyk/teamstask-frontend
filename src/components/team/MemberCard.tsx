import { Mail, Pencil, Trash2 } from "lucide-react";

import { MemberAvatar } from "@/components/shared/MemberAvatar";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { getMemberWorkload, type WorkloadLevel } from "@/features/workspace/selectors";
import type { Member } from "@/features/workspace/types";
import { useWorkspace } from "@/features/workspace/workspace-context";
import { cn } from "@/lib/utils";

const LEVEL_TONES: Record<WorkloadLevel, string> = {
  Light: "bg-success/12 text-success-foreground",
  Balanced: "bg-primary/10 text-primary",
  Heavy: "bg-warning/15 text-warning-foreground",
};

type Props = {
  member: Member;
  onEdit: (member: Member) => void;
  onRemove: (member: Member) => void;
};

export function MemberCard({ member, onEdit, onRemove }: Props) {
  const { state } = useWorkspace();
  const workload = getMemberWorkload(member.id, state.tasks);
  const isYou = member.id === state.currentUserId;

  return (
    <article className="flex flex-col rounded-lg border border-border bg-card p-5 shadow-card">
      <div className="flex items-start gap-2">
        <MemberAvatar member={member} size="lg" />
        <div className="min-w-0 flex-1">
          <h2 className="flex items-center gap-2 text-base font-semibold text-foreground">
            <span className="truncate">{member.name}</span>
            {isYou && (
              <span className="shrink-0 rounded-full bg-accent px-2 py-0.5 text-[11px] font-medium text-primary">
                You
              </span>
            )}
          </h2>
          <p className="truncate text-sm text-muted-foreground">{member.role}</p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="size-8 shrink-0 text-muted-foreground"
          aria-label={`Edit ${member.name}`}
          onClick={() => onEdit(member)}
        >
          <Pencil />
        </Button>
        {!isYou && (
          <Button
            variant="ghost"
            size="icon"
            className="size-8 shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
            aria-label={`Remove ${member.name}`}
            onClick={() => onRemove(member)}
          >
            <Trash2 />
          </Button>
        )}
      </div>

      <a
        href={`mailto:${member.email}`}
        className="mt-4 flex min-w-0 items-center gap-2 text-sm text-muted-foreground hover:text-primary"
      >
        <Mail className="size-4 shrink-0" />
        <span className="truncate">{member.email}</span>
      </a>

      <dl className="mt-4 grid grid-cols-3 gap-2 rounded-md bg-muted/70 p-3 text-center">
        {[
          ["Assigned", workload.assigned],
          ["Open", workload.open],
          ["Done", workload.completed],
        ].map(([label, value]) => (
          <div key={label}>
            <dd className="text-lg leading-tight font-semibold text-foreground">{value}</dd>
            <dt className="text-xs text-muted-foreground">{label}</dt>
          </div>
        ))}
      </dl>

      <div className="mt-4">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs text-muted-foreground">Workload</span>
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-xs font-medium",
              LEVEL_TONES[workload.level],
            )}
          >
            {workload.level}
          </span>
        </div>
        <Progress value={workload.percent} className="h-2" aria-label={`${member.name} workload`} />
      </div>
    </article>
  );
}
