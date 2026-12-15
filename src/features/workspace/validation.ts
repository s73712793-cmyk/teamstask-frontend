import type { MemberInput, ProjectInput, TaskInput, WorkspaceInfo } from "./types";

export type FieldErrors<K extends string> = Partial<Record<K, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function hasErrors(errors: Partial<Record<string, string>>): boolean {
  return Object.keys(errors).length > 0;
}

export function validateTask(input: TaskInput): FieldErrors<"title" | "description" | "dueDate"> {
  const errors: FieldErrors<"title" | "description" | "dueDate"> = {};
  const title = input.title.trim();
  if (title === "") errors.title = "Give the task a title.";
  else if (title.length < 3) errors.title = "The title needs at least 3 characters.";
  else if (title.length > 120) errors.title = "Keep the title under 120 characters.";
  if (input.description.length > 500)
    errors.description = "Keep the description under 500 characters.";
  if (input.dueDate !== null && !DATE_PATTERN.test(input.dueDate)) {
    errors.dueDate = "Pick a valid date.";
  }
  return errors;
}

export function validateProject(
  input: ProjectInput,
): FieldErrors<"name" | "description" | "ownerId" | "deadline"> {
  const errors: FieldErrors<"name" | "description" | "ownerId" | "deadline"> = {};
  const name = input.name.trim();
  if (name === "") errors.name = "Give the project a name.";
  else if (name.length < 3) errors.name = "The name needs at least 3 characters.";
  else if (name.length > 80) errors.name = "Keep the name under 80 characters.";
  if (input.description.trim() === "") errors.description = "Add a short description.";
  else if (input.description.length > 300)
    errors.description = "Keep the description under 300 characters.";
  if (input.ownerId === null) errors.ownerId = "Choose a project owner.";
  if (!DATE_PATTERN.test(input.deadline)) errors.deadline = "Pick a deadline.";
  return errors;
}

export function validateMember(
  input: MemberInput,
  takenEmails: ReadonlyArray<string>,
): FieldErrors<"name" | "role" | "email"> {
  const errors: FieldErrors<"name" | "role" | "email"> = {};
  const email = input.email.trim().toLowerCase();
  if (input.name.trim().length < 2) errors.name = "Enter a full name.";
  if (input.role.trim() === "") errors.role = "Enter a role.";
  if (email === "") errors.email = "Enter an email address.";
  else if (!EMAIL_PATTERN.test(email)) errors.email = "Enter a valid email address.";
  else if (takenEmails.some((taken) => taken.toLowerCase() === email)) {
    errors.email = "Someone on the team already uses this email.";
  }
  return errors;
}

export function validateWorkspace(input: WorkspaceInfo): FieldErrors<"name" | "description"> {
  const errors: FieldErrors<"name" | "description"> = {};
  if (input.name.trim().length < 2) errors.name = "Enter a workspace name.";
  if (input.description.length > 200)
    errors.description = "Keep the description under 200 characters.";
  return errors;
}
