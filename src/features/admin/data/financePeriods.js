const MONTHS = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sep",
  "oct",
  "nov",
  "dic",
];
const DAYS_FROM_MONDAY = [6, 0, 1, 2, 3, 4, 5];

export const FINANCE_PERIODS = [
  { value: "today", label: "Hoy" },
  { value: "week", label: "Semana" },
  { value: "month", label: "Mes" },
];

const pad = (value) => String(value).padStart(2, "0");

// The report is asked for in the restaurant's local calendar, so the device's local date is
// used; toISOString() would move late-night sales to the next day in Ecuador (UTC-5).
export function toIsoDate(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function getPeriodRange(period, now = new Date()) {
  const to = toIsoDate(now);
  if (period === "week") {
    const monday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - DAYS_FROM_MONDAY[now.getDay()],
    );
    return { from: toIsoDate(monday), to, groupBy: "day" };
  }
  if (period === "month") {
    return {
      from: toIsoDate(new Date(now.getFullYear(), now.getMonth(), 1)),
      to,
      groupBy: "week",
    };
  }
  return { from: to, to, groupBy: "day" };
}

const DAY = /^(\d{4})-(\d{2})-(\d{2})(?:T.*)?$/;
const MONTH = /^(\d{4})-(\d{2})$/;
const WEEK = /^(\d{4})-W(\d{1,2})$/;

export function formatSeriesLabel(period) {
  if (typeof period !== "string") return "";
  const day = DAY.exec(period);
  if (day && MONTHS[Number(day[2]) - 1])
    return `${Number(day[3])} ${MONTHS[Number(day[2]) - 1]}`;
  const month = MONTH.exec(period);
  if (month && MONTHS[Number(month[2]) - 1])
    return MONTHS[Number(month[2]) - 1];
  const week = WEEK.exec(period);
  if (week) return `Sem ${Number(week[2])}`;
  return period;
}
