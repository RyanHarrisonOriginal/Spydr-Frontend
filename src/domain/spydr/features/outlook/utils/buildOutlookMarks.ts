import { startOfDay } from "date-fns";
import { isClosedCollectionStatus } from "@/domain/spydr/utils/collectionVisibility";
import { parseCalendarDate, toDateOnlyString } from "@/domain/spydr/utils/dateOnly";
import type { ProjectNode, TaskNode } from "@/domain/spydr/utils/types";

/** Live work. Completed, archived, and inactive stay off the calendar. */
const OPEN_OUTLOOK_STATUS = new Set(["active", "waiting", "blocked", "snoozed"]);

export type OutlookMarkKind = "project" | "due" | "follow_up";

export interface OutlookMark {
  id: string;
  kind: OutlookMarkKind;
  nodeId: string;
  title: string;
  emoji: string | null;
  /** Local calendar day, YYYY-MM-DD. */
  dayKey: string;
  at: Date;
  href: string;
  status: string;
  /** Parent project title for a task mark. */
  context: string | null;
  /** Waiting note on a follow-up. */
  detail: string | null;
  /** Assignee. Null when the work has no owner. */
  ownerId: string | null;
  overdue: boolean;
}

const KIND_RANK: Record<OutlookMarkKind, number> = {
  project: 0,
  due: 1,
  follow_up: 2,
};

export function compareOutlookMarks(left: OutlookMark, right: OutlookMark): number {
  const byTime = left.at.getTime() - right.at.getTime();
  if (byTime !== 0) return byTime;
  const byKind = KIND_RANK[left.kind] - KIND_RANK[right.kind];
  if (byKind !== 0) return byKind;
  return left.title.localeCompare(right.title);
}

export function buildOutlookMarks(
  projects: ProjectNode[],
  tasks: TaskNode[],
  now = new Date()
): OutlookMark[] {
  const marks: OutlookMark[] = [];

  for (const project of projects) {
    if (project.isDeleted || !OPEN_OUTLOOK_STATUS.has(project.status)) continue;
    const day = parseCalendarDate(project.details?.targetDate);
    if (!day) continue;
    marks.push({
      id: `project:${project.id}`,
      kind: "project",
      nodeId: project.id,
      title: project.title,
      emoji: project.details?.emoji ?? null,
      dayKey: toDateOnlyString(day),
      at: startOfDay(day),
      href: `/projects/${project.id}`,
      status: project.status,
      context: null,
      detail: null,
      ownerId: project.details?.assigneePersonNodeId ?? null,
      overdue: isDayBefore(day, now),
    });
  }

  for (const task of tasks) {
    if (task.isDeleted || isClosedCollectionStatus(task.status)) continue;
    if (!OPEN_OUTLOOK_STATUS.has(task.status)) continue;

    if (task.status === "waiting") {
      const followUp = readFollowUpAt(task.details?.followUpAt);
      if (!followUp) continue;
      marks.push({
        id: `follow_up:${task.id}`,
        kind: "follow_up",
        nodeId: task.id,
        title: task.title,
        emoji: task.details?.emoji ?? null,
        dayKey: toDateOnlyString(followUp),
        at: followUp,
        href: `/tasks/${task.id}`,
        status: task.status,
        context: task.project?.title ?? null,
        detail: task.details?.waitingNote?.trim() || null,
        ownerId: task.details?.assigneePersonNodeId ?? task.assignee?.id ?? null,
        overdue: followUp.getTime() < now.getTime(),
      });
      continue;
    }

    const due = parseCalendarDate(task.details?.dueDate);
    if (!due) continue;
    marks.push({
      id: `due:${task.id}`,
      kind: "due",
      nodeId: task.id,
      title: task.title,
      emoji: task.details?.emoji ?? null,
      dayKey: toDateOnlyString(due),
      at: startOfDay(due),
      href: `/tasks/${task.id}`,
      status: task.status,
      context: task.project?.title ?? null,
      detail: null,
      ownerId: task.details?.assigneePersonNodeId ?? task.assignee?.id ?? null,
      overdue: isDayBefore(due, now),
    });
  }

  marks.sort(compareOutlookMarks);
  return marks;
}

export function groupMarksByDay(marks: OutlookMark[]): Map<string, OutlookMark[]> {
  const grouped = new Map<string, OutlookMark[]>();
  for (const mark of marks) {
    const day = grouped.get(mark.dayKey);
    if (day) day.push(mark);
    else grouped.set(mark.dayKey, [mark]);
  }
  return grouped;
}

export function countMarksInMonth(
  marks: OutlookMark[],
  monthKey: string
): { projects: number; dues: number; followUps: number } {
  const counts = { projects: 0, dues: 0, followUps: 0 };
  for (const mark of marks) {
    if (!mark.dayKey.startsWith(monthKey)) continue;
    if (mark.kind === "project") counts.projects += 1;
    else if (mark.kind === "due") counts.dues += 1;
    else counts.followUps += 1;
  }
  return counts;
}

function isDayBefore(day: Date, now: Date): boolean {
  return startOfDay(day).getTime() < startOfDay(now).getTime();
}

function readFollowUpAt(value: string | null | undefined): Date | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date;
}
