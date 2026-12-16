import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { Input } from "../ui/Input";
import { Button } from "../ui/Button";
import {
  publicEventFilterSchema,
  type PublicEventFilterValues,
} from "../../features/events/event.schemas";

export interface EventFiltersProps {
  appliedValues: PublicEventFilterValues;
  onApply: (values: PublicEventFilterValues) => void;
  onReset: () => void;
}

export function EventFilters({
  appliedValues,
  onApply,
  onReset,
}: EventFiltersProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PublicEventFilterValues>({
    resolver: zodResolver(publicEventFilterSchema),
    defaultValues: appliedValues,
  });

  useEffect(() => {
    reset({
      location: appliedValues.location,
      fromDate: appliedValues.fromDate,
      toDate: appliedValues.toDate,
    });
  }, [appliedValues.fromDate, appliedValues.location, appliedValues.toDate, reset]);

  const handleReset = (): void => {
    reset(appliedValues);
    onReset();
  };

  return (
    <form
      onSubmit={handleSubmit(onApply)}
      className="space-y-4 rounded-md border border-slate-200 bg-white p-5"
    >
      <div>
        <h2 className="text-lg font-semibold text-slate-900">Filter events</h2>
        <p className="mt-1 text-sm text-slate-600">
          Date filters use your local timezone.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Input
          label="Location"
          placeholder="Search by location"
          {...register("location")}
          error={errors.location?.message}
        />
        <Input
          label="From date"
          type="date"
          {...register("fromDate")}
          error={errors.fromDate?.message}
        />
        <Input
          label="To date"
          type="date"
          {...register("toDate")}
          error={errors.toDate?.message}
        />
      </div>

      <div className="flex flex-wrap gap-3">
        <Button type="submit">Apply Filters</Button>
        <Button type="button" variant="secondary" onClick={handleReset}>
          Reset Filters
        </Button>
      </div>
    </form>
  );
}
