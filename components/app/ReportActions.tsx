"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import type { TopicArea } from "@/constants";

import { useStartInterview } from "./Composer";

// Hero buttons: one pending flag across both, one inline error.
export function HeroActions({ interviewId, area }: { interviewId: string; area: TopicArea | null }) {
  const { run, retake, pending, error } = useStartInterview();
  return (
    <>
      <div className="acts">
        {area && (
          <button type="button" className="btn" disabled={pending} onClick={() => run({ kind: "practice", area })}>
            Practise {area.toLowerCase()} →
          </button>
        )}
        <button type="button" className="btn g" disabled={pending} onClick={() => retake(interviewId)}>
          {pending ? "Starting…" : "Retake interview"}
        </button>
      </div>
      {error && (
        <p className="err" role="alert">
          {error}
        </p>
      )}
    </>
  );
}

export function StartPractice({ area }: { area: TopicArea }) {
  const { run, pending, error } = useStartInterview();
  return (
    <div className="go">
      <button type="button" className="btn" disabled={pending} onClick={() => run({ kind: "practice", area })}>
        {pending ? "Starting…" : "Start it →"}
      </button>
      {error && (
        <p className="err" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

// Re-runs the page on the server, which asks for the feedback again.
export function RefreshButton() {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button type="button" className="btn" disabled={pending} onClick={() => start(() => router.refresh())}>
      {pending ? "Checking…" : "Check again"}
    </button>
  );
}
