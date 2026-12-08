import { parse } from 'date-fns'

/** date-fns pattern matching the API's `DateOnly` wire format. */
export const ISO_DATE = 'yyyy-MM-dd'

/** Parse a `YYYY-MM-DD` string as a local date (avoids the UTC off-by-one of `new Date(str)`). */
export function parseIsoDate(value: string): Date | undefined {
  if (!value) return undefined
  const date = parse(value, ISO_DATE, new Date())
  return Number.isNaN(date.getTime()) ? undefined : date
}
