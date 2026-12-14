import { describe, expect, it } from "vitest";

import { workspaceReducer } from "@/features/workspace/reducer";
import { createSeedState } from "@/features/workspace/seed";
import {
  filterTasks,
  getProjectProgress,
  getTaskStats,
  toDateKey,
} from "@/features/workspace/selectors";
import type { TaskInput } from "@/features/workspace/types";
import { validateMember, validateTask } from "@/features/workspace/validation";

const NOW = new Date(2026, 11, 13, 12, 0, 0);
const TODAY = toDateKey(NOW);
const AT = NOW.toISOString();

const newTask: TaskInput = {
  title: "Ship release notes",
  description: "",
  status: "todo",
  priority: "high",
  assigneeId: "m-maya",
  projectId: "p-website",
  dueDate: "2026-12-01",
};

describe("dashboard statistics follow task changes", () => {
  it("counts a new overdue task in total and overdue", () => {
    const before = createSeedState(NOW);
    const stats = getTaskStats(before.tasks, TODAY);
    const after = workspaceReducer(before, {
      type: "task_added",
      id: "t-new",
      input: newTask,
      at: AT,
    });
    const next = getTaskStats(after.tasks, TODAY);

    expect(next.total).toBe(stats.total + 1);
    expect(next.overdue).toBe(stats.overdue + 1);
    expect(next.completed).toBe(stats.completed);
  });

  it("moves a task from in progress to completed and clears it from overdue", () => {
    const before = createSeedState(NOW);
    const stats = getTaskStats(before.tasks, TODAY);
    // t-9 "Fix crash on offline sync" is in progress and two days late.
    const after = workspaceReducer(before, {
      type: "task_status_set",
      id: "t-9",
      status: "completed",
      at: AT,
    });
    const next = getTaskStats(after.tasks, TODAY);

    expect(next.completed).toBe(stats.completed + 1);
    expect(next.inProgress).toBe(stats.inProgress - 1);
    expect(next.overdue).toBe(stats.overdue - 1);
    expect(after.activities[0]?.type).toBe("task_completed");
  });

  it("drops a deleted task from the totals and its project's progress", () => {
    const before = createSeedState(NOW);
    const after = workspaceReducer(before, { type: "task_deleted", id: "t-3", at: AT });

    expect(getTaskStats(after.tasks, TODAY).total).toBe(before.tasks.length - 1);
    expect(getProjectProgress("p-website", after.tasks)).toEqual({
      total: 4,
      completed: 1,
      percent: 25,
    });
  });
});

describe("removing a teammate", () => {
  it("unassigns their tasks instead of deleting them", () => {
    const before = createSeedState(NOW);
    const after = workspaceReducer(before, { type: "member_removed", id: "m-lucas", at: AT });

    expect(after.tasks).toHaveLength(before.tasks.length);
    expect(after.tasks.some((task) => task.assigneeId === "m-lucas")).toBe(false);
    expect(after.members.some((member) => member.id === "m-lucas")).toBe(false);
  });
});

describe("editing a teammate", () => {
  it("changes only that teammate and keeps their tasks", () => {
    const before = createSeedState(NOW);
    const after = workspaceReducer(before, {
      type: "member_updated",
      id: "m-lucas",
      input: { name: " Lucas F. ", role: "Lead Engineer", email: "Lucas@Example.com" },
    });

    const lucas = after.members.find((member) => member.id === "m-lucas");
    expect(lucas).toMatchObject({
      name: "Lucas F.",
      role: "Lead Engineer",
      email: "lucas@example.com",
    });
    expect(after.members.filter((member) => member.id !== "m-lucas")).toEqual(
      before.members.filter((member) => member.id !== "m-lucas"),
    );
    expect(after.tasks).toEqual(before.tasks);
  });
});

describe("task search and filters", () => {
  it("combines search text with status and priority", () => {
    const { tasks, members } = createSeedState(NOW);
    const result = filterTasks(
      tasks,
      { query: "crash", status: "in_progress", priority: "high" },
      members,
    );

    expect(result.map((task) => task.id)).toEqual(["t-9"]);
    expect(
      filterTasks(tasks, { query: "crash", status: "completed", priority: null }, members),
    ).toEqual([]);
  });
});

describe("form validation", () => {
  it("rejects a task without a usable title", () => {
    expect(validateTask({ ...newTask, title: "  " }).title).toBeDefined();
    expect(validateTask({ ...newTask, title: "ab" }).title).toBeDefined();
    expect(validateTask(newTask)).toEqual({});
  });

  it("rejects a malformed or already used email for a teammate", () => {
    const input = { name: "Sam Lee", role: "Analyst", email: "sam@" };
    expect(validateMember(input, []).email).toBeDefined();
    expect(
      validateMember({ ...input, email: "Sam@Example.com" }, ["sam@example.com"]).email,
    ).toBeDefined();
    expect(validateMember({ ...input, email: "sam@example.com" }, [])).toEqual({});
  });
});
