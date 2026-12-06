import type { Assessment } from "./types";

const API_URL = "/planner-api";

export async function uploadTeachingPlans(files: File[]): Promise<Assessment[]> {
  const body = new FormData();
  for (const file of files) body.append("files", file);
  const res = await fetch(`${API_URL}/upload`, { method: "POST", body });
  if (!res.ok) {
    const error = await res.json().catch(() => null);
    throw new Error(typeof error?.detail === "string" ? error.detail : "Teaching-plan upload failed. Check that the planner backend is running.");
  }
  return res.json();
}

export async function getAssessments(): Promise<Assessment[]> {
  const res = await fetch(`${API_URL}/assessments`, { cache: "no-store" });
  if (!res.ok) throw new Error("Could not load assessments");
  return res.json();
}

export async function updateAssessment(id: string, changes: Partial<Assessment>): Promise<Assessment> {
  const res = await fetch(`${API_URL}/assessments/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(changes),
  });
  if (!res.ok) throw new Error("Could not update assessment");
  return res.json();
}
