import { createFileRoute } from "@tanstack/react-router";
import { format, parseISO, subDays } from "date-fns";
import { History } from "lucide-react";
import { z } from "zod";

import { ActivityItem } from "@/components/shared/ActivityItem";
import { EmptyState } from "@/components/shared/EmptyState";
import { PageHeader, Panel } from "@/components/shared/page";
import { toDateKey } from "@/features/workspace/selectors";
import type { Activity } from "@/features/workspace/types";
import { useWorkspace } from "@/features/workspace/workspace-context";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/activity")({
  validateSearch: z.object({ show: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "Activity — TeamSync" },
      { name: "description", content: "A timeline of tasks created, assigned and completed, project updates and new teammates." },
      { property: "og:title", content: "Activity — TeamSync" },
      { property: "og:description", content: "A timeline of tasks created, assigned and completed, project updates and new teammates." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ActivityPage,
});

const FILTERS = [
  { value: "all", label: "All", prefix: "" },
  { value: "tasks", label: "Tasks", prefix: "task_" },
  { value: "projects", label: "Projects", prefix: "project_" },
  { value: "team", label: "Team", prefix: "member_" },
];

function dayLabel(date: string, today: string): string {
  if (date === today) return "Today";
  if (date === toDateKey(subDays(parseISO(today), 1))) return "Yesterday";
  return format(parseISO(date), "EEEE, MMM d");
}

function ActivityPage() {
  const { state, today, now } = useWorkspace();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const active = FILTERS.find((filter) => filter.value === search.show) ?? FILTERS[0];
  const prefix = active?.prefix ?? "";
  const items = state.activities.filter((activity) => activity.type.startsWith(prefix));

  // Newest first, grouped under the day they happened.
  const groups: { date: string; items: Activity[] }[] = [];
  for (const activity of items) {
    const date = toDateKey(parseISO(activity.createdAt));
    const last = groups.at(-1);
    if (last && last.date === date) last.items.push(activity);
    else groups.push({ date, items: [activity] });
  }

  return (
    <>
      <PageHeader title="Activity" description="Everything that has changed in the workspace, newest first." />

      <div role="group" aria-label="Filter activity" className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map((filter) => (
          <button
            key={filter.value}
            type="button"
            aria-pressed={active?.value === filter.value}
            onClick={() =>
              void navigate({
                to: ".",
                search: { show: filter.value === "all" ? undefined : filter.value },
                replace: true,
              })
            }
            className={cn(
              "cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden",
              active?.value === filter.value
                ? "border-primary bg-primary text-primary-foreground"
                : "border-input bg-card text-muted-foreground hover:text-foreground",
            )}
          >
            {filter.label}
          </button>
        ))}
      </div>

      <Panel>
        {groups.length === 0 ? (
          <EmptyState
            icon={History}
            title="Nothing here yet"
            description="Create, assign or complete a task and it will show up in this timeline."
          />
        ) : (
          <div className="divide-y divide-border">
            {groups.map((group) => (
              <section key={group.date} className="px-5 py-5">
                <h2 className="mb-4 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  {dayLabel(group.date, today)}
                </h2>
                <ol className="relative space-y-5 before:absolute before:top-2 before:bottom-2 before:left-4 before:w-px before:bg-border">
                  {group.items.map((activity) => (
                    <li key={activity.id} className="relative">
                      <ActivityItem activity={activity} now={now} />
                    </li>
                  ))}
                </ol>
              </section>
            ))}
          </div>
        )}
      </Panel>
    </>
  );
}
