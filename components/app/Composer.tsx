"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

import { createInterview, retakeInterview } from "@/lib/actions/general.action";
import type { CreateInterviewInput } from "@/lib/schemas";

const MAX_PDF_BYTES = 2 * 1024 * 1024;

const TABS = [
  { kind: "job", label: "Job posting", placeholder: "Paste the job description here…", max: 12000 },
  { kind: "role", label: "Role and level", placeholder: "e.g. Staff backend engineer, system design focus", max: 300 },
  { kind: "resume", label: "Resume", placeholder: "Paste your resume, or drop a PDF here", max: 12000 },
] as const;
type Kind = (typeof TABS)[number]["kind"];

// Shared by the composer, every "Practise <area>" button and "Retake interview": one pending flag, one inline error.
export function useStartInterview() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const go = (action: () => ReturnType<typeof createInterview>) => {
    if (pending) return;
    setError(null);
    start(async () => {
      const res = await action().catch(() => ({ success: false as const, message: "Something went wrong. Try again." }));
      if (res.success) router.push(`/interview/${res.id}`);
      else setError(res.message);
    });
  };
  const run = (input: CreateInterviewInput) => go(() => createInterview(input));
  const retake = (id: string) => go(() => retakeInterview(id));
  return { run, retake, pending, error, setError };
}

export function Composer({ limitLine }: { limitLine: string | null }) {
  const [kind, setKind] = useState<Kind>("job");
  const [texts, setTexts] = useState<Record<Kind, string>>({ job: "", role: "", resume: "" });
  const [pdf, setPdf] = useState<{ name: string; base64: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const { run, pending, error, setError } = useStartInterview();
  const tab = TABS.find((t) => t.kind === kind)!;

  const readPdf = (file: File | undefined) => {
    if (!file) return;
    if (file.type !== "application/pdf" || file.size > MAX_PDF_BYTES) {
      setError("Upload a PDF of 2 MB or less.");
      return;
    }
    const reader = new FileReader();
    // result is a data: URL; the server wants the raw base64 after the comma.
    reader.onload = () => {
      setError(null);
      setPdf({ name: file.name, base64: String(reader.result).split(",")[1] ?? "" });
    };
    reader.onerror = () => setError("Couldn't read that file. Try again.");
    reader.readAsDataURL(file);
  };

  const submit = () => {
    if (kind === "resume" && pdf) run({ kind: "resume", pdfBase64: pdf.base64 });
    else run({ kind, text: texts[kind] });
  };

  return (
    <div className="cmp">
      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.kind}
            type="button"
            role="tab"
            aria-selected={t.kind === kind}
            className={t.kind === kind ? "on" : ""}
            onClick={() => {
              setKind(t.kind);
              setError(null);
            }}
          >
            {t.label}
          </button>
        ))}
        {kind === "resume" && (
          <button type="button" className="pick" onClick={() => fileRef.current?.click()}>
            Upload PDF
          </button>
        )}
        <input
          ref={fileRef}
          type="file"
          accept="application/pdf"
          hidden
          onChange={(e) => {
            readPdf(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>
      {kind === "resume" && pdf ? (
        <div className="pdf">
          <span>{pdf.name}</span>
          <button type="button" onClick={() => setPdf(null)}>
            Remove
          </button>
        </div>
      ) : (
        <textarea
          aria-label={tab.label}
          placeholder={tab.placeholder}
          maxLength={tab.max}
          value={texts[kind]}
          onChange={(e) => setTexts({ ...texts, [kind]: e.target.value })}
          onDragOver={kind === "resume" ? (e) => e.preventDefault() : undefined}
          onDrop={
            kind === "resume"
              ? (e) => {
                  e.preventDefault();
                  readPdf(e.dataTransfer.files[0]);
                }
              : undefined
          }
        />
      )}
      <div className="go">
        <span className="mono">{limitLine ?? "6 topics · about 14 min"}</span>
        <button type="button" className="btn" disabled={pending || !!limitLine} onClick={submit}>
          {pending ? "Starting…" : "Start interview →"}
        </button>
      </div>
      {error && (
        <p className="err" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
