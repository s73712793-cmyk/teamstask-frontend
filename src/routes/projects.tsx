import { createFileRoute } from "@tanstack/react-router";
import { FolderKanban, Plus, Search, SearchX } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { ProjectCard } from "@/components/projects/ProjectCard";
import { ProjectFormDialog } from "@/components/projects/ProjectFormDialog";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { EmptyState } from "@/components/shared/EmptyState";
import { PageHeader, Panel } from "@/components/shared/page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Project } from "@/features/workspace/types";
import { useWorkspace } from "@/features/workspace/workspace-context";

export const Route = createFileRoute("/projects")({
  validateSearch: z.object({ q: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "Projects — TeamSync" },
      { name: "description", content: "Create projects, set owners and deadlines, and follow completion as tasks get done." },
      { property: "og:title", content: "Projects — TeamSync" },
      { property: "og:description", content: "Create projects, set owners and deadlines, and follow completion as tasks get done." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProjectsPage,
});

type FormState = { project: Project | null } | null;

function ProjectsPage() {
  const { state, actions } = useWorkspace();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const [form, setForm] = useState<FormState>(null);
  const [deleting, setDeleting] = useState<Project | null>(null);

  const query = search.q ?? "";
  const text = query.trim().toLowerCase();
  const filtered = state.projects.filter(
    (project) =>
      text === "" || project.name.toLowerCase().includes(text) || project.description.toLowerCase().includes(text),
  );
  const setQuery = (value: string) =>
    void navigate({ to: ".", search: { q: value === "" ? undefined : value }, replace: true });
  const newButton = (
    <Button onClick={() => setForm({ project: null })}>
      <Plus /> New project
    </Button>
  );

  return (
    <>
      <PageHeader
        title="Projects"
        description="Group related tasks, give them an owner and watch progress build."
        actions={newButton}
      />

      <div className="relative mb-4 max-w-md">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          id="project-search"
          name="q"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search projects"
          aria-label="Search projects"
          className="bg-card pl-9"
        />
      </div>

      {state.projects.length === 0 ? (
        <Panel>
          <EmptyState
            icon={FolderKanban}
            title="No projects yet"
            description="Create a project to group tasks around a shared goal."
            action={newButton}
          />
        </Panel>
      ) : filtered.length === 0 ? (
        <Panel>
          <EmptyState
            icon={SearchX}
            title="No projects match"
            description={`Nothing matches “${query.trim()}”.`}
            action={
              <Button variant="outline" onClick={() => setQuery("")}>
                Clear search
              </Button>
            }
          />
        </Panel>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onEdit={(item) => setForm({ project: item })}
              onDelete={setDeleting}
            />
          ))}
        </div>
      )}

      <ProjectFormDialog
        open={form !== null}
        onOpenChange={(open) => {
          if (!open) setForm(null);
        }}
        project={form?.project ?? null}
      />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        title="Delete this project?"
        description={`“${deleting?.name ?? ""}” will be removed. Its tasks stay in My Tasks without a project.`}
        confirmLabel="Delete project"
        onConfirm={() => {
          if (deleting) {
            actions.deleteProject(deleting.id);
            toast.success("Project deleted");
          }
          setDeleting(null);
        }}
      />
    </>
  );
}
