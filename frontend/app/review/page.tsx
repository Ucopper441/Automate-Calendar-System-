"use client";

import { useEffect, useState } from "react";
import { getAssessments, updateAssessment } from "@/lib/api";
import type { Assessment, AssessmentEvent, AssessmentType } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const TYPES: AssessmentType[] = ["quiz", "assignment", "test", "project", "final"];
const EVENTS: AssessmentEvent[] = ["release", "due"];

const selectClass =
  "h-9 rounded-md border border-input bg-transparent px-2 text-sm capitalize";

// An empty input becomes null, otherwise a number
const toNumberOrNull = (value: string) => (value === "" ? null : Number(value));

// Rows the AI could not fully fill in get highlighted
const needsAttention = (a: Assessment) =>
  a.week_start === null || a.date === null || a.weightage === null;

export default function ReviewPage() {
  const [rows, setRows] = useState<Assessment[] | null>(null);

  useEffect(() => {
    getAssessments().then(setRows);
  }, []);

  // Change a field on screen. Any edit un-confirms the row.
  function edit(id: string, changes: Partial<Assessment>) {
    setRows(
      (prev) =>
        prev &&
        prev.map((r) => (r.id === id ? { ...r, ...changes, confirmed: false } : r))
    );
  }

  // Save the row through lib/api.ts and mark it confirmed
  async function confirm(row: Assessment) {
    const saved = await updateAssessment(row.id, { ...row, confirmed: true });
    setRows((prev) => prev && prev.map((r) => (r.id === saved.id ? saved : r)));
  }

  async function confirmAll() {
    if (!rows) return;
    for (const row of rows.filter((r) => !r.confirmed)) {
      await confirm(row);
    }
  }

  if (rows === null) {
    return <main className="p-6">Loading assessments...</main>;
  }

  const confirmedCount = rows.filter((r) => r.confirmed).length;

  return (
    <main className="mx-auto w-full min-w-0 max-w-7xl p-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Review your assessments</h1>
          <p className="mt-1 max-w-prose text-sm text-muted-foreground">
            Check what was found in your teaching plans and fix any mistakes.
            Highlighted rows are missing a week, date or weightage.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground">
            {confirmedCount} of {rows.length} confirmed
          </span>
          <Button onClick={confirmAll} disabled={confirmedCount === rows.length}>
            Confirm all
          </Button>
        </div>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Subject</TableHead>
            <TableHead>Title</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Event</TableHead>
            <TableHead>Week from</TableHead>
            <TableHead>Week to</TableHead>
            <TableHead>Date</TableHead>
            <TableHead>Weightage (%)</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow
              key={row.id}
              className={needsAttention(row) ? "bg-amber-50 dark:bg-amber-950/20" : ""}
            >
              <TableCell className="font-medium">{row.subject_code}</TableCell>

              <TableCell>
                <Input
                  value={row.title}
                  onChange={(e) => edit(row.id, { title: e.target.value })}
                  className="min-w-40"
                />
              </TableCell>

              <TableCell>
                <select
                  value={row.type}
                  onChange={(e) =>
                    edit(row.id, { type: e.target.value as AssessmentType })
                  }
                  className={selectClass}
                >
                  {TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </TableCell>

              <TableCell>
                <select
                  value={row.event}
                  onChange={(e) =>
                    edit(row.id, { event: e.target.value as AssessmentEvent })
                  }
                  className={selectClass}
                >
                  {EVENTS.map((ev) => (
                    <option key={ev} value={ev}>
                      {ev}
                    </option>
                  ))}
                </select>
              </TableCell>

              <TableCell>
                <Input
                  type="number"
                  min={1}
                  max={14}
                  value={row.week_start ?? ""}
                  onChange={(e) =>
                    edit(row.id, { week_start: toNumberOrNull(e.target.value) })
                  }
                  className="w-20"
                />
              </TableCell>

              <TableCell>
                <Input
                  type="number"
                  min={1}
                  max={14}
                  value={row.week_end ?? ""}
                  onChange={(e) =>
                    edit(row.id, { week_end: toNumberOrNull(e.target.value) })
                  }
                  className="w-20"
                />
              </TableCell>

              <TableCell>
                <Input
                  type="date"
                  value={row.date ?? ""}
                  onChange={(e) =>
                    edit(row.id, { date: e.target.value === "" ? null : e.target.value })
                  }
                  className="w-40"
                />
              </TableCell>

              <TableCell>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={row.weightage ?? ""}
                  onChange={(e) =>
                    edit(row.id, { weightage: toNumberOrNull(e.target.value) })
                  }
                  className="w-24"
                />
              </TableCell>

              <TableCell>
                {row.confirmed ? (
                  <Badge>Confirmed</Badge>
                ) : (
                  <Button size="sm" variant="outline" onClick={() => confirm(row)}>
                    Confirm
                  </Button>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </main>
  );
}