export const TOPIC_AREAS = [
  "Performance",
  "System design",
  "Design systems",
  "Debugging",
  "Behavioural",
  "Mentoring",
  "Data modelling",
  "Security",
  "Testing",
  "Communication",
] as const;
export type TopicArea = (typeof TOPIC_AREAS)[number];

export {
  FREE_MONTHLY_INTERVIEWS,
  INTERVIEW_MAX_SECONDS,
  PRACTICE_MAX_SECONDS,
  TOPICS_PER_INTERVIEW,
  TOPICS_PER_PRACTICE,
} from "./limits";

export const SOURCE_LABEL: Record<SourceKind, string> = {
  job: "Job posting",
  role: "Role and level",
  resume: "Resume",
  practice: "Practice",
};

// Gemini model for question generation and feedback. Stable ID, no "-001" suffix.
export const GEMINI_MODEL = "gemini-2.5-flash";

