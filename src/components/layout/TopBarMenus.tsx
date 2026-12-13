import { Link } from "@tanstack/react-router";
import { Bell, CheckCheck, CheckSquare, Settings } from "lucide-react";

import { ActivityItem } from "@/components/shared/ActivityItem";
import { MemberAvatar } from "@/components/shared/MemberAvatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useWorkspace } from "@/features/workspace/workspace-context";

const SHOWN = 6;

export function NotificationMenu() {
  const { state, now, actions } = useWorkspace();
  const unread = state.activities.filter((item) => item.createdAt > state.notificationsReadAt).length;
  const latest = state.activities.slice(0, SHOWN);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative shrink-0 text-muted-foreground"
          aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
        >
          <Bell className="size-5" />
          {unread > 0 && (
            <span className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-destructive-foreground">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[22rem] max-w-[calc(100vw-2rem)] p-0">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <p className="text-sm font-semibold">Notifications</p>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs text-primary"
            disabled={unread === 0}
            onClick={actions.markNotificationsRead}
          >
            <CheckCheck /> Mark all as read
          </Button>
        </div>
        {latest.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">You're all caught up.</p>
        ) : (
          <div className="max-h-96 space-y-4 overflow-y-auto p-4">
            {latest.map((item) => (
              <ActivityItem
                key={item.id}
                activity={item}
                now={now}
                unread={item.createdAt > state.notificationsReadAt}
              />
            ))}
          </div>
        )}
        <div className="border-t border-border p-2">
          <Button asChild variant="ghost" size="sm" className="w-full text-primary">
            <Link to="/activity">View all activity</Link>
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function ProfileMenu() {
  const { currentUser } = useWorkspace();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Open profile menu"
          className="flex shrink-0 cursor-pointer items-center gap-2.5 rounded-full p-1 text-left transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden sm:pr-3"
        >
          <MemberAvatar member={currentUser} />
          <span className="hidden min-w-0 sm:block">
            <span className="block truncate text-sm leading-tight font-medium text-foreground">
              {currentUser?.name ?? "Loading…"}
            </span>
            <span className="block truncate text-xs leading-tight text-muted-foreground">
              {currentUser?.role ?? ""}
            </span>
          </span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="font-normal">
          <span className="block truncate text-sm font-medium">{currentUser?.name}</span>
          <span className="block truncate text-xs text-muted-foreground">{currentUser?.email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/tasks">
            <CheckSquare /> My tasks
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/settings">
            <Settings /> Profile &amp; settings
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
