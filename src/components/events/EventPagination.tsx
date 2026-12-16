import { Button } from "../ui/Button";

export interface EventPaginationProps {
  currentPage: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
  onPrevious: () => void;
  onNext: () => void;
  disabled?: boolean;
}

export function EventPagination({
  currentPage,
  hasPreviousPage,
  hasNextPage,
  onPrevious,
  onNext,
  disabled = false,
}: EventPaginationProps) {
  return (
    <nav
      aria-label="Event pagination"
      className="flex flex-wrap items-center justify-center gap-3"
    >
      <Button
        type="button"
        variant="secondary"
        onClick={onPrevious}
        disabled={disabled || !hasPreviousPage}
        aria-label="Go to previous event page"
      >
        Previous
      </Button>
      <span
        aria-current="page"
        className="min-w-20 text-center text-sm font-medium text-slate-700"
      >
        Page {currentPage}
      </span>
      <Button
        type="button"
        onClick={onNext}
        disabled={disabled || !hasNextPage}
        aria-label="Go to next event page"
      >
        Next
      </Button>
    </nav>
  );
}
