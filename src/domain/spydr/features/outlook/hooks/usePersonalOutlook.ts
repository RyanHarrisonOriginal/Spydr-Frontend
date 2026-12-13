import { useEffect, useMemo, useState } from "react";
import { addMonths, format, isSameMonth, startOfMonth } from "date-fns";
import { useSearchParams } from "react-router-dom";
import { useCurrentUserPerson } from "@/domain/spydr/features/people/context/CurrentUserPersonContext";
import {
  usePeopleQuery,
  useProjectsQuery,
  useTasksQuery,
} from "@/domain/spydr/features/shared/hooks/queries";
import { parseDateOnly, toDateOnlyString } from "@/domain/spydr/utils/dateOnly";
import { formatPerson } from "@/domain/spydr/utils/projectPersonas";
import { buildCalendarDays } from "../utils/buildCalendarDays";
import {
  buildOutlookMarks,
  countMarksInMonth,
  groupMarksByDay,
  type OutlookMark,
} from "../utils/buildOutlookMarks";
import { filterCalendarByOwner } from "../utils/filterCalendarByOwner";

export function usePersonalOutlook() {
  const projectsQuery = useProjectsQuery();
  const tasksQuery = useTasksQuery();
  const peopleQuery = usePeopleQuery();
  const { currentUserPersonId } = useCurrentUserPerson();
  const [params, setParams] = useSearchParams();
  const ownerParam = params.get("owner");
  const ownerId = ownerParam && ownerParam.length > 0 ? ownerParam : null;
  const [visibleMonth, setVisibleMonth] = useState(() => startOfMonth(new Date()));
  const [selectedDayKey, setSelectedDayKey] = useState(() =>
    toDateOnlyString(new Date())
  );

  const isLoading = projectsQuery.isLoading || tasksQuery.isLoading;
  const isError = projectsQuery.isError || tasksQuery.isError;
  const errorMessage =
    (projectsQuery.error instanceof Error && projectsQuery.error.message) ||
    (tasksQuery.error instanceof Error && tasksQuery.error.message) ||
    "Failed to load calendar";

  const people = peopleQuery.data ?? [];

  useEffect(() => {
    if (!ownerId || peopleQuery.isLoading || !peopleQuery.data) return;
    if (peopleQuery.data.some((person) => person.id === ownerId)) return;
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        next.delete("owner");
        return next;
      },
      { replace: true }
    );
  }, [ownerId, peopleQuery.data, peopleQuery.isLoading, setParams]);

  const marks = useMemo(() => {
    const scoped = filterCalendarByOwner(
      projectsQuery.data ?? [],
      tasksQuery.data ?? [],
      ownerId
    );
    return buildOutlookMarks(scoped.projects, scoped.tasks);
  }, [ownerId, projectsQuery.data, tasksQuery.data]);
  const days = useMemo(() => buildCalendarDays(visibleMonth), [visibleMonth]);
  const marksByDay = useMemo(() => groupMarksByDay(marks), [marks]);
  const monthKey = format(visibleMonth, "yyyy-MM");
  const monthCounts = useMemo(
    () => countMarksInMonth(marks, monthKey),
    [marks, monthKey]
  );

  const selectedDay =
    days.find((day) => day.key === selectedDayKey) ??
    (() => {
      const date = parseDateOnly(selectedDayKey);
      return date
        ? {
            key: selectedDayKey,
            date,
            inMonth: isSameMonth(date, visibleMonth),
            isToday: selectedDayKey === toDateOnlyString(new Date()),
          }
        : null;
    })();

  const selectedMarks: OutlookMark[] = marksByDay.get(selectedDayKey) ?? [];

  const showMonth = (month: Date) => {
    const next = startOfMonth(month);
    setVisibleMonth(next);
    const today = new Date();
    setSelectedDayKey(
      isSameMonth(today, next)
        ? toDateOnlyString(today)
        : toDateOnlyString(next)
    );
  };

  return {
    isLoading,
    isError,
    errorMessage,
    refetch() {
      void projectsQuery.refetch();
      void tasksQuery.refetch();
    },
    people,
    ownerId,
    selectOwner(nextOwnerId: string | null) {
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          if (!nextOwnerId) next.delete("owner");
          else next.set("owner", nextOwnerId);
          return next;
        },
        { replace: true }
      );
    },
    ownerName(markOwnerId: string | null) {
      if (!markOwnerId) return "Unassigned";
      const person = people.find((entry) => entry.id === markOwnerId);
      if (!person) return "Unassigned";
      return formatPerson(person, currentUserPersonId).label;
    },
    visibleMonth,
    days,
    marksByDay,
    monthCounts,
    selectedDay,
    selectedMarks,
    selectDay: setSelectedDayKey,
    showPreviousMonth() {
      showMonth(addMonths(visibleMonth, -1));
    },
    showNextMonth() {
      showMonth(addMonths(visibleMonth, 1));
    },
    showToday() {
      showMonth(new Date());
    },
  };
}
