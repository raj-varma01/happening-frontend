import { Link } from "react-router-dom";
import { Button } from "../ui/Button";
import type { EventStatus } from "../../types/common.types";
import type { OrganizerEvent } from "../../features/events/event.types";
import { formatDateTime } from "../../utils/date.utils";
import { getOrganizerEventEditPath } from "../../constants/route.constants";

export interface OrganizerEventsTableProps {
  events: OrganizerEvent[];
  onPublish?: (eventId: string) => void;
  publishingEventId?: string | null;
  isPublishing?: boolean;
  isPublishDisabled?: boolean;
  onCancel?: (eventId: string) => void;
  cancellingEventId?: string | null;
  isCancelling?: boolean;
  isCancelDisabled?: boolean;
  onDelete?: (eventId: string) => void;
  deletingEventId?: string | null;
  isDeleting?: boolean;
  isDeleteDisabled?: boolean;
  blockedEventId?: string | null;
}

const statusLabels: Record<EventStatus, string> = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
  CANCELLED: "Cancelled",
  COMPLETED: "Completed",
};

const statusClasses: Record<EventStatus, string> = {
  DRAFT: "bg-slate-100 text-slate-700",
  PUBLISHED: "bg-emerald-100 text-emerald-800",
  CANCELLED: "bg-red-100 text-red-800",
  COMPLETED: "bg-blue-100 text-blue-800",
};

function formatEventDate(date: string, timeZone: string): string {
  try {
    return `${formatDateTime(date, timeZone)} (${timeZone})`;
  } catch {
    return "Date unavailable";
  }
}

function getLocationLabel(location: string | null): string {
  const normalizedLocation = location?.trim();
  return normalizedLocation || "Location not specified";
}

export function OrganizerEventsTable({
  events,
  onPublish,
  publishingEventId = null,
  isPublishing = false,
  isPublishDisabled = false,
  onCancel,
  cancellingEventId = null,
  isCancelling = false,
  isCancelDisabled = false,
  onDelete,
  deletingEventId = null,
  isDeleting = false,
  isDeleteDisabled = false,
  blockedEventId = null,
}: OrganizerEventsTableProps) {
  return (
    <div className="overflow-x-auto rounded-md border border-slate-200 bg-white">
      <table className="min-w-[760px] w-full table-fixed text-left text-sm text-slate-700">
        <caption className="sr-only">Events owned by the organizer</caption>
        <colgroup>
          <col className="w-[25%]" />
          <col className="w-[18%]" />
          <col className="w-[18%]" />
          <col className="w-[14%]" />
          <col className="w-[10%]" />
          <col className="w-[15%]" />
        </colgroup>
        <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
          <tr>
            <th scope="col" className="px-4 py-3 font-semibold">Event</th>
            <th scope="col" className="px-4 py-3 font-semibold">Start date</th>
            <th scope="col" className="px-4 py-3 font-semibold">End date</th>
            <th scope="col" className="px-4 py-3 font-semibold">Status</th>
            <th scope="col" className="px-4 py-3 font-semibold">Capacity</th>
            <th scope="col" className="px-4 py-3 font-semibold">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {events.map((event) => (
            <tr key={event.id} className="align-top">
              <td className="px-4 py-4">
                <p className="break-words font-medium text-slate-900">{event.title}</p>
                <p className="mt-1 break-words text-xs text-slate-500">
                  {getLocationLabel(event.location)}
                </p>
              </td>
              <td className="break-words px-4 py-4">
                {formatEventDate(event.startsAt, event.timeZone)}
              </td>
              <td className="break-words px-4 py-4">
                {formatEventDate(event.endsAt, event.timeZone)}
              </td>
              <td className="px-4 py-4">
                <span
                  className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusClasses[event.status]}`}
                >
                  {statusLabels[event.status]}
                </span>
              </td>
              <td className="px-4 py-4 tabular-nums">{event.capacity}</td>
              <td className="px-4 py-4">
                <div className="flex flex-wrap items-center gap-3">
                  {(isPublishing && publishingEventId === event.id) ||
                  (isCancelling && cancellingEventId === event.id) ||
                  (isDeleting && deletingEventId === event.id) || blockedEventId === event.id ? (
                    <span className="font-medium text-slate-400" aria-disabled="true">
                      Edit
                    </span>
                  ) : (
                    <Link
                      to={getOrganizerEventEditPath(event.id)}
                      className="font-medium text-blue-700 underline-offset-2 hover:text-blue-900 hover:underline focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2"
                      aria-label={`Edit ${event.title}`}
                    >
                      Edit
                    </Link>
                  )}
                  {event.status === "DRAFT" && onPublish && (
                    <Button
                      type="button"
                      className="px-3 py-1.5 text-xs"
                      isLoading={isPublishing && publishingEventId === event.id}
                      loadingText="Publishing..."
                      disabled={isPublishing || isPublishDisabled || blockedEventId === event.id}
                      onClick={() => onPublish(event.id)}
                      aria-label={`Publish ${event.title}`}
                    >
                      Publish
                    </Button>
                  )}
                  {event.status !== "CANCELLED" && onCancel && (
                    <Button
                      type="button"
                      variant="danger"
                      className="px-3 py-1.5 text-xs"
                      isLoading={isCancelling && cancellingEventId === event.id}
                      loadingText="Cancelling..."
                      disabled={isCancelling || isCancelDisabled || blockedEventId === event.id}
                      onClick={() => onCancel(event.id)}
                      aria-label={`Cancel ${event.title}`}
                    >
                      Cancel
                    </Button>
                  )}
                  {onDelete && (
                    <Button
                      type="button"
                      variant="danger"
                      className="px-3 py-1.5 text-xs"
                      isLoading={isDeleting && deletingEventId === event.id}
                      loadingText="Deleting..."
                      disabled={isDeleting || isDeleteDisabled || blockedEventId === event.id}
                      onClick={() => onDelete(event.id)}
                      aria-label={`Delete ${event.title}`}
                    >
                      Delete
                    </Button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
