import { taskAssignedToPerson } from "@/domain/spydr/utils/personWork";
import type { ProjectNode, TaskNode } from "@/domain/spydr/utils/types";

export interface CalendarWork {
  projects: ProjectNode[];
  tasks: TaskNode[];
}

/** Keep work owned by one assignee. A null owner keeps the whole team. */
export function filterCalendarByOwner(
  projects: ProjectNode[],
  tasks: TaskNode[],
  ownerId: string | null
): CalendarWork {
  if (!ownerId) return { projects, tasks };
  return {
    projects: projects.filter(
      (project) => project.details?.assigneePersonNodeId === ownerId
    ),
    tasks: tasks.filter((task) => taskAssignedToPerson(task, ownerId)),
  };
}
