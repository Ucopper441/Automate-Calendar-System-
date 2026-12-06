"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import TeachingPlanUpload from "@/components/teaching-plan-upload";
import PlannerHeader from "@/components/planner-header";
import { useEffect, useState } from "react";
import { getAssessments } from "@/lib/api";
import type { Assessment } from "@/lib/types";
import styles from "./home.module.css";

export default function Home() {
  const [rows, setRows] = useState<Assessment[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [subject, setSubject] = useState("");
  const [week, setWeek] = useState(0);

  useEffect(() => {
    let active = true;
    getAssessments().then(items => {
      if (active) setRows(items);
    }).catch(() => {
      if (active) setFailed(true);
    });
    return () => { active = false; };
  }, [attempt]);

  const items = rows ?? [];
  const subjects = [...new Set(items.map(item => item.subject_code))].sort();
  const filtered = items.filter(item => !subject || item.subject_code === subject);
  const deadlines = filtered.filter(item => item.event === "due");
  const weeks = Array.from({ length: Math.max(14, ...items.map(item => item.week_end ?? item.week_start ?? 0)) }, (_, i) => i + 1);
  const inWeek = (item: Assessment, w: number) => item.week_start !== null && item.week_start <= w && (item.week_end ?? item.week_start) >= w;
  const counts = weeks.map(w => deadlines.filter(item => inWeek(item, w)).length);
  const peak = Math.max(1, ...counts);
  const agenda = filtered.filter(item => !week || inWeek(item, week)).sort((a,b) => (a.week_start ?? Infinity) - (b.week_start ?? Infinity));
  const pending = items.filter(item => !item.confirmed).length;

  return <main className={styles.page}>
    <PlannerHeader current="Overview" />
    <div className={styles.content}>
      <section className={styles.cover}>
        <div className={styles.coverText}>
          <small>MMU / Academic planner</small>
          <h1>Semester <em>almanac.</em></h1>
          <p>Your assignments, releases and deadlines, week by week.</p>
          <Link className={styles.coverLink} href="/calendar">Open calendar <ArrowUpRight size={16} aria-hidden="true" focusable="false" /></Link>
        </div>
        <div className={styles.print} aria-hidden="true"><i/><b/><span/></div>
      </section>
      <TeachingPlanUpload />
      {rows === null ? <p role="status" className={styles.status}>{failed ? <>Assessments couldn’t load. <button onClick={() => { setFailed(false); setAttempt(attempt + 1); }}>Try again</button></> : "Loading your semester…"}</p> :
      <>
        <section className={styles.workload} aria-label="Weekly deadline counts">
          <div className={styles.chartHeading}><h2>Semester workload</h2><label>Subject <select value={subject} onChange={e => setSubject(e.target.value)}><option value="">All subjects</option>{subjects.map(s => <option key={s}>{s}</option>)}</select></label></div>
          <p>Select a week to see its assessments.</p>
          <div className={styles.chart}>{weeks.map((w,i) => <button key={w} aria-label={`Week ${w}, ${counts[i]} deadlines`} aria-pressed={week === w} onClick={() => setWeek(week === w ? 0 : w)}>
            <span className={styles.plot}><i style={{height: `${Math.max(3, counts[i] / peak * 90)}%`}}/></span><span>{String(w).padStart(2,"0")}</span>
          </button>)}</div>
          <div className={styles.legend}><span>Teaching week</span><span>Deadlines</span></div>
        </section>
        <div className={styles.lower}><section>
          <div className={styles.agendaHead}><h2>{week ? `Week ${week}` : "Assessment index"}</h2>{week > 0 && <button onClick={() => setWeek(0)}>Show all weeks</button>}</div>
          {!agenda.length && <p className={styles.status}>No assessments in this view.</p>}
          <ul className={styles.list}>{agenda.map(item => <li key={item.id}><span className={styles.week}>{item.week_start ? `W${String(item.week_start).padStart(2,"0")}${item.week_end && item.week_end !== item.week_start ? `–${item.week_end}` : ""}` : "TBD"}</span><div><strong>{item.title}</strong><small>{item.subject_code}</small></div><span className={styles.event}>{item.event}{item.date ? ` · ${item.date}` : ""}</span></li>)}</ul>
        </section><aside className={styles.review}><small>Assessment review</small><strong>{String(pending).padStart(2,"0")}</strong><p>{pending === 1 ? "entry needs confirmation." : "entries need confirmation."}</p><Link href="/review">Review assessments <ArrowUpRight size={16} aria-hidden="true" focusable="false" /></Link></aside></div>
      </>}
    </div>
  </main>;
}
