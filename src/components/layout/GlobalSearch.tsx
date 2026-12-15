import { Link } from "@tanstack/react-router";
import { CheckSquare, FolderKanban, Search, User } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { Input } from "@/components/ui/input";
import { useWorkspace } from "@/features/workspace/workspace-context";

const MAX_PER_GROUP = 4;
const ROW =
  "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-foreground hover:bg-muted focus-visible:bg-muted focus-visible:outline-hidden";

/** Searches tasks, projects and people from the top bar and jumps to the matching page. */
export function GlobalSearch() {
  const { state } = useWorkspace();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target;
      if (target instanceof Node && !container.current?.contains(target)) setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  const results = useMemo(() => {
    const text = query.trim().toLowerCase();
    if (text === "") return null;
    const has = (value: string) => value.toLowerCase().includes(text);
    return {
      tasks: state.tasks.filter((task) => has(task.title)).slice(0, MAX_PER_GROUP),
      projects: state.projects.filter((project) => has(project.name)).slice(0, MAX_PER_GROUP),
      members: state.members
        .filter((member) => has(member.name) || has(member.role) || has(member.email))
        .slice(0, MAX_PER_GROUP),
    };
  }, [query, state.tasks, state.projects, state.members]);

  const close = () => {
    setOpen(false);
    setQuery("");
  };
  const total = results ? results.tasks.length + results.projects.length + results.members.length : 0;

  return (
    <div ref={container} className="relative min-w-0 flex-1 sm:max-w-md">
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        id="global-search"
        name="global-search"
        type="search"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(event) => {
          if (event.key === "Escape") setOpen(false);
        }}
        placeholder="Search tasks, projects, people…"
        aria-label="Search the workspace"
        className="h-10 border-transparent bg-muted pl-9 shadow-none focus-visible:border-input focus-visible:bg-card"
      />
      {open && results && (
        <div className="absolute top-12 right-0 left-0 z-40 max-h-[70vh] min-w-64 overflow-y-auto rounded-lg border border-border bg-popover p-2 shadow-raised">
          {total === 0 ? (
            <p className="px-2.5 py-6 text-center text-sm text-muted-foreground">
              Nothing matches “{query.trim()}”.
            </p>
          ) : (
            <>
              {results.tasks.length > 0 && (
                <SearchGroup label="Tasks">
                  {results.tasks.map((task) => (
                    <Link key={task.id} to="/tasks" search={{ q: task.title }} onClick={close} className={ROW}>
                      <CheckSquare className="size-4 shrink-0 text-muted-foreground" />
                      <span className="truncate">{task.title}</span>
                    </Link>
                  ))}
                </SearchGroup>
              )}
              {results.projects.length > 0 && (
                <SearchGroup label="Projects">
                  {results.projects.map((project) => (
                    <Link key={project.id} to="/projects" search={{ q: project.name }} onClick={close} className={ROW}>
                      <FolderKanban className="size-4 shrink-0 text-muted-foreground" />
                      <span className="truncate">{project.name}</span>
                    </Link>
                  ))}
                </SearchGroup>
              )}
              {results.members.length > 0 && (
                <SearchGroup label="People">
                  {results.members.map((member) => (
                    <Link key={member.id} to="/team" search={{ q: member.name }} onClick={close} className={ROW}>
                      <User className="size-4 shrink-0 text-muted-foreground" />
                      <span className="truncate">{member.name}</span>
                      <span className="ml-auto shrink-0 text-xs text-muted-foreground">{member.role}</span>
                    </Link>
                  ))}
                </SearchGroup>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

function SearchGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="py-1">
      <p className="px-2.5 py-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
        {label}
      </p>
      {children}
    </div>
  );
}
