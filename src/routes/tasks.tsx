import { createFileRoute } from "@tanstack/react-router";
import { ClipboardList, LayoutList, Plus, Search, SearchX, SquareKanban, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { EmptyState } from "@/components/shared/EmptyState";
import { OptionSelect } from "@/components/shared/form";
import { PageHeader, Panel } from "@/components/shared/page";
import { KanbanBoard } from "@/components/tasks/KanbanBoard";
import { PRIORITY_OPTIONS, STATUS_OPTIONS, TaskFormDialog } from "@/components/tasks/TaskFormDialog";
import { TaskList } from "@/components/tasks/TaskList";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { filterTasks } from "@/features/workspace/selectors";
import { parsePriority, parseStatus, type Task, type TaskStatus } from "@/features/workspace/types";
import { useWorkspace } from "@/features/workspace/workspace-context";
import { cn } from "@/lib/utils";

const searchSchema = z.object({
  q: z.string().optional(),
  status: z.string().optional(),
  priority: z.string().optional(),
  view: z.string().optional(),
});

export const Route = createFileRoute("/tasks")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "My Tasks — TeamSync" },
      { name: "description", content: "Add, assign, prioritise and track tasks in a list or on a Kanban board." },
      { property: "og:title", content: "My Tasks — TeamSync" },
      { property: "og:description", content: "Add, assign, prioritise and track tasks in a list or on a Kanban board." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TasksPage,
});

const ALL = "all";
const STATUS_FILTER = [{ value: ALL, label: "All statuses" }, ...STATUS_OPTIONS];
const PRIORITY_FILTER = [{ value: ALL, label: "All priorities" }, ...PRIORITY_OPTIONS];
const VIEWS = [
  { value: "list", label: "List", icon: LayoutList },
  { value: "board", label: "Board", icon: SquareKanban },
] as const;

type FormState = { task: Task | null; status: TaskStatus } | null;

function TasksPage() {
  const { state, actions } = useWorkspace();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const [form, setForm] = useState<FormState>(null);
  const [deleting, setDeleting] = useState<Task | null>(null);

  const query = search.q ?? "";
  const status = parseStatus(search.status ?? "");
  const priority = parsePriority(search.priority ?? "");
  const view = search.view === "board" ? "board" : "list";
  const filtered = filterTasks(state.tasks, { query, status, priority }, state.members);
  const isFiltered = query !== "" || status !== null || priority !== null;

  const setSearch = (changes: z.infer<typeof searchSchema>) =>
    void navigate({ to: ".", search: (prev) => ({ ...prev, ...changes }), replace: true });
  const clearFilters = () => setSearch({ q: undefined, status: undefined, priority: undefined });

  const handlers = {
    onEdit: (task: Task) => setForm({ task, status: task.status }),
    onDelete: setDeleting,
  };

  return (
    <>
      <PageHeader
        title="My Tasks"
        description="Everything on the team's plate, in a list or on the board."
        actions={
          <Button onClick={() => setForm({ task: null, status: "todo" })}>
            <Plus /> Add task
          </Button>
        }
      />

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="task-search"
            name="q"
            type="search"
            value={query}
            onChange={(event) => setSearch({ q: event.target.value === "" ? undefined : event.target.value })}
            placeholder="Search by title, description or assignee"
            aria-label="Search tasks"
            className="bg-card pl-9"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <OptionSelect
            id="task-filter-status"
            name="status"
            value={status ?? ALL}
            onChange={(value) => setSearch({ status: value === ALL ? undefined : value })}
            options={STATUS_FILTER}
            ariaLabel="Filter by status"
            className="w-40"
          />
          <OptionSelect
            id="task-filter-priority"
            name="priority"
            value={priority ?? ALL}
            onChange={(value) => setSearch({ priority: value === ALL ? undefined : value })}
            options={PRIORITY_FILTER}
            ariaLabel="Filter by priority"
            className="w-40"
          />
          {isFiltered && (
            <Button variant="ghost" size="sm" onClick={clearFilters} className="text-muted-foreground">
              <X /> Clear
            </Button>
          )}
          <div role="group" aria-label="View" className="ml-auto flex rounded-md border border-input bg-card p-0.5 lg:ml-2">
            {VIEWS.map((item) => (
              <button
                key={item.value}
                type="button"
                aria-pressed={view === item.value}
                onClick={() => setSearch({ view: item.value === "list" ? undefined : item.value })}
                className={cn(
                  "flex cursor-pointer items-center gap-1.5 rounded-sm px-3 py-1.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden",
                  view === item.value ? "bg-accent text-primary" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <item.icon className="size-4" /> {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <p className="mb-3 text-xs text-muted-foreground" aria-live="polite">
        Showing {filtered.length} of {state.tasks.length} tasks
      </p>

      {state.tasks.length === 0 ? (
        <Panel>
          <EmptyState
            icon={ClipboardList}
            title="No tasks yet"
            description="Add your first task to start planning the team's work."
            action={
              <Button onClick={() => setForm({ task: null, status: "todo" })}>
                <Plus /> Add task
              </Button>
            }
          />
        </Panel>
      ) : filtered.length === 0 ? (
        <Panel>
          <EmptyState
            icon={SearchX}
            title="No tasks match"
            description="Try a different search, or clear the filters to see every task."
            action={
              <Button variant="outline" onClick={clearFilters}>
                Clear filters
              </Button>
            }
          />
        </Panel>
      ) : view === "board" ? (
        <KanbanBoard tasks={filtered} onAdd={(next) => setForm({ task: null, status: next })} {...handlers} />
      ) : (
        <Panel className="overflow-hidden">
          <TaskList tasks={filtered} {...handlers} />
        </Panel>
      )}

      <TaskFormDialog
        open={form !== null}
        onOpenChange={(open) => {
          if (!open) setForm(null);
        }}
        task={form?.task ?? null}
        defaultStatus={form?.status ?? "todo"}
      />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        title="Delete this task?"
        description={`“${deleting?.title ?? ""}” will be removed for good. This can't be undone.`}
        confirmLabel="Delete task"
        onConfirm={() => {
          if (deleting) {
            actions.deleteTask(deleting.id);
            toast.success("Task deleted");
          }
          setDeleting(null);
        }}
      />
    </>
  );
}
