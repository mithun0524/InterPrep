type SourceKind = "job" | "role" | "resume" | "practice";

interface Topic {
  title: string;
  area: import("@/constants").TopicArea;
  question: string;
}

interface Interview {
  id: string;
  userId: string;
  createdAt: string;
  title: string;
  level: string;
  source: { kind: SourceKind };
  topics: Topic[];
  vapiCallId?: string;
  callStartedAt?: string;
  retakeOf?: string;
  durationSec?: number;
  // Set when the call ended with no answers; the interview then has no feedback doc.
  outcome?: "nothing-answered";
}

interface FollowUp {
  question: string;
  handledWell: boolean;
  note: string;
}

interface TopicFeedback {
  index: number;
  reached: boolean;
  score: number | null;
  summary: string;
  answerQuote: string;
  weakPhrase: string | null;
  missing: string;
  followUps: FollowUp[];
  stronger: string;
  startSec: number | null;
  endSec: number | null;
}

interface Feedback {
  id: string;
  interviewId: string;
  userId: string;
  totalScore: number;
  categoryScores: Array<{ name: string; score: number }>;
  verdict: string;
  topics: TopicFeedback[];
  recordingUrl: string | null;
}

interface User {
  name: string;
  email: string;
  id: string;
}

interface RouteParams {
  params: Promise<Record<string, string>>;
  searchParams: Promise<Record<string, string>>;
}

interface GetFeedbackByInterviewIdParams {
  interviewId: string;
  userId: string;
}

interface SignInParams {
  idToken: string;
  // Only sign-up sends a name; Google and existing accounts use the token's.
  name?: string;
}

type FormType = "sign-in" | "sign-up";

