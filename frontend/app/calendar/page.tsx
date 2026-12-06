"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowDownRight, ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import PlannerHeader from "@/components/planner-header";
import { getAssessments } from "@/lib/api";
import type { Assessment } from "@/lib/types";
import shell from "../home.module.css";
import styles from "./calendar.module.css";

const WEEKS_PER_PAGE = 4;

function inWeek(item: Assessment, week: number) {
  return item.week_start !== null && week >= item.week_start && week <= (item.week_end ?? item.week_start);
}

function Entry({ item }: { item: Assessment }) {
  return <article className={styles.entry} data-event={item.event} data-confirmed={item.confirmed}>
    <small>{item.event} · {item.type}</small>
    <h3>{item.title}</h3>
    <p>{item.weightage === null ? "Weight pending" : `${item.weightage}%`}
      {item.week_end !== null && item.week_end !== item.week_start && ` · Weeks ${item.week_start}–${item.week_end}`}
    </p>
    {item.date && <time dateTime={item.date}>{item.date}</time>}
    <span className="sr-only">{item.confirmed ? "Confirmed" : "Awaiting review"}</span>
  </article>;
}

export default function CalendarPage() {
  const [rows, setRows] = useState<Assessment[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [page, setPage] = useState(0);

  useEffect(() => {
    let active = true;
    getAssessments().then(items => { if (active) setRows(items); })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [attempt]);

  const items = rows ?? [];
  const subjects = [...new Set(items.map(item => item.subject_code))].sort();
  const weeks = Array.from({ length: Math.max(14, ...items.map(item => item.week_end ?? item.week_start ?? 0)) }, (_, i) => i + 1);
  const visible = weeks.slice(page * WEEKS_PER_PAGE, (page + 1) * WEEKS_PER_PAGE);
  const counts = weeks.map(w => items.filter(item => item.event === "due" && inWeek(item, w)).length);
  const busy = weeks.filter(w => counts[w - 1] >= 3);
  const unscheduled = items.filter(item => item.week_start === null);

  return <main className={shell.page}>
    <PlannerHeader current="Calendar" />
    <div className={shell.content}>
      <section className={styles.heading}>
        <div><small>MMU / Academic planner</small><h1>Semester <em>calendar.</em></h1></div>
        <Link href="/review">Review assessments <ArrowUpRight size={16} aria-hidden="true" focusable="false" /></Link>
      </section>
      {!rows ? <p role="status">{failed ? <>Calendar couldn’t load. <button onClick={() => {setFailed(false); setAttempt(attempt + 1);}}>Try again</button></> : "Loading calendar…"}</p> :
        <>
          {busy.length > 0 && <aside className={styles.pressure}>
            <strong>Heavy weeks</strong>
            {busy.map(w => <button key={w} onClick={() => setPage(Math.floor((w - 1) / WEEKS_PER_PAGE))}>Week {w} · {counts[w - 1]} deadlines <ArrowDownRight size={16} aria-hidden="true" focusable="false" /></button>)}
          </aside>}
          <section className={styles.schedule} aria-label="Calendar by subject">
            <div className={styles.toolbar}><h2 aria-live="polite">Weeks {visible[0]}–{visible[visible.length - 1]}</h2>
              <div><button aria-label="Previous weeks" disabled={page === 0} onClick={() => setPage(page - 1)}><ArrowLeft size={16} aria-hidden="true" focusable="false" /></button>
              <button aria-label="Next weeks" disabled={(page + 1) * WEEKS_PER_PAGE >= weeks.length} onClick={() => setPage(page + 1)}><ArrowRight size={16} aria-hidden="true" focusable="false" /></button></div>
            </div>
            <div key={page} className={styles.scroll} role="region" aria-label="Weekly assessment grid" tabIndex={0}>
              <table><thead><tr><th scope="col">Subject</th>{visible.map(w => <th key={w} scope="col" data-busy={counts[w - 1] >= 3}><small>Week</small> {String(w).padStart(2, "0")}</th>)}</tr></thead>
                <tbody>{subjects.map(subject => <tr key={subject}><th scope="row">{subject}</th>
                  {visible.map(w => <td key={w}>{items.filter(item => item.subject_code === subject && inWeek(item, w)).map(item => <Entry key={item.id} item={item} />)}</td>)}
                </tr>)}</tbody>
              </table>
            </div>
            <p className={styles.note}>{items.length ? "Dashed borders mark entries awaiting review." : "No assessments scheduled."}</p>
          </section>
          {unscheduled.length > 0 && <section className={styles.unscheduled}><h2>Week pending</h2><p>Assign a week in <Link href="/review">assessment review</Link>.</p>
            <ul>{unscheduled.map(item => <li key={item.id}>{item.subject_code} · {item.title}</li>)}</ul>
          </section>}
        </>}
    </div>
  </main>;
}
