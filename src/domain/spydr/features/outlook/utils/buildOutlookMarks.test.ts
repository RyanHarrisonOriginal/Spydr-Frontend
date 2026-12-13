import { describe, expect, it } from "vitest";
import type { ProjectNode, TaskNode } from "@/domain/spydr/utils/types";
import { toDateOnlyString } from "@/domain/spydr/utils/dateOnly";
import { buildOutlookMarks, countMarksInMonth } from "./buildOutlookMarks";

const now = new Date(2026, 11, 13, 9, 0, 0);

function project(
  id: string,
  title: string,
  status: string,
  targetDate: string | null
): ProjectNode {
  return {
    id,
    title,
    status,
    isDeleted: false,
    details: { emoji: "▲", targetDate },
  } as ProjectNode;
}

function task(
  id: string,
  title: string,
  status: string,
  details: Partial<TaskNode["details"]> & { projectTitle?: string }
): TaskNode {
  return {
    id,
    title,
    status,
    isDeleted: false,
    project: details.projectTitle
      ? { id: "project-1", title: details.projectTitle }
      : null,
    details: {
      emoji: null,
      dueDate: details.dueDate ?? null,
      followUpAt: details.followUpAt ?? null,
      waitingNote: details.waitingNote ?? null,
    },
  } as TaskNode;
}

describe("buildOutlookMarks", () => {
  it("places a project target on its calendar day", () => {
    const marks = buildOutlookMarks(
      [project("p1", "Daily Sales", "waiting", "2026-12-17")],
      [],
      now
    );
    expect(marks).toHaveLength(1);
    expect(marks[0]).toMatchObject({
      kind: "project",
      dayKey: "2026-12-17",
      href: "/projects/p1",
      overdue: false,
      status: "waiting",
    });
  });

  it("marks a project target before today as overdue", () => {
    const marks = buildOutlookMarks(
      [project("p1", "Equipment", "active", "2026-12-07")],
      [],
      now
    );
    expect(marks[0]?.overdue).toBe(true);
    expect(marks[0]?.dayKey).toBe("2026-12-07");
  });

  it("plots a waiting follow-up and skips that task's due date", () => {
    const followUpAt = "2026-12-15T20:00:00.000Z";
    const marks = buildOutlookMarks(
      [],
      [
        task("t1", "Discuss with Amy", "waiting", {
          dueDate: "2026-12-15",
          followUpAt,
          waitingNote: "Waiting on Amy",
          projectTitle: "Daily Sales",
        }),
      ],
      now
    );
    expect(marks).toHaveLength(1);
    expect(marks[0]).toMatchObject({
      kind: "follow_up",
      dayKey: toDateOnlyString(new Date(followUpAt)),
      context: "Daily Sales",
      detail: "Waiting on Amy",
      overdue: false,
    });
  });

  it("treats a follow-up before now as overdue", () => {
    const followUpAt = new Date(2026, 11, 13, 8, 0, 0).toISOString();
    const marks = buildOutlookMarks(
      [],
      [task("t1", "Check back", "waiting", { followUpAt })],
      now
    );
    expect(marks[0]?.overdue).toBe(true);
  });

  it("plots an open task due date", () => {
    const marks = buildOutlookMarks(
      [],
      [
        task("t1", "Publish report", "active", {
          dueDate: "2026-12-16",
          projectTitle: "SAS Commissions",
        }),
      ],
      now
    );
    expect(marks[0]).toMatchObject({
      kind: "due",
      dayKey: "2026-12-16",
      context: "SAS Commissions",
      overdue: false,
    });
  });

  it("drops closed projects and tasks", () => {
    const marks = buildOutlookMarks(
      [
        project("p1", "Done", "completed", "2026-12-16"),
        project("p2", "Parked", "inactive", "2026-12-16"),
      ],
      [task("t1", "Done task", "completed", { dueDate: "2026-12-16" })],
      now
    );
    expect(marks).toEqual([]);
  });

  it("counts only marks inside the month", () => {
    const marks = buildOutlookMarks(
      [
        project("p1", "December", "active", "2026-12-16"),
        project("p2", "January", "active", "2027-01-06"),
      ],
      [
        task("t1", "Follow up", "waiting", {
          followUpAt: new Date(2026, 11, 15, 15, 0, 0).toISOString(),
        }),
      ],
      now
    );
    expect(countMarksInMonth(marks, "2026-12")).toEqual({
      projects: 1,
      dues: 0,
      followUps: 1,
    });
  });
});
