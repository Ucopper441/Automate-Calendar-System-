"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, Circle } from "lucide-react";
import PlannerHeader from "@/components/planner-header";
import { getAssessments, updateAssessment } from "@/lib/api";
import type { Assessment, AssessmentType, AssessmentEvent } from "@/lib/types";
import shell from "../home.module.css";
import styles from "./review.module.css";

const types: AssessmentType[] = ["quiz", "assignment", "test", "project", "final"];
const events: AssessmentEvent[] = ["release", "due"];
const numberOrNull = (value: string) => value === "" ? null : Number(value);

export default function ReviewPage() {
  const [rows, setRows] = useState<Assessment[] | null>(null);
  const [selected, setSelected] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    getAssessments().then(items => {
      if (active) {
        setRows(items);
        setSelected((items.find(item => item.id === window.location.hash.slice(1)) ?? items.find(item => !item.confirmed) ?? items[0])?.id ?? "");
      }
    }).catch(() => { if (active) setError("Assessments couldn’t load."); });
    return () => { active = false; };
  }, [attempt]);

  const items = rows ?? [];
  const row = items.find(item => item.id === selected);
  const subjects = [...new Set(items.map(item => item.subject_code))];
  const pending = items.filter(item => !item.confirmed);
  const confirmed = items.length - pending.length;

  function edit(changes: Partial<Assessment>) {
    setRows(previous => previous?.map(item => item.id === selected
      ? { ...item, ...changes, confirmed: false } : item) ?? null);
  }

  async function confirm(entries: Assessment[]) {
    setSaving(true);
    setError("");
    try {
      for (const entry of entries) {
        const saved = await updateAssessment(entry.id, { ...entry, confirmed: true });
        setRows(previous => previous?.map(item => item.id === saved.id ? saved : item) ?? null);
      }
    } catch {
      setError("Couldn’t finish saving. Your edits are still here. Try confirming again.");
    } finally {
      setSaving(false);
    }
  }

  return <main className={shell.page}>
    <PlannerHeader current="Review" />
    <div className={shell.content}>
      <section className={styles.hero}>
        <div><h1>Assessment <em>review.</em></h1><p>Check the details from your teaching plans, then confirm each entry.</p><Link className={styles.uploadLink} href="/#teaching-plans">Upload teaching plans <ArrowUpRight size={16} aria-hidden="true" focusable="false" /></Link></div>
        {rows && <div className={styles.progress}>
          <span aria-live="polite"><b>{confirmed}</b> / {items.length} confirmed</span>
          <progress aria-label="Confirmation progress" value={confirmed} max={items.length || 1} />
          <button disabled={saving || !pending.length} onClick={() => confirm(pending)}>Confirm all</button>
        </div>}
      </section>
      {error && <p role="alert" className={styles.notice}>{error} {!rows && <button onClick={() => {setError(""); setAttempt(attempt + 1);}}>Retry</button>}</p>}
      {!rows && !error && <p role="status">Loading assessments…</p>}
      {rows && !items.length && <p>No assessments to review.</p>}
      {row && <div className={styles.desk}>
        <section aria-label="Assessment index" className={styles.index}>
          <h2>Assessment index</h2>
          <div className={styles.entries}>{subjects.map(subject => <div key={subject}>
            <h3>{subject}</h3>
            {items.filter(item => item.subject_code === subject).map(item => <button key={item.id}
              aria-pressed={item.id === selected} onClick={() => setSelected(item.id)}>
              <span>{item.title || "Untitled assessment"}<small>{item.event}</small></span>
              <span><span className="sr-only">{item.confirmed ? "Confirmed" : "Pending"}</span>{item.confirmed ? <Check size={16} aria-hidden="true" focusable="false" /> : <Circle size={16} aria-hidden="true" focusable="false" />}</span>
            </button>)}
          </div>)}</div>
        </section>
        <section aria-label="Assessment details" className={styles.sheet}>
          <div className={styles.sheetHead}><small>{row.subject_code} / {row.event}</small><span>{row.confirmed ? <><Check size={16} aria-hidden="true" focusable="false" /> Confirmed</> : "Awaiting review"}</span></div>
          <h2>{row.title || "Untitled assessment"}</h2>
          <fieldset disabled={saving} className={styles.fields}>
            <label className={styles.wide}>Title<input value={row.title} onChange={e => edit({ title: e.target.value })} /></label>
            <label>Type<select value={row.type} onChange={e => edit({ type: e.target.value as AssessmentType })}>{types.map(type => <option key={type}>{type}</option>)}</select></label>
            <label>Event<select value={row.event} onChange={e => edit({ event: e.target.value as AssessmentEvent })}>{events.map(event => <option key={event}>{event}</option>)}</select></label>
            <label>Start week<input type="number" min="1" placeholder="Missing week" data-missing={row.week_start === null} value={row.week_start ?? ""} onChange={e => edit({ week_start: numberOrNull(e.target.value) })} /></label>
            <label>End week<input type="number" min={row.week_start ?? 1} placeholder="Optional" value={row.week_end ?? ""} onChange={e => edit({ week_end: numberOrNull(e.target.value) })} /></label>
            <label>Date {row.date === null && <small>Missing</small>}<input type="date" data-missing={row.date === null} value={row.date ?? ""} onChange={e => edit({ date: e.target.value || null })} /></label>
            <label>Weightage (%)<input type="number" min="0" max="100" step="any" placeholder="Missing weight" data-missing={row.weightage === null} value={row.weightage ?? ""} onChange={e => edit({ weightage: numberOrNull(e.target.value) })} /></label>
          </fieldset>
          <div className={styles.actions}><button disabled={saving || row.confirmed} onClick={() => confirm([row])}>{saving ? "Saving…" : row.confirmed ? "Confirmed" : "Confirm assessment"}</button></div>
        </section>
      </div>}
    </div>
  </main>;
}
