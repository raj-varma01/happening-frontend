import { Inbox, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
  children?: ReactNode;
  className?: string;
}

export function EmptyState({
  title,
  description,
  icon: Icon = Inbox,
  children,
  className,
}: EmptyStateProps) {
  return (
    <section
      aria-label={title}
      className={`flex flex-col items-center justify-center rounded-md border border-slate-200 bg-white px-6 py-8 text-center${className ? ` ${className}` : ""}`}
    >
      <Icon aria-hidden="true" className="size-8 text-slate-400" />
      <h2 className="mt-3 text-lg font-semibold text-slate-900">{title}</h2>
      {description && (
        <p className="mt-2 max-w-prose break-words text-slate-600">
          {description}
        </p>
      )}
      {children && (
        <div className="mt-4 flex flex-wrap justify-center gap-3">{children}</div>
      )}
    </section>
  );
}
