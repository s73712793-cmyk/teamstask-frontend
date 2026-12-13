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
import type { MemberInput } from "@/features/workspace/types";
import { hasErrors, validateMember } from "@/features/workspace/validation";
import { useWorkspace } from "@/features/workspace/workspace-context";

type Props = { open: boolean; onOpenChange: (open: boolean) => void };

export function MemberFormDialog({ open, onOpenChange }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add team member</DialogTitle>
          <DialogDescription>
            Adds a sample teammate you can assign work to. No invitation email is sent.
          </DialogDescription>
        </DialogHeader>
        <MemberForm onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function MemberForm({ onDone }: { onDone: () => void }) {
  const { state, actions } = useWorkspace();
  const [values, setValues] = useState<MemberInput>({ name: "", role: "", email: "" });
  const [submitted, setSubmitted] = useState(false);
  const taken = state.members.map((member) => member.email);
  const errors = submitted ? validateMember(values, taken) : {};
  const set = (changes: Partial<MemberInput>) => setValues((current) => ({ ...current, ...changes }));

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (hasErrors(validateMember(values, taken))) return;
    actions.addMember(values);
    toast.success(`${values.name.trim()} joined the team`);
    onDone();
  };

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <FormField id="member-name" label="Full name" error={errors.name}>
        <Input
          id="member-name"
          value={values.name}
          onChange={(event) => set({ name: event.target.value })}
          placeholder="e.g. Sofia Rossi"
          autoFocus
        />
      </FormField>
      <FormField id="member-role" label="Role" error={errors.role}>
        <Input
          id="member-role"
          value={values.role}
          onChange={(event) => set({ role: event.target.value })}
          placeholder="e.g. Data Analyst"
        />
      </FormField>
      <FormField id="member-email" label="Email" error={errors.email}>
        <Input
          id="member-email"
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
        <Button type="submit">Add member</Button>
      </DialogFooter>
    </form>
  );
}
