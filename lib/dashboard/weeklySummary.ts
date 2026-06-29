import { dateKey } from "./dates";
import { numberFrom } from "./numbers";
import type { DailyLog, TroveItem, WeekRange, WeeklySummary } from "./types";

export function summarizeWeek(logs: DailyLog[], listings: number): WeeklySummary {
  return {
    workouts: logs.filter((log) => log.workoutDone).length,
    proteinTotal: logs.reduce((sum, log) => sum + numberFrom(log.protein), 0),
    applications: logs.reduce((sum, log) => sum + numberFrom(log.jobApplications), 0),
    rainbowSteps: logs.filter((log) => log.rainbowTroveTask.trim()).length,
    readingChapters: logs.filter((log) => log.readingChapter.trim()).length,
    podcastEpisodes: logs.filter((log) => log.podcastEpisode.trim()).length,
    listings
  };
}

export function troveListingsInRange(items: TroveItem[], range: WeekRange) {
  return items.filter((item) => {
    if (!["Listed", "Sold"].includes(item.stage) || !item.updatedAt) return false;
    const updatedDate = dateKey(new Date(item.updatedAt));
    return updatedDate >= range.start && updatedDate <= range.end;
  }).length;
}
