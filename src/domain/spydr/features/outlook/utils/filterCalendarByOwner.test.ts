import { describe, expect, it } from "vitest";
import type { ProjectNode, TaskNode } from "@/domain/spydr/utils/types";
import { filterCalendarByOwner } from "./filterCalendarByOwner";

function project(id: string, ownerId: string | null): ProjectNode {
  return {
    id,
    details: { assigneePersonNodeId: ownerId },
  } as ProjectNode;
}

function task(id: string, ownerId: string | null): TaskNode {
  return {
    id,
    details: { assigneePersonNodeId: ownerId },
  } as TaskNode;
}

describe("filterCalendarByOwner", () => {
  const projects = [project("p1", "ada"), project("p2", "bea"), project("p3", null)];
  const tasks = [task("t1", "ada"), task("t2", "bea")];

  it("keeps the whole team when no owner is selected", () => {
    expect(filterCalendarByOwner(projects, tasks, null)).toEqual({
      projects,
      tasks,
    });
  });

  it("keeps projects and tasks that person owns", () => {
    const filtered = filterCalendarByOwner(projects, tasks, "ada");
    expect(filtered.projects.map((item) => item.id)).toEqual(["p1"]);
    expect(filtered.tasks.map((item) => item.id)).toEqual(["t1"]);
  });
});
