import type { DayProgress } from "@/features/workspace/selectors";
import { cn } from "@/lib/utils";

/** Tasks completed per day over the last seven days. */
export function WeeklyChart({ days, today }: { days: ReadonlyArray<DayProgress>; today: string }) {
  const max = Math.max(1, ...days.map((day) => day.completed));
  const total = days.reduce((sum, day) => sum + day.completed, 0);

  return (
    <div className="px-5 pt-4 pb-5">
      <p className="text-sm text-muted-foreground">
        <span className="text-2xl font-semibold text-foreground">{total}</span> tasks completed in the last 7 days
      </p>
      <ol className="mt-6 grid h-48 grid-cols-7 items-end gap-2 sm:gap-4" aria-label="Tasks completed per day">
        {days.map((day) => (
          <li key={day.date} className="flex h-full flex-col items-center justify-end gap-2">
            <span className="text-xs font-medium text-foreground">{day.completed}</span>
            <div className="flex w-full flex-1 items-end rounded-md bg-muted">
              <div
                className={cn(
                  "w-full rounded-md transition-[height] duration-500",
                  day.date === today ? "bg-primary" : "bg-primary/45",
                )}
                style={{ height: `${(day.completed / max) * 100}%` }}
              />
            </div>
            <span
              className={cn(
                "text-xs",
                day.date === today ? "font-semibold text-primary" : "text-muted-foreground",
              )}
            >
              {day.label}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
