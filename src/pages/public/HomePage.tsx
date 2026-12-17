import { Link } from "react-router-dom";
import { ROUTE_PATHS } from "../../constants/route.constants";

export function HomePage() {
  return (
    <section className="flex min-h-[50vh] items-center justify-center py-12">
      <div className="w-full max-w-2xl rounded-md border border-slate-200 bg-white p-8 text-center shadow-sm sm:p-10">
        <p className="text-sm font-semibold uppercase tracking-wide text-blue-700">Event Management</p>
        <h1 className="mt-3 text-3xl font-semibold text-slate-900 sm:text-4xl">
          Find your next event
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-base leading-7 text-slate-600">
          Browse published events, book a place, and keep track of your bookings in one place.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            to={ROUTE_PATHS.PUBLIC.EVENTS}
            className="inline-flex items-center justify-center rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          >
            Browse Events
          </Link>
          <Link
            to={ROUTE_PATHS.AUTH.LOGIN}
            className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          >
            Log In
          </Link>
        </div>
      </div>
    </section>
  );
}
