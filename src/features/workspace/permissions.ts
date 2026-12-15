import type { Member } from "./types";

/** Owners and admins can invite teammates, change roles and remove people. */
export function canManageTeam(actor: Member | null): boolean {
  return actor !== null && (actor.access === "owner" || actor.access === "admin");
}

/** Nobody can change or remove the owner, and nobody can do it to themselves. */
export function canChangeMember(actor: Member | null, target: Member): boolean {
  if (actor === null || !canManageTeam(actor)) return false;
  return target.access !== "owner" && target.id !== actor.id;
}
