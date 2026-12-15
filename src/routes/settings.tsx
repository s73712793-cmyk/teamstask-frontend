import { createFileRoute } from "@tanstack/react-router";
import { HardDrive, RotateCcw } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { MemberAvatar } from "@/components/shared/MemberAvatar";
import { FormField } from "@/components/shared/form";
import { PageHeader, Panel, PanelHeader } from "@/components/shared/page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { Member, NotificationPrefs, WorkspaceInfo } from "@/features/workspace/types";
import { hasErrors, validateMember, validateWorkspace } from "@/features/workspace/validation";
import { useWorkspace } from "@/features/workspace/workspace-context";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — TeamSync" },
      { name: "description", content: "Update your profile, notification preferences and workspace details." },
      { property: "og:title", content: "Settings — TeamSync" },
      { property: "og:description", content: "Update your profile, notification preferences and workspace details." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SettingsPage,
});

const PREFERENCES: { key: keyof NotificationPrefs; label: string; description: string }[] = [
  { key: "taskAssigned", label: "Task assignments", description: "When a task is assigned to you." },
  { key: "dueReminders", label: "Due date reminders", description: "The day before one of your tasks is due." },
  { key: "projectUpdates", label: "Project updates", description: "When a project you belong to changes." },
  { key: "weeklyDigest", label: "Weekly summary", description: "A recap of the team's week every Monday." },
];

function SettingsPage() {
  const { state, currentUser, actions } = useWorkspace();
  const [resetting, setResetting] = useState(false);

  return (
    <>
      <PageHeader title="Settings" description="Your profile, how you're notified and details about this workspace." />

      <div className="grid gap-4 lg:grid-cols-2">
        {currentUser && <ProfileSettings key={currentUser.id} user={currentUser} />}

        <Panel>
          <PanelHeader title="Notification preferences" />
          <ul className="divide-y divide-border">
            {PREFERENCES.map((item) => (
              <li key={item.key} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-5 py-4">
                <label htmlFor={`pref-${item.key}`} className="min-w-0 cursor-pointer">
                  <span className="block text-sm font-medium text-foreground">{item.label}</span>
                  <span className="block text-xs text-muted-foreground">{item.description}</span>
                </label>
                <Switch
                  id={`pref-${item.key}`}
                  name={`pref-${item.key}`}
                  checked={state.notifications[item.key]}
                  onCheckedChange={(checked) => {
                    actions.updateNotifications({ ...state.notifications, [item.key]: checked });
                    toast.success(`${item.label} turned ${checked ? "on" : "off"}`);
                  }}
                />
              </li>
            ))}
          </ul>
          <p className="border-t border-border px-5 py-3 text-xs text-muted-foreground">
            Your choices are saved. Email and push delivery aren't connected yet.
          </p>
        </Panel>

        <WorkspaceSettings key={state.workspace.name + state.workspace.description} workspace={state.workspace} />

        <Panel>
          <PanelHeader title="Data" />
          <div className="space-y-4 p-5">
            <div className="flex items-start gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent text-primary">
                <HardDrive className="size-4" />
              </span>
              <p className="text-sm text-muted-foreground">
                Everything is saved in this browser only. Sign-in and syncing between teammates aren't
                connected yet, so other devices won't see your changes.
              </p>
            </div>
            <dl className="grid grid-cols-3 gap-2 rounded-md bg-muted/70 p-3 text-center">
              {[
                ["Members", state.members.length],
                ["Projects", state.projects.length],
                ["Tasks", state.tasks.length],
              ].map(([label, value]) => (
                <div key={label}>
                  <dd className="text-lg leading-tight font-semibold text-foreground">{value}</dd>
                  <dt className="text-xs text-muted-foreground">{label}</dt>
                </div>
              ))}
            </dl>
            <Button variant="outline" onClick={() => setResetting(true)}>
              <RotateCcw /> Reset to sample data
            </Button>
          </div>
        </Panel>
      </div>

      <ConfirmDialog
        open={resetting}
        onOpenChange={setResetting}
        title="Reset to sample data?"
        description="All tasks, projects, people and settings you changed will be replaced with the original sample workspace."
        confirmLabel="Reset workspace"
        onConfirm={() => {
          actions.resetData();
          toast.success("Sample data restored");
          setResetting(false);
        }}
      />
    </>
  );
}

function ProfileSettings({ user }: { user: Member }) {
  const { state, actions } = useWorkspace();
  const [values, setValues] = useState({ name: user.name, role: user.role, email: user.email });
  const [submitted, setSubmitted] = useState(false);
  const taken = state.members.filter((member) => member.id !== user.id).map((member) => member.email);
  const errors = submitted ? validateMember(values, taken) : {};

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (hasErrors(validateMember(values, taken))) return;
    actions.updateProfile(values);
    toast.success("Profile saved");
  };

  return (
    <Panel>
      <PanelHeader title="Profile" />
      <form onSubmit={onSubmit} noValidate className="space-y-4 p-5">
        <div className="flex items-center gap-3">
          <MemberAvatar member={{ name: values.name, avatarColor: user.avatarColor }} size="lg" />
          <p className="text-sm text-muted-foreground">Your avatar uses your initials.</p>
        </div>
        <FormField id="profile-name" label="Full name" error={errors.name}>
          <Input id="profile-name" name="name" autoComplete="name" value={values.name} onChange={(event) => setValues({ ...values, name: event.target.value })} />
        </FormField>
        <FormField id="profile-role" label="Role" error={errors.role}>
          <Input id="profile-role" name="role" value={values.role} onChange={(event) => setValues({ ...values, role: event.target.value })} />
        </FormField>
        <FormField id="profile-email" label="Email" error={errors.email}>
          <Input
            id="profile-email"
            name="email"
            autoComplete="email"
            type="email"
            value={values.email}
            onChange={(event) => setValues({ ...values, email: event.target.value })}
          />
        </FormField>
        <Button type="submit">Save profile</Button>
      </form>
    </Panel>
  );
}

function WorkspaceSettings({ workspace }: { workspace: WorkspaceInfo }) {
  const { actions } = useWorkspace();
  const [values, setValues] = useState(workspace);
  const [submitted, setSubmitted] = useState(false);
  const errors = submitted ? validateWorkspace(values) : {};

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (hasErrors(validateWorkspace(values))) return;
    actions.updateWorkspace(values);
    toast.success("Workspace saved");
  };

  return (
    <Panel>
      <PanelHeader title="Workspace information" />
      <form onSubmit={onSubmit} noValidate className="space-y-4 p-5">
        <FormField id="workspace-name" label="Workspace name" error={errors.name}>
          <Input
            id="workspace-name"
            name="workspaceName"
            value={values.name}
            onChange={(event) => setValues({ ...values, name: event.target.value })}
          />
        </FormField>
        <FormField id="workspace-description" label="Description" error={errors.description}>
          <Textarea
            id="workspace-description"
            name="workspaceDescription"
            rows={3}
            value={values.description}
            onChange={(event) => setValues({ ...values, description: event.target.value })}
          />
        </FormField>
        <Button type="submit">Save workspace</Button>
      </form>
    </Panel>
  );
}
