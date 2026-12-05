"use server";

import { z } from "zod";
import { generateObject } from "ai";
import { google } from "@ai-sdk/google";

import { db } from "@/firebase/admin";
import {
  feedbackSchema,
  GEMINI_MODEL,
  interviewSetupSchema,
} from "@/constants";
import { getCurrentUser } from "@/lib/actions/auth.action";
import { getRandomInterviewCover } from "@/lib/utils";

// Bounds on what a client may send us, so one call can't run up the model bill.
const MAX_TRANSCRIPT_MESSAGES = 400;
const MAX_TRANSCRIPT_CHARS = 60_000;

export async function createInterview(input: InterviewSetup) {
  const user = await getCurrentUser();
  if (!user) return { success: false, message: "Not signed in." };

  const parsed = interviewSetupSchema.safeParse(input);
  if (!parsed.success)
    return { success: false, message: "Please check the interview details." };

  const { role, level, type, amount } = parsed.data;
  const techstack = parsed.data.techstack
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 8);

  try {
    const { object } = await generateObject({
      model: google(GEMINI_MODEL),
      schema: z.object({ questions: z.array(z.string()).min(1) }),
      prompt: `Prepare questions for a job interview.
        The job role is: ${role}
        The job experience level is: ${level}
        The tech stack used in the job is: ${techstack.join(", ") || "not specified"}
        The focus between behavioural and technical questions should lean towards: ${type}
        The amount of questions required is: ${amount}
        The questions are going to be read by a voice assistant so do not use "/" or "*" or any other special characters which might break the voice assistant.`,
    });

    const interview = {
      role,
      type,
      level,
      techstack,
      questions: object.questions.slice(0, amount),
      userId: user.id,
      finalized: true,
      coverImage: getRandomInterviewCover(),
      createdAt: new Date().toISOString(),
    };

    const docRef = await db.collection("interviews").add(interview);
    return { success: true, id: docRef.id };
  } catch (error) {
    console.error("Error creating interview:", error);
    return { success: false, message: "Failed to create the interview. Please try again." };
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
    const existing = await getFeedbackByInterviewId({
      interviewId,
      userId: user.id,
    });
    const feedbackRef = existing
      ? db.collection("feedback").doc(existing.id)
      : db.collection("feedback").doc();

    await feedbackRef.set(feedback);

    return { success: true, feedbackId: feedbackRef.id };
  } catch (error) {
    console.error("Error saving feedback:", error);
    return { success: false, message: "Failed to generate feedback." };
  }
}

// Returns the interview only if it belongs to userId.
export async function getInterviewById(
  id: string,
  userId: string
): Promise<Interview | null> {
  const doc = await db.collection("interviews").doc(id).get();
  const data = doc.data() as Omit<Interview, "id"> | undefined;

  if (!data || data.userId !== userId) return null;
  return { ...data, id: doc.id };
}

export async function getFeedbackByInterviewId(
  params: GetFeedbackByInterviewIdParams
): Promise<Feedback | null> {
  const { interviewId, userId } = params;

  const querySnapshot = await db
    .collection("feedback")
    .where("interviewId", "==", interviewId)
    .where("userId", "==", userId)
    .limit(1)
    .get();

  if (querySnapshot.empty) return null;

  const feedbackDoc = querySnapshot.docs[0];
  return { id: feedbackDoc.id, ...feedbackDoc.data() } as Feedback;
}

// All of a user's feedback in one query, keyed by interview id (avoids one query per card).
export async function getFeedbackMapByUserId(
  userId: string
): Promise<Record<string, Feedback>> {
  const snapshot = await db
    .collection("feedback")
    .where("userId", "==", userId)
    .get();

  return Object.fromEntries(
    snapshot.docs.map((doc) => {
      const fb = { id: doc.id, ...doc.data() } as Feedback;
      return [fb.interviewId, fb];
    })
  );
}

export async function getInterviewsByUserId(
  userId: string
): Promise<Interview[]> {
  // Requires composite index: interviews(userId ASC, createdAt DESC) — see firestore.indexes.json
  const ordered = await db
    .collection("interviews")
    .where("userId", "==", userId)
    .orderBy("createdAt", "desc")
    .get();

  return ordered.docs.map((doc) => {
    const data = doc.data() as Omit<Interview, "id">;
    return { ...data, id: doc.id } as Interview;
  });
}
