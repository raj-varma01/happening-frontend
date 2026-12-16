import { LoaderCircle } from "lucide-react";

export interface LoadingStateProps {
  message?: string;
  description?: string;
  className?: string;
}

export function LoadingState({
  message = "Loading...",
  description,
  className,
}: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex min-h-24 flex-col items-center justify-center gap-2 py-8 text-center${className ? ` ${className}` : ""}`}
    >
      <LoaderCircle
        aria-hidden="true"
        className="size-5 animate-spin text-blue-600 motion-reduce:animate-none"
      />
      <p className="text-sm font-medium text-slate-700">{message}</p>
      {description && (
        <p className="max-w-prose break-words text-sm text-slate-600">
          {description}
        </p>
      )}
    </div>
  );
}
