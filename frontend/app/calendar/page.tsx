"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getAssessments } from "@/lib/api";
import type { Assessment, AssessmentType } from "@/lib/types";

const WEEKS = Array.from({ length: 14 }, (_, i) => i + 1);

// This many deadlines (or more) in one week counts as a clash
const CLASH_THRESHOLD = 3;

const typeStyle: Record<AssessmentType, string> = {
  quiz: "border-sky-300 bg-sky-100 text-sky-900 dark:border-sky-800 dark:bg-sky-950 dark:text-sky-100",
  assignment:
    "border-violet-300 bg-violet-100 text-violet-900 dark:border-violet-800 dark:bg-violet-950 dark:text-violet-100",
  test: "border-orange-300 bg-orange-100 text-orange-900 dark:border-orange-800 dark:bg-orange-950 dark:text-orange-100",
  project:
    "border-emerald-300 bg-emerald-100 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-100",
  final:
    "border-rose-300 bg-rose-100 text-rose-900 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-100",
};

// Does this assessment fall in the given week? Week ranges (e.g. 7-8) cover every week in the range.
const inWeek = (a: Assessment, week: number) =>
  a.week_start !== null &&
  week >= a.week_start &&
  week <= (a.week_end ?? a.week_start);

export default function CalendarPage() {
  const [rows, setRows] = useState<Assessment[] | null>(null);

  useEffect(() => {
    getAssessments().then(setRows);
  }, []);

  if (rows === null) {
    return <main className="p-6">Loading calendar...</main>;
  }

  const subjects = Array.from(new Set(rows.map((r) => r.subject_code))).sort();
  const unscheduled = rows.filter((r) => r.week_start === null);

  // Only deadlines count toward a clash, not release dates
  const deadlineCount = (week: number) =>
    rows.filter((r) => r.event === "due" && inWeek(r, week)).length;
  const clashWeeks = WEEKS.filter((w) => deadlineCount(w) >= CLASH_THRESHOLD);

  return (
    <main className="mx-auto w-full min-w-0 max-w-[1600px] p-6">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Semester calendar</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Every quiz, assignment, test, project and final, week by week.
          </p>
        </div>
        <Link href="/review" className="text-sm underline underline-offset-4">
          Fix something on the review page
        </Link>
      </div>

      {clashWeeks.length > 0 && (
        <div
          role="alert"
          className="mb-4 rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-900 dark:border-red-900 dark:bg-red-950/30 dark:text-red-100"
        >
          {clashWeeks
            .map((w) => `${deadlineCount(w)} deadlines in Week ${w}`)
            .join(", ")}
          . Consider starting those tasks earlier.
        </div>
      )}

      <p className="mb-2 text-xs text-muted-foreground">
        A dashed outline means the row is not confirmed yet. Faded items are
        release dates.
      </p>

      <div className="overflow-x-auto rounded-md border">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              <th className="sticky left-0 z-10 min-w-28 border-b bg-background p-2 text-left font-medium">
                Subject
              </th>
              {WEEKS.map((w) => {
                const count = deadlineCount(w);
                return (
                  <th
                    key={w}
                    className="min-w-40 border-b border-l p-2 text-left align-top font-medium"
                  >
                    Week {w}
                    {count >= CLASH_THRESHOLD && (
                      <div className="mt-1 rounded bg-red-100 px-1.5 py-0.5 text-xs font-medium text-red-800 dark:bg-red-950 dark:text-red-200">
                        {count} deadlines
                      </div>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {subjects.map((subject) => (
              <tr key={subject}>
                <th
                  scope="row"
                  className="sticky left-0 z-10 border-b bg-background p-2 text-left font-medium"
                >
                  {subject}
                </th>
                {WEEKS.map((w) => {
                  const items = rows.filter(
                    (r) => r.subject_code === subject && inWeek(r, w)
                  );
                  return (
                    <td key={w} className="border-b border-l p-2 align-top">
                      <div className="flex flex-col gap-1">
                        {items.map((a) => (
                          <div
                            key={a.id}
                            className={`rounded border px-2 py-1 text-xs ${typeStyle[a.type]} ${
                              a.confirmed ? "" : "border-dashed"
                            } ${a.event === "release" ? "opacity-60" : ""}`}
                          >
                            <div className="font-medium">
                              {a.event === "release" ? "Release: " : ""}
                              {a.title}
                            </div>
                            <div className="opacity-80">
                              {a.weightage !== null ? `${a.weightage}%` : "Weightage missing"}
                              {a.week_end !== null && a.week_end !== a.week_start
                                ? `, Weeks ${a.week_start} to ${a.week_end}`
                                : ""}
                            </div>
                          </div>
                        ))}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {unscheduled.length > 0 && (
        <section className="mt-6">
          <h2 className="text-lg font-semibold">Not scheduled yet</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            No week was found for these. Add one on the{" "}
            <Link href="/review" className="underline underline-offset-4">
              review page
            </Link>{" "}
            and they will appear in the grid.
          </p>
          <ul className="mt-2 list-disc pl-5 text-sm">
            {unscheduled.map((a) => (
              <li key={a.id}>
                {a.subject_code}: {a.title}
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}