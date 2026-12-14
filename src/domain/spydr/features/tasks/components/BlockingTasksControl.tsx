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
import { StatusDot } from "@/domain/spydr/features/shared/components/StatusPrimitives";
import {
  useProjectsQuery,
  useTasksQuery,
} from "@/domain/spydr/features/shared/hooks/queries";
import { isClosedCollectionStatus } from "@/domain/spydr/utils/collectionVisibility";
import { isTaskStatus, taskStatusLabels } from "@/domain/spydr/utils/taskStatus";
import type { TaskNode } from "@/domain/spydr/utils/types";
import { cn } from "@/lib/utils";
import { useSetDownstreamBlocksMutation } from "../hooks/useSetDownstreamBlocksMutation";
import {
  ALL_PROJECTS,
  UNASSIGNED_PROJECT,
  buildBlockerProjectRail,
  orderBlockerTasks,
  readTaskBlockerId,
  readTaskProjectId,
} from "./blockerTaskSet";

interface BlockingTasksControlProps {
  blockerNodeId: string;
  blockerKind: "task" | "project";
  projectId?: string | null;
  excludeTaskId?: string;
  className?: string;
}

function sameSet(left: readonly string[], right: readonly string[]): boolean {
  if (left.length !== right.length) return false;
  const ids = new Set(left);
  return right.every((id) => ids.has(id));
}

function blockingLabel(tasks: TaskNode[]): string {
  const first = tasks[0];
  if (!first) return "None";
  if (tasks.length === 1) return first.title;
  return `${first.title} +${tasks.length - 1}`;
}

export function BlockingTasksControl({
  blockerNodeId,
  blockerKind,
  projectId,
  excludeTaskId,
  className,
}: BlockingTasksControlProps) {
  const tasksQuery = useTasksQuery();
  const [open, setOpen] = useState(false);
  const blockedTasks = useMemo(
    () =>
      (tasksQuery.data ?? []).filter(
        (task) => readTaskBlockerId(task) === blockerNodeId
      ),
    [blockerNodeId, tasksQuery.data]
  );

  return (
    <>
      <button
        type="button"
        className={cn(
          "truncate text-left",
          blockedTasks.length === 0 && "project-detail-prop-empty",
          className
        )}
        onClick={() => setOpen(true)}
      >
        {blockingLabel(blockedTasks)}
      </button>
      {open ? (
        <BlockingTasksDialog
          open
          blockerNodeId={blockerNodeId}
          blockerKind={blockerKind}
          projectId={projectId || null}
          excludeTaskId={excludeTaskId}
          tasks={tasksQuery.data ?? []}
          tasksLoading={tasksQuery.isLoading}
          initialTaskIds={blockedTasks.map((task) => task.id)}
          onOpenChange={setOpen}
        />
      ) : null}
    </>
  );
}

function BlockingTasksDialog({
  open,
  blockerNodeId,
  blockerKind,
  projectId,
  excludeTaskId,
  tasks,
  tasksLoading,
  initialTaskIds,
  onOpenChange,
}: {
  open: boolean;
  blockerNodeId: string;
  blockerKind: "task" | "project";
  projectId: string | null;
  excludeTaskId?: string;
  tasks: TaskNode[];
  tasksLoading: boolean;
  initialTaskIds: string[];
  onOpenChange(open: boolean): void;
}) {
  const projectsQuery = useProjectsQuery();
  const saveBlocks = useSetDownstreamBlocksMutation();
  const taskSearchRef = useRef<HTMLInputElement>(null);
  const [scope, setScope] = useState(projectId || ALL_PROJECTS);
  const [projectQuery, setProjectQuery] = useState("");
  const [taskQuery, setTaskQuery] = useState("");
  const [showCompleted, setShowCompleted] = useState(false);
  const [selectedIds, setSelectedIds] = useState(initialTaskIds);
  const [cursor, setCursor] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const initialKey = initialTaskIds.join("\0");

  useEffect(() => {
    if (!open) return;
    setScope(projectId || ALL_PROJECTS);
    setProjectQuery("");
    setTaskQuery("");
    setShowCompleted(false);
    setSelectedIds(initialKey ? initialKey.split("\0") : []);
    setCursor(0);
    setError(null);
    const frame = requestAnimationFrame(() => taskSearchRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [initialKey, open, projectId]);

  const projects = projectsQuery.data ?? [];
  const candidates = useMemo(
    () => tasks.filter((task) => task.id !== excludeTaskId && task.id !== blockerNodeId),
    [blockerNodeId, excludeTaskId, tasks]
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

  const needle = taskQuery.trim().toLowerCase();
  const ordered = useMemo(() => {
    const matched = candidates.filter((task) => {
      if (scope !== ALL_PROJECTS && readTaskProjectId(task) !== scope) return false;
      if (!needle && !showCompleted && isClosedCollectionStatus(task.status)) return false;
      if (!needle) return true;
      return task.title.toLowerCase().includes(needle);
    });
    return orderBlockerTasks(matched, scope, projectId, readTitle);
  }, [candidates, needle, projectId, projectTitles, scope, showCompleted]);

  const hiddenCompletedCount = useMemo(() => {
    if (needle || showCompleted) return 0;
    return candidates.filter((task) => {
      if (scope !== ALL_PROJECTS && readTaskProjectId(task) !== scope) return false;
      return isClosedCollectionStatus(task.status);
    }).length;
  }, [candidates, needle, scope, showCompleted]);

  const selectedTasks = selectedIds
    .map((id) => tasks.find((task) => task.id === id))
    .filter((task): task is TaskNode => Boolean(task));
  const cursorClamped = Math.min(cursor, Math.max(0, ordered.length - 1));
  const unchanged = sameSet(selectedIds, initialTaskIds);

  const toggleTask = (taskId: string) => {
    setSelectedIds((current) =>
      current.includes(taskId)
        ? current.filter((id) => id !== taskId)
        : [...current, taskId]
    );
  };

  const save = () => {
    setError(null);
    saveBlocks.mutate(
      { blockerNodeId, taskIds: selectedIds },
      {
        onSuccess: () => onOpenChange(false),
        onError: (saveError) => {
          const message = saveError instanceof Error ? saveError.message : "";
          setError(message.replace(/^HTTP \d+:\s*/, "") || "Couldn't update the blocked tasks");
        },
      }
    );
  };

  let lastGroupId: string | null = null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="flex h-full max-h-[100dvh] flex-col gap-0 overflow-hidden p-0 md:h-[min(40rem,85dvh)] md:max-h-[85dvh] md:max-w-2xl md:p-0"
        onOpenAutoFocus={(event) => event.preventDefault()}
      >
        <DialogHeader className="shrink-0 space-y-1 px-4 pb-3 pr-12 pt-4 text-left">
          <DialogTitle className="text-[16px]">Blocking</DialogTitle>
          <DialogDescription className="text-[13px]">
            {blockerKind === "project"
              ? "Tasks you pick stay blocked until this project is finished."
              : "Tasks you pick stay blocked until this task is finished."}
          </DialogDescription>
        </DialogHeader>

        <div className="flex min-h-0 flex-1 flex-col border-t border-white/10 md:grid md:grid-cols-[15rem_minmax(0,1fr)]">
          <div className="flex max-h-[38%] min-h-0 flex-col border-b border-white/10 md:max-h-none md:border-b-0 md:border-r">
            <div className="shrink-0 p-2">
              <SearchBox
                value={projectQuery}
                onValueChange={setProjectQuery}
                placeholder="Search projects"
                ariaLabel="Search projects"
              />
            </div>
            <div role="listbox" aria-label="Projects" className="min-h-0 flex-1 overflow-y-auto">
              {rail.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={cn(
                    "flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-[13px] hover:bg-muted/40",
                    item.id === scope && "bg-muted/70",
                    item.id === projectId && "border-l-2 border-l-highlight pl-2"
                  )}
                  onClick={() => {
                    setScope(item.id);
                    setProjectQuery("");
                    setTaskQuery("");
                    setCursor(0);
                    taskSearchRef.current?.focus();
                  }}
                >
                  <span className="min-w-0 flex-1 truncate">
                    {item.emoji ? `${item.emoji} ` : null}
                    {item.title}
                  </span>
                  <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
                    {item.openCount}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex min-h-0 flex-1 flex-col">
            <div className="shrink-0 space-y-2 p-2 pb-0">
              <SearchBox
                inputRef={taskSearchRef}
                value={taskQuery}
                onValueChange={(value) => {
                  setTaskQuery(value);
                  setCursor(0);
                }}
                onKeyDown={(event) => {
                  if (event.key === "ArrowDown") {
                    event.preventDefault();
                    setCursor((index) => Math.min(ordered.length - 1, index + 1));
                  } else if (event.key === "ArrowUp") {
                    event.preventDefault();
                    setCursor((index) => Math.max(0, index - 1));
                  } else if (event.key === "Enter") {
                    event.preventDefault();
                    const task = ordered[cursorClamped];
                    if (task) toggleTask(task.id);
                  }
                }}
                placeholder="Search tasks"
                ariaLabel="Search tasks"
              />
              <div className="flex items-baseline justify-between gap-3 px-1 pb-2">
                <p className="min-w-0 truncate text-[12px] font-medium">{readTitle(scope)}</p>
                <p className="shrink-0 text-[11px] text-muted-foreground">
                  {selectedIds.length === 1
                    ? "1 selected"
                    : `${selectedIds.length} selected`}
                </p>
              </div>
            </div>

            {selectedTasks.length > 0 ? (
              <div className="flex shrink-0 flex-wrap gap-1 px-2 pb-2">
                {selectedTasks.map((task) => (
                  <button
                    key={task.id}
                    type="button"
                    className="inline-flex max-w-full items-center gap-1 rounded-md bg-muted/70 px-2 py-1 text-[12px]"
                    onClick={() => toggleTask(task.id)}
                  >
                    <span className="truncate">{task.title}</span>
                    <X className="h-3 w-3 shrink-0 text-muted-foreground" aria-hidden />
                  </button>
                ))}
              </div>
            ) : null}

            <div role="listbox" aria-label="Tasks to block" className="min-h-0 flex-1 overflow-y-auto">
              {tasksLoading ? (
                <p className="px-3 py-6 text-center text-[12px] text-muted-foreground">
                  Loading tasks…
                </p>
              ) : ordered.length === 0 ? (
                <p className="px-3 py-6 text-center text-[13px] text-muted-foreground">
                  {needle ? "No tasks match." : "No open tasks here."}
                </p>
              ) : (
                ordered.map((task, index) => {
                  const groupId = readTaskProjectId(task);
                  const showGroup = scope === ALL_PROJECTS && groupId !== lastGroupId;
                  lastGroupId = groupId;
                  const selected = selectedIds.includes(task.id);
                  const otherBlockerId = readTaskBlockerId(task);
                  const otherBlocker =
                    otherBlockerId && otherBlockerId !== blockerNodeId
                      ? task.blockedBy?.title
                      : null;
                  return (
                    <Fragment key={task.id}>
                      {showGroup ? (
                        <div className="sticky top-0 z-[1] border-b border-white/5 bg-card/95 px-3 py-1 text-[11px] font-medium text-muted-foreground">
                          {readTitle(groupId)}
                        </div>
                      ) : null}
                      <button
                        type="button"
                        role="option"
                        aria-selected={selected}
                        className={cn(
                          "flex w-full items-center gap-2 px-3 py-1.5 text-left text-[13px] hover:bg-muted/40",
                          index === cursorClamped && "bg-muted/35",
                          selected && "bg-muted/70"
                        )}
                        onMouseEnter={() => setCursor(index)}
                        onClick={() => toggleTask(task.id)}
                      >
                        <StatusDot status={task.status} className="shrink-0" />
                        <span className="min-w-0 flex-1 truncate">{task.title}</span>
                        <span className="shrink-0 text-[11px] text-muted-foreground">
                          {otherBlocker
                            ? `Blocked by ${otherBlocker}`
                            : isTaskStatus(task.status)
                              ? taskStatusLabels[task.status]
                              : task.status}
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
            </div>
          </div>
        </div>

        <DialogFooter className="shrink-0 flex-col gap-3 border-t border-white/10 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:space-x-0">
          <p className="min-w-0 flex-1 truncate text-left text-[12px] text-muted-foreground">
            {error ??
              (selectedIds.length === 0
                ? "No tasks blocked"
                : "Each selected task is marked blocked")}
          </p>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={unchanged || saveBlocks.isPending}
              onClick={save}
            >
              {saveBlocks.isPending ? "Saving…" : "Save"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function SearchBox({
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
