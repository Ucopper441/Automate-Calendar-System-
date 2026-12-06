"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { uploadTeachingPlans } from "@/lib/api";
import styles from "@/app/home.module.css";

export default function TeachingPlanUpload() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const files = Array.from((event.currentTarget.elements.namedItem("plans") as HTMLInputElement).files ?? []);
    if (!files.length || files.some(file => !/\.pdf$/i.test(file.name))) {
      setMessage("Choose teaching plans in PDF format.");
      return;
    }
    setMessage("");
    setBusy(true);
    try {
      const imported = await uploadTeachingPlans(files);
      if (imported.length) {
        router.push("/review#" + imported[0].id);
      } else {
        setMessage("No assessments were found in the selected plans.");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Upload failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return <section id="teaching-plans" className={styles.upload}>
    <div><h2>Upload teaching plans</h2><p>Choose one or more PDF files to extract their assessments.</p></div>
    <form onSubmit={submit}>
      <input name="plans" aria-label="Teaching plan PDFs" type="file" accept=".pdf,application/pdf" multiple required disabled={busy} onChange={() => setMessage("")} />
      <button disabled={busy}>{busy ? "Extracting…" : "Upload and review"}</button>
    </form>
    <p role="status">{message}</p>
  </section>;
}
