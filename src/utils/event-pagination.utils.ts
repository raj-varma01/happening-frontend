export const PUBLIC_EVENT_DISPLAY_PAGE_SIZE = 20;
export const PUBLIC_EVENT_REQUEST_LIMIT =
  PUBLIC_EVENT_DISPLAY_PAGE_SIZE + 1;

const OFFSET_PATTERN = /^\d+$/;

export function normalizePublicEventOffset(value: string | null): number {
  if (value === null || !OFFSET_PATTERN.test(value)) {
    return 0;
  }

  const offset = Number(value);
  if (
    !Number.isSafeInteger(offset) ||
    offset < 0 ||
    offset % PUBLIC_EVENT_DISPLAY_PAGE_SIZE !== 0
  ) {
    return 0;
  }

  return offset;
}

export function parsePublicEventOffset(searchParams: URLSearchParams): number {
  return normalizePublicEventOffset(searchParams.get("offset"));
}

export function getPublicEventPageNumber(offset: number): number {
  return offset / PUBLIC_EVENT_DISPLAY_PAGE_SIZE + 1;
}

export function getPreviousPublicEventOffset(offset: number): number {
  return Math.max(0, offset - PUBLIC_EVENT_DISPLAY_PAGE_SIZE);
}

export function getNextPublicEventOffset(offset: number): number | null {
  if (offset > Number.MAX_SAFE_INTEGER - PUBLIC_EVENT_DISPLAY_PAGE_SIZE) {
    return null;
  }

  return offset + PUBLIC_EVENT_DISPLAY_PAGE_SIZE;
}

export function updatePublicEventPaginationParams(
  searchParams: URLSearchParams,
  offset: number,
): URLSearchParams {
  const nextSearchParams = new URLSearchParams(searchParams);
  nextSearchParams.delete("offset");

  if (offset > 0) {
    nextSearchParams.set("offset", String(offset));
  }

  return nextSearchParams;
}
