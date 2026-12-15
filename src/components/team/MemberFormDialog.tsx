import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { FormField } from "@/components/shared/form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { Member, MemberInput } from "@/features/workspace/types";
import { hasErrors, validateMember } from "@/features/workspace/validation";
import { useWorkspace } from "@/features/workspace/workspace-context";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The teammate to edit, or null to add a new one. */
  member: Member | null;
};

export function MemberFormDialog({ open, onOpenChange, member }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{member ? "Edit team member" : "Add team member"}</DialogTitle>
          <DialogDescription>
            {member
              ? "Update this teammate's name, role or email."
              : "Adds a teammate you can assign work to. No invitation email is sent."}
          </DialogDescription>
        </DialogHeader>
        <MemberForm key={member?.id ?? "new"} member={member} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function MemberForm({ member, onDone }: { member: Member | null; onDone: () => void }) {
  const { state, actions } = useWorkspace();
  const [values, setValues] = useState<MemberInput>({
    name: member?.name ?? "",
    role: member?.role ?? "",
    email: member?.email ?? "",
  });
  const [submitted, setSubmitted] = useState(false);
  const taken = state.members.filter((item) => item.id !== member?.id).map((item) => item.email);
  const errors = submitted ? validateMember(values, taken) : {};
  const set = (changes: Partial<MemberInput>) =>
    setValues((current) => ({ ...current, ...changes }));

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (hasErrors(validateMember(values, taken))) return;
    if (member) {
      actions.updateMember(member.id, values);
      toast.success("Team member updated");
    } else {
      actions.addMember(values);
      toast.success(`${values.name.trim()} joined the team`);
    }
    onDone();
  };

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <FormField id="member-name" label="Full name" error={errors.name}>
        <Input
          id="member-name"
          name="name"
          value={values.name}
          onChange={(event) => set({ name: event.target.value })}
          placeholder="e.g. Sofia Rossi"
          autoFocus
        />
      </FormField>
      <FormField id="member-role" label="Role" error={errors.role}>
        <Input
          id="member-role"
          name="role"
          value={values.role}
          onChange={(event) => set({ role: event.target.value })}
          placeholder="e.g. Data Analyst"
        />
      </FormField>
      <FormField id="member-email" label="Email" error={errors.email}>
        <Input
          id="member-email"
          name="email"
          type="email"
          value={values.email}
          onChange={(event) => set({ email: event.target.value })}
          placeholder="name@company.com"
        />
      </FormField>
      <DialogFooter className="gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit">{member ? "Save changes" : "Add member"}</Button>
      </DialogFooter>
    </form>
  );
}
