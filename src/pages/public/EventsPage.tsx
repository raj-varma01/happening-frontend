import { useEffect, useMemo, useState } from "react";
import { CalendarDays } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { EmptyState } from "../../components/common/EmptyState";
import { ErrorState } from "../../components/common/ErrorState";
import { LoadingState } from "../../components/common/LoadingState";
import { EventFilters } from "../../components/events/EventFilters";
import { EventPagination } from "../../components/events/EventPagination";
import { Button } from "../../components/ui/Button";
import { EventCard } from "../../components/events/EventCard";
import type { PublicEventFilterValues } from "../../features/events/event.schemas";
import {
  fetchPublicEvents,
  selectPublicEvents,
  selectPublicEventsError,
  selectPublicEventsStatus,
} from "../../features/events/eventsSlice";
import {
  readPublicEventFilters,
  serializePublicEventFilters,
  toPublicEventQuery,
  validatePublicEventFilters,
} from "../../utils/event-filter.utils";
import {
  PUBLIC_EVENT_DISPLAY_PAGE_SIZE,
  PUBLIC_EVENT_REQUEST_LIMIT,
  getNextPublicEventOffset,
  getPreviousPublicEventOffset,
  getPublicEventPageNumber,
  parsePublicEventOffset,
  updatePublicEventPaginationParams,
} from "../../utils/event-pagination.utils";

export function EventsPage() {
  const dispatch = useAppDispatch();
  const [searchParams, setSearchParams] = useSearchParams();
  const events = useAppSelector(selectPublicEvents);
  const status = useAppSelector(selectPublicEventsStatus);
  const error = useAppSelector(selectPublicEventsError);
  const [retryAttempt, setRetryAttempt] = useState(0);
  const [activeQueryKey, setActiveQueryKey] = useState<string | null>(null);

  const searchParamsString = searchParams.toString();
  const parsedFilters = useMemo(
    () => readPublicEventFilters(new URLSearchParams(searchParamsString)),
    [searchParamsString],
  );
  const currentOffset = useMemo(
    () => parsePublicEventOffset(new URLSearchParams(searchParamsString)),
    [searchParamsString],
  );
  const filterValidation = useMemo(
    () => validatePublicEventFilters(parsedFilters),
    [parsedFilters],
  );
  const appliedFilters = filterValidation.values;
  const appliedLocation = appliedFilters.location;
  const appliedFromDate = appliedFilters.fromDate;
  const appliedToDate = appliedFilters.toDate;
  const canonicalSearchParams = useMemo(
    () =>
      updatePublicEventPaginationParams(
        serializePublicEventFilters(
          new URLSearchParams(searchParamsString),
          appliedFilters,
        ),
        currentOffset,
      ),
    [appliedFilters, currentOffset, searchParamsString],
  );
  const canonicalSearchParamsString = canonicalSearchParams.toString();
  const shouldNormalizeUrl = canonicalSearchParamsString !== searchParamsString;
  const shouldNormalizeQuery = useMemo(() => {
    const currentParams = new URLSearchParams(searchParamsString);
    const queryParameterNames = ["location", "from", "to", "offset"] as const;

    return queryParameterNames.some(
      (parameterName) =>
        JSON.stringify(currentParams.getAll(parameterName)) !==
        JSON.stringify(canonicalSearchParams.getAll(parameterName)),
    );
  }, [canonicalSearchParams, searchParamsString]);
  const query = useMemo(
    () => ({
      ...toPublicEventQuery({
        location: appliedLocation,
        fromDate: appliedFromDate,
        toDate: appliedToDate,
      }),
      limit: PUBLIC_EVENT_REQUEST_LIMIT,
      offset: currentOffset,
    }),
    [appliedFromDate, appliedLocation, appliedToDate, currentOffset],
  );
  const queryKey = useMemo(
    () =>
      JSON.stringify([
        appliedLocation,
        appliedFromDate,
        appliedToDate,
        currentOffset,
      ]),
    [appliedFromDate, appliedLocation, appliedToDate, currentOffset],
  );

  useEffect(() => {
    if (!shouldNormalizeUrl) {
      return;
    }

    setSearchParams(canonicalSearchParams, { replace: true });
  }, [canonicalSearchParams, setSearchParams, shouldNormalizeUrl]);

  useEffect(() => {
    if (shouldNormalizeQuery) {
      return;
    }

    setActiveQueryKey(queryKey);
    const request = dispatch(fetchPublicEvents(query));

    return () => {
      request.abort();
    };
  }, [dispatch, query, queryKey, retryAttempt, shouldNormalizeQuery]);

  const isCurrentQuery = activeQueryKey === queryKey;
  const isLoading =
    !isCurrentQuery || status === "idle" || status === "pending";
  const isFailed = isCurrentQuery && status === "failed";
  const hasEvents = isCurrentQuery && status === "success" && events.length > 0;
  const isEmpty = isCurrentQuery && status === "success" && events.length === 0;
  const displayedEvents = hasEvents
    ? events.slice(0, PUBLIC_EVENT_DISPLAY_PAGE_SIZE)
    : [];
  const hasNextPage = hasEvents && events.length > PUBLIC_EVENT_DISPLAY_PAGE_SIZE;
  const hasPreviousPage = currentOffset > 0;
  const isLaterEmptyPage = isEmpty && hasPreviousPage;
  const hasAppliedFilters = Boolean(
    appliedFilters.location || appliedFilters.fromDate || appliedFilters.toDate,
  );

  const handleApply = (values: PublicEventFilterValues): void => {
    const nextSearchParams = serializePublicEventFilters(
      new URLSearchParams(searchParamsString),
      values,
    );
    setSearchParams(updatePublicEventPaginationParams(nextSearchParams, 0));
  };

  const handleReset = (): void => {
    const nextSearchParams = serializePublicEventFilters(
      new URLSearchParams(searchParamsString),
      { location: "", fromDate: "", toDate: "" },
    );
    setSearchParams(updatePublicEventPaginationParams(nextSearchParams, 0));
  };

  const navigateToOffset = (offset: number): void => {
    const nextSearchParams = updatePublicEventPaginationParams(
      new URLSearchParams(searchParamsString),
      offset,
    );

    if (nextSearchParams.toString() === searchParamsString) {
      return;
    }

    setSearchParams(nextSearchParams);
  };

  const handlePrevious = (): void => {
    navigateToOffset(getPreviousPublicEventOffset(currentOffset));
  };

  const handleNext = (): void => {
    const nextOffset = getNextPublicEventOffset(currentOffset);
    if (hasNextPage && nextOffset !== null) {
      navigateToOffset(nextOffset);
    }
  };

  return (
    <section className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold text-slate-900">Browse Events</h1>
        <p className="mt-2 text-slate-600">
          Discover events and find something that interests you.
        </p>
      </div>

      <EventFilters
        appliedValues={appliedFilters}
        onApply={handleApply}
        onReset={handleReset}
      />

      {filterValidation.discardedFields.length > 0 && (
        <p role="status" className="text-sm text-amber-700">
          Some invalid filters were removed from the URL.
        </p>
      )}

      {isLoading && (
        <LoadingState message="Loading events..." />
      )}

      {isFailed && (
        <ErrorState
          title="Unable to load events"
          message={error?.message ?? "Unable to load events. Please try again."}
          onRetry={() => setRetryAttempt((attempt) => attempt + 1)}
          retryLabel="Try Again"
        />
      )}

      {hasEvents && (
        <>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {displayedEvents.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
          <EventPagination
            currentPage={getPublicEventPageNumber(currentOffset)}
            hasPreviousPage={hasPreviousPage}
            hasNextPage={hasNextPage}
            onPrevious={handlePrevious}
            onNext={handleNext}
            disabled={isLoading}
          />
        </>
      )}

      {isEmpty && (
        <EmptyState
          icon={CalendarDays}
          title={
            isLaterEmptyPage
              ? "No events found on this page."
              : hasAppliedFilters
                ? "No matching events found."
                : "No events found."
          }
          description={
            isLaterEmptyPage
              ? "Try returning to an earlier page."
              : hasAppliedFilters
                ? "Try changing or resetting your filters."
                : "There are no published events to display right now."
          }
        >
          {isLaterEmptyPage ? (
            <>
              <Button type="button" onClick={handlePrevious}>
                Previous Page
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => navigateToOffset(0)}
              >
                Return to First Page
              </Button>
            </>
          ) : (
            hasAppliedFilters && (
              <Button type="button" variant="secondary" onClick={handleReset}>
                Reset Filters
              </Button>
            )
          )}
        </EmptyState>
      )}
    </section>
  );
}
