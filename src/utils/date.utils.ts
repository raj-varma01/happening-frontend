import { format, isValid, parse, parseISO } from "date-fns"
import {
  formatInTimeZone,
  fromZonedTime,
  getTimezoneOffset,
} from "date-fns-tz"

const LOCAL_DATE_TIME_FORMAT = "yyyy-MM-dd'T'HH:mm"

function assertValidTimeZone(timeZone: string): void {
  if (!timeZone.trim()) {
    throw new RangeError("An IANA time zone is required")
  }

  try {
    const offset = getTimezoneOffset(timeZone, new Date())

    if (Number.isNaN(offset)) {
      throw new RangeError("Invalid IANA time zone")
    }
  } catch {
    throw new RangeError(`Invalid IANA time zone: ${timeZone}`)
  }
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
  const parsedDate = parse(dateTime, LOCAL_DATE_TIME_FORMAT, new Date(0))

  if (!isValid(parsedDate) || format(parsedDate, LOCAL_DATE_TIME_FORMAT) !== dateTime) {
    throw new RangeError(`Invalid local date and time: ${dateTime}`)
  }

  assertValidTimeZone(timeZone)

  return fromZonedTime(parsedDate, timeZone).toISOString()
}

export function toLocalDateTime(date: string, timeZone: string): string {
  const parsedDate = parseISO(date)

  if (!isValid(parsedDate)) {
    throw new RangeError(`Invalid date: ${date}`)
  }

  assertValidTimeZone(timeZone)

  return formatInTimeZone(parsedDate, timeZone, LOCAL_DATE_TIME_FORMAT)
}
