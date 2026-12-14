import { isClosedCollectionStatus } from "@/domain/spydr/utils/collectionVisibility";
import type { ProjectNode, TaskNode } from "@/domain/spydr/utils/types";

export const ALL_PROJECTS = "__all__";
export const UNASSIGNED_PROJECT = "__unassigned__";

export interface BlockerProjectOption {
  id: string;
  title: string;
  emoji: string | null;
  openCount: number;
}

export function readTaskProjectId(task: Pick<TaskNode, "project">): string {
  return task.project?.id || UNASSIGNED_PROJECT;
}

export function readTaskBlockerId(
  task: Pick<TaskNode, "blockedBy" | "details">
): string | null {
  return task.blockedBy?.id ?? task.details?.blockedByNodeId ?? null;
}

function compareBlockerTasks(left: TaskNode, right: TaskNode): number {
  const leftClosed = isClosedCollectionStatus(left.status) ? 1 : 0;
  const rightClosed = isClosedCollectionStatus(right.status) ? 1 : 0;
  if (leftClosed !== rightClosed) return leftClosed - rightClosed;
  return left.title.localeCompare(right.title, undefined, { sensitivity: "base" });
}

export function buildBlockerProjectRail({
  tasks,
  projects,
  currentProjectId,
  projectQuery,
}: {
  tasks: TaskNode[];
  projects: ProjectNode[];
  currentProjectId: string | null;
  projectQuery: string;
}): BlockerProjectOption[] {
  const titles = new Map<string, string>();
  const emojis = new Map<string, string | null>();
  for (const project of projects) {
    titles.set(project.id, project.title);
    emojis.set(project.id, project.details?.emoji ?? null);
  }

  const openCounts = new Map<string, number>();
  let openTotal = 0;
  for (const task of tasks) {
    const id = readTaskProjectId(task);
    if (task.project?.id && task.project.title && !titles.has(task.project.id)) {
      titles.set(task.project.id, task.project.title);
    }
    if (!isClosedCollectionStatus(task.status)) {
      openCounts.set(id, (openCounts.get(id) ?? 0) + 1);
      openTotal += 1;
    } else if (!openCounts.has(id)) {
      openCounts.set(id, 0);
    }
  }

  if (currentProjectId && !titles.has(currentProjectId)) {
    titles.set(currentProjectId, "This project");
  }
  if (currentProjectId && !openCounts.has(currentProjectId)) {
    openCounts.set(currentProjectId, 0);
  }

  const needle = projectQuery.trim().toLowerCase();
  const named = [...openCounts.keys()]
    .filter((id) => {
      if (!needle) return true;
      const title = id === UNASSIGNED_PROJECT ? "No project" : titles.get(id) ?? "";
      return title.toLowerCase().includes(needle);
    })
    .map((id) => ({
      id,
      title: id === UNASSIGNED_PROJECT ? "No project" : titles.get(id) ?? "Project",
      emoji: emojis.get(id) ?? null,
      openCount: openCounts.get(id) ?? 0,
    }))
    .sort((left, right) => {
      if (left.id === UNASSIGNED_PROJECT) return 1;
      if (right.id === UNASSIGNED_PROJECT) return -1;
      return left.title.localeCompare(right.title, undefined, { sensitivity: "base" });
    });

  const current = currentProjectId
    ? named.find((item) => item.id === currentProjectId) ?? null
    : null;
  const rest = named.filter((item) => item.id !== currentProjectId);
  const unassigned = rest.filter((item) => item.id === UNASSIGNED_PROJECT);
  const otherProjects = rest.filter((item) => item.id !== UNASSIGNED_PROJECT);

  const rail: BlockerProjectOption[] = [];
  if (current) rail.push(current);
  if (!needle) {
    rail.push({
      id: ALL_PROJECTS,
      title: "All projects",
      emoji: null,
      openCount: openTotal,
    });
  }
  rail.push(...otherProjects, ...unassigned);
  return rail;
}

export function orderBlockerTasks(
  tasks: TaskNode[],
  scope: string,
  currentProjectId: string | null,
  readTitle: (projectId: string) => string
): TaskNode[] {
  if (scope !== ALL_PROJECTS) return [...tasks].sort(compareBlockerTasks);

  const groups = new Map<string, TaskNode[]>();
  for (const task of tasks) {
    const id = readTaskProjectId(task);
    const group = groups.get(id);
    if (group) group.push(task);
    else groups.set(id, [task]);
  }

  const ids = [...groups.keys()].sort((left, right) => {
    if (left === currentProjectId) return -1;
    if (right === currentProjectId) return 1;
    if (left === UNASSIGNED_PROJECT) return 1;
    if (right === UNASSIGNED_PROJECT) return -1;
    return readTitle(left).localeCompare(readTitle(right), undefined, {
      sensitivity: "base",
    });
  });

  return ids.flatMap((id) => (groups.get(id) ?? []).sort(compareBlockerTasks));
}
