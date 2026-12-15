import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, CheckCircle2, ClipboardList, FolderKanban, Plus, Timer } from "lucide-react";
import { useState } from "react";

import { StatCard } from "@/components/dashboard/StatCard";
import { WeeklyChart } from "@/components/dashboard/WeeklyChart";
import { ActivityItem } from "@/components/shared/ActivityItem";
import { EmptyState } from "@/components/shared/EmptyState";
import { AvatarStack, MemberAvatar } from "@/components/shared/MemberAvatar";
import { PriorityBadge } from "@/components/shared/badges";
import { PageHeader, Panel, PanelHeader } from "@/components/shared/page";
import { DueDate } from "@/components/tasks/TaskParts";
import { TaskFormDialog } from "@/components/tasks/TaskFormDialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  formatDate,
  getProjectProgress,
  getTaskStats,
  getUpcomingDeadlines,
  getWeeklyProgress,
} from "@/features/workspace/selectors";
import type { Member } from "@/features/workspace/types";
import { useWorkspace } from "@/features/workspace/workspace-context";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard — TeamSync" },
      { name: "description", content: "Your team's tasks, deadlines, projects and recent activity at a glance." },
      { property: "og:title", content: "Dashboard — TeamSync" },
      { property: "og:description", content: "Your team's tasks, deadlines, projects and recent activity at a glance." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

const VIEW_ALL = "text-xs font-medium text-primary hover:underline";

function Dashboard() {
  const { state, today, now, currentUser } = useWorkspace();
  const [adding, setAdding] = useState(false);
  const stats = getTaskStats(state.tasks, today);
  const week = getWeeklyProgress(state.tasks, today);
  const deadlines = getUpcomingDeadlines(state.tasks, today, 5);
  const rate = stats.total === 0 ? 0 : Math.round((stats.completed / stats.total) * 100);
  const firstName = currentUser?.name.split(" ")[0] ?? "there";
  const membersById = new Map(state.members.map((member) => [member.id, member]));
  const activeProjects = state.projects
    .map((project) => ({ project, progress: getProjectProgress(project.id, state.tasks) }))
    .filter((item) => item.progress.percent < 100)
    .slice(0, 4);

  return (
    <>
      <PageHeader
        title={`Welcome back, ${firstName}`}
        description={`Here's what's happening in ${state.workspace.name || "your workspace"} today.`}
        actions={
          <Button onClick={() => setAdding(true)}>
            <Plus /> Add task
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total tasks" value={stats.total} icon={ClipboardList} tone="primary" hint={`${stats.todo} still to start`} />
        <StatCard label="Completed" value={stats.completed} icon={CheckCircle2} tone="success" hint={`${rate}% of all tasks`} />
        <StatCard label="In progress" value={stats.inProgress} icon={Timer} tone="warning" hint="Being worked on now" />
        <StatCard
          label="Overdue"
          value={stats.overdue}
          icon={AlertTriangle}
          tone="danger"
          hint={stats.overdue === 0 ? "Nothing is late" : "Past their due date"}
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Panel className="lg:col-span-2">
          <PanelHeader title="Weekly progress" />
          <WeeklyChart days={week} today={today} />
        </Panel>

        <Panel>
          <PanelHeader
            title="Upcoming deadlines"
            action={
              <Link to="/tasks" className={VIEW_ALL}>
                View tasks
              </Link>
            }
          />
          {deadlines.length === 0 ? (
            <EmptyState icon={CheckCircle2} title="No deadlines ahead" description="Open tasks with a due date will show up here." />
          ) : (
            <ul className="divide-y divide-border">
              {deadlines.map((task) => (
                <li key={task.id} className="flex items-center gap-3 px-5 py-3">
                  <MemberAvatar member={task.assigneeId === null ? null : (membersById.get(task.assigneeId) ?? null)} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">{task.title}</p>
                    <DueDate task={task} today={today} />
                  </div>
                  <PriorityBadge priority={task.priority} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Panel className="lg:col-span-2">
          <PanelHeader
            title="Active projects"
            action={
              <Link to="/projects" className={VIEW_ALL}>
                View all
              </Link>
            }
          />
          {activeProjects.length === 0 ? (
            <EmptyState
              icon={FolderKanban}
              title="No active projects"
              description="Create a project to group related tasks and follow its progress."
              action={
                <Button asChild variant="outline">
                  <Link to="/projects">Go to projects</Link>
                </Button>
              }
            />
          ) : (
            <ul className="divide-y divide-border">
              {activeProjects.map(({ project, progress }) => (
                <li key={project.id} className="grid gap-3 px-5 py-4 sm:grid-cols-[minmax(0,1fr)_auto_11rem] sm:items-center sm:gap-5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">{project.name}</p>
                    <p className="text-xs text-muted-foreground">Due {formatDate(project.deadline)}</p>
                  </div>
                  <AvatarStack
                    members={project.memberIds
                      .map((id) => membersById.get(id))
                      .filter((member): member is Member => member !== undefined)}
                    max={3}
                  />
                  <div className="flex items-center gap-3">
                    <Progress value={progress.percent} className="h-2" aria-label={`${project.name} completion`} />
                    <span className="w-9 shrink-0 text-right text-sm font-semibold text-foreground">{progress.percent}%</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel>
          <PanelHeader
            title="Recent team activity"
            action={
              <Link to="/activity" className={VIEW_ALL}>
                View all
              </Link>
            }
          />
          {state.activities.length === 0 ? (
            <EmptyState icon={ClipboardList} title="No activity yet" description="Changes your team makes will appear here." />
          ) : (
            <div className="space-y-4 p-5">
              {state.activities.slice(0, 6).map((activity) => (
                <ActivityItem key={activity.id} activity={activity} now={now} />
              ))}
            </div>
          )}
        </Panel>
      </div>

      <TaskFormDialog open={adding} onOpenChange={setAdding} task={null} />
    </>
  );
}
