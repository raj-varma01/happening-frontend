import { z } from "zod";

const DATE_INPUT_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isValidCalendarDate(value: string): boolean {
  if (!DATE_INPUT_PATTERN.test(value)) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(0);
  date.setFullYear(year, month - 1, day);
  date.setHours(0, 0, 0, 0);

  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

const dateFilter = z.string().refine(
  (value) => value === "" || isValidCalendarDate(value),
  { error: "Enter a valid calendar date" },
);

export const publicEventFilterSchema = z
  .object({
    location: z
      .string()
      .trim()
      .max(255, { error: "Location must be at most 255 characters" }),
    fromDate: dateFilter,
    toDate: dateFilter,
  })
  .superRefine((values, context) => {
    if (values.fromDate && values.toDate && values.fromDate > values.toDate) {
      context.addIssue({
        code: "custom",
        path: ["toDate"],
        message: "End date must be on or after the start date",
      });
    }
  });

export type PublicEventFilterValues = z.infer<typeof publicEventFilterSchema>;
