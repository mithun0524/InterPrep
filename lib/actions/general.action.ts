"use server";

import { generateObject } from "ai";
import { google } from "@ai-sdk/google";

import { db } from "@/firebase/admin";
import { feedbackSchema } from "@/constants";
import { getCurrentUser } from "@/lib/actions/auth.action";

// Bounds on what a client may send us, so one call can't run up the model bill.
const MAX_TRANSCRIPT_MESSAGES = 400;
const MAX_TRANSCRIPT_CHARS = 60_000;

export async function createFeedback(params: CreateFeedbackParams) {
  const { interviewId, transcript } = params;

  // Server actions are public endpoints: identity comes from the session only.
  const user = await getCurrentUser();
  if (!user) return { success: false, message: "Not signed in." };

  const interview = await getInterviewById(interviewId, user.id);
  if (!interview) return { success: false, message: "Interview not found." };

  if (!Array.isArray(transcript) || transcript.length > MAX_TRANSCRIPT_MESSAGES)
    return { success: false, message: "Invalid transcript." };

  const formattedTranscript = transcript
    .filter((m) => typeof m?.content === "string" && typeof m?.role === "string")
    .map((m) => `- ${m.role}: ${m.content}\n`)
    .join("");

  if (formattedTranscript.length > MAX_TRANSCRIPT_CHARS)
    return { success: false, message: "Transcript too long." };

  try {
    const { object } = await generateObject({
      model: google("gemini-2.5-flash-001", {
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
        - **Problem-Solving**: Ability to analyze problems and propose solutions.
        - **Cultural & Role Fit**: Alignment with company values and job role.
        - **Confidence & Clarity**: Confidence in responses, engagement, and clarity.
        `,
      system:
        "You are a professional interviewer analyzing a mock interview. Your task is to evaluate the candidate based on structured categories",
    });

    const feedback = {
      interviewId,
      userId: user.id,
      totalScore: object.totalScore,
      categoryScores: object.categoryScores,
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
