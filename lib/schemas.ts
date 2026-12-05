// Pure: no Firebase imports, so tests load it without credentials.
import { z } from "zod";

import { FREE_MONTHLY_INTERVIEWS, TOPIC_AREAS } from "@/constants";

const TOO_SHORT = "Paste at least a few lines";

// zod can't discriminate on a refined object, so the resume rule lives on the union.
export const createInterviewInput = z
  .discriminatedUnion("kind", [
    z.object({
      kind: z.literal("job"),
      text: z.string().trim()
        .min(40, `${TOO_SHORT} of the job posting.`)
        .max(12000, "Keep the job posting under 12,000 characters."),
    }),
    z.object({
      kind: z.literal("role"),
      text: z.string().trim()
        .min(3, "Describe the role in a few words.")
        .max(300, "Keep the role under 300 characters."),
    }),
    z.object({
      kind: z.literal("resume"),
      text: z.string().trim()
        .min(40, `${TOO_SHORT} of your resume.`)
        .max(12000, "Keep the resume under 12,000 characters.")
        .optional(),
      // base64 of "%PDF" is "JVBERi"; 2_796_204 is the base64 length of exactly 2 MiB.
      pdfBase64: z.string()
        .max(2_796_204, "The PDF must be 2 MB or less.")
        .startsWith("JVBERi", "Upload a PDF file.")
        .optional(),
    }),
    z.object({
      kind: z.literal("practice"),
      area: z.enum(TOPIC_AREAS, { errorMap: () => ({ message: "Pick a practice area." }) }),
    }),
  ])
  .refine((v) => v.kind !== "resume" || !!(v.text || v.pdfBase64), {
    message: "Paste your resume or upload a PDF.",
  });

export type CreateInterviewInput = z.infer<typeof createInterviewInput>;

export const generatedPlan = (n: number) =>
  z.object({
    title: z.string().max(60),
    level: z.string().max(30),
    techstack: z.array(z.string()).max(8),
    topics: z
      .array(z.object({ title: z.string().max(60), area: z.enum(TOPIC_AREAS), question: z.string().max(300) }))
      .length(n),
  });

// One call per interview: the same id is an idempotent retry, a different id is a second call.
export function acceptCall(
  i: Pick<Interview, "vapiCallId">,
  callId: string,
  usedThisMonth: number
): { ok: true } | { ok: false; reason: "already-started" | "limit" } {
  if (i.vapiCallId) return i.vapiCallId === callId ? { ok: true } : { ok: false, reason: "already-started" };
  if (usedThisMonth >= FREE_MONTHLY_INTERVIEWS) return { ok: false, reason: "limit" };
  return { ok: true };
}

export const CATEGORY_NAMES = ["Communication", "Technical knowledge", "Problem solving", "Cultural fit", "Confidence & clarity"] as const;

export const generatedFeedback = (n: number) =>
  z.object({
    verdict: z.string(),
    categoryScores: z
      .array(z.object({ name: z.enum(CATEGORY_NAMES), score: z.number(), comment: z.string() }))
      .length(5),
    topics: z
      .array(
        z.object({
          index: z.number().int(),
          reached: z.boolean(),
          score: z.number().nullable(),
          summary: z.string(),
          answerQuote: z.string(),
          weakPhrase: z.string().nullable(),
          missing: z.string(),
          followUps: z
            .array(z.object({ question: z.string(), handledWell: z.boolean(), note: z.string() }))
            .max(2),
          stronger: z.string(),
          startSec: z.number().nullable(),
          endSec: z.number().nullable(),
        })
      )
      // normalizeFeedback fills any topic the model skipped.
      .min(1)
      .max(n),
  });
