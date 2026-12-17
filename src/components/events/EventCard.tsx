import { CalendarDays, Clock, MapPin, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { getEventDetailPath } from "../../constants/route.constants";
import type { PublicEvent } from "../../features/events/event.types";

export interface EventCardProps {
  event: PublicEvent;
}

function formatEventDateTime(date: string): string {
  try {
    const parsedDate = new Date(date);
    if (Number.isNaN(parsedDate.getTime())) return "Date unavailable";
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(parsedDate);
  } catch {
    return "Date unavailable";
  }
}

export function EventCard({ event }: EventCardProps) {
  const startsAt = formatEventDateTime(event.startsAt);
  const endsAt = formatEventDateTime(event.endsAt);

  return (
    <Link
      to={getEventDetailPath(event.id)}
      aria-label={`View details for ${event.title}`}
      className="group block h-full min-w-0 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
    >
      <article className="flex h-full min-w-0 flex-col rounded-md border border-slate-200 bg-white p-5 transition-shadow group-hover:shadow-md">
        <div className="min-w-0">
          <h2 className="break-words text-xl font-semibold text-slate-900">
            {event.title}
          </h2>

          <p className="mt-2 line-clamp-3 break-words text-sm leading-6 text-slate-600">
            {event.description ?? "No description provided."}
          </p>
        </div>

        <dl className="mt-5 space-y-3 text-sm text-slate-600">
          <div className="flex min-w-0 items-start gap-2">
            <CalendarDays
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-slate-500"
            />
            <div className="min-w-0">
              <dt className="font-medium text-slate-700">Starts</dt>
              <dd className="break-words">{startsAt}</dd>
            </div>
          </div>

          <div className="flex min-w-0 items-start gap-2">
            <Clock
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-slate-500"
            />
            <div className="min-w-0">
              <dt className="font-medium text-slate-700">Ends</dt>
              <dd className="break-words">{endsAt}</dd>
            </div>
          </div>

          <div className="flex min-w-0 items-start gap-2">
            <MapPin
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-slate-500"
            />
            <div className="min-w-0">
              <dt className="font-medium text-slate-700">Location</dt>
              <dd className="break-words">{event.location ?? "Location unavailable"}</dd>
            </div>
          </div>

          <div className="flex min-w-0 items-start gap-2">
            <Users
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-slate-500"
            />
            <div className="min-w-0">
              <dt className="font-medium text-slate-700">Capacity</dt>
              <dd className="break-words">{event.capacity} attendees</dd>
            </div>
          </div>

          <div>
            <dt className="font-medium text-slate-700">Timezone</dt>
            <dd className="break-words">{event.timeZone}</dd>
          </div>

          <div>
            <dt className="font-medium text-slate-700">Status</dt>
            <dd>{event.status}</dd>
          </div>
        </dl>

      </article>
    </Link>
  );
}
