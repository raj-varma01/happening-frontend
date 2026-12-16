import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo } from "react";
import { useForm } from "react-hook-form";
import {
  createEventEditSchema,
  eventFormSchema,
  MAX_EVENT_CAPACITY,
  type EventFormInput,
  type EventFormValues,
} from "../../features/events/event.schemas";
import type { OrganizerEvent } from "../../features/events/event.types";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { Select, type SelectOption } from "../ui/Select";
import { Textarea } from "../ui/Textarea";

export interface EventFormProps {
  defaultValues: EventFormInput;
  onSubmit: (values: EventFormValues) => void | Promise<void>;
  isSubmitting?: boolean;
  submitLabel: string;
  submittingLabel?: string;
  submitError?: string;
  onCancel: () => void;
  onClearSubmitError?: () => void;
  originalEvent?: OrganizerEvent;
}

const fallbackTimeZones = [
  "America/Los_Angeles",
  "America/New_York",
  "Asia/Kolkata",
  "Asia/Tokyo",
  "Australia/Sydney",
  "Europe/Berlin",
  "Europe/London",
  "UTC",
];

interface IntlWithTimeZoneValues {
  supportedValuesOf?: (key: "timeZone") => string[];
}

function getTimeZoneOptions(defaultTimeZone: string): SelectOption[] {
  const intlWithTimeZoneValues = Intl as typeof Intl & IntlWithTimeZoneValues;
  let timeZones = fallbackTimeZones;

  if (typeof intlWithTimeZoneValues.supportedValuesOf === "function") {
    try {
      timeZones = intlWithTimeZoneValues.supportedValuesOf("timeZone");
    } catch {
      timeZones = fallbackTimeZones;
    }
  }

  const uniqueTimeZones = new Set(timeZones);
  uniqueTimeZones.add("UTC");
  if (defaultTimeZone.trim() !== "") {
    uniqueTimeZones.add(defaultTimeZone);
  }

  return [...uniqueTimeZones]
    .sort((first, second) => first.localeCompare(second))
    .map((timeZone) => ({ value: timeZone, label: timeZone }));
}

export function EventForm({
  defaultValues,
  onSubmit,
  isSubmitting = false,
  submitLabel,
  submittingLabel,
  submitError,
  onCancel,
  onClearSubmitError,
  originalEvent,
}: EventFormProps) {
  const timezoneOptions = useMemo(
    () => getTimeZoneOptions(defaultValues.timeZone),
    [defaultValues.timeZone],
  );
  const validationSchema = useMemo(
    () => (originalEvent ? createEventEditSchema(originalEvent) : eventFormSchema),
    [originalEvent],
  );
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting: isFormSubmitting },
  } = useForm<EventFormInput, unknown, EventFormValues>({
    resolver: zodResolver(validationSchema),
    defaultValues,
  });
  const formIsSubmitting = isSubmitting || isFormSubmitting;

  const handleValidSubmit = async (values: EventFormValues): Promise<void> => {
    await onSubmit(values);
  };

  return (
    <form
      noValidate
      className="space-y-6"
      onChange={() => onClearSubmitError?.()}
      onSubmit={handleSubmit(handleValidSubmit)}
    >
      <Input
        {...register("title")}
        label="Title"
        type="text"
        placeholder="Enter event title"
        maxLength={200}
        required
        disabled={formIsSubmitting}
        error={errors.title?.message}
      />

      <Textarea
        {...register("description")}
        label="Description"
        placeholder="Describe your event"
        rows={5}
        disabled={formIsSubmitting}
        error={errors.description?.message}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Input
          {...register("location")}
          label="Location"
          type="text"
          placeholder="Enter event location"
          maxLength={255}
          disabled={formIsSubmitting}
          error={errors.location?.message}
        />
        <Input
          {...register("capacity")}
          label="Capacity"
          type="number"
          inputMode="numeric"
          min={1}
          max={MAX_EVENT_CAPACITY}
          step={1}
          required
          disabled={formIsSubmitting}
          error={errors.capacity?.message}
        />
      </div>

      <Select
        {...register("timeZone")}
        label="Timezone"
        options={timezoneOptions}
        placeholder="Select a timezone"
        required
        disabled={formIsSubmitting}
        error={errors.timeZone?.message}
        helperText="Start and end times are interpreted in the selected event timezone."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Input
          {...register("startsAt")}
          label="Start date and time"
          type="datetime-local"
          required
          disabled={formIsSubmitting}
          error={errors.startsAt?.message}
        />
        <Input
          {...register("endsAt")}
          label="End date and time"
          type="datetime-local"
          required
          disabled={formIsSubmitting}
          error={errors.endsAt?.message}
        />
      </div>

      {submitError && (
        <div
          role="alert"
          aria-live="assertive"
          className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {submitError}
        </div>
      )}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button type="button" variant="secondary" disabled={formIsSubmitting} onClick={onCancel}>
          Cancel
        </Button>
        <Button
          type="submit"
          isLoading={formIsSubmitting}
          loadingText={submittingLabel ?? `${submitLabel}...`}
        >
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
