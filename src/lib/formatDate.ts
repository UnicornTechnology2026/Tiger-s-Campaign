export interface DateParts {
  day: string; // "30"
  month: string; // "NOV"
  year: string; // "2026"
  weekday: string; // "Monday"
  dateText: string; // "30 Nov 2026"
  time: string; // "1:44 PM"
}

/** Splits a timestamp into pieces for the date/time display. */
export function getDateParts(iso: string | null | undefined): DateParts | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return {
    day: d.toLocaleString("en-IN", { day: "2-digit" }),
    month: d.toLocaleString("en-IN", { month: "short" }).toUpperCase(),
    year: d.toLocaleString("en-IN", { year: "numeric" }),
    weekday: d.toLocaleString("en-IN", { weekday: "long" }),
    dateText: d.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }),
    time: d
      .toLocaleString("en-IN", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      })
      .replace(/\b(am|pm)\b/i, (m) => m.toUpperCase()),
  };
}
