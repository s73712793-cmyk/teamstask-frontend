import { Link } from "@tanstack/react-router";

import { Logo } from "@/components/shared/Logo";
import { getTaskStats } from "@/features/workspace/selectors";
import { useWorkspace } from "@/features/workspace/workspace-context";

import { NAV_ITEMS } from "./nav";

/** The navigation shown in the fixed sidebar and in the slide-over menu on small screens. */
export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const { state, today, ready } = useWorkspace();
  const openTasks = getTaskStats(state.tasks, today);
  const remaining = openTasks.total - openTasks.completed;

  return (
    <div className="flex h-full flex-col">
      <Link to="/" className="flex h-16 shrink-0 items-center px-5" {...(onNavigate ? { onClick: onNavigate } : {})}>
        <Logo />
      </Link>
      <nav aria-label="Main" className="flex-1 space-y-1 overflow-y-auto px-3 py-3">
        {NAV_ITEMS.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            activeOptions={{ exact: item.to === "/" }}
            {...(onNavigate ? { onClick: onNavigate } : {})}
            className="group flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground data-[status=active]:bg-accent data-[status=active]:text-primary"
          >
            <item.icon className="size-[18px] shrink-0" />
            <span className="flex-1">{item.label}</span>
            {item.to === "/tasks" && ready && remaining > 0 && (
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
                {remaining}
              </span>
            )}
          </Link>
        ))}
      </nav>
      <div className="m-3 rounded-lg bg-accent/60 p-4">
        <p className="truncate text-sm font-semibold text-foreground">
          {state.workspace.name || "Your workspace"}
        </p>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          One workspace. Every task. Every teammate.
        </p>
      </div>
    </div>
  );
}
