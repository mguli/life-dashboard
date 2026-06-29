"use client";

import {
  BookOpen,
  BriefcaseBusiness,
  CalendarDays,
  Check,
  ClipboardList,
  DollarSign,
  GraduationCap,
  HeartPulse,
  LayoutDashboard,
  ListTodo,
  Mic2,
  Plus,
  Settings,
  Sparkles,
  Star,
  Trash2
} from "lucide-react";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import {
  calendarWeekFromDateKey,
  formatDate,
  formatWeekRange,
  todayIso
} from "@/lib/dashboard/dates";
import {
  flattenLogs,
  logsFromSavedDates,
  normalizeDashboardData
} from "@/lib/dashboard/logs";
import { numberFrom } from "@/lib/dashboard/numbers";
import type {
  Book,
  DailyLog,
  DashboardData,
  Job,
  JobStatus,
  LogsByDate,
  Pillar,
  Podcast,
  Task,
  TroveItem,
  TroveStage,
  WeekRange,
  WeeklySummary
} from "@/lib/dashboard/types";
import {
  summarizeWeek,
  troveListingsInRange
} from "@/lib/dashboard/weeklySummary";

type Section =
  | "Today"
  | "Daily Log"
  | "Health"
  | "Reading"
  | "Podcasts"
  | "Learning"
  | "Job Hunt"
  | "Rainbow Trove"
  | "Weekly Review"
  | "Settings";

const STORAGE_KEY = "life-dashboard-v1";
const uid = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;

const pillars: Pillar[] = [
  "Health",
  "Reading",
  "Podcasts",
  "Learning",
  "Job Hunt",
  "Rainbow Trove"
];

const defaultTasks: Task[] = [
  { id: "health-move", pillar: "Health", title: "Move your body", done: false },
  { id: "health-protein", pillar: "Health", title: "Hit protein target", done: false },
  { id: "reading-chapter", pillar: "Reading", title: "Read one chapter", done: false },
  { id: "podcast-listen", pillar: "Podcasts", title: "Listen to one episode", done: false },
  { id: "learning-lesson", pillar: "Learning", title: "Complete one lesson", done: false },
  { id: "job-application", pillar: "Job Hunt", title: "Advance one application", done: false },
  { id: "trove-step", pillar: "Rainbow Trove", title: "Move one product forward", done: false }
];

const starterData: DashboardData = {
  tasks: defaultTasks,
  logs: {},
  books: [{ id: "book-sample", title: "Current Read", totalChapters: 24, completedChapters: 6 }],
  podcasts: [],
  jobs: [],
  trove: []
};

const navItems: { name: Section; icon: typeof LayoutDashboard }[] = [
  { name: "Today", icon: ListTodo },
  { name: "Daily Log", icon: ClipboardList },
  { name: "Health", icon: HeartPulse },
  { name: "Reading", icon: BookOpen },
  { name: "Podcasts", icon: Mic2 },
  { name: "Learning", icon: GraduationCap },
  { name: "Job Hunt", icon: BriefcaseBusiness },
  { name: "Rainbow Trove", icon: Sparkles },
  { name: "Weekly Review", icon: CalendarDays },
  { name: "Settings", icon: Settings }
];

const jobStatuses: JobStatus[] = [
  "Interested",
  "Ready to Apply",
  "Applied",
  "Interviewing",
  "Offer",
  "Rejected"
];

const troveStages: TroveStage[] = ["Idea", "Designing", "Sample Made", "Ready to List", "Listed", "Sold"];

const pillarTone: Record<Pillar, string> = {
  Health: "bg-lagoon/10 text-lagoon",
  Reading: "bg-moss/10 text-moss",
  Podcasts: "bg-berry/10 text-berry",
  Learning: "bg-saffron/15 text-amber-700",
  "Job Hunt": "bg-clay/10 text-clay",
  "Rainbow Trove": "bg-rose-100 text-rose-700"
};

export default function Home() {
  const [activeSection, setActiveSection] = useState<Section>("Today");
  const [data, setData] = useState<DashboardData>(starterData);
  const [hydrated, setHydrated] = useState(false);
  const [currentDate, setCurrentDate] = useState(todayIso);
  const previousDate = useRef(currentDate);

  const [taskDraft, setTaskDraft] = useState({ pillar: "Health" as Pillar, title: "" });
  const [logDraft, setLogDraft] = useState<DailyLog>({
    id: "",
    date: todayIso(),
    weight: "",
    workoutDone: false,
    protein: "",
    readingChapter: "",
    podcastEpisode: "",
    jobApplications: "",
    rainbowTroveTask: ""
  });
  const [bookDraft, setBookDraft] = useState({ title: "", totalChapters: "", completedChapters: "" });
  const [podcastDraft, setPodcastDraft] = useState({
    podcastName: "",
    episodeTitle: "",
    completed: true,
    dateListened: todayIso()
  });
  const [jobDraft, setJobDraft] = useState({ company: "", role: "", status: "Interested" as JobStatus, link: "", notes: "" });
  const [troveDraft, setTroveDraft] = useState({ productIdea: "", stage: "Idea" as TroveStage, revenue: "" });

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        setData(normalizeDashboardData(JSON.parse(saved), starterData));
      } catch {
        setData(starterData);
      }
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    }
  }, [data, hydrated]);

  useEffect(() => {
    const refreshCurrentDate = () => setCurrentDate(todayIso());
    let timer: number;

    const scheduleNextDateRefresh = () => {
      const now = new Date();
      const nextMidnight = new Date(now);
      nextMidnight.setDate(now.getDate() + 1);
      nextMidnight.setHours(0, 0, 1, 0);

      timer = window.setTimeout(() => {
        refreshCurrentDate();
        scheduleNextDateRefresh();
      }, nextMidnight.getTime() - now.getTime());
    };

    refreshCurrentDate();
    scheduleNextDateRefresh();
    window.addEventListener("focus", refreshCurrentDate);
    document.addEventListener("visibilitychange", refreshCurrentDate);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("focus", refreshCurrentDate);
      document.removeEventListener("visibilitychange", refreshCurrentDate);
    };
  }, []);

  useEffect(() => {
    const oldDate = previousDate.current;
    if (currentDate === oldDate) return;

    setLogDraft((draft) => ({
      ...draft,
      date: draft.date === oldDate || !draft.date ? currentDate : draft.date
    }));
    setPodcastDraft((draft) => ({
      ...draft,
      dateListened: draft.dateListened === oldDate || !draft.dateListened ? currentDate : draft.dateListened
    }));
    previousDate.current = currentDate;
  }, [currentDate]);

  const allLogs = useMemo(() => flattenLogs(data.logs), [data.logs]);

  const stats = useMemo(() => {
    const completedTasks = data.tasks.filter((task) => task.done).length;
    const taskProgress = percent(completedTasks, data.tasks.length);
    const completedPodcasts = data.podcasts.filter((podcast) => podcast.completed).length;
    const averageReading =
      data.books.length === 0
        ? 0
        : Math.round(
            data.books.reduce((total, book) => total + percent(book.completedChapters, book.totalChapters), 0) /
              data.books.length
          );
    const jobMomentum = data.jobs.filter((job) =>
      ["Applied", "Interviewing", "Offer"].includes(job.status)
    ).length;
    const troveListed = data.trove.filter((item) => ["Listed", "Sold"].includes(item.stage)).length;
    const currentWeight = allLogs.find((log) => log.weight.trim())?.weight || "--";
    const jobsApplied = data.jobs.filter((job) =>
      ["Applied", "Interviewing", "Offer", "Rejected"].includes(job.status)
    ).length;
    const troveRevenue = data.trove.reduce((sum, item) => sum + (item.revenue || 0), 0);

    return {
      completedTasks,
      taskProgress,
      completedPodcasts,
      averageReading,
      jobMomentum,
      troveListed,
      currentWeight,
      jobsApplied,
      troveRevenue
    };
  }, [allLogs, data]);

  const currentWeekRange = useMemo(() => calendarWeekFromDateKey(currentDate), [currentDate]);
  const previousWeekRange = useMemo(() => calendarWeekFromDateKey(currentDate, -1), [currentDate]);

  const weeklyLogs = useMemo(() => logsFromSavedDates(data.logs, currentWeekRange), [currentWeekRange, data.logs]);
  const previousWeeklyLogs = useMemo(
    () => logsFromSavedDates(data.logs, previousWeekRange),
    [data.logs, previousWeekRange]
  );

  const weeklySummary = useMemo(
    () => summarizeWeek(weeklyLogs, troveListingsInRange(data.trove, currentWeekRange)),
    [currentWeekRange, data.trove, weeklyLogs]
  );
  const previousWeeklySummary = useMemo(
    () => summarizeWeek(previousWeeklyLogs, troveListingsInRange(data.trove, previousWeekRange)),
    [data.trove, previousWeekRange, previousWeeklyLogs]
  );

  const groupedTasks = useMemo(
    () =>
      pillars.map((pillar) => ({
        pillar,
        tasks: data.tasks.filter((task) => task.pillar === pillar)
      })),
    [data.tasks]
  );

  function addTask(event: FormEvent) {
    event.preventDefault();
    if (!taskDraft.title.trim()) return;
    setData((current) => ({
      ...current,
      tasks: [...current.tasks, { id: uid(), pillar: taskDraft.pillar, title: taskDraft.title.trim(), done: false, priority: false }]
    }));
    setTaskDraft({ ...taskDraft, title: "" });
  }

  function addLog(event: FormEvent) {
    event.preventDefault();
    const log = { ...logDraft, id: uid(), date: logDraft.date || currentDate };
    setData((current) => ({
      ...current,
      logs: {
        ...current.logs,
        [log.date]: log
      }
    }));
    setLogDraft({
      id: "",
      date: currentDate,
      weight: "",
      workoutDone: false,
      protein: "",
      readingChapter: "",
      podcastEpisode: "",
      jobApplications: "",
      rainbowTroveTask: ""
    });
  }

  function updateLog(id: string, patch: Partial<DailyLog>) {
    setData((current) => ({
      ...current,
      logs: Object.entries(current.logs).reduce<LogsByDate>((nextLogs, [date, log]) => {
        const updated = log.id === id ? { ...log, ...patch } : log;
        const key = updated.date || date;
        nextLogs[key] = { ...updated, date: key };
        return nextLogs;
      }, {})
    }));
  }

  function removeLog(id: string) {
    setData((current) => ({
      ...current,
      logs: Object.entries(current.logs).reduce<LogsByDate>((nextLogs, [date, log]) => {
        if (log.id !== id) {
          nextLogs[date] = log;
        }
        return nextLogs;
      }, {})
    }));
  }

  function addBook(event: FormEvent) {
    event.preventDefault();
    if (!bookDraft.title.trim()) return;
    setData((current) => ({
      ...current,
      books: [
        ...current.books,
        {
          id: uid(),
          title: bookDraft.title.trim(),
          totalChapters: Math.max(1, Number(bookDraft.totalChapters) || 1),
          completedChapters: Math.max(0, Number(bookDraft.completedChapters) || 0)
        }
      ]
    }));
    setBookDraft({ title: "", totalChapters: "", completedChapters: "" });
  }

  function addPodcast(event: FormEvent) {
    event.preventDefault();
    if (!podcastDraft.podcastName.trim() || !podcastDraft.episodeTitle.trim()) return;
    setData((current) => ({
      ...current,
      podcasts: [{ ...podcastDraft, id: uid() }, ...current.podcasts]
    }));
    setPodcastDraft({ podcastName: "", episodeTitle: "", completed: true, dateListened: currentDate });
  }

  function addJob(event: FormEvent) {
    event.preventDefault();
    if (!jobDraft.company.trim() || !jobDraft.role.trim()) return;
    setData((current) => ({
      ...current,
      jobs: [{ ...jobDraft, id: uid(), company: jobDraft.company.trim(), role: jobDraft.role.trim() }, ...current.jobs]
    }));
    setJobDraft({ company: "", role: "", status: "Interested" , link: "", notes: "" });
  }

  function addTroveItem(event: FormEvent) {
    event.preventDefault();
    if (!troveDraft.productIdea.trim()) return;
    setData((current) => ({
      ...current,
      trove: [
        {
          id: uid(),
          productIdea: troveDraft.productIdea.trim(),
          stage: troveDraft.stage,
          revenue: numberFrom(troveDraft.revenue),
          updatedAt: new Date().toISOString()
        },
        ...current.trove
      ]
    }));
    setTroveDraft({ productIdea: "", stage: "Idea", revenue: "" });
  }

  function removeItem<K extends keyof DashboardData>(collection: K, id: string) {
    setData((current) => ({
      ...current,
      [collection]: (current[collection] as Array<{ id: string }>).filter((item) => item.id !== id)
    }));
  }

  function updateBook(id: string, field: keyof Book, value: string) {
    setData((current) => ({
      ...current,
      books: current.books.map((book) =>
        book.id === id
          ? {
              ...book,
              [field]: field === "title" ? value : Math.max(0, Number(value) || 0)
            }
          : book
      )
    }));
  }

  function updatePodcast(id: string, patch: Partial<Podcast>) {
    setData((current) => ({
      ...current,
      podcasts: current.podcasts.map((podcast) =>
        podcast.id === id ? { ...podcast, ...patch } : podcast
      )
    }));
  }

  function updateJob(id: string, patch: Partial<Job>) {
    setData((current) => ({
      ...current,
      jobs: current.jobs.map((job) => (job.id === id ? { ...job, ...patch } : job))
    }));
  }

  function updateTroveItem(id: string, patch: Partial<TroveItem>) {
    setData((current) => ({
      ...current,
      trove: current.trove.map((item) =>
        item.id === id ? { ...item, ...patch, updatedAt: new Date().toISOString() } : item
      )
    }));
  }

  function togglePriority(id: string) {
    setData((current) => {
      const target = current.tasks.find((task) => task.id === id);
      const priorityCount = current.tasks.filter((task) => task.priority).length;
      if (!target || (!target.priority && priorityCount >= 3)) return current;
      return {
        ...current,
        tasks: current.tasks.map((task) =>
          task.id === id ? { ...task, priority: !task.priority } : task
        )
      };
    });
  }

  return (
    <main className="min-h-screen">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-5 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-4 border-b border-black/10 pb-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="label">Local-first personal dashboard</p>
            <h1 className="mt-2 text-4xl font-bold leading-tight text-ink sm:text-5xl">Life Dashboard</h1>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <MiniStat label="Weight" value={stats.currentWeight} />
            <MiniStat label="Reading" value={`${stats.averageReading}%`} />
            <MiniStat label="Jobs Applied" value={stats.jobsApplied.toString()} />
            <MiniStat label="RT Revenue" value={`$${stats.troveRevenue.toFixed(0)}`} />
          </div>
        </header>

        <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
          <aside className="panel h-fit overflow-hidden">
            <nav className="flex gap-1 overflow-x-auto p-2 lg:flex-col lg:overflow-visible" aria-label="Dashboard sections">
              {navItems.map(({ name, icon: Icon }) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => setActiveSection(name)}
                  className={`flex min-w-fit items-center gap-3 px-3 py-3 text-left text-sm font-semibold transition lg:w-full ${
                    activeSection === name ? "bg-ink text-white" : "text-ink hover:bg-paper"
                  }`}
                  style={{ borderRadius: 6 }}
                >
                  <Icon size={18} />
                  <span>{name}</span>
                </button>
              ))}
            </nav>
          </aside>

          <section className="min-w-0">
            {activeSection === "Today" && (
              <TodaySection
                groupedTasks={groupedTasks}
                stats={stats}
                taskDraft={taskDraft}
                setTaskDraft={setTaskDraft}
                addTask={addTask}
                weeklySummary={weeklySummary}
                togglePriority={togglePriority}
                toggleTask={(id) =>
                  setData((current) => ({
                    ...current,
                    tasks: current.tasks.map((task) =>
                      task.id === id ? { ...task, done: !task.done } : task
                    )
                  }))
                }
                removeTask={(id) => removeItem("tasks", id)}
              />
            )}

            {activeSection === "Daily Log" && (
              <DailyLogSection
                logDraft={logDraft}
                setLogDraft={setLogDraft}
                addLog={addLog}
                logs={allLogs}
                weeklySummary={weeklySummary}
                updateLog={updateLog}
                removeLog={removeLog}
              />
            )}

            {activeSection === "Health" && (
              <HealthSection
                logs={allLogs}
                weeklySummary={weeklySummary}
              />
            )}

            {activeSection === "Reading" && (
              <ReadingSection
                books={data.books}
                bookDraft={bookDraft}
                setBookDraft={setBookDraft}
                addBook={addBook}
                updateBook={updateBook}
                removeBook={(id) => removeItem("books", id)}
              />
            )}

            {activeSection === "Podcasts" && (
              <PodcastSection
                podcasts={data.podcasts}
                podcastDraft={podcastDraft}
                setPodcastDraft={setPodcastDraft}
                addPodcast={addPodcast}
                updatePodcast={updatePodcast}
                removePodcast={(id) => removeItem("podcasts", id)}
              />
            )}

            {activeSection === "Learning" && (
              <LearningSection stats={stats} weeklySummary={weeklySummary} books={data.books} podcasts={data.podcasts} />
            )}

            {activeSection === "Job Hunt" && (
              <JobSection
                jobs={data.jobs}
                jobDraft={jobDraft}
                setJobDraft={setJobDraft}
                addJob={addJob}
                updateJob={updateJob}
                removeJob={(id) => removeItem("jobs", id)}
              />
            )}

            {activeSection === "Rainbow Trove" && (
              <RainbowTroveSection
                trove={data.trove}
                troveDraft={troveDraft}
                setTroveDraft={setTroveDraft}
                addTroveItem={addTroveItem}
                updateTroveItem={updateTroveItem}
                removeTroveItem={(id) => removeItem("trove", id)}
              />
            )}

            {activeSection === "Weekly Review" && (
              <WeeklyReviewSection
                weeklySummary={weeklySummary}
                previousWeeklySummary={previousWeeklySummary}
                currentWeekRange={currentWeekRange}
                previousWeekRange={previousWeekRange}
              />
            )}

            {activeSection === "Settings" && (
              <SettingsSection
                resetDashboard={() => {
                  localStorage.removeItem(STORAGE_KEY);
                  setData(starterData);
                  setActiveSection("Today");
                }}
              />
            )}
          </section>
        </div>
      </div>
      <button
        type="button"
        className="fixed bottom-5 right-5 z-20 inline-flex min-h-12 items-center gap-2 bg-clay px-4 py-3 text-sm font-bold text-white shadow-soft transition hover:bg-clay/90"
        style={{ borderRadius: 8 }}
        onClick={() => setActiveSection("Daily Log")}
      >
        <Plus size={18} />
        Log Activity
      </button>
    </main>
  );
}

function TodaySection({
  groupedTasks,
  stats,
  taskDraft,
  setTaskDraft,
  addTask,
  weeklySummary,
  togglePriority,
  toggleTask,
  removeTask
}: {
  groupedTasks: { pillar: Pillar; tasks: Task[] }[];
  stats: { taskProgress: number };
  taskDraft: { pillar: Pillar; title: string };
  setTaskDraft: (value: { pillar: Pillar; title: string }) => void;
  addTask: (event: FormEvent) => void;
  weeklySummary: WeeklySummary;
  togglePriority: (id: string) => void;
  toggleTask: (id: string) => void;
  removeTask: (id: string) => void;
}) {
  const priorities = groupedTasks.flatMap((group) => group.tasks).filter((task) => task.priority).slice(0, 3);

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Today"
        description="Tasks grouped by pillar for one focused daily pass."
        aside={<ProgressRing value={stats.taskProgress} />}
      />
      <div className="panel overflow-hidden border-l-4 border-l-saffron">
        <div className="flex items-center justify-between gap-3 border-b border-black/10 px-4 py-3">
          <div>
            <p className="label">Daily focus</p>
            <h3 className="mt-1 text-lg font-bold">Top 3 Today</h3>
          </div>
          <span className="text-sm font-semibold text-ink/50">{priorities.length}/3</span>
        </div>
        <div className="grid gap-2 p-4 md:grid-cols-3">
          {[0, 1, 2].map((index) => {
            const task = priorities[index];
            return task ? (
              <button
                key={task.id}
                type="button"
                className={`flex min-h-16 items-center gap-3 border p-3 text-left text-sm font-semibold ${
                  task.done ? "border-lagoon/25 bg-lagoon/10 text-ink/50 line-through" : "border-saffron/30 bg-saffron/10"
                }`}
                style={{ borderRadius: 6 }}
                onClick={() => toggleTask(task.id)}
              >
                <span className="grid h-7 w-7 shrink-0 place-items-center bg-white text-xs font-bold" style={{ borderRadius: 999 }}>
                  {index + 1}
                </span>
                {task.title}
              </button>
            ) : (
              <div key={index} className="flex min-h-16 items-center gap-3 border border-dashed border-black/15 p-3 text-sm text-ink/45" style={{ borderRadius: 6 }}>
                <span className="grid h-7 w-7 shrink-0 place-items-center bg-paper text-xs font-bold" style={{ borderRadius: 999 }}>{index + 1}</span>
                Star a task below
              </div>
            );
          })}
        </div>
      </div>
      <WeeklyReviewCard summary={weeklySummary} compact />
      <form onSubmit={addTask} className="panel grid gap-3 p-4 sm:grid-cols-[180px_minmax(0,1fr)_auto]">
        <select
          className="field"
          value={taskDraft.pillar}
          onChange={(event) => setTaskDraft({ ...taskDraft, pillar: event.target.value as Pillar })}
        >
          {pillars.map((pillar) => (
            <option key={pillar}>{pillar}</option>
          ))}
        </select>
        <input
          className="field"
          value={taskDraft.title}
          onChange={(event) => setTaskDraft({ ...taskDraft, title: event.target.value })}
          placeholder="Add a task for today"
        />
        <button className="primary-button" type="submit">
          <Plus size={17} />
          Add
        </button>
      </form>
      <div className="grid gap-4 xl:grid-cols-2">
        {groupedTasks.map(({ pillar, tasks }) => (
          <div key={pillar} className="panel p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <span className={`px-3 py-1 text-sm font-bold ${pillarTone[pillar]}`} style={{ borderRadius: 999 }}>
                {pillar}
              </span>
              <span className="text-sm text-ink/55">
                {tasks.filter((task) => task.done).length}/{tasks.length}
              </span>
            </div>
            <div className="space-y-2">
              {tasks.length === 0 && <EmptyLine text="No tasks yet." />}
              {tasks.map((task) => (
                <div key={task.id} className="flex items-center gap-3 border-t border-black/5 py-2 first:border-t-0">
                  <button
                    type="button"
                    aria-label={task.done ? "Mark incomplete" : "Mark complete"}
                    onClick={() => toggleTask(task.id)}
                    className={`flex h-7 w-7 shrink-0 items-center justify-center border ${
                      task.done ? "border-lagoon bg-lagoon text-white" : "border-black/15 bg-white"
                    }`}
                    style={{ borderRadius: 6 }}
                  >
                    {task.done && <Check size={16} />}
                  </button>
                  <span className={`min-w-0 flex-1 text-sm ${task.done ? "text-ink/45 line-through" : "text-ink"}`}>
                    {task.title}
                  </span>
                  <button
                    className={`icon-button h-8 w-8 ${task.priority ? "border-saffron bg-saffron/15 text-amber-700" : ""}`}
                    type="button"
                    onClick={() => togglePriority(task.id)}
                    aria-label={task.priority ? "Remove from Top 3" : "Add to Top 3"}
                    title={task.priority ? "Remove from Top 3" : "Add to Top 3"}
                  >
                    <Star size={15} fill={task.priority ? "currentColor" : "none"} />
                  </button>
                  <button className="icon-button h-8 w-8" type="button" onClick={() => removeTask(task.id)} aria-label="Delete task">
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function DailyLogSection({
  logDraft,
  setLogDraft,
  addLog,
  logs,
  weeklySummary,
  updateLog,
  removeLog
}: {
  logDraft: DailyLog;
  setLogDraft: (value: DailyLog) => void;
  addLog: (event: FormEvent) => void;
  logs: DailyLog[];
  weeklySummary: WeeklySummary;
  updateLog: (id: string, patch: Partial<DailyLog>) => void;
  removeLog: (id: string) => void;
}) {
  return (
    <div className="space-y-5">
      <SectionHeader title="Daily Log" description="A dated record of what you actually did, across every pillar." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <ProgressCard label="Workouts this week" value={weeklySummary.workouts.toString()} detail="Logged workout days" tone="lagoon" />
        <ProgressCard label="Protein this week" value={`${weeklySummary.proteinTotal}g`} detail="Total logged protein" tone="moss" />
        <ProgressCard label="Applications" value={weeklySummary.applications.toString()} detail="Logged in daily entries" tone="clay" />
        <ProgressCard label="Trove steps" value={weeklySummary.rainbowSteps.toString()} detail="Creative actions logged" tone="berry" />
      </div>
      <form onSubmit={addLog} className="panel grid gap-4 p-4 md:grid-cols-2 xl:grid-cols-4">
        <Field label="Date">
          <input className="field" type="date" value={logDraft.date} onChange={(event) => setLogDraft({ ...logDraft, date: event.target.value })} required />
        </Field>
        <Field label="Weight">
          <input className="field" value={logDraft.weight} onChange={(event) => setLogDraft({ ...logDraft, weight: event.target.value })} placeholder="e.g. 142" />
        </Field>
        <Field label="Protein">
          <input className="field" value={logDraft.protein} onChange={(event) => setLogDraft({ ...logDraft, protein: event.target.value })} placeholder="grams" inputMode="numeric" />
        </Field>
        <label className="flex items-center gap-3 pt-6 text-sm font-semibold text-ink">
          <input
            type="checkbox"
            checked={logDraft.workoutDone}
            onChange={(event) => setLogDraft({ ...logDraft, workoutDone: event.target.checked })}
            className="h-5 w-5 accent-lagoon"
          />
          Workout done
        </label>
        <Field label="Reading chapter">
          <input className="field" value={logDraft.readingChapter} onChange={(event) => setLogDraft({ ...logDraft, readingChapter: event.target.value })} placeholder="Chapter 8" />
        </Field>
        <Field label="Podcast episode">
          <input className="field" value={logDraft.podcastEpisode} onChange={(event) => setLogDraft({ ...logDraft, podcastEpisode: event.target.value })} placeholder="Episode title" />
        </Field>
        <Field label="Job applications">
          <input className="field" value={logDraft.jobApplications} onChange={(event) => setLogDraft({ ...logDraft, jobApplications: event.target.value })} placeholder="0" inputMode="numeric" />
        </Field>
        <Field label="Rainbow Trove task">
          <input className="field" value={logDraft.rainbowTroveTask} onChange={(event) => setLogDraft({ ...logDraft, rainbowTroveTask: event.target.value })} placeholder="Sketch listing art" />
        </Field>
        <button className="primary-button md:col-span-2 xl:col-span-4" type="submit">
          <Plus size={17} />
          Add Daily Log
        </button>
      </form>
      <EntryList
        title="Daily Log"
        items={logs}
        empty="No log entries yet."
        render={(log) => (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <strong className="text-sm">{formatDate(log.date)}</strong>
                <p className="text-xs text-ink/45">Saved automatically</p>
              </div>
              <DeleteButton onClick={() => removeLog(log.id)} label="Delete log" />
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <Field label="Date">
                <input className="field" type="date" value={log.date} onChange={(event) => updateLog(log.id, { date: event.target.value })} />
              </Field>
              <Field label="Weight">
                <input className="field" value={log.weight} onChange={(event) => updateLog(log.id, { weight: event.target.value })} placeholder="Weight" />
              </Field>
              <Field label="Protein">
                <input className="field" value={log.protein} onChange={(event) => updateLog(log.id, { protein: event.target.value })} placeholder="grams" inputMode="numeric" />
              </Field>
              <label className="flex min-h-10 items-center gap-3 pt-5 text-sm font-semibold text-ink">
                <input type="checkbox" className="h-5 w-5 accent-lagoon" checked={log.workoutDone} onChange={(event) => updateLog(log.id, { workoutDone: event.target.checked })} />
                Workout done
              </label>
              <Field label="Reading chapter">
                <input className="field" value={log.readingChapter} onChange={(event) => updateLog(log.id, { readingChapter: event.target.value })} placeholder="Chapter" />
              </Field>
              <Field label="Podcast episode">
                <input className="field" value={log.podcastEpisode} onChange={(event) => updateLog(log.id, { podcastEpisode: event.target.value })} placeholder="Episode" />
              </Field>
              <Field label="Job applications">
                <input className="field" value={log.jobApplications} onChange={(event) => updateLog(log.id, { jobApplications: event.target.value })} placeholder="0" inputMode="numeric" />
              </Field>
              <Field label="Rainbow Trove task">
                <input className="field" value={log.rainbowTroveTask} onChange={(event) => updateLog(log.id, { rainbowTroveTask: event.target.value })} placeholder="Activity" />
              </Field>
            </div>
          </div>
        )}
      />
    </div>
  );
}

function HealthSection({
  logs,
  weeklySummary
}: {
  logs: DailyLog[];
  weeklySummary: WeeklySummary;
}) {
  const weightLogs = logs.filter((log) => log.weight.trim()).slice(0, 8);
  const latestWeight = weightLogs[0]?.weight || "--";

  return (
    <div className="space-y-5">
      <SectionHeader title="Health" description="A clear view of weight, workouts, and protein momentum." />
      <div className="grid gap-4 sm:grid-cols-3">
        <ProgressCard label="Latest weight" value={latestWeight} detail="Most recent daily log" tone="clay" />
        <ProgressCard label="Workouts this week" value={`${weeklySummary.workouts}/4`} detail="Weekly target" tone="lagoon" />
        <ProgressCard label="Protein logged" value={`${weeklySummary.proteinTotal}g`} detail="This week" tone="moss" />
      </div>
      <div className="panel overflow-hidden">
        <div className="border-b border-black/10 p-4">
          <h3 className="text-lg font-bold">Weight history</h3>
        </div>
        {weightLogs.length === 0 ? (
          <EmptyBlock text="Log a weight entry in Daily Log to begin your history." />
        ) : (
          <div className="divide-y divide-black/10">
            {weightLogs.map((log) => (
              <div key={log.id} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                <span className="text-ink/60">{formatDate(log.date)}</span>
                <strong>{log.weight}</strong>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function ReadingSection({
  books,
  bookDraft,
  setBookDraft,
  addBook,
  updateBook,
  removeBook
}: {
  books: Book[];
  bookDraft: { title: string; totalChapters: string; completedChapters: string };
  setBookDraft: (value: { title: string; totalChapters: string; completedChapters: string }) => void;
  addBook: (event: FormEvent) => void;
  updateBook: (id: string, field: keyof Book, value: string) => void;
  removeBook: (id: string) => void;
}) {
  return (
    <TrackerShell title="Reading" description="Track book chapters and completion percentage.">
      <form onSubmit={addBook} className="grid gap-3 p-4 md:grid-cols-[minmax(0,1fr)_150px_170px_auto]">
        <input className="field" value={bookDraft.title} onChange={(event) => setBookDraft({ ...bookDraft, title: event.target.value })} placeholder="Book title" />
        <input className="field" value={bookDraft.totalChapters} onChange={(event) => setBookDraft({ ...bookDraft, totalChapters: event.target.value })} placeholder="Total chapters" inputMode="numeric" />
        <input className="field" value={bookDraft.completedChapters} onChange={(event) => setBookDraft({ ...bookDraft, completedChapters: event.target.value })} placeholder="Completed" inputMode="numeric" />
        <button className="primary-button" type="submit"><Plus size={17} />Add</button>
      </form>
      <div className="divide-y divide-black/10">
        {books.length === 0 && <EmptyBlock text="No books yet." />}
        {books.map((book) => {
          const progress = percent(book.completedChapters, book.totalChapters);
          return (
            <div key={book.id} className="grid gap-3 p-4 lg:grid-cols-[minmax(0,1.4fr)_140px_140px_170px_auto] lg:items-center">
              <input className="field" value={book.title} onChange={(event) => updateBook(book.id, "title", event.target.value)} />
              <input className="field" value={book.totalChapters} onChange={(event) => updateBook(book.id, "totalChapters", event.target.value)} inputMode="numeric" aria-label="Total chapters" />
              <input className="field" value={book.completedChapters} onChange={(event) => updateBook(book.id, "completedChapters", event.target.value)} inputMode="numeric" aria-label="Completed chapters" />
              <Meter value={progress} label={`${progress}% complete`} />
              <DeleteButton onClick={() => removeBook(book.id)} label="Delete book" />
            </div>
          );
        })}
      </div>
    </TrackerShell>
  );
}

function PodcastSection({
  podcasts,
  podcastDraft,
  setPodcastDraft,
  addPodcast,
  updatePodcast,
  removePodcast
}: {
  podcasts: Podcast[];
  podcastDraft: Omit<Podcast, "id">;
  setPodcastDraft: (value: Omit<Podcast, "id">) => void;
  addPodcast: (event: FormEvent) => void;
  updatePodcast: (id: string, patch: Partial<Podcast>) => void;
  removePodcast: (id: string) => void;
}) {
  return (
    <TrackerShell title="Podcasts" description="Keep a simple listened log by episode.">
      <form onSubmit={addPodcast} className="grid gap-3 p-4 md:grid-cols-[1fr_1fr_150px_auto]">
        <input className="field" value={podcastDraft.podcastName} onChange={(event) => setPodcastDraft({ ...podcastDraft, podcastName: event.target.value })} placeholder="Podcast name" />
        <input className="field" value={podcastDraft.episodeTitle} onChange={(event) => setPodcastDraft({ ...podcastDraft, episodeTitle: event.target.value })} placeholder="Episode title" />
        <input className="field" type="date" value={podcastDraft.dateListened} onChange={(event) => setPodcastDraft({ ...podcastDraft, dateListened: event.target.value })} />
        <button className="primary-button" type="submit"><Plus size={17} />Add</button>
      </form>
      <div className="divide-y divide-black/10">
        {podcasts.length === 0 && <EmptyBlock text="No podcast episodes yet." />}
        {podcasts.map((podcast) => (
          <div key={podcast.id} className="grid gap-3 p-4 lg:grid-cols-[1fr_1fr_150px_130px_auto] lg:items-center">
            <input className="field" value={podcast.podcastName} onChange={(event) => updatePodcast(podcast.id, { podcastName: event.target.value })} />
            <input className="field" value={podcast.episodeTitle} onChange={(event) => updatePodcast(podcast.id, { episodeTitle: event.target.value })} />
            <input className="field" type="date" value={podcast.dateListened} onChange={(event) => updatePodcast(podcast.id, { dateListened: event.target.value })} />
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input type="checkbox" className="h-5 w-5 accent-lagoon" checked={podcast.completed} onChange={(event) => updatePodcast(podcast.id, { completed: event.target.checked })} />
              Completed
            </label>
            <DeleteButton onClick={() => removePodcast(podcast.id)} label="Delete podcast" />
          </div>
        ))}
      </div>
    </TrackerShell>
  );
}

function LearningSection({
  stats,
  weeklySummary,
  books,
  podcasts
}: {
  stats: { averageReading: number; completedPodcasts: number };
  weeklySummary: WeeklySummary;
  books: Book[];
  podcasts: Podcast[];
}) {
  const currentBook = books[0];
  const latestPodcast = podcasts[0];
  return (
    <div className="space-y-5">
      <SectionHeader title="Learning" description="A compact command center for inputs, practice, and momentum." />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <ProgressCard label="Average reading" value={`${stats.averageReading}%`} detail="Across tracked books" tone="moss" />
        <ProgressCard label="Podcasts finished" value={stats.completedPodcasts.toString()} detail="Episodes marked complete" tone="berry" />
        <ProgressCard label="Practice days" value={weeklySummary.workouts.toString()} detail="Workout days can double as discipline reps" tone="lagoon" />
        <ProgressCard label="Career reps" value={weeklySummary.applications.toString()} detail="Applications logged this week" tone="clay" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="panel p-5">
          <h3 className="text-lg font-bold">Current read</h3>
          {currentBook ? (
            <div className="mt-4 space-y-3">
              <p className="font-semibold">{currentBook.title}</p>
              <Meter value={percent(currentBook.completedChapters, currentBook.totalChapters)} label={`${currentBook.completedChapters}/${currentBook.totalChapters} chapters`} />
            </div>
          ) : (
            <EmptyLine text="Add a book in Reading." />
          )}
        </div>
        <div className="panel p-5">
          <h3 className="text-lg font-bold">Latest listen</h3>
          {latestPodcast ? (
            <div className="mt-4 space-y-1">
              <p className="font-semibold">{latestPodcast.episodeTitle}</p>
              <p className="text-sm text-ink/60">{latestPodcast.podcastName} · {formatDate(latestPodcast.dateListened)}</p>
            </div>
          ) : (
            <EmptyLine text="Add an episode in Podcasts." />
          )}
        </div>
      </div>
    </div>
  );
}

function JobSection({
  jobs,
  jobDraft,
  setJobDraft,
  addJob,
  updateJob,
  removeJob
}: {
  jobs: Job[];
  jobDraft: Omit<Job, "id">;
  setJobDraft: (value: Omit<Job, "id">) => void;
  addJob: (event: FormEvent) => void;
  updateJob: (id: string, patch: Partial<Job>) => void;
  removeJob: (id: string) => void;
}) {
  return (
    <TrackerShell title="Job Hunt" description="Track roles from early interest through final outcomes.">
      <form onSubmit={addJob} className="grid gap-3 p-4 md:grid-cols-[1fr_1fr_180px_auto]">
        <input className="field" value={jobDraft.company} onChange={(event) => setJobDraft({ ...jobDraft, company: event.target.value })} placeholder="Company" />
        <input className="field" value={jobDraft.role} onChange={(event) => setJobDraft({ ...jobDraft, role: event.target.value })} placeholder="Role" />
        <select className="field" value={jobDraft.status} onChange={(event) => setJobDraft({ ...jobDraft, status: event.target.value as JobStatus })}>
          {jobStatuses.map((status) => <option key={status}>{status}</option>)}
        </select>
        <button className="primary-button" type="submit"><Plus size={17} />Add</button>
      </form>
      <div className="divide-y divide-black/10">
        {jobs.length === 0 && <EmptyBlock text="No job leads yet." />}
        {jobs.map((job) => (
          <div key={job.id} className="grid gap-3 p-4 lg:grid-cols-[1fr_1fr_190px_auto] lg:items-center">
            <input className="field" value={job.company} onChange={(event) => updateJob(job.id, { company: event.target.value })} />
            <input className="field" value={job.role} onChange={(event) => updateJob(job.id, { role: event.target.value })} />
            <select className="field" value={job.status} onChange={(event) => updateJob(job.id, { status: event.target.value as JobStatus })}>
              {jobStatuses.map((status) => <option key={status}>{status}</option>)}
            </select>
            <DeleteButton onClick={() => removeJob(job.id)} label="Delete job" />
          </div>
        ))}
      </div>
    </TrackerShell>
  );
}

function RainbowTroveSection({
  trove,
  troveDraft,
  setTroveDraft,
  addTroveItem,
  updateTroveItem,
  removeTroveItem
}: {
  trove: TroveItem[];
  troveDraft: { productIdea: string; stage: TroveStage; revenue: string };
  setTroveDraft: (value: { productIdea: string; stage: TroveStage; revenue: string }) => void;
  addTroveItem: (event: FormEvent) => void;
  updateTroveItem: (id: string, patch: Partial<TroveItem>) => void;
  removeTroveItem: (id: string) => void;
}) {
  const pipeline = troveStages.map((stage) => ({
    stage,
    count: trove.filter((item) => item.stage === stage).length
  }));

  return (
    <div className="space-y-5">
      <SectionHeader title="Rainbow Trove" description="Move product ideas from spark to sale and see the pipeline at a glance." />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {pipeline.map(({ stage, count }) => (
          <div key={stage} className="panel p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink/50">{stage}</p>
            <p className="mt-2 text-3xl font-bold">{count}</p>
          </div>
        ))}
      </div>
      <div className="panel overflow-hidden">
      <form onSubmit={addTroveItem} className="grid gap-3 p-4 md:grid-cols-[minmax(0,1fr)_170px_130px_auto]">
        <input className="field" value={troveDraft.productIdea} onChange={(event) => setTroveDraft({ ...troveDraft, productIdea: event.target.value })} placeholder="Product idea" />
        <select className="field" value={troveDraft.stage} onChange={(event) => setTroveDraft({ ...troveDraft, stage: event.target.value as TroveStage })}>
          {troveStages.map((stage) => <option key={stage}>{stage}</option>)}
        </select>
        <input className="field" value={troveDraft.revenue} onChange={(event) => setTroveDraft({ ...troveDraft, revenue: event.target.value })} placeholder="Revenue $" inputMode="decimal" />
        <button className="primary-button" type="submit"><Plus size={17} />Add</button>
      </form>
      <div className="divide-y divide-black/10">
        {trove.length === 0 && <EmptyBlock text="No Rainbow Trove ideas yet." />}
        {trove.map((item) => (
          <div key={item.id} className="grid gap-3 p-4 lg:grid-cols-[minmax(0,1fr)_180px_130px_auto] lg:items-center">
            <input className="field" value={item.productIdea} onChange={(event) => updateTroveItem(item.id, { productIdea: event.target.value })} />
            <select className="field" value={item.stage} onChange={(event) => updateTroveItem(item.id, { stage: event.target.value as TroveStage })}>
              {troveStages.map((stage) => <option key={stage}>{stage}</option>)}
            </select>
            <label className="relative">
              <DollarSign className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink/40" size={15} />
              <input className="field pl-8" value={item.revenue || ""} onChange={(event) => updateTroveItem(item.id, { revenue: numberFrom(event.target.value) })} placeholder="0" inputMode="decimal" aria-label="Revenue" />
            </label>
            <DeleteButton onClick={() => removeTroveItem(item.id)} label="Delete Rainbow Trove item" />
          </div>
        ))}
      </div>
      </div>
    </div>
  );
}

function WeeklyReviewSection({
  weeklySummary,
  previousWeeklySummary,
  currentWeekRange,
  previousWeekRange
}: {
  weeklySummary: WeeklySummary;
  previousWeeklySummary: WeeklySummary;
  currentWeekRange: WeekRange;
  previousWeekRange: WeekRange;
}) {
  return (
    <div className="space-y-5">
      <SectionHeader title="Weekly Review" description="A simple accountability check by calendar week, Sunday through Saturday." />
      <div className="grid gap-4 xl:grid-cols-2">
        <WeeklyReviewCard
          summary={previousWeeklySummary}
          title="Past Week"
          eyebrow={formatWeekRange(previousWeekRange)}
        />
        <WeeklyReviewCard
          summary={weeklySummary}
          title="Current Week"
          eyebrow={formatWeekRange(currentWeekRange)}
        />
      </div>
      <div className="panel p-5">
        <p className="label">Weekly note</p>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-ink/65">
          Your review updates automatically from Daily Log entries and Rainbow Trove pipeline changes.
        </p>
      </div>
    </div>
  );
}

function WeeklyReviewCard({
  summary,
  compact = false,
  title = "Current Week",
  eyebrow = "Sunday-Saturday"
}: {
  summary: WeeklySummary;
  compact?: boolean;
  title?: string;
  eyebrow?: string;
}) {
  const metrics = [
    { label: "Workouts", value: `${summary.workouts}/4`, progress: percent(summary.workouts, 4), tone: "bg-lagoon" },
    { label: "Applications", value: `${summary.applications}/5`, progress: percent(summary.applications, 5), tone: "bg-clay" },
    { label: "Reading", value: `${summary.readingChapters} chapters`, progress: percent(summary.readingChapters, 7), tone: "bg-moss" },
    { label: "Podcasts", value: `${summary.podcastEpisodes} episodes`, progress: percent(summary.podcastEpisodes, 3), tone: "bg-berry" },
    { label: "Listings", value: summary.listings.toString(), progress: percent(summary.listings, 2), tone: "bg-saffron" }
  ];

  return (
    <div className="panel overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-black/10 bg-paper/60 px-4 py-3">
        <div>
          <p className="label">{eyebrow}</p>
          <h3 className="mt-1 text-lg font-bold">{title}</h3>
        </div>
        <div className="grid h-10 w-10 shrink-0 place-items-center bg-white text-ink/50" style={{ borderRadius: 8 }}>
          <CalendarDays size={19} />
        </div>
      </div>
      <div className={compact ? "grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-5" : "divide-y divide-black/10"}>
        {metrics.map((metric) => (
          <div key={metric.label} className={compact ? "min-w-0" : "grid gap-3 px-4 py-3 sm:grid-cols-[140px_minmax(0,1fr)_90px] sm:items-center"}>
            <div className={compact ? "flex items-baseline justify-between gap-2" : "min-w-0"}>
              <span className="text-sm font-semibold text-ink/65">{metric.label}</span>
              {compact && <strong className="text-sm text-ink">{metric.value}</strong>}
            </div>
            <div className={compact ? "mt-2 h-2 overflow-hidden bg-black/10" : "h-2 overflow-hidden bg-black/10"} style={{ borderRadius: 999 }}>
              <div className={`h-full ${metric.tone}`} style={{ width: `${metric.progress}%` }} />
            </div>
            {!compact && <strong className="text-right text-sm font-bold text-ink">{metric.value}</strong>}
          </div>
        ))}
      </div>
    </div>
  );
}

function SettingsSection({ resetDashboard }: { resetDashboard: () => void }) {
  return (
    <div className="space-y-5">
      <SectionHeader title="Settings" description="Life Dashboard stores everything locally in this browser." />
      <div className="panel p-5">
        <h3 className="text-lg font-bold">Local data</h3>
        <p className="mt-2 max-w-xl text-sm leading-6 text-ink/60">
          Resetting removes tasks, logs, trackers, priorities, and revenue from this browser.
        </p>
        <button
          type="button"
          className="subtle-button mt-4 border-clay/30 text-clay hover:bg-clay/10"
          onClick={() => {
            if (window.confirm("Reset all Life Dashboard data? This cannot be undone.")) resetDashboard();
          }}
        >
          <Trash2 size={17} />
          Reset dashboard
        </button>
      </div>
    </div>
  );
}

function SectionHeader({
  title,
  description,
  aside
}: {
  title: string;
  description: string;
  aside?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 className="text-2xl font-bold text-ink sm:text-3xl">{title}</h2>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-ink/65">{description}</p>
      </div>
      {aside}
    </div>
  );
}

function TrackerShell({
  title,
  description,
  children
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-5">
      <SectionHeader title={title} description={description} />
      <div className="panel overflow-hidden">{children}</div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="space-y-1">
      <span className="label">{label}</span>
      {children}
    </label>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="border border-black/10 bg-white px-3 py-2" style={{ borderRadius: 8 }}>
      <p className="text-xs font-semibold uppercase tracking-wide text-ink/50">{label}</p>
      <p className="text-lg font-bold text-ink">{value}</p>
    </div>
  );
}

function ProgressCard({
  label,
  value,
  detail,
  tone
}: {
  label: string;
  value: string;
  detail: string;
  tone: "lagoon" | "moss" | "clay" | "berry";
}) {
  const toneClass = {
    lagoon: "border-lagoon/25 bg-lagoon/10 text-lagoon",
    moss: "border-moss/25 bg-moss/10 text-moss",
    clay: "border-clay/25 bg-clay/10 text-clay",
    berry: "border-berry/25 bg-berry/10 text-berry"
  }[tone];

  return (
    <div className={`border p-4 ${toneClass}`} style={{ borderRadius: 8 }}>
      <p className="text-sm font-semibold opacity-80">{label}</p>
      <p className="mt-2 text-3xl font-bold text-ink">{value}</p>
      <p className="mt-1 text-sm text-ink/60">{detail}</p>
    </div>
  );
}

function ProgressRing({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-3">
      <div
        className="grid h-16 w-16 place-items-center"
        style={{
          borderRadius: "999px",
          background: `conic-gradient(#3e7c85 ${value * 3.6}deg, rgba(31,41,51,0.12) 0)`
        }}
        aria-label={`${value}% complete`}
      >
        <div className="grid h-12 w-12 place-items-center bg-paper text-sm font-bold text-ink" style={{ borderRadius: "999px" }}>
          {value}%
        </div>
      </div>
      <div className="hidden sm:block">
        <p className="text-sm font-bold text-ink">Daily progress</p>
        <p className="text-sm text-ink/60">Checked tasks</p>
      </div>
    </div>
  );
}

function Meter({ value, label }: { value: number; label: string }) {
  return (
    <div className="space-y-1">
      <div className="h-2 overflow-hidden bg-black/10" style={{ borderRadius: 999 }}>
        <div className="h-full bg-lagoon" style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
      </div>
      <p className="text-xs font-semibold text-ink/60">{label}</p>
    </div>
  );
}

function EntryList<T extends { id: string }>({
  title,
  items,
  empty,
  render
}: {
  title: string;
  items: T[];
  empty: string;
  render: (item: T) => React.ReactNode;
}) {
  return (
    <div className="panel overflow-hidden">
      <div className="border-b border-black/10 p-4">
        <h3 className="text-lg font-bold">{title}</h3>
      </div>
      <div className="divide-y divide-black/10">
        {items.length === 0 && <EmptyBlock text={empty} />}
        {items.map((item) => (
          <div key={item.id} className="p-4">
            {render(item)}
          </div>
        ))}
      </div>
    </div>
  );
}

function DeleteButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button className="icon-button" type="button" onClick={onClick} aria-label={label} title={label}>
      <Trash2 size={16} />
    </button>
  );
}

function EmptyBlock({ text }: { text: string }) {
  return <div className="p-5 text-sm text-ink/55">{text}</div>;
}

function EmptyLine({ text }: { text: string }) {
  return <p className="py-3 text-sm text-ink/55">{text}</p>;
}

function percent(done: number, total: number) {
  if (!total) return 0;
  return Math.min(100, Math.round((done / total) * 100));
}
