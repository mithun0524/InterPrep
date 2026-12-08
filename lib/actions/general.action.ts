"use server";

import { generateObject } from "ai";
import { google } from "@ai-sdk/google";

import { db } from "@/firebase/admin";
import {
  FREE_MONTHLY_INTERVIEWS,
  GEMINI_MODEL,
  TOPICS_PER_INTERVIEW,
  TOPICS_PER_PRACTICE,
} from "@/constants";
import { getCurrentUser } from "@/lib/actions/auth.action";
import {
  getFeedbackByInterviewId,
  getInterviewById,
  getLatestInterview,
} from "@/lib/interviews";
import { formatTranscript, normalizeFeedback } from "@/lib/feedback";
import { fetchCall, isOurAssistant } from "@/lib/vapi/call";
import {
  acceptCall,
  CATEGORY_NAMES,
  createInterviewInput,
  generatedFeedback,
  generatedPlan,
  type CreateInterviewInput,
} from "@/lib/schemas";
import { cacheGet, cachePut, type Cached } from "@/lib/result-cache";
import { getUsage, nextResetUtc, startedThisMonthQuery } from "@/lib/usage";
import { dayMonthUtc } from "@/lib/utils";

type CreateResult = { success: true; id: string } | { success: false; message: string };

const NOT_SIGNED_IN = { success: false, message: "Not signed in." } as const;
const NOT_FOUND = { success: false, message: "Interview not found." } as const;

function limitMessage(resetsOn: string) {
  return `You've used your ${FREE_MONTHLY_INTERVIEWS} interviews this month. More on ${dayMonthUtc(resetsOn)}.`;
}

async function limitReached(userId: string): Promise<string | null> {
  const usage = await getUsage(userId);
  return usage.left === 0 ? limitMessage(usage.resetsOn) : null;
}

const VOICE_RULE =
  'The questions are read aloud by a voice assistant, so do not use "/" or "*" or any other special characters that might break the voice assistant.';

async function writePlan(input: CreateInterviewInput, userId: string) {
  const n = input.kind === "practice" ? TOPICS_PER_PRACTICE : TOPICS_PER_INTERVIEW;
  const shape = `Return a short title for the role (e.g. "Senior Frontend"), the seniority level, up to 8 technologies, and exactly ${n} topics. Each topic has a short title, an area from the allowed list, and one interview question. ${VOICE_RULE}`;

  let task: string;
  if (input.kind === "practice") {
    const latest = await getLatestInterview(userId);
    const role = latest ? `for a ${latest.title} role ` : "";
    task = `Prepare a short practice interview ${role}at ${latest?.level || "Mid"} level. All ${n} topics must be in the area "${input.area}".`;
  } else if (input.kind === "job") {
    task = `Prepare a job interview for this job posting:\n${input.text}`;
  } else if (input.kind === "role") {
    task = `Prepare a job interview for this role: ${input.text}`;
  } else {
    task = input.pdfBase64
      ? "Prepare a job interview for the candidate whose resume is attached. Ask about their own experience."
      : `Prepare a job interview for the candidate with this resume. Ask about their own experience.\n${input.text}`;
  }

  const base = {
    model: google(GEMINI_MODEL),
    schema: generatedPlan(n),
    system: "You write voice interview plans for software engineers.",
  };
  const prompt = `${task}\n\n${shape}`;
  const { object } =
    input.kind === "resume" && input.pdfBase64
      ? await generateObject({
          ...base,
          messages: [
            {
              role: "user",
              content: [
                { type: "text", text: prompt },
                { type: "file", data: input.pdfBase64, mimeType: "application/pdf" },
              ],
            },
          ],
        })
      : await generateObject({ ...base, prompt });

  return {
    ...object,
    topics: object.topics.map((t) => ({
      title: t.title,
      // Progress groups practice by area, so pin it rather than trust the model.
      area: input.kind === "practice" ? input.area : t.area,
      question: t.question.replace(/[/*]/g, ""),
    })),
  };
}

export async function createInterview(input: CreateInterviewInput): Promise<CreateResult> {
  const user = await getCurrentUser();
  if (!user) return NOT_SIGNED_IN;

  const limited = await limitReached(user.id);
  if (limited) return { success: false, message: limited };

  // Fallback covers anything without its own message (wrong kind, wrong type).
  const parsed = createInterviewInput.safeParse(input, {
    errorMap: () => ({ message: "Check what you pasted and try again." }),
  });
  if (!parsed.success) return { success: false, message: parsed.error.issues[0].message };

  let plan;
  try {
    plan = await writePlan(parsed.data, user.id);
  } catch (error) {
    console.error("Error writing interview plan:", error);
    return { success: false, message: "Couldn't build the interview. Try again." };
  }

  // Section 7.4 fields only: the source text and PDF are never stored.
  const ref = await db.collection("interviews").add({
    userId: user.id,
    createdAt: new Date().toISOString(),
    title: plan.title,
    level: plan.level,
    source: { kind: parsed.data.kind },
    topics: plan.topics,
  });
  return { success: true, id: ref.id };
}

export async function retakeInterview(interviewId: string): Promise<CreateResult> {
  const user = await getCurrentUser();
  if (!user) return NOT_SIGNED_IN;

  const orig = await getInterviewById(interviewId, user.id);
  if (!orig) return NOT_FOUND;

  const limited = await limitReached(user.id);
  if (limited) return { success: false, message: limited };

  const ref = await db.collection("interviews").add({
    userId: user.id,
    createdAt: new Date().toISOString(),
    title: orig.title,
    level: orig.level,
    source: orig.source,
    topics: orig.topics,
    retakeOf: orig.retakeOf ?? orig.id,
  });
  return { success: true, id: ref.id };
}

export async function attachCall(
  interviewId: string,
  callId: string
): Promise<{ success: boolean; message?: string }> {
  const user = await getCurrentUser();
  if (!user) return NOT_SIGNED_IN;
  if (typeof interviewId !== "string" || !interviewId) return NOT_FOUND;
  if (typeof callId !== "string" || !callId || callId.length > 100)
    return { success: false, message: "Invalid call." };

  // ponytail: a holder of the public Vapi key can still start calls outside the app; hard cap needs server-created calls.
  const now = new Date();
  const ref = db.collection("interviews").doc(interviewId);
  const countQuery = await startedThisMonthQuery(user.id, now);

  try {
    return await db.runTransaction(async (tx) => {
      const data = (await tx.get(ref)).data();
      if (!data || data.userId !== user.id) return NOT_FOUND;
      // Idempotent retry: nothing to count or write.
      if (data.vapiCallId === callId) return { success: true };

      // Counted inside the transaction so two simultaneous attaches can't both pass the limit.
      const used = (await tx.get(countQuery)).data().count;
      const verdict = acceptCall({ vapiCallId: data.vapiCallId }, callId, used);
      if (!verdict.ok)
        return {
          success: false,
          message:
            verdict.reason === "limit"
              ? limitMessage(nextResetUtc(now).toISOString())
              : "This interview has already been started.",
        };

      tx.update(ref, { vapiCallId: callId, callStartedAt: now.toISOString() });
      return { success: true };
    });
  } catch (error) {
    console.error("Error attaching call:", error);
    return { success: false, message: "Couldn't start the interview. Try again." };
  }
}

type FeedbackResult = { success: true } | { success: false; retry: boolean; message: string };

// Short-lived non-success results (a Gemini run that failed, a call from another assistant), keyed by
// interview id, so report visits and refreshes don't re-run Vapi + Gemini each time.
// ponytail: per server instance and lost on restart; fine for these, because "nothing answered",
// the one permanent outcome, is stored on the interview instead.
const feedbackFailures = new Map<string, Cached<FeedbackResult>>();
const RETRY_TTL_MS = 30_000;
const REFUSED_TTL_MS = 60 * 60_000;
const NOTHING_ANSWERED: FeedbackResult = {
  success: false,
  retry: false,
  message: "Nothing was answered, so there is nothing to score.",
};

export async function createFeedback(p: { interviewId: string }): Promise<FeedbackResult> {
  // Server actions are public endpoints: identity comes from the session only.
  const user = await getCurrentUser();
  if (!user) return { success: false, retry: false, message: "Not signed in." };

  const interview =
    typeof p?.interviewId === "string" && p.interviewId
      ? await getInterviewById(p.interviewId, user.id)
      : null;
  if (!interview) return { success: false, retry: false, message: "Interview not found." };
  if (!interview.vapiCallId)
    return { success: false, retry: false, message: "This interview has no call to score." };
  if (interview.outcome === "nothing-answered") return NOTHING_ANSWERED;

  // Already scored: nothing to fetch or regenerate. Ownership is checked above (getInterviewById
  // with the session user) before this and before any cached result.
  if (await getFeedbackByInterviewId({ interviewId: interview.id, userId: user.id }))
    return { success: true };

  const cached = cacheGet(feedbackFailures, interview.id, Date.now());
  if (cached) return cached;
  const remember = (res: FeedbackResult, ttlMs: number) => {
    cachePut(feedbackFailures, interview.id, res, ttlMs, Date.now());
    return res;
  };

  // "Not ready" is not cached: it costs one Vapi read, and the room polls it every few seconds
  // right after the call ends.
  const processing = {
    success: false,
    retry: true,
    message: "Your call is still processing. Try again in a moment.",
  } as const;

  let call;
  try {
    call = await fetchCall(interview.vapiCallId);
  } catch (error) {
    console.error("Error fetching call:", error);
    return processing;
  }
  if (!call.ready) return processing;
  if (!isOurAssistant(call.assistantId, interview.source.kind))
    return remember(
      { success: false, retry: false, message: "This call was not made in Candor, so it can't be scored." },
      REFUSED_TTL_MS
    );

  const topicList = interview.topics
    .map((t, i) => `${i}. ${t.title}: ${t.question}`)
    .join("\n");

  let object;
  try {
    ({ object } = await generateObject({
      model: google(GEMINI_MODEL, { structuredOutputs: false }),
      schema: generatedFeedback(interview.topics.length),
      system: "You are a professional interviewer analyzing a mock interview.",
      prompt: `Evaluate the candidate ("You") in this mock interview. Do not flatter: if there are mistakes or gaps, say so plainly.

Interview topics (index, title, opening question):
${topicList}

Transcript. Each line starts with its time as [mm:ss]:
${formatTranscript(call.lines)}

Rules:
- Return exactly one entry per topic. "index" is the 0-based index from the topic list above.
- If the candidate gave no answer to a topic, set reached to false and score to null.
- "answerQuote" is the candidate's own words, copied exactly. "weakPhrase" is an exact substring of answerQuote worth highlighting, or null.
- "startSec" and "endSec" are the seconds where the topic starts and ends, taken from the bracketed timestamps (convert [mm:ss] to seconds).
- "verdict" is one honest sentence.
- Score 0 to 100 in exactly these five categories: ${CATEGORY_NAMES.join(", ")}.`,
    }));
  } catch (error) {
    console.error("Error generating feedback:", error);
    return remember(
      { success: false, retry: true, message: "Couldn't write your feedback. Try again in a moment." },
      RETRY_TTL_MS
    );
  }

  const result = normalizeFeedback(object, interview.topics.length);
  if (result.kind === "nothing-answered") {
    // Stored, so Home and later visits know without another Vapi read or Gemini run.
    try {
      await db.collection("interviews").doc(interview.id).update({ outcome: "nothing-answered", durationSec: call.durationSec });
    } catch (error) {
      console.error("Error saving outcome:", error);
    }
    return NOTHING_ANSWERED;
  }

  // One feedback doc per (user, interview). Existing feedback returned early above; the
  // deterministic id means concurrent calls overwrite one doc instead of creating duplicates.
  const batch = db.batch();
  batch.set(db.collection("feedback").doc(`${user.id}_${interview.id}`), {
    interviewId: interview.id,
    userId: user.id,
    totalScore: result.totalScore,
    categoryScores: result.categoryScores,
    verdict: result.verdict,
    topics: result.topics,
    recordingUrl: call.recordingUrl,
  });
  batch.update(db.collection("interviews").doc(interview.id), { durationSec: call.durationSec });
  try {
    await batch.commit();
  } catch (error) {
    console.error("Error saving feedback:", error);
    return { success: false, retry: true, message: "Couldn't save your feedback. Try again in a moment." };
  }
  return { success: true };
}
