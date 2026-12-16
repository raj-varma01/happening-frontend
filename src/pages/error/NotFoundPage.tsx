import { Link } from "react-router-dom";
import { ROUTE_PATHS } from "../../constants/route.constants";

export function NotFoundPage() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center py-12">
      <section className="w-full max-w-xl text-center">
        <p className="text-6xl font-bold tracking-tight text-blue-700">404</p>
        <h1 className="mt-4 text-3xl font-semibold text-slate-900">
          Page Not Found
        </h1>
        <p className="mt-4 text-base leading-7 text-slate-600">
          The page you are looking for does not exist or may have been moved.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            to={ROUTE_PATHS.PUBLIC.HOME}
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          >
            Back to Home
          </Link>
          <Link
            to={ROUTE_PATHS.PUBLIC.EVENTS}
            className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          >
            Browse Events
          </Link>
        </div>
      </section>
    </div>
  );
}
