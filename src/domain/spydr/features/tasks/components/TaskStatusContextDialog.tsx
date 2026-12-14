import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { Check, Search, X } from "lucide-react";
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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { StatusDot } from "@/domain/spydr/features/shared/components/StatusPrimitives";
import {
  useProjectsQuery,
  useTasksQuery,
} from "@/domain/spydr/features/shared/hooks/queries";
import { isClosedCollectionStatus } from "@/domain/spydr/utils/collectionVisibility";
import {
  followUpIsoToLocal,
  followUpLocalToIso,
  isTaskStatus,
  taskStatusLabels,
  type TaskStatus,
  type TaskStatusChange,
} from "@/domain/spydr/utils/taskStatus";
import type { ProjectNode, TaskNode } from "@/domain/spydr/utils/types";
import { cn } from "@/lib/utils";

const ALL_PROJECTS = "__all__";
const UNASSIGNED_PROJECT = "__unassigned__";

interface TaskStatusContextDialogProps {
  open: boolean;
  status: Extract<TaskStatus, "blocked" | "waiting">;
  excludeTaskId?: string;
  /** Project that owns the task being blocked. The task list opens on this project. */
  projectId?: string | null;
  initialBlockedByTaskId?: string | null;
  initialFollowUpAt?: string | null;
  initialWaitingNote?: string | null;
  onOpenChange(open: boolean): void;
  onConfirm(change: TaskStatusChange): void;
}

interface BlockerProjectOption {
  id: string;
  title: string;
  emoji: string | null;
  openCount: number;
}

function readTaskProjectId(task: Pick<TaskNode, "project">): string {
  return task.project?.id || UNASSIGNED_PROJECT;
}

function compareBlockerTasks(left: TaskNode, right: TaskNode): number {
  const leftClosed = isClosedCollectionStatus(left.status) ? 1 : 0;
  const rightClosed = isClosedCollectionStatus(right.status) ? 1 : 0;
  if (leftClosed !== rightClosed) return leftClosed - rightClosed;
  return left.title.localeCompare(right.title, undefined, { sensitivity: "base" });
}

function buildBlockerProjectRail({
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

function orderBlockerTasks(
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

function SearchField({
  value,
  onValueChange,
  onKeyDown,
  placeholder,
  ariaLabel,
  inputRef,
}: {
  value: string;
  onValueChange(value: string): void;
  onKeyDown?(event: React.KeyboardEvent<HTMLInputElement>): void;
  placeholder: string;
  ariaLabel: string;
  inputRef?: React.Ref<HTMLInputElement>;
}) {
  return (
    <div className="relative">
      <Search
        className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      <Input
        ref={inputRef}
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        aria-label={ariaLabel}
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        className={cn("h-8 pl-8 text-[13px]", value && "pr-8")}
      />
      {value ? (
        <button
          type="button"
          className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          aria-label={`Clear ${ariaLabel}`}
          onClick={() => onValueChange("")}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      ) : null}
    </div>
  );
}

function BlockedByTaskPicker({
  open,
  tasks,
  projects,
  tasksLoading,
  excludeTaskId,
  projectId,
  blockedByTaskId,
  onBlockedByTaskId,
  onCommit,
}: {
  open: boolean;
  tasks: TaskNode[];
  projects: ProjectNode[];
  tasksLoading: boolean;
  excludeTaskId?: string;
  projectId: string | null;
  blockedByTaskId: string;
  onBlockedByTaskId(taskId: string): void;
  onCommit(taskId: string): void;
}) {
  const taskSearchRef = useRef<HTMLInputElement>(null);
  const [scope, setScope] = useState(projectId || ALL_PROJECTS);
  const [projectQuery, setProjectQuery] = useState("");
  const [taskQuery, setTaskQuery] = useState("");
  const [showCompleted, setShowCompleted] = useState(false);
  const [cursor, setCursor] = useState(0);
  const [projectCursor, setProjectCursor] = useState(0);

  const chooseProject = (id: string, options?: { showCompleted?: boolean }) => {
    setScope(id);
    setProjectQuery("");
    setTaskQuery("");
    setShowCompleted(options?.showCompleted ?? false);
    setCursor(0);
    setProjectCursor(0);
    taskSearchRef.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    setScope(projectId || ALL_PROJECTS);
    setProjectQuery("");
    setTaskQuery("");
    setShowCompleted(false);
    setCursor(0);
    setProjectCursor(0);
    const focusSearch = () => taskSearchRef.current?.focus();
    const frame = requestAnimationFrame(focusSearch);
    const timer = window.setTimeout(focusSearch, 120);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [open, projectId]);

  const candidates = useMemo(
    () => tasks.filter((task) => task.id !== excludeTaskId),
    [excludeTaskId, tasks]
  );

  const projectTitles = useMemo(() => {
    const titles = new Map<string, string>();
    for (const project of projects) titles.set(project.id, project.title);
    for (const task of candidates) {
      if (task.project?.id && task.project.title && !titles.has(task.project.id)) {
        titles.set(task.project.id, task.project.title);
      }
    }
    return titles;
  }, [candidates, projects]);

  const readTitle = (id: string) => {
    if (id === ALL_PROJECTS) return "All projects";
    if (id === UNASSIGNED_PROJECT) return "No project";
    return projectTitles.get(id) ?? "Project";
  };

  const rail = useMemo(
    () =>
      buildBlockerProjectRail({
        tasks: candidates,
        projects,
        currentProjectId: projectId,
        projectQuery,
      }),
    [candidates, projectId, projectQuery, projects]
  );

  const projectCursorClamped = Math.min(
    projectCursor,
    Math.max(0, rail.length - 1)
  );

  const needle = taskQuery.trim().toLowerCase();
  const hiddenCompletedCount = useMemo(() => {
    if (needle || showCompleted) return 0;
    return candidates.filter((task) => {
      if (scope !== ALL_PROJECTS && readTaskProjectId(task) !== scope) return false;
      return isClosedCollectionStatus(task.status);
    }).length;
  }, [candidates, needle, scope, showCompleted]);

  const matchesOutsideScope = useMemo(() => {
    if (!needle || scope === ALL_PROJECTS) return 0;
    return candidates.filter((task) => {
      if (readTaskProjectId(task) === scope) return false;
      return task.title.toLowerCase().includes(needle);
    }).length;
  }, [candidates, needle, scope]);

  const ordered = useMemo(() => {
    const matched = candidates.filter((task) => {
      if (scope !== ALL_PROJECTS && readTaskProjectId(task) !== scope) return false;
      if (!needle && !showCompleted && isClosedCollectionStatus(task.status)) return false;
      if (!needle) return true;
      return task.title.toLowerCase().includes(needle);
    });
    const titleFor = (id: string) => {
      if (id === UNASSIGNED_PROJECT) return "No project";
      return projectTitles.get(id) ?? "Project";
    };
    return orderBlockerTasks(matched, scope, projectId, titleFor);
  }, [candidates, needle, projectId, projectTitles, scope, showCompleted]);

  const cursorClamped = Math.min(cursor, Math.max(0, ordered.length - 1));
  const scopeTitle = readTitle(scope);
  const scopeEmoji =
    scope === ALL_PROJECTS || scope === UNASSIGNED_PROJECT
      ? null
      : projects.find((project) => project.id === scope)?.details?.emoji ?? null;
  const selectedTask = tasks.find((task) => task.id === blockedByTaskId) ?? null;
  const selectedVisible = selectedTask
    ? ordered.some((task) => task.id === selectedTask.id)
    : false;

  const moveCursor = (next: number) => {
    if (ordered.length === 0) return;
    const clamped = Math.max(0, Math.min(ordered.length - 1, next));
    setCursor(clamped);
    const task = ordered[clamped];
    if (!task) return;
    document.getElementById(`blocker-task-${task.id}`)?.scrollIntoView({ block: "nearest" });
  };

  const chooseCursorTask = () => {
    const task = ordered[cursorClamped];
    if (!task) return;
    if (task.id === blockedByTaskId) onCommit(task.id);
    else onBlockedByTaskId(task.id);
  };

  const onProjectSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (rail.length === 0) return;
      const next =
        event.key === "ArrowDown"
          ? Math.min(rail.length - 1, projectCursorClamped + 1)
          : Math.max(0, projectCursorClamped - 1);
      setProjectCursor(next);
      const item = rail[next];
      if (item) {
        document.getElementById(`blocker-project-${item.id}`)?.scrollIntoView({
          block: "nearest",
        });
      }
      return;
    }
    if (event.key !== "Enter") return;
    event.preventDefault();
    const item = rail[projectCursorClamped];
    if (!item) {
      taskSearchRef.current?.focus();
      return;
    }
    if (item.id === scope && !projectQuery.trim()) {
      taskSearchRef.current?.focus();
      return;
    }
    chooseProject(item.id);
  };

  const onTaskSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      moveCursor(cursorClamped + 1);
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      moveCursor(cursorClamped - 1);
      return;
    }
    if (event.key === "Home") {
      event.preventDefault();
      moveCursor(0);
      return;
    }
    if (event.key === "End") {
      event.preventDefault();
      moveCursor(ordered.length - 1);
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      chooseCursorTask();
    }
  };

  let lastGroupId: string | null = null;

  return (
    <div className="flex min-h-0 flex-1 flex-col border-t border-white/10 md:grid md:grid-cols-[15rem_minmax(0,1fr)]">
      <div className="flex max-h-[38%] min-h-0 flex-col border-b border-white/10 md:max-h-none md:border-b-0 md:border-r">
        <div className="shrink-0 p-2">
          <SearchField
            value={projectQuery}
            onValueChange={(value) => {
              setProjectQuery(value);
              setProjectCursor(0);
            }}
            onKeyDown={onProjectSearchKeyDown}
            placeholder="Search projects"
            ariaLabel="Search projects"
          />
        </div>
        <div
          role="listbox"
          aria-label="Projects"
          className="min-h-0 flex-1 overflow-y-auto"
        >
          {tasksLoading ? (
            <p className="px-3 py-2 text-[12px] text-muted-foreground">Loading tasks…</p>
          ) : rail.length === 0 ? (
            <p className="px-3 py-2 text-[12px] text-muted-foreground">No projects match.</p>
          ) : (
            rail.map((item, index) => {
              const selected = item.id === scope;
              const marked = index === projectCursorClamped && item.id !== scope;
              return (
                <button
                  key={item.id}
                  id={`blocker-project-${item.id}`}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  className={cn(
                    "flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-[13px] hover:bg-muted/40",
                    marked && "bg-muted/35",
                    selected && "bg-muted/70",
                    item.id === projectId && "border-l-2 border-l-highlight pl-2"
                  )}
                  onClick={() => chooseProject(item.id)}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">
                      {item.emoji ? `${item.emoji} ` : null}
                      {item.title}
                    </span>
                    {item.id === projectId ? (
                      <span className="block text-[10px] leading-tight text-muted-foreground">
                        Current project
                      </span>
                    ) : null}
                  </span>
                  <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
                    {item.openCount}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col">
        <div className="shrink-0 space-y-2 p-2 pb-0">
          <SearchField
            inputRef={taskSearchRef}
            value={taskQuery}
            onValueChange={(value) => {
              setTaskQuery(value);
              setCursor(0);
            }}
            onKeyDown={onTaskSearchKeyDown}
            placeholder="Search tasks"
            ariaLabel="Search tasks"
          />
          <div className="flex items-baseline justify-between gap-3 px-1 pb-2">
            <p className="min-w-0 truncate text-[12px] font-medium text-foreground">
              {scopeEmoji ? `${scopeEmoji} ` : null}
              {scopeTitle}
            </p>
            <p className="shrink-0 text-[11px] text-muted-foreground">
              {scope === projectId && projectId ? "Current project · " : null}
              {ordered.length === 1 ? "1 task" : `${ordered.length} tasks`}
            </p>
          </div>
        </div>

        {selectedTask && !selectedVisible ? (
          <div className="mx-2 mb-1 flex items-center gap-2 rounded-md bg-muted/50 px-2.5 py-1.5">
            <Check className="h-3.5 w-3.5 shrink-0" aria-hidden />
            <span className="min-w-0 flex-1 truncate text-[12px]">{selectedTask.title}</span>
            <button
              type="button"
              className="shrink-0 text-[12px] text-muted-foreground hover:text-foreground"
              onClick={() =>
                chooseProject(readTaskProjectId(selectedTask), {
                  showCompleted: isClosedCollectionStatus(selectedTask.status),
                })
              }
            >
              Show
            </button>
          </div>
        ) : null}

        <div
          role="listbox"
          aria-label={`Tasks in ${scopeTitle}`}
          className="min-h-0 flex-1 overflow-y-auto"
        >
          {tasksLoading ? (
            <p className="px-3 py-6 text-center text-[12px] text-muted-foreground">
              Loading tasks…
            </p>
          ) : ordered.length === 0 ? (
            <div className="px-3 py-6 text-center">
              <p className="text-[13px] text-muted-foreground">
                {needle
                  ? `No tasks match “${taskQuery.trim()}” in ${scopeTitle}.`
                  : scope === projectId
                    ? "No other open tasks in this project."
                    : "No open tasks here."}
              </p>
              {matchesOutsideScope > 0 ? (
                <button
                  type="button"
                  className="mt-2 text-[12px] text-foreground underline-offset-2 hover:underline"
                  onClick={() => {
                    setScope(ALL_PROJECTS);
                    setProjectQuery("");
                    setCursor(0);
                  }}
                >
                  {matchesOutsideScope === 1
                    ? "1 match in another project"
                    : `${matchesOutsideScope} matches in other projects`}
                </button>
              ) : null}
            </div>
          ) : (
            ordered.map((task, index) => {
              const groupId = readTaskProjectId(task);
              const showGroup = scope === ALL_PROJECTS && groupId !== lastGroupId;
              lastGroupId = groupId;
              const closed = isClosedCollectionStatus(task.status);
              const selected = task.id === blockedByTaskId;
              return (
                <Fragment key={task.id}>
                  {showGroup ? (
                    <div className="sticky top-0 z-[1] border-b border-white/5 bg-card/95 px-3 py-1 text-[11px] font-medium text-muted-foreground backdrop-blur-sm">
                      {readTitle(groupId)}
                      {groupId === projectId ? (
                        <span className="ml-2 font-normal">Current</span>
                      ) : null}
                    </div>
                  ) : null}
                  <button
                    id={`blocker-task-${task.id}`}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    className={cn(
                      "flex w-full items-center gap-2 px-3 py-1.5 text-left text-[13px] hover:bg-muted/40",
                      index === cursorClamped && "bg-muted/35",
                      selected && "bg-muted/70",
                      closed && "text-muted-foreground"
                    )}
                    onMouseEnter={() => setCursor(index)}
                    onClick={() => {
                      onBlockedByTaskId(task.id);
                      setCursor(index);
                    }}
                    onDoubleClick={() => onCommit(task.id)}
                  >
                    <StatusDot status={task.status} className="shrink-0" />
                    <span className="min-w-0 flex-1 truncate">{task.title}</span>
                    <span className="shrink-0 text-[11px] text-muted-foreground">
                      {isTaskStatus(task.status) ? taskStatusLabels[task.status] : task.status}
                    </span>
                    {selected ? (
                      <Check className="h-3.5 w-3.5 shrink-0" aria-hidden />
                    ) : (
                      <span className="w-3.5 shrink-0" aria-hidden />
                    )}
                  </button>
                </Fragment>
              );
            })
          )}
          {hiddenCompletedCount > 0 ? (
            <button
              type="button"
              className="w-full px-3 py-2 text-left text-[12px] text-muted-foreground hover:bg-muted/40 hover:text-foreground"
              onClick={() => setShowCompleted(true)}
            >
              Show {hiddenCompletedCount} completed
            </button>
          ) : null}
          {showCompleted && !needle ? (
            <button
              type="button"
              className="w-full px-3 py-2 text-left text-[12px] text-muted-foreground hover:bg-muted/40 hover:text-foreground"
              onClick={() => setShowCompleted(false)}
            >
              Hide completed
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function TaskStatusContextDialog({
  open,
  status,
  excludeTaskId,
  projectId,
  initialBlockedByTaskId,
  initialFollowUpAt,
  initialWaitingNote,
  onOpenChange,
  onConfirm,
}: TaskStatusContextDialogProps) {
  const tasksQuery = useTasksQuery();
  const projectsQuery = useProjectsQuery();
  const [blockedByTaskId, setBlockedByTaskId] = useState(initialBlockedByTaskId ?? "");
  const [followUpLocal, setFollowUpLocal] = useState(followUpIsoToLocal(initialFollowUpAt));
  const [waitingNote, setWaitingNote] = useState(initialWaitingNote ?? "");
  const currentProjectId = projectId || null;
  const replacingBlocker = Boolean(initialBlockedByTaskId);

  useEffect(() => {
    if (!open) return;
    setBlockedByTaskId(initialBlockedByTaskId ?? "");
    setFollowUpLocal(followUpIsoToLocal(initialFollowUpAt));
    setWaitingNote(initialWaitingNote ?? "");
  }, [open, initialBlockedByTaskId, initialFollowUpAt, initialWaitingNote]);

  const selectedBlocker = useMemo(
    () => (tasksQuery.data ?? []).find((task) => task.id === blockedByTaskId) ?? null,
    [blockedByTaskId, tasksQuery.data]
  );

  const canConfirm =
    status === "blocked" ? blockedByTaskId.length > 0 : followUpLocal.length > 0;

  const confirmBlocked = (taskId: string) => {
    if (!taskId) return;
    onConfirm({ status: "blocked", blockedByTaskId: taskId });
  };

  const confirm = () => {
    if (status === "blocked") {
      confirmBlocked(blockedByTaskId);
      return;
    }
    const followUpAt = followUpLocalToIso(followUpLocal);
    if (!followUpAt) return;
    onConfirm({
      status,
      followUpAt,
      waitingNote: waitingNote.trim() ? waitingNote.trim() : null,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={
          status === "blocked"
            ? "flex h-full max-h-[100dvh] flex-col gap-0 overflow-hidden p-0 md:h-[min(40rem,85dvh)] md:max-h-[85dvh] md:max-w-2xl md:p-0"
            : "sm:max-w-md"
        }
        onOpenAutoFocus={(event) => {
          if (status === "blocked") event.preventDefault();
        }}
      >
        <DialogHeader
          className={
            status === "blocked"
              ? "shrink-0 space-y-1 px-4 pb-3 pr-12 pt-4 text-left"
              : undefined
          }
        >
          <DialogTitle className={status === "blocked" ? "text-[16px]" : undefined}>
            {status === "blocked" ? "Blocked by" : "Mark as waiting"}
          </DialogTitle>
          <DialogDescription className={status === "blocked" ? "text-[13px]" : undefined}>
            {status === "blocked"
              ? "Pick the task that has to finish first."
              : "Set when to follow up. A note is optional."}
          </DialogDescription>
        </DialogHeader>

        {status === "blocked" ? (
          <BlockedByTaskPicker
            open={open}
            tasks={tasksQuery.data ?? []}
            projects={projectsQuery.data ?? []}
            tasksLoading={tasksQuery.isLoading}
            excludeTaskId={excludeTaskId}
            projectId={currentProjectId}
            blockedByTaskId={blockedByTaskId}
            onBlockedByTaskId={setBlockedByTaskId}
            onCommit={confirmBlocked}
          />
        ) : (
          <div className="grid gap-4">
            <div className="space-y-2">
              <Label htmlFor="follow-up-at">Follow-up time</Label>
              <Input
                id="follow-up-at"
                type="datetime-local"
                value={followUpLocal}
                onChange={(event) => setFollowUpLocal(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="waiting-note">Note</Label>
              <Textarea
                id="waiting-note"
                value={waitingNote}
                onChange={(event) => setWaitingNote(event.target.value)}
                placeholder="What are you waiting on?"
                rows={3}
              />
            </div>
          </div>
        )}

        <DialogFooter
          className={
            status === "blocked"
              ? "shrink-0 flex-col gap-3 border-t border-white/10 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:space-x-0"
              : undefined
          }
        >
          {status === "blocked" ? (
            <p className="min-w-0 flex-1 truncate text-left text-[12px] text-muted-foreground">
              {selectedBlocker ? (
                <>
                  <span className="text-foreground">{selectedBlocker.title}</span>
                  {selectedBlocker.project?.title
                    ? ` · ${selectedBlocker.project.title}`
                    : null}
                </>
              ) : (
                "Select the blocking task"
              )}
            </p>
          ) : null}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="button" size="sm" disabled={!canConfirm} onClick={confirm}>
              {status === "blocked" ? (replacingBlocker ? "Update blocker" : "Block task") : "Save"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
