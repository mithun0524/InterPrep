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
  techstack: string[];
  topics: Topic[];
  vapiCallId?: string;
  callStartedAt?: string;
  retakeOf?: string;
  durationSec?: number;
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
  createdAt: string;
  totalScore: number;
  categoryScores: Array<{ name: string; score: number; comment: string }>;
  verdict: string;
  topics: TopicFeedback[];
  recordingUrl: string | null;
}

interface CreateFeedbackParams {
  interviewId: string;
  transcript: { role: string; content: string }[];
}

interface User {
  name: string;
  email: string;
  id: string;
}

interface InterviewCardProps {
  interview: Interview;
  feedback?: Feedback;
}

interface AgentProps {
  userName: string;
  interviewId: string;
  questions: string[];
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
}

interface SignUpParams {
  name: string;
  idToken: string;
}

type FormType = "sign-in" | "sign-up";

interface InterviewSetup {
  role: string;
  level: string;
  type: string;
  techstack: string;
  amount: number;
}

interface TechIconProps {
  techStack: string[];
}
