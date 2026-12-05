"use server";

import { generateObject } from "ai";
import { google } from "@ai-sdk/google";

import { db } from "@/firebase/admin";
import {
  feedbackSchema,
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
import {
  acceptCall,
  createInterviewInput,
  generatedPlan,
  type CreateInterviewInput,
} from "@/lib/schemas";
import { getUsage, nextResetUtc, startedThisMonthQuery } from "@/lib/usage";

// Bounds on what a client may send us, so one call can't run up the model bill.
const MAX_TRANSCRIPT_MESSAGES = 400;
const MAX_TRANSCRIPT_CHARS = 60_000;

type CreateResult = { success: true; id: string } | { success: false; message: string };

const NOT_SIGNED_IN = { success: false, message: "Not signed in." } as const;
const NOT_FOUND = { success: false, message: "Interview not found." } as const;

// resetsOn is an ISO date; shown as "1 Jan" in UTC, the same clock the count uses.
function limitMessage(resetsOn: string) {
  const day = new Date(resetsOn).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
  return `You've used your ${FREE_MONTHLY_INTERVIEWS} interviews this month. More on ${day}.`;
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
    techstack: plan.techstack,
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
    techstack: orig.techstack,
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

export async function createFeedback(params: CreateFeedbackParams) {
  const { interviewId, transcript } = params;

  // Server actions are public endpoints: identity comes from the session only.
  const user = await getCurrentUser();
  if (!user) return { success: false, message: "Not signed in." };

  const interview = await getInterviewById(interviewId, user.id);
  if (!interview) return { success: false, message: "Interview not found." };

  if (!Array.isArray(transcript) || transcript.length > MAX_TRANSCRIPT_MESSAGES)
    return { success: false, message: "Invalid transcript." };

  // Nothing said by the candidate means nothing to score.
  if (!transcript.some((m) => m?.role === "user" && m?.content?.trim()))
    return { success: false, message: "No answers were recorded." };

  const formattedTranscript = transcript
    .filter((m) => typeof m?.content === "string" && typeof m?.role === "string")
    .map((m) => `- ${m.role}: ${m.content}\n`)
    .join("");

  if (formattedTranscript.length > MAX_TRANSCRIPT_CHARS)
    return { success: false, message: "Transcript too long." };

  try {
    const { object } = await generateObject({
      model: google(GEMINI_MODEL, {
        structuredOutputs: false,
      }),
      schema: feedbackSchema,
      prompt: `
        You are an AI interviewer analyzing a mock interview. Your task is to evaluate the candidate based on structured categories. Be thorough and detailed in your analysis. Don't be lenient with the candidate. If there are mistakes or areas for improvement, point them out.
        Transcript:
        ${formattedTranscript}

        Please score the candidate from 0 to 100 in the following areas. Do not add categories other than the ones provided:
        - **Communication Skills**: Clarity, articulation, structured responses.
        - **Technical Knowledge**: Understanding of key concepts for the role.
        - **Problem Solving**: Ability to analyze problems and propose solutions.
        - **Cultural Fit**: Alignment with company values and job role.
        - **Confidence and Clarity**: Confidence in responses, engagement, and clarity.
        `,
      system:
        "You are a professional interviewer analyzing a mock interview. Your task is to evaluate the candidate based on structured categories",
    });

    // Clamp model output and derive the total from the categories so they always agree.
    const categoryScores = object.categoryScores.map((c) => ({
      ...c,
      score: Math.round(Math.min(100, Math.max(0, c.score))),
    }));
    const totalScore = Math.round(
      categoryScores.reduce((sum, c) => sum + c.score, 0) / categoryScores.length
    );

    const feedback = {
      interviewId,
      userId: user.id,
      totalScore,
      categoryScores,
      strengths: object.strengths,
      areasForImprovement: object.areasForImprovement,
      finalAssessment: object.finalAssessment,
      createdAt: new Date().toISOString(),
    };

    // One feedback doc per (user, interview): a retake replaces the previous result.
    // Deterministic id so concurrent submits can't create duplicates; older docs keep theirs.
    const existing = await getFeedbackByInterviewId({
      interviewId,
      userId: user.id,
    });
    const feedbackRef = db
      .collection("feedback")
      .doc(existing?.id ?? `${user.id}_${interviewId}`);

    await feedbackRef.set(feedback);

    return { success: true, feedbackId: feedbackRef.id };
  } catch (error) {
    console.error("Error saving feedback:", error);
    return { success: false, message: "Failed to generate feedback." };
  }
}
