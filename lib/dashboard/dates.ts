import type { WeekRange } from "./types";

export const dateKey = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export const todayIso = () => dateKey(new Date());

export function calendarWeekFromDateKey(key: string, offsetWeeks = 0): WeekRange {
  const date = new Date(`${key}T00:00:00`);
  date.setDate(date.getDate() - date.getDay() + offsetWeeks * 7);
  const start = dateKey(date);
  date.setDate(date.getDate() + 6);
  return { start, end: dateKey(date) };
}

export function formatDate(value: string) {
  if (!value) return "";
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(new Date(`${value}T00:00:00`));
}

export function formatWeekRange(range: WeekRange) {
  return `${formatDate(range.start)} - ${formatDate(range.end)}`;
}
