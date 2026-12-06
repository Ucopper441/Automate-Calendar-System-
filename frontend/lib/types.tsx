export type AssessmentType = "quiz" | "assignment" | "test" | "project" | "final";
export type AssessmentEvent = "release" | "due";

export interface Assessment {
  id: string;
  subject_code: string;
  title: string;
  type: AssessmentType;
  event: AssessmentEvent;
  week_start: number | null;
  week_end: number | null;
  date: string | null;
  weightage: number | null;
  confirmed: boolean;
}