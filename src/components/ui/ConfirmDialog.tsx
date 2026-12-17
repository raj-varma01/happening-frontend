import { useEffect, useId, useRef } from "react";
import { Button } from "./Button";

export interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel: string;
  variant: "primary" | "danger";
  isSubmitting: boolean;
  submittingLabel: string;
  error?: string | null;
  confirmDisabled?: boolean;
  reconciliationLabel?: string;
  isReconciling?: boolean;
  onReconcile?: () => void | Promise<void>;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export function ConfirmDialog({
  isOpen,
  title,
  description,
  confirmLabel,
  cancelLabel,
  variant,
  isSubmitting,
  submittingLabel,
  error = null,
  confirmDisabled = false,
  reconciliationLabel = "Refresh",
  isReconciling = false,
  onReconcile,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelButtonRef = useRef<HTMLButtonElement>(null);
  const previousActiveElementRef = useRef<HTMLElement | null>(null);
  const submissionStartedRef = useRef(false);
  const reconciliationStartedRef = useRef(false);
  const titleId = useId();
  const descriptionId = useId();
  const errorId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog === null) return;

    if (isOpen && !dialog.open) {
      previousActiveElementRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      dialog.showModal();
      cancelButtonRef.current?.focus();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isSubmitting) {
      submissionStartedRef.current = false;
    }
  }, [isSubmitting]);

  useEffect(() => {
    if (!isReconciling) {
      reconciliationStartedRef.current = false;
    }
  }, [isReconciling]);

  useEffect(() => {
    if (isOpen || previousActiveElementRef.current === null) return;

    const previousElement = previousActiveElementRef.current;
    previousActiveElementRef.current = null;

    if (previousElement.isConnected) {
      previousElement.focus();
      return;
    }

    const fallback = document.querySelector<HTMLElement>(
      "button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex='-1'])",
    );
    fallback?.focus();
  }, [isOpen]);

  const handleConfirm = (): void => {
    if (isSubmitting || confirmDisabled || isReconciling || submissionStartedRef.current) return;
    submissionStartedRef.current = true;
    void onConfirm();
  };

  const handleReconcile = (): void => {
    if (onReconcile === undefined || isSubmitting || isReconciling || reconciliationStartedRef.current) return;
    reconciliationStartedRef.current = true;
    void onReconcile();
  };

  const handleCancel = (event: React.SyntheticEvent<HTMLDialogElement>): void => {
    if (isSubmitting) {
      event.preventDefault();
      return;
    }

    onCancel();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={handleCancel}
      className="fixed left-1/2 top-1/2 m-0 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-lg bg-white p-0 text-slate-900 shadow-xl backdrop:bg-slate-900/50"
    >
      <div className="space-y-5 p-6">
        <div>
          <h2 id={titleId} className="text-xl font-semibold">
            {title}
          </h2>
          <p id={descriptionId} className="mt-2 text-sm text-slate-600">
            {description}
          </p>
        </div>

        {error && (
          <p
            id={errorId}
            role="alert"
            aria-live="assertive"
            className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}

        {onReconcile && (
          <Button
            type="button"
            variant="secondary"
            isLoading={isReconciling}
            loadingText="Refreshing..."
            disabled={isSubmitting || isReconciling}
            onClick={handleReconcile}
            aria-describedby={error ? errorId : undefined}
          >
            {reconciliationLabel}
          </Button>
        )}

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button
            ref={cancelButtonRef}
            type="button"
            variant="secondary"
            disabled={isSubmitting}
            onClick={onCancel}
          >
            {cancelLabel}
          </Button>
          <Button
            type="button"
            variant={variant}
            isLoading={isSubmitting}
            loadingText={submittingLabel}
            disabled={isSubmitting || confirmDisabled || isReconciling}
            onClick={handleConfirm}
            aria-describedby={error ? errorId : undefined}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </dialog>
  );
}
