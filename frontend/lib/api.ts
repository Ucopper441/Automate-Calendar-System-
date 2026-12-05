import mock from "./mock_assessments.json";
import type { Assessment } from "./types";

// Switch to false when the real backend is ready
const USE_MOCK = true;
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

let assessments = mock as unknown as Assessment[];

export async function getAssessments(): Promise<Assessment[]> {
  if (USE_MOCK) return assessments;
  const res = await fetch(`${API_URL}/assessments`);
  if (!res.ok) throw new Error("Could not load assessments");
  return res.json();
}

export async function updateAssessment(
  id: string,
  changes: Partial<Assessment>
): Promise<Assessment> {
  if (USE_MOCK) {
    assessments = assessments.map((a) => (a.id === id ? { ...a, ...changes } : a));
    return assessments.find((a) => a.id === id)!;
  }
  const res = await fetch(`${API_URL}/assessments/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(changes),
  });
  if (!res.ok) throw new Error("Could not update assessment");
  return res.json();
}