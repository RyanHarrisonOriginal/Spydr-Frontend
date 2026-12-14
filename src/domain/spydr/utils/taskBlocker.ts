export function blockerPath(blocker: {
  id: string;
  nodeType?: string | null;
}): string {
  return blocker.nodeType === "project"
    ? `/projects/${blocker.id}`
    : `/tasks/${blocker.id}`;
}
