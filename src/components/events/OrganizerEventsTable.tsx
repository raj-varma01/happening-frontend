import { useNavigate } from "react-router-dom";
import type { EventStatus } from "../../types/common.types";
import type { OrganizerEvent } from "../../features/events/event.types";
import { getEventDetailPath } from "../../constants/route.constants";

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

function formatEventDate(date: string): string {
  try {
    const parsedDate = new Date(date);
    if (Number.isNaN(parsedDate.getTime())) return "Date unavailable";
    return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(parsedDate);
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
}: OrganizerEventsTableProps) {
  const navigate = useNavigate();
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
        </colgroup>
        <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
          <tr>
            <th scope="col" className="px-4 py-3 font-semibold">Event</th>
            <th scope="col" className="px-4 py-3 font-semibold">Start date</th>
            <th scope="col" className="px-4 py-3 font-semibold">End date</th>
            <th scope="col" className="px-4 py-3 font-semibold">Status</th>
            <th scope="col" className="px-4 py-3 font-semibold">Capacity</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {events.map((event) => (
            <tr
              key={event.id}
              className="cursor-pointer align-top transition-colors hover:bg-slate-50 focus-within:bg-slate-50"
              role="link"
              tabIndex={0}
              aria-label={`View details for ${event.title}`}
              onClick={() => navigate(getEventDetailPath(event.id), { state: { from: "organizer-events" } })}
              onKeyDown={(keyboardEvent) => {
                if (keyboardEvent.key === "Enter" || keyboardEvent.key === " ") {
                  keyboardEvent.preventDefault();
                  navigate(getEventDetailPath(event.id), { state: { from: "organizer-events" } });
                }
              }}
            >
              <td className="px-4 py-4">
                <p className="break-words font-medium text-slate-900">{event.title}</p>
                <p className="mt-1 break-words text-xs text-slate-500">
                  {getLocationLabel(event.location)}
                </p>
              </td>
              <td className="break-words px-4 py-4">
                {formatEventDate(event.startsAt)}
              </td>
              <td className="break-words px-4 py-4">
                {formatEventDate(event.endsAt)}
              </td>
              <td className="px-4 py-4">
                <span
                  className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusClasses[event.status]}`}
                >
                  {statusLabels[event.status]}
                </span>
              </td>
              <td className="px-4 py-4 tabular-nums">{event.capacity}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
