import { CircleX } from "lucide-react";
import { Button } from "../ui/Button";

export interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  isRetrying?: boolean;
  className?: string;
}

export function ErrorState({
  title = "Something went wrong",
  message,
  onRetry,
  retryLabel = "Try Again",
  isRetrying = false,
  className,
}: ErrorStateProps) {
  return (
    <div
      className={`flex flex-col items-center gap-4 rounded-md border border-red-200 bg-red-50 px-5 py-6 text-center${className ? ` ${className}` : ""}`}
    >
      <div
        role="alert"
        className="flex max-w-prose items-start gap-3 text-left text-red-800"
      >
        <CircleX aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
        <div className="min-w-0">
          <h2 className="font-semibold">{title}</h2>
          <p className="mt-1 break-words">{message}</p>
        </div>
      </div>
      {onRetry && (
        <Button
          type="button"
          onClick={onRetry}
          disabled={isRetrying}
          isLoading={isRetrying}
          loadingText={retryLabel}
        >
          {retryLabel}
        </Button>
      )}
    </div>
  );
}
