import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { MemberAvatar } from "@/components/shared/MemberAvatar";
import { FormField, OptionSelect, type Option } from "@/components/shared/form";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { Project, ProjectInput } from "@/features/workspace/types";
import { hasErrors, validateProject } from "@/features/workspace/validation";
import { useWorkspace } from "@/features/workspace/workspace-context";

const NONE = "none";

type Props = { open: boolean; onOpenChange: (open: boolean) => void; project: Project | null };

export function ProjectFormDialog({ open, onOpenChange, project }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{project ? "Edit project" : "New project"}</DialogTitle>
          <DialogDescription>
            Progress is worked out from the project's tasks as they are completed.
          </DialogDescription>
        </DialogHeader>
        <ProjectForm project={project} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function ProjectForm({ project, onDone }: { project: Project | null; onDone: () => void }) {
  const { state, actions } = useWorkspace();
  const [values, setValues] = useState<ProjectInput>(() => ({
    name: project?.name ?? "",
    description: project?.description ?? "",
    ownerId: project ? project.ownerId : state.currentUserId,
    memberIds: project?.memberIds ?? [state.currentUserId],
    deadline: project?.deadline ?? "",
  }));
  const [submitted, setSubmitted] = useState(false);
  const errors = submitted ? validateProject(values) : {};
  const set = (changes: Partial<ProjectInput>) => setValues((current) => ({ ...current, ...changes }));

  const ownerOptions: Option[] = [
    { value: NONE, label: "Choose an owner" },
    ...state.members.map((member) => ({ value: member.id, label: member.name })),
  ];

  const toggleMember = (id: string, checked: boolean) =>
    set({
      memberIds: checked
        ? [...values.memberIds.filter((item) => item !== id), id]
        : values.memberIds.filter((item) => item !== id),
    });

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (hasErrors(validateProject(values))) return;
    // The owner always belongs to the project team.
    const memberIds =
      values.ownerId !== null && !values.memberIds.includes(values.ownerId)
        ? [values.ownerId, ...values.memberIds]
        : values.memberIds;
    if (project) {
      actions.updateProject(project.id, { ...values, memberIds });
      toast.success("Project updated");
    } else {
      actions.addProject({ ...values, memberIds });
      toast.success("Project created");
    }
    onDone();
  };

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <FormField id="project-name" label="Project name" error={errors.name}>
        <Input
          id="project-name"
          name="name"
          value={values.name}
          onChange={(event) => set({ name: event.target.value })}
          placeholder="e.g. Partner Portal"
          aria-invalid={errors.name !== undefined}
          autoFocus
        />
      </FormField>
      <FormField id="project-description" label="Description" error={errors.description}>
        <Textarea
          id="project-description"
          name="description"
          value={values.description}
          onChange={(event) => set({ description: event.target.value })}
          placeholder="What is this project for?"
          rows={3}
        />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="project-owner" label="Project owner" error={errors.ownerId}>
          <OptionSelect
            id="project-owner"
            name="ownerId"
            value={values.ownerId ?? NONE}
            onChange={(value) => set({ ownerId: value === NONE ? null : value })}
            options={ownerOptions}
          />
        </FormField>
        <FormField id="project-deadline" label="Deadline" error={errors.deadline}>
          <Input
            id="project-deadline"
            name="deadline"
            type="date"
            value={values.deadline}
            onChange={(event) => set({ deadline: event.target.value })}
          />
        </FormField>
      </div>
      <fieldset>
        <legend className="text-sm leading-none font-medium">Team members</legend>
        <div className="mt-2 grid max-h-44 gap-1 overflow-y-auto rounded-md border border-input p-2 sm:grid-cols-2">
          {state.members.map((member) => (
            <label
              key={member.id}
              htmlFor={`project-member-${member.id}`}
              className="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 text-sm hover:bg-muted"
            >
              <Checkbox
                id={`project-member-${member.id}`}
                name="memberIds"
                value={member.id}
                checked={values.memberIds.includes(member.id)}
                onCheckedChange={(checked) => toggleMember(member.id, checked === true)}
              />
              <MemberAvatar member={member} size="sm" />
              <span className="truncate">{member.name}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <DialogFooter className="gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit">{project ? "Save changes" : "Create project"}</Button>
      </DialogFooter>
    </form>
  );
}
