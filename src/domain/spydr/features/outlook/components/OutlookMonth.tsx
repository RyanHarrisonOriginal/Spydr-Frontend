import { format } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import type { CalendarDay } from "../utils/buildCalendarDays";
import type { OutlookMark, OutlookMarkKind } from "../utils/buildOutlookMarks";

const VISIBLE_CHIPS = 3;

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

interface OutlookMonthProps {
  month: Date;
  days: CalendarDay[];
  marksByDay: Map<string, OutlookMark[]>;
  selectedDayKey: string;
  counts: { projects: number; dues: number; followUps: number };
  onSelectDay(dayKey: string): void;
  onPrevious(): void;
  onNext(): void;
  onToday(): void;
}

export function OutlookMonth({
  month,
  days,
  marksByDay,
  selectedDayKey,
  counts,
  onSelectDay,
  onPrevious,
  onNext,
  onToday,
}: OutlookMonthProps) {
  return (
    <section className="outlook-calendar" aria-label="Calendar">
      <div className="outlook-calendar-toolbar">
        <div className="outlook-month-nav">
          <button
            type="button"
            className="outlook-step"
            aria-label="Previous month"
            onClick={onPrevious}
          >
            <ChevronLeft />
          </button>
          <h2 className="outlook-month-title">{format(month, "MMMM yyyy")}</h2>
          <button
            type="button"
            className="outlook-step"
            aria-label="Next month"
            onClick={onNext}
          >
            <ChevronRight />
          </button>
          <button type="button" className="outlook-today" onClick={onToday}>
            Today
          </button>
        </div>
        <p className="outlook-month-tally">{formatMonthTally(counts)}</p>
      </div>

      <div className="outlook-legend">
        <LegendItem kind="project" label="Project due" />
        <LegendItem kind="due" label="Task due" />
        <LegendItem kind="follow_up" label="Follow-up" />
      </div>

      <div className="outlook-plate">
        <div className="outlook-weekdays" aria-hidden>
          {WEEKDAYS.map((label) => (
            <span key={label} className="outlook-weekday">
              {label}
            </span>
          ))}
        </div>
        <div className="outlook-grid" role="grid" aria-label={format(month, "MMMM yyyy")}>
          {days.map((day) => {
            const marks = marksByDay.get(day.key) ?? [];
            const visible = marks.slice(0, VISIBLE_CHIPS);
            const hidden = marks.length - visible.length;
            const selected = day.key === selectedDayKey;
            return (
              <div
                key={day.key}
                role="gridcell"
                className="outlook-day"
                data-in-month={day.inMonth}
                data-today={day.isToday}
                data-selected={selected}
                onClick={() => onSelectDay(day.key)}
              >
                <span className="outlook-day-num">{format(day.date, "d")}</span>
                <div className="outlook-day-marks">
                  {visible.map((mark) => (
                    <Link
                      key={mark.id}
                      to={mark.href}
                      className="outlook-chip"
                      data-kind={mark.kind}
                      data-overdue={mark.overdue}
                      title={markTitle(mark)}
                      onClick={(event) => event.stopPropagation()}
                    >
                      <span className="outlook-chip-tick" aria-hidden />
                      <span className="outlook-chip-label">
                        {mark.emoji ? `${mark.emoji} ` : ""}
                        {mark.title}
                      </span>
                    </Link>
                  ))}
                  {hidden > 0 ? (
                    <span className="outlook-more">+{hidden}</span>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function LegendItem({ kind, label }: { kind: OutlookMarkKind; label: string }) {
  return (
    <span className="outlook-legend-item">
      <span className="outlook-chip-tick" data-kind={kind} aria-hidden />
      {label}
    </span>
  );
}

function formatMonthTally(counts: {
  projects: number;
  dues: number;
  followUps: number;
}): string {
  const parts: string[] = [];
  if (counts.projects > 0) {
    parts.push(
      counts.projects === 1 ? "1 project due" : `${counts.projects} projects due`
    );
  }
  if (counts.dues > 0) {
    parts.push(counts.dues === 1 ? "1 task due" : `${counts.dues} tasks due`);
  }
  if (counts.followUps > 0) {
    parts.push(
      counts.followUps === 1 ? "1 follow-up" : `${counts.followUps} follow-ups`
    );
  }
  return parts.length > 0 ? parts.join(" · ") : "Nothing due this month";
}

function markTitle(mark: OutlookMark): string {
  const kind =
    mark.kind === "project"
      ? "Project due"
      : mark.kind === "follow_up"
        ? "Follow-up"
        : "Due";
  return mark.context ? `${kind} · ${mark.context} · ${mark.title}` : `${kind} · ${mark.title}`;
}
