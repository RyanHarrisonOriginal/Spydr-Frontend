import { PageHeader } from "@/domain/spydr/features/shared/components/PageHeader";
import {
  ErrorState,
  LoadingState,
} from "@/domain/spydr/features/shared/components/ListState";
import { usePageBreadcrumb } from "@/domain/spydr/features/shell/context/NavigationBreadcrumbContext";
import { Button } from "@/components/ui/button";
import { WorkPersonPicker } from "@/domain/spydr/features/work/components/WorkPersonPicker";
import { OutlookAgenda } from "../components/OutlookAgenda";
import { OutlookMonth } from "../components/OutlookMonth";
import { usePersonalOutlook } from "../hooks/usePersonalOutlook";
import "./personal-outlook-page.css";

export function PersonalOutlookPage() {
  const outlook = usePersonalOutlook();
  usePageBreadcrumb("Calendar");

  return (
    <div className="outlook-page absolute inset-0 flex min-h-0 flex-col overflow-y-auto">
      <PageHeader
        dense
        atmosphere={false}
        showBreadcrumbs={false}
        inlineMeta
        className="outlook-page-header"
        titleClassName="text-[24px] font-semibold tracking-[-0.03em] text-[var(--fg)]"
        title="Calendar"
        meta={
          <span className="outlook-page-kicker">Project dues and follow-ups</span>
        }
        actions={
          <div className="outlook-owner">
            <span className="outlook-owner-kicker">Owner</span>
            <WorkPersonPicker
              people={outlook.people}
              selectedPersonId={outlook.ownerId}
              onSelect={outlook.selectOwner}
              everyoneLabel="Team"
              dialogTitle="Owner"
              ariaLabel="Owner"
            />
          </div>
        }
      />

      {outlook.isLoading ? <LoadingState title="Loading calendar" /> : null}
      {outlook.isError ? (
        <ErrorState title="Calendar unavailable" description={outlook.errorMessage}>
          <Button type="button" size="sm" variant="outline" onClick={() => outlook.refetch()}>
            Retry
          </Button>
        </ErrorState>
      ) : null}

      {!outlook.isLoading && !outlook.isError ? (
        <div className="outlook-page-body">
          <OutlookMonth
            month={outlook.visibleMonth}
            days={outlook.days}
            marksByDay={outlook.marksByDay}
            selectedDayKey={outlook.selectedDay?.key ?? ""}
            counts={outlook.monthCounts}
            onSelectDay={outlook.selectDay}
            onPrevious={outlook.showPreviousMonth}
            onNext={outlook.showNextMonth}
            onToday={outlook.showToday}
          />
          <OutlookAgenda
            day={outlook.selectedDay}
            marks={outlook.selectedMarks}
            ownerName={outlook.ownerId ? undefined : outlook.ownerName}
          />
        </div>
      ) : null}
    </div>
  );
}
