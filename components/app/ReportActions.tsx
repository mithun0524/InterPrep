"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import type { TopicArea } from "@/constants";

import { useStartInterview } from "./Composer";

// Hero buttons: one pending flag across both, one inline error. Off when no interviews are left.
export function HeroActions({
  interviewId,
  area,
  limited,
}: {
  interviewId: string;
  area: TopicArea | null;
  limited: boolean;
}) {
  const { run, retake, pending, error } = useStartInterview();
  const [clicked, setClicked] = useState<"practise" | "retake" | null>(null);
  const busy = (b: "practise" | "retake") => pending && clicked === b;
  return (
    <>
      <div className="acts">
        {area && (
          <button
            type="button"
            className="btn"
            disabled={pending || limited}
            onClick={() => {
              setClicked("practise");
              run({ kind: "practice", area });
            }}
          >
            {busy("practise") ? "Starting…" : `Practise ${area.toLowerCase()} →`}
          </button>
        )}
        <button
          type="button"
          className="btn g"
          disabled={pending || limited}
          onClick={() => {
            setClicked("retake");
            retake(interviewId);
          }}
        >
          {busy("retake") ? "Starting…" : "Retake interview"}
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

export function StartPractice({ area, limited }: { area: TopicArea; limited: boolean }) {
  const { run, pending, error } = useStartInterview();
  return (
    <div className="go">
      <button
        type="button"
        className="btn"
        disabled={pending || limited}
        onClick={() => run({ kind: "practice", area })}
      >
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

// Progress page: "Practise →" beside the weakest topic. Off when no interviews are left.
export function PractiseLink({ area, limited }: { area: TopicArea; limited: boolean }) {
  const { run, pending, error } = useStartInterview();
  return (
    <>
      <button type="button" disabled={pending || limited} onClick={() => run({ kind: "practice", area })}>
        {pending ? "Starting…" : "Practise →"}
      </button>
      {error && (
        <span className="err" role="alert">
          {error}
        </span>
      )}
    </>
  );
}
