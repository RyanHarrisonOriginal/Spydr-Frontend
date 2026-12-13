import { format, startOfDay } from "date-fns";
import { Link } from "react-router-dom";
import { formatRelativeDue } from "@/domain/spydr/features/work/utils/workGridRows";
import type { CalendarDay } from "../utils/buildCalendarDays";
import type { OutlookMark } from "../utils/buildOutlookMarks";

interface OutlookAgendaProps {
  day: CalendarDay | null;
  marks: OutlookMark[];
  /** Team view: name the owner of each item. */
  ownerName?(ownerId: string | null): string;
}

export function OutlookAgenda({ day, marks, ownerName }: OutlookAgendaProps) {
  if (!day) return null;

  const heading = format(day.date, "EEE, MMM d");

  return (
    <aside className="outlook-agenda" aria-label={heading}>
      <div className="outlook-agenda-header">
        <h2 className="outlook-agenda-title">{heading}</h2>
        {marks.length > 0 ? (
          <span className="outlook-agenda-count">{marks.length}</span>
        ) : null}
      </div>
      {marks.length === 0 ? (
        <p className="outlook-agenda-empty">Nothing due.</p>
      ) : (
        <ul className="outlook-agenda-list">
          {marks.map((mark) => (
            <li key={mark.id}>
              <AgendaRow mark={mark} ownerName={ownerName} />
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}

function AgendaRow({
  mark,
  ownerName,
}: {
  mark: OutlookMark;
  ownerName?(ownerId: string | null): string;
}) {
  const relative = formatRelativeDue(
    mark.kind === "follow_up" ? startOfDay(mark.at) : mark.at
  );
  const when =
    mark.kind === "follow_up" ? format(mark.at, "h:mm a") : relative.label || relative.dateLabel;
  const meta = agendaMeta(mark, ownerName?.(mark.ownerId));

  return (
    <Link
      to={mark.href}
      className="outlook-agenda-row"
      data-kind={mark.kind}
      data-overdue={mark.overdue}
    >
      <span className="outlook-chip-tick" aria-hidden />
      <span className="outlook-agenda-copy">
        <span className="outlook-agenda-name">
          {mark.emoji ? `${mark.emoji} ` : ""}
          {mark.title}
        </span>
        {meta ? <span className="outlook-agenda-meta">{meta}</span> : null}
      </span>
      <span className="outlook-agenda-when">{when}</span>
    </Link>
  );
}

function agendaMeta(mark: OutlookMark, owner: string | undefined): string | null {
  let line: string;
  if (mark.kind === "project") {
    line = mark.status === "active" ? "Project due" : `Project due · ${mark.status}`;
  } else if (mark.kind === "due") {
    line = mark.context ? `Due · ${mark.context}` : "Due";
  } else {
    const waiting = mark.detail ? `Waiting on ${mark.detail}` : "Follow-up";
    line = mark.context ? `${mark.context} · ${waiting}` : waiting;
  }
  return owner ? `${line} · ${owner}` : line;
}
