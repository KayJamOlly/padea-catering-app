const DAY_OFFSET: Record<string, number> = {
  MONDAY: 0, TUESDAY: 1, WEDNESDAY: 2, THURSDAY: 3, FRIDAY: 4, SATURDAY: 5, SUNDAY: 6,
}

export function isoDate(d: Date): string {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())).toISOString().slice(0, 10)
}

// Parse a 'YYYY-MM-DD' into a UTC midnight Date.
export function parseDate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d))
}

export function addDays(d: Date, n: number): Date {
  const r = new Date(d)
  r.setUTCDate(r.getUTCDate() + n)
  return r
}

// Monday (UTC) of the week containing d.
export function mondayOf(d: Date): Date {
  const day = d.getUTCDay() // 0=Sun..6=Sat
  const diff = day === 0 ? -6 : 1 - day
  return addDays(d, diff)
}

// Delivery date for a session in a given week (weekOf is a Monday).
export function deliveryDate(weekOfMonday: Date, dayOfWeek: string): Date {
  return addDays(weekOfMonday, DAY_OFFSET[dayOfWeek] ?? 0)
}
