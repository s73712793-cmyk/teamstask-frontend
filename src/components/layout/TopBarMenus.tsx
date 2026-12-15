import { Link } from "@tanstack/react-router";
import { Bell, CheckCheck, CheckSquare, LogIn, LogOut, Settings, Shield, UserPlus } from "lucide-react";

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
import { useAuth } from "@/features/auth/AuthProvider";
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
  const { user, isAuthenticated, isAdmin, openAuthModal, signOut } = useAuth();

  if (!isAuthenticated || !user) {
    return (
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" onClick={() => openAuthModal("signin")}>
          <LogIn className="mr-1.5 size-4" /> Sign In
        </Button>
        <Button size="sm" onClick={() => openAuthModal("signup")}>
          <UserPlus className="mr-1.5 size-4" /> Sign Up
        </Button>
      </div>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="h-9 gap-2 px-2" aria-label="Account menu">
          <MemberAvatar
            member={{
              name: user.full_name,
              avatarColor: currentUser?.avatarColor || "#6366f1",
            }}
            size="sm"
          />
          <span className="hidden text-sm font-medium sm:inline">{user.full_name}</span>
          {isAdmin && (
            <span className="hidden rounded bg-primary/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-primary md:inline">
              Admin
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col space-y-1">
            <p className="text-sm font-medium leading-none">{user.full_name}</p>
            <p className="text-xs leading-none text-muted-foreground">{user.email}</p>
            <p className="pt-0.5 text-[11px] font-medium uppercase text-primary">
              Role: {user.role}
            </p>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/settings" className="cursor-pointer">
            {isAdmin ? <Shield className="mr-2 size-4" /> : <Settings className="mr-2 size-4" />}
            {isAdmin ? "Admin & Account Settings" : "Settings"}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/tasks" className="cursor-pointer">
            <CheckSquare className="mr-2 size-4" />
            My Tasks
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="cursor-pointer text-destructive focus:text-destructive"
          onClick={() => {
            void signOut();
          }}
        >
          <LogOut className="mr-2 size-4" />
          Sign Out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
