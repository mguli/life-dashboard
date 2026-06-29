export type Pillar =
  | "Health"
  | "Reading"
  | "Podcasts"
  | "Learning"
  | "Job Hunt"
  | "Rainbow Trove";

export type Task = {
  id: string;
  pillar: Pillar;
  title: string;
  done: boolean;
  priority?: boolean;
};

export type DailyLog = {
  id: string;
  date: string;
  weight: string;
  workoutDone: boolean;
  protein: string;
  readingChapter: string;
  podcastEpisode: string;
  jobApplications: string;
  rainbowTroveTask: string;
};

export type LogsByDate = Record<string, DailyLog>;
export type LegacyLogsByDate = Record<string, DailyLog | DailyLog[]>;

export type Book = {
  id: string;
  title: string;
  totalChapters: number;
  completedChapters: number;
};

export type Podcast = {
  id: string;
  podcastName: string;
  episodeTitle: string;
  completed: boolean;
  dateListened: string;
};

export type JobStatus =
  | "Interested"
  | "Ready to Apply"
  | "Applied"
  | "Interviewing"
  | "Offer"
  | "Rejected";

export type Job = {
  id: string;
  company: string;
  role: string;
  status: JobStatus;
  link: string;
  notes: string;
};

export type TroveStage = "Idea" | "Designing" | "Sample Made" | "Ready to List" | "Listed" | "Sold";

export type TroveItem = {
  id: string;
  productIdea: string;
  stage: TroveStage;
  revenue?: number;
  updatedAt?: string;
};

export type DashboardData = {
  tasks: Task[];
  logs: LogsByDate;
  books: Book[];
  podcasts: Podcast[];
  jobs: Job[];
  trove: TroveItem[];
};

export type WeeklySummary = {
  workouts: number;
  proteinTotal: number;
  applications: number;
  rainbowSteps: number;
  readingChapters: number;
  podcastEpisodes: number;
  listings: number;
};

export type WeekRange = {
  start: string;
  end: string;
};
