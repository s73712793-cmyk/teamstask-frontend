import { CalendarDays, MoreHorizontal, Pencil, Trash2 } from "lucide-react";

import { AvatarStack, MemberAvatar } from "@/components/shared/MemberAvatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Progress } from "@/components/ui/progress";
import { formatDate, getProjectProgress } from "@/features/workspace/selectors";
import type { Member, Project } from "@/features/workspace/types";
import { useWorkspace } from "@/features/workspace/workspace-context";
import { cn } from "@/lib/utils";

type Props = { project: Project; onEdit: (project: Project) => void; onDelete: (project: Project) => void };

export function ProjectCard({ project, onEdit, onDelete }: Props) {
  const { state, today } = useWorkspace();
  const progress = getProjectProgress(project.id, state.tasks);
  const owner = state.members.find((member) => member.id === project.ownerId) ?? null;
  const team = project.memberIds
    .map((id) => state.members.find((member) => member.id === id))
    .filter((member): member is Member => member !== undefined);
  const late = project.deadline < today && progress.percent < 100;

  return (
    <article className="flex flex-col rounded-lg border border-border bg-card p-5 shadow-card">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-base font-semibold text-foreground">{project.name}</h2>
          <p className="mt-1 line-clamp-2 min-h-10 text-sm text-muted-foreground">{project.description}</p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="size-8 shrink-0 text-muted-foreground"
              aria-label={`Actions for ${project.name}`}
            >
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => onEdit(project)}>
              <Pencil /> Edit
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() => onDelete(project)}
              className="text-destructive focus:text-destructive"
            >
              <Trash2 /> Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="mt-5">
        <div className="mb-2 flex items-baseline justify-between text-xs">
          <span className="text-muted-foreground">
            {progress.total === 0 ? "No tasks yet" : `${progress.completed} of ${progress.total} tasks done`}
          </span>
          <span className="text-sm font-semibold text-foreground">{progress.percent}%</span>
        </div>
        <Progress value={progress.percent} className="h-2" aria-label={`${project.name} completion`} />
      </div>

      <div className="mt-5 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-t border-border pt-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <MemberAvatar member={owner} />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-foreground">{owner?.name ?? "No owner"}</p>
            <p className="text-xs text-muted-foreground">Project owner</p>
          </div>
        </div>
        <AvatarStack members={team} />
      </div>
      <p
        className={cn(
          "mt-4 inline-flex items-center gap-1.5 text-xs",
          late ? "font-medium text-destructive" : "text-muted-foreground",
        )}
      >
        <CalendarDays className="size-3.5" />
        {late ? "Was due" : "Due"} {formatDate(project.deadline)}
      </p>
    </article>
  );
}
