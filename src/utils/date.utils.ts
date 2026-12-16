import { isValid, parseISO } from "date-fns"
import {
  formatInTimeZone,
  getTimezoneOffset,
} from "date-fns-tz"

const LOCAL_DATE_TIME_FORMAT = "yyyy-MM-dd'T'HH:mm"
const LOCAL_DATE_TIME_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/
const OFFSET_SAMPLES = [
  -172_800_000,
  -86_400_000,
  -21_600_000,
  0,
  21_600_000,
  86_400_000,
  172_800_000,
]

export function isValidTimeZone(timeZone: string): boolean {
  if (!timeZone.trim()) {
    return false
  }

  try {
    const offset = getTimezoneOffset(timeZone, new Date())
    return !Number.isNaN(offset)
  } catch {
    return false
  }
}

function assertValidTimeZone(timeZone: string): void {
  if (!isValidTimeZone(timeZone)) {
    throw new RangeError(`Invalid IANA time zone: ${timeZone}`)
  }
}

interface LocalDateTimeParts {
  naiveTimestamp: number
  value: string
}

function parseLocalDateTime(dateTime: string): LocalDateTimeParts {
  const match = LOCAL_DATE_TIME_PATTERN.exec(dateTime)
  if (!match) {
    throw new RangeError(`Invalid local date and time: ${dateTime}`)
  }

  const [, yearText, monthText, dayText, hourText, minuteText] = match
  const year = Number(yearText)
  const month = Number(monthText)
  const day = Number(dayText)
  const hour = Number(hourText)
  const minute = Number(minuteText)
  const naiveDate = new Date(0)
  naiveDate.setUTCFullYear(year, month - 1, day)
  naiveDate.setUTCHours(hour, minute, 0, 0)

  if (
    month < 1 ||
    month > 12 ||
    day < 1 ||
    hour > 23 ||
    minute > 59 ||
    naiveDate.getUTCFullYear() !== year ||
    naiveDate.getUTCMonth() !== month - 1 ||
    naiveDate.getUTCDate() !== day ||
    naiveDate.getUTCHours() !== hour ||
    naiveDate.getUTCMinutes() !== minute
  ) {
    throw new RangeError(`Invalid local date and time: ${dateTime}`)
  }

  return { naiveTimestamp: naiveDate.getTime(), value: dateTime }
}

function getPossibleTimestamps(
  localDateTime: LocalDateTimeParts,
  timeZone: string,
): number[] {
  const offsets = new Set<number>()

  for (const sample of OFFSET_SAMPLES) {
    offsets.add(getTimezoneOffset(timeZone, localDateTime.naiveTimestamp + sample))
  }

  const possibleTimestamps = new Set<number>()
  for (const offset of offsets) {
    const timestamp = localDateTime.naiveTimestamp - offset
    if (
      formatInTimeZone(timestamp, timeZone, LOCAL_DATE_TIME_FORMAT) ===
      localDateTime.value
    ) {
      possibleTimestamps.add(timestamp)
    }
  }

  return [...possibleTimestamps].sort((left, right) => left - right)
}

export function formatDateTime(date: string, timeZone: string): string {
  const parsedDate = parseISO(date)

  if (!isValid(parsedDate)) {
    throw new RangeError(`Invalid date: ${date}`)
  }

  assertValidTimeZone(timeZone)

  return formatInTimeZone(parsedDate, timeZone, "MMM d, yyyy h:mm a zzz")
}

export function toUTC(dateTime: string, timeZone: string): string {
  const localDateTime = parseLocalDateTime(dateTime)
  assertValidTimeZone(timeZone)

  const possibleTimestamps = getPossibleTimestamps(localDateTime, timeZone)
  // Reject both nonexistent spring-forward times and ambiguous fall-back times
  // instead of silently choosing an occurrence the user did not intend.
  if (possibleTimestamps.length === 0) {
    throw new RangeError(`Nonexistent local date and time: ${dateTime}`)
  }
  if (possibleTimestamps.length > 1) {
    throw new RangeError(`Ambiguous local date and time: ${dateTime}`)
  }

  return new Date(possibleTimestamps[0]).toISOString()
}

export function toLocalDateTime(date: string, timeZone: string): string {
  const parsedDate = parseISO(date)

  if (!isValid(parsedDate)) {
    throw new RangeError(`Invalid date: ${date}`)
  }

  assertValidTimeZone(timeZone)

  return formatInTimeZone(parsedDate, timeZone, LOCAL_DATE_TIME_FORMAT)
}

/** Preserve a persisted instant when its edit-form representation is unchanged. */
export function resolveEventTimestamp(
  dateTime: string,
  timeZone: string,
  originalDateTime: string,
  originalTimeZone: string,
  originalTimestamp: string,
): string {
  if (dateTime === originalDateTime && timeZone === originalTimeZone) {
    const originalDate = parseISO(originalTimestamp)
    if (!isValid(originalDate)) {
      throw new RangeError(`Invalid persisted date: ${originalTimestamp}`)
    }
    if (toLocalDateTime(originalTimestamp, originalTimeZone) !== originalDateTime) {
      throw new RangeError(`Persisted date does not match its event timezone`)
    }

    return originalTimestamp
  }

  return toUTC(dateTime, timeZone)
}
