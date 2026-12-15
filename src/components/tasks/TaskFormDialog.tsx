import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { FormField, OptionSelect, type Option } from "@/components/shared/form";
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
import { Textarea } from "@/components/ui/textarea";
import {
  PRIORITY_LABELS,
  STATUS_LABELS,
  TASK_PRIORITIES,
  TASK_STATUSES,
  parsePriority,
  parseStatus,
  type Task,
  type TaskInput,
  type TaskStatus,
} from "@/features/workspace/types";
import { hasErrors, validateTask } from "@/features/workspace/validation";
import { useWorkspace } from "@/features/workspace/workspace-context";

const NONE = "none";

export const STATUS_OPTIONS: Option[] = TASK_STATUSES.map((value) => ({
  value,
  label: STATUS_LABELS[value],
}));
export const PRIORITY_OPTIONS: Option[] = TASK_PRIORITIES.map((value) => ({
  value,
  label: PRIORITY_LABELS[value],
}));

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The task to edit, or null to add a new one. */
  task: Task | null;
  defaultStatus?: TaskStatus;
};

export function TaskFormDialog({ open, onOpenChange, task, defaultStatus = "todo" }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{task ? "Edit task" : "Add task"}</DialogTitle>
          <DialogDescription>
            {task ? "Update the details, owner or status." : "Describe the work and choose who owns it."}
          </DialogDescription>
        </DialogHeader>
        <TaskForm task={task} defaultStatus={defaultStatus} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

type FormProps = { task: Task | null; defaultStatus: TaskStatus; onDone: () => void };

function TaskForm({ task, defaultStatus, onDone }: FormProps) {
  const { state, actions } = useWorkspace();
  const [values, setValues] = useState<TaskInput>(() => ({
    title: task?.title ?? "",
    description: task?.description ?? "",
    status: task?.status ?? defaultStatus,
    priority: task?.priority ?? "medium",
    assigneeId: task ? task.assigneeId : state.currentUserId,
    projectId: task?.projectId ?? null,
    dueDate: task?.dueDate ?? null,
  }));
  const [submitted, setSubmitted] = useState(false);
  const errors = submitted ? validateTask(values) : {};

  const set = (changes: Partial<TaskInput>) => setValues((current) => ({ ...current, ...changes }));

  const memberOptions: Option[] = [
    { value: NONE, label: "Unassigned" },
    ...state.members.map((member) => ({ value: member.id, label: member.name })),
  ];
  const projectOptions: Option[] = [
    { value: NONE, label: "No project" },
    ...state.projects.map((project) => ({ value: project.id, label: project.name })),
  ];

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (hasErrors(validateTask(values))) return;
    if (task) {
      actions.updateTask(task.id, values);
      toast.success("Task updated");
    } else {
      actions.addTask(values);
      toast.success("Task added");
    }
    onDone();
  };

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <FormField id="task-title" label="Title" error={errors.title}>
        <Input
          id="task-title"
          name="title"
          value={values.title}
          onChange={(event) => set({ title: event.target.value })}
          placeholder="e.g. Prepare launch checklist"
          aria-invalid={errors.title !== undefined}
          autoFocus
        />
      </FormField>
      <FormField id="task-description" label="Description" error={errors.description}>
        <Textarea
          id="task-description"
          name="description"
          value={values.description}
          onChange={(event) => set({ description: event.target.value })}
          placeholder="Add any details the owner needs"
          rows={3}
        />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="task-assignee" label="Assigned to">
          <OptionSelect
            id="task-assignee"
            name="assigneeId"
            value={values.assigneeId ?? NONE}
            onChange={(value) => set({ assigneeId: value === NONE ? null : value })}
            options={memberOptions}
          />
        </FormField>
        <FormField id="task-project" label="Project">
          <OptionSelect
            id="task-project"
            name="projectId"
            value={values.projectId ?? NONE}
            onChange={(value) => set({ projectId: value === NONE ? null : value })}
            options={projectOptions}
          />
        </FormField>
        <FormField id="task-status" label="Status">
          <OptionSelect
            id="task-status"
            name="status"
            value={values.status}
            onChange={(value) => set({ status: parseStatus(value) ?? values.status })}
            options={STATUS_OPTIONS}
          />
        </FormField>
        <FormField id="task-priority" label="Priority">
          <OptionSelect
            id="task-priority"
            name="priority"
            value={values.priority}
            onChange={(value) => set({ priority: parsePriority(value) ?? values.priority })}
            options={PRIORITY_OPTIONS}
          />
        </FormField>
        <FormField id="task-due" label="Due date" error={errors.dueDate} hint="Optional" className="sm:col-span-2">
          <Input
            id="task-due"
            name="dueDate"
            type="date"
            value={values.dueDate ?? ""}
            onChange={(event) => set({ dueDate: event.target.value === "" ? null : event.target.value })}
          />
        </FormField>
      </div>
      <DialogFooter className="gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit">{task ? "Save changes" : "Add task"}</Button>
      </DialogFooter>
    </form>
  );
}
