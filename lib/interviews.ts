import "server-only";

import { db } from "@/firebase/admin";
import { adaptLegacyFeedback, adaptLegacyInterview } from "@/lib/interview-model";

// Plain server functions, not server actions: callers pass a userId taken from the session.

// Returns the interview only if it belongs to userId.
export async function getInterviewById(
  id: string,
  userId: string
): Promise<Interview | null> {
  const doc = await db.collection("interviews").doc(id).get();
  const data = doc.data();

  if (!data || data.userId !== userId) return null;
  return adaptLegacyInterview({ ...data, id: doc.id });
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
  return adaptLegacyFeedback({ ...feedbackDoc.data(), id: feedbackDoc.id });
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
      const fb = adaptLegacyFeedback({ ...doc.data(), id: doc.id });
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

  return ordered.docs.map((doc) => adaptLegacyInterview({ ...doc.data(), id: doc.id }));
}

// Uses the same (userId ASC, createdAt DESC) index as the Home list.
export async function getLatestInterview(userId: string): Promise<Interview | null> {
  const snap = await db
    .collection("interviews")
    .where("userId", "==", userId)
    .orderBy("createdAt", "desc")
    .limit(1)
    .get();
  const doc = snap.docs[0];
  return doc ? adaptLegacyInterview({ ...doc.data(), id: doc.id }) : null;
}
