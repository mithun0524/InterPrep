import "server-only";

export interface CallLine {
  role: "assistant" | "user";
  text: string;
  startSec: number;
}

export type ParsedCall =
  | {
      ready: true;
      lines: CallLine[];
      recordingUrl: string | null;
      durationSec: number;
      startedAt: string | null;
      assistantId: string | null;
    }
  | { ready: false };

type VapiMessage = { role?: string; message?: string; secondsFromStart?: number };
type VapiCall = {
  status?: string;
  assistantId?: string;
  startedAt?: string;
  endedAt?: string;
  recordingUrl?: string;
  messages?: VapiMessage[];
  artifact?: {
    messages?: VapiMessage[];
    recordingUrl?: string;
    recording?: { mono?: { combinedUrl?: string } };
  };
};

const NOT_READY = { ready: false } as const;

// Shape per https://api.vapi.ai/api-json (GET /call/{id}): messages live in
// `messages` or `artifact.messages`; recordingUrl in `artifact.recordingUrl` (deprecated) or top level.
export function parseCall(json: unknown): ParsedCall {
  if (!json || typeof json !== "object") return NOT_READY;
  const c = json as VapiCall;
  if (c.status !== "ended") return NOT_READY;

  const raw: VapiMessage[] = Array.isArray(c.artifact?.messages)
    ? c.artifact.messages
    : Array.isArray(c.messages)
      ? c.messages
      : [];
  const lines: CallLine[] = raw
    .filter(
      (m): m is VapiMessage & { message: string } =>
        ["bot", "assistant", "user"].includes(m?.role ?? "") &&
        typeof m.message === "string" &&
        !!m.message.trim(),
    )
    .map((m) => ({
      role: m.role === "user" ? ("user" as const) : ("assistant" as const),
      text: m.message,
      startSec: Number(m.secondsFromStart) || 0,
    }));
  if (!lines.length) return NOT_READY;

  const start = Date.parse(c.startedAt ?? "");
  const end = Date.parse(c.endedAt ?? "");
  const durationSec =
    Number.isFinite(start) && Number.isFinite(end)
      ? Math.round((end - start) / 1000)
      : Math.round(lines[lines.length - 1].startSec) || 0;

  return {
    ready: true,
    lines,
    recordingUrl: c.artifact?.recording?.mono?.combinedUrl ??
      c.artifact?.recordingUrl ??
      c.recordingUrl ??
      null,
    durationSec,
    startedAt: typeof c.startedAt === "string" ? c.startedAt : null,
    assistantId: typeof c.assistantId === "string" ? c.assistantId : null,
  };
}

// Only calls made with our own assistants get scored. Fails closed when the env var is unset.
export function isOurAssistant(assistantId: string | null, kind: SourceKind): boolean {
  const want =
    kind === "practice"
      ? process.env.NEXT_PUBLIC_VAPI_PRACTICE_ASSISTANT_ID
      : process.env.NEXT_PUBLIC_VAPI_ASSISTANT_ID;
  return !!want && assistantId === want;
}

export async function fetchCall(
  callId: string,
  opts: { tries?: number; delayMs?: number } = {},
): Promise<ParsedCall> {
  const { tries = 5, delayMs = 4000 } = opts;
  const key = process.env.VAPI_PRIVATE_KEY;
  if (!key) throw new Error("VAPI_PRIVATE_KEY is not set");

  for (let i = 0; i < tries; i++) {
    if (i > 0) await new Promise((r) => setTimeout(r, delayMs));
    const res = await fetch(
      `https://api.vapi.ai/call/${encodeURIComponent(callId)}`,
      { headers: { Authorization: `Bearer ${key}` }, cache: "no-store" },
    );
    if (res.status === 404) continue;
    if (!res.ok) throw new Error(`Vapi call fetch failed: ${res.status}`);
    const parsed = parseCall(await res.json());
    if (parsed.ready) return parsed;
  }
  return NOT_READY;
}
