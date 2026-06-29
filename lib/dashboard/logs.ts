import { todayIso } from "./dates";
import type { DailyLog, DashboardData, LegacyLogsByDate, LogsByDate } from "./types";

export function logsByDateFrom(logs: DailyLog[] | LegacyLogsByDate | undefined): LogsByDate {
  if (!logs) return {};
  if (!Array.isArray(logs)) {
    return Object.entries(logs).reduce<LogsByDate>((grouped, [date, entry]) => {
      const log = Array.isArray(entry) ? entry[0] : entry;
      if (log) {
        grouped[date] = { ...log, date };
      }
      return grouped;
    }, {});
  }

  return logs.reduce<LogsByDate>((grouped, log) => {
    const key = log.date || todayIso();
    grouped[key] = { ...log, date: key };
    return grouped;
  }, {});
}

export function normalizeDashboardData(saved: Partial<DashboardData>, starterData: DashboardData): DashboardData {
  return {
    ...starterData,
    ...saved,
    logs: logsByDateFrom(saved.logs)
  };
}

export function flattenLogs(logs: LogsByDate): DailyLog[] {
  return Object.entries(logs)
    .map(([date, log]) => ({ ...log, date }))
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function logsFromSavedDates(logs: LogsByDate, range: { start: string; end: string }) {
  return Object.entries(logs)
    .filter(([date]) => date >= range.start && date <= range.end)
    .map(([date, log]) => ({ ...log, date }));
}
