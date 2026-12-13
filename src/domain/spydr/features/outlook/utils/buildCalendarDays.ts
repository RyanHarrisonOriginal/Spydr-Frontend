import {
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { toDateOnlyString } from "@/domain/spydr/utils/dateOnly";

export interface CalendarDay {
  key: string;
  date: Date;
  inMonth: boolean;
  isToday: boolean;
}

/** Sunday-start month grid, including the leading and trailing days. */
export function buildCalendarDays(month: Date, now = new Date()): CalendarDay[] {
  const start = startOfWeek(startOfMonth(month), { weekStartsOn: 0 });
  const end = endOfWeek(endOfMonth(month), { weekStartsOn: 0 });
  return eachDayOfInterval({ start, end }).map((date) => ({
    key: toDateOnlyString(date),
    date,
    inMonth: isSameMonth(date, month),
    isToday: isSameDay(date, now),
  }));
}
