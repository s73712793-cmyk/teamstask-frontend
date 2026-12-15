import { useEffect, useState } from "react";
import { Shield, Users } from "lucide-react";
import { toast } from "sonner";

import { PageHeader, Panel, PanelHeader } from "@/components/shared/page";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/features/auth/AuthProvider";
import {
  type AdminManagedUser,
  type SystemSettingsMap,
  fetchAdminSettings,
  fetchAdminUsers,
  updateAdminSettings,
  updateAdminUserAccess,
} from "@/features/auth/authApi";

const TOGGLE_ITEMS: { key: string; label: string; description: string }[] = [
  {
    key: "require_otp_on_login",
    label: "Require 6-digit OTP on Sign In",
    description: "Mandate email OTP verification during login.",
  },
  {
    key: "require_security_question_on_login",
    label: "Require Security Question on Sign In",
    description: "Challenge users with their saved security question during login.",
  },
  {
    key: "allow_public_signup",
    label: "Allow Public Sign Up",
    description: "Enable new account registration.",
  },
  {
    key: "allow_google_oauth",
    label: "Enable Google OAuth",
    description: "Allow signing in or registering via Google.",
  },
  {
    key: "allow_github_oauth",
    label: "Enable GitHub OAuth",
    description: "Allow signing in or registering via GitHub.",
  },
];

export function AdminSettingsPanel() {
  const { token, isAdmin } = useAuth();
  const [settings, setSettings] = useState<SystemSettingsMap>({});
  const [users, setUsers] = useState<AdminManagedUser[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!token || !isAdmin) return;
    fetchAdminSettings(token)
      .then((res) => setSettings(res.settings || {}))
      .catch((err) => toast.error(err instanceof Error ? err.message : "Failed to load settings"));

    fetchAdminUsers(token)
      .then((res) => setUsers(res.users || []))
      .catch((err) => toast.error(err instanceof Error ? err.message : "Failed to load users"));
  }, [token, isAdmin]);

  if (!isAdmin || !token) return null;

  const handleSaveSettings = async () => {
    setSaving(true);
    try {
      const res = await updateAdminSettings(token, settings);
      setSettings(res.settings);
      toast.success("Admin security settings saved");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleRole = async (targetUser: AdminManagedUser) => {
    const nextRole = targetUser.role === "admin" ? "user" : "admin";
    try {
      const res = await updateAdminUserAccess(token, targetUser.id, { role: nextRole });
      setUsers((prev) => prev.map((u) => (u.id === targetUser.id ? res.user : u)));
      toast.success(`${targetUser.full_name} is now ${nextRole}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update role");
    }
  };

  return (
    <div className="mt-6 space-y-6">
      <PageHeader
        title="Admin Controls"
        description="Manage authentication policies, OAuth providers, and user roles."
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel>
          <PanelHeader
            title="Authentication & Security Policy"
            action={
              <Button size="sm" onClick={handleSaveSettings} disabled={saving}>
                <Shield className="mr-1.5 size-4" />
                {saving ? "Saving..." : "Save Policy"}
              </Button>
            }
          />
          <ul className="divide-y divide-border">
            {TOGGLE_ITEMS.map((item) => {
              const enabled = settings[item.key] === "true";
              return (
                <li
                  key={item.key}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-5 py-4"
                >
                  <label htmlFor={`admin-${item.key}`} className="cursor-pointer">
                    <span className="block text-sm font-medium text-foreground">{item.label}</span>
                    <span className="block text-xs text-muted-foreground">{item.description}</span>
                  </label>
                  <Switch
                    id={`admin-${item.key}`}
                    checked={enabled}
                    onCheckedChange={(checked) =>
                      setSettings((prev) => ({ ...prev, [item.key]: checked ? "true" : "false" }))
                    }
                  />
                </li>
              );
            })}
          </ul>
        </Panel>

        <Panel>
          <PanelHeader
            title="Users & Roles"
            action={<Users className="size-4 text-muted-foreground" />}
          />
          <ul className="divide-y divide-border">
            {users.map((u) => (
              <li key={u.id} className="flex items-center justify-between gap-3 px-5 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">
                    {u.full_name}{" "}
                    <span className="ml-1 rounded bg-muted px-1.5 py-0.5 text-[11px] uppercase">
                      {u.role}
                    </span>
                  </p>
                  <p className="truncate text-xs text-muted-foreground">{u.email}</p>
                </div>
                <Button size="sm" variant="outline" onClick={() => handleToggleRole(u)}>
                  Make {u.role === "admin" ? "User" : "Admin"}
                </Button>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
