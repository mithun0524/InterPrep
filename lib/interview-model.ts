import type { TopicArea } from "@/constants";
import type { CATEGORY_NAMES } from "@/lib/schemas";

type Raw = Record<string, unknown> & { id: string };

const str = (v: unknown, d = "") => (typeof v === "string" ? v : d);
const arr = <T>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);

// Old docs have `questions[]` and no `topics`; new docs pass through with only the id forced.
export function adaptLegacyInterview(raw: Raw): Interview {
  if (Array.isArray(raw.topics)) return { ...(raw as unknown as Interview), id: raw.id };

  const base: Interview = {
    id: raw.id,
    userId: str(raw.userId),
    createdAt: str(raw.createdAt),
    title: str(raw.role) || "Interview",
    level: str(raw.level),
    source: { kind: "role" },
    techstack: arr<string>(raw.techstack),
    topics: arr<string>(raw.questions).map((question, i) => ({
      title: `Topic ${i + 1}`,
      area: "Communication" as TopicArea,
      question,
    })),
  };
  return base;
}

// Pre-Candor reports used these category names; map them so Progress shows one row per category.
const LEGACY_CATEGORY: Record<string, (typeof CATEGORY_NAMES)[number]> = {
  "Communication Skills": "Communication",
  "Technical Knowledge": "Technical knowledge",
  "Problem Solving": "Problem solving",
  "Cultural Fit": "Cultural fit",
  "Confidence and Clarity": "Confidence & clarity",
};

export function adaptLegacyFeedback(raw: Raw): Feedback {
  return {
    id: raw.id,
    interviewId: str(raw.interviewId),
    userId: str(raw.userId),
    createdAt: str(raw.createdAt),
    totalScore: typeof raw.totalScore === "number" ? raw.totalScore : 0,
    categoryScores: arr<Feedback["categoryScores"][number]>(raw.categoryScores).map((c) => ({
      ...c,
      name: LEGACY_CATEGORY[c.name] ?? c.name,
    })),
    verdict: str(raw.verdict) || str(raw.finalAssessment),
    topics: arr(raw.topics),
    recordingUrl: typeof raw.recordingUrl === "string" ? raw.recordingUrl : null,
  };
}
