import { createFileRoute } from "@tanstack/react-router";
import { Search, SearchX, UserPlus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { EmptyState } from "@/components/shared/EmptyState";
import { PageHeader, Panel } from "@/components/shared/page";
import { MemberCard } from "@/components/team/MemberCard";
import { MemberFormDialog } from "@/components/team/MemberFormDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Member } from "@/features/workspace/types";
import { useWorkspace } from "@/features/workspace/workspace-context";

export const Route = createFileRoute("/team")({
  validateSearch: z.object({ q: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "Team Members — TeamSync" },
      {
        name: "description",
        content: "See who is on the team, what they are assigned and how full their plate is.",
      },
      { property: "og:title", content: "Team Members — TeamSync" },
      {
        property: "og:description",
        content: "See who is on the team, what they are assigned and how full their plate is.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TeamPage,
});

function TeamPage() {
  const { state, actions } = useWorkspace();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const [form, setForm] = useState<{ member: Member | null } | null>(null);
  const [removing, setRemoving] = useState<Member | null>(null);

  const query = search.q ?? "";
  const text = query.trim().toLowerCase();
  const filtered = state.members.filter(
    (member) =>
      text === "" ||
      member.name.toLowerCase().includes(text) ||
      member.role.toLowerCase().includes(text) ||
      member.email.toLowerCase().includes(text),
  );
  const setQuery = (value: string) =>
    void navigate({ to: ".", search: { q: value === "" ? undefined : value }, replace: true });

  return (
    <>
      <PageHeader
        title="Team Members"
        description={`${state.members.length} people in ${state.workspace.name || "this workspace"}.`}
        actions={
          <Button onClick={() => setForm({ member: null })}>
            <UserPlus /> Add member
          </Button>
        }
      />

      <div className="relative mb-4 max-w-md">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          id="team-search"
          name="q"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search by name, role or email"
          aria-label="Search team members"
          className="bg-card pl-9"
        />
      </div>

      {filtered.length === 0 ? (
        <Panel>
          <EmptyState
            icon={SearchX}
            title="No one matches"
            description={`Nobody on the team matches “${query.trim()}”.`}
            action={
              <Button variant="outline" onClick={() => setQuery("")}>
                Clear search
              </Button>
            }
          />
        </Panel>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((member) => (
            <MemberCard
              key={member.id}
              member={member}
              onEdit={(item) => setForm({ member: item })}
              onRemove={setRemoving}
            />
          ))}
        </div>
      )}

      <MemberFormDialog
        open={form !== null}
        onOpenChange={(open) => {
          if (!open) setForm(null);
        }}
        member={form?.member ?? null}
      />
      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => {
          if (!open) setRemoving(null);
        }}
        title={`Remove ${removing?.name ?? "this person"}?`}
        description="Their tasks stay in the workspace as unassigned, and they are taken off their projects."
        confirmLabel="Remove member"
        onConfirm={() => {
          if (removing) {
            actions.removeMember(removing.id);
            toast.success(`${removing.name} was removed`);
          }
          setRemoving(null);
        }}
      />
    </>
  );
}
