"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { Logo } from "@/components/brand/Logo";
import { Captions } from "@/components/voice/Captions";
import { Orb } from "@/components/voice/Orb";
import { INTERVIEW_MAX_SECONDS, PRACTICE_MAX_SECONDS } from "@/constants";
import { attachCall, createFeedback } from "@/lib/actions/general.action";
import { advanceTopic, nextTopicFromMessage, topicByTime } from "@/lib/topic-progress";
import { createVapi } from "@/lib/vapi.sdk";

import "./room.css";

export type RoomState = "ready" | "connecting" | "live" | "ended" | "writing" | "error";
type Role = "interviewer" | "you";
type Vapi = Awaited<ReturnType<typeof createVapi>>;

const WRAP_UP = "About one minute is left. Wrap up the current topic and close the interview.";
const MIC_HELP = "Candor needs your microphone. Allow it in the address bar, then try again.";
const FEEDBACK_RETRIES = 3;
const RETRY_WAIT_MS = 4000;

// Dev preview sample (the mock's live frame).
const SAMPLE = "You said the product page got slow after a release. How did you find out, and what did you look at first?";

const words = (t: string) => t.trim().split(/\s+/).filter(Boolean);
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const denied = (e: unknown) =>
  e instanceof DOMException && (e.name === "NotAllowedError" || e.name === "SecurityError");

export function InterviewRoom({
  interview,
  started = false,
  previewState,
}: {
  interview: { id: string; title: string; topics: Topic[]; practice: boolean };
  // The interview already has a call: it can't be restarted, only scored.
  started?: boolean;
  // Dev preview only: render a state, never touch Vapi or the mic.
  previewState?: RoomState;
}) {
  const router = useRouter();
  const { id, title, topics } = interview;
  const n = topics.length;
  const maxSec = interview.practice ? PRACTICE_MAX_SECONDS : INTERVIEW_MAX_SECONDS;
  const preview = previewState !== undefined;
  const pLive = previewState === "live";

  const [state, setState] = useState<RoomState>(previewState ?? (started ? "ended" : "ready"));
  const [error, setError] = useState<{ message: string; retry?: () => void }>(
    previewState === "error" ? { message: "This interview has already been started." } : { message: "" }
  );
  const [speaker, setSpeaker] = useState<Role>("interviewer");
  const [talking, setTalking] = useState(pLive);
  const [level, setLevel] = useState<number | null>(null);
  const [line, setLine] = useState<{ role: Role; words: string[] }>({
    role: "interviewer",
    words: pLive ? words(SAMPLE) : [],
  });
  const [reveal, setReveal] = useState(pLive ? words(SAMPLE).length : 0);
  const [finals, setFinals] = useState<Array<{ role: Role; text: string }>>(
    pLive ? [{ role: "interviewer", text: SAMPLE }] : []
  );
  const [topic, setTopic] = useState(pLive ? 2 : -1);
  const [elapsed, setElapsed] = useState(pLive ? maxSec - (11 * 60 + 42) : 0);
  const [muted, setMuted] = useState(false);
  const [panel, setPanel] = useState(false);

  const vapiRef = useRef<Vapi | null>(null);
  const media = useRef<{ stream?: MediaStream; actx?: AudioContext; raf?: number }>({});
  const live = useRef({
    speaker: "interviewer" as Role,
    talking: false,
    vol: 0,
    startedAt: 0,
    warned: false,
    alive: true,
    lineTok: 0,
    lineRole: "interviewer" as Role,
    lineFinal: true,
    capRaf: 0,
    starting: false, // a start() is in flight or a call exists
    gen: 0, // bumped when a start is abandoned, so its awaits bail out
    ended: false, // one-shot: call-end and the End fallback never both finish the call
    attach: null as Promise<boolean> | null, // attachCall result, once called
    timers: new Set<ReturnType<typeof setTimeout>>(),
  });

  function later(fn: () => void, ms: number) {
    const t = setTimeout(() => {
      live.current.timers.delete(t);
      fn();
    }, ms);
    live.current.timers.add(t);
  }

  function stopMedia() {
    const m = media.current;
    if (m.raf) cancelAnimationFrame(m.raf);
    m.stream?.getTracks().forEach((t) => t.stop());
    m.actx?.close().catch(() => {});
    media.current = {};
    setLevel(null);
  }

  // Detach first so a stop we cause never reads as the interview ending.
  function dropCall() {
    const v = vapiRef.current;
    vapiRef.current = null;
    if (!v) return;
    v.removeAllListeners();
    v.stop().catch(() => {});
  }

  function fail(message: string, retry?: () => void) {
    live.current.starting = false;
    if (!live.current.alive) return;
    setError({ message, retry });
    setState("error");
  }

  // One meter for the orb: the interviewer's Vapi volume, or the user's own mic (RMS).
  function wireMeter(stream: MediaStream) {
    const actx = new AudioContext();
    const an = actx.createAnalyser();
    an.fftSize = 512;
    actx.createMediaStreamSource(stream).connect(an);
    const buf = new Float32Array(an.fftSize);
    let last: number | null = null;
    const tick = () => {
      an.getFloatTimeDomainData(buf);
      let e = 0;
      for (const v of buf) e += v * v;
      const mic = Math.min(1, 0.18 + Math.sqrt(e / buf.length) * 5);
      const L = live.current;
      const raw = !L.talking ? null : L.speaker === "you" ? mic : L.vol;
      const next = raw == null ? null : Math.round(raw * 50) / 50;
      if (next !== last) setLevel((last = next));
      media.current.raf = requestAnimationFrame(tick);
    };
    media.current = { stream, actx, raf: requestAnimationFrame(tick) };
  }

  function speak(role: Role, on: boolean) {
    live.current.speaker = role;
    live.current.talking = on;
    setSpeaker(role);
    setTalking(on);
  }

  // Latest utterance only. A partial extends the current line; a final commits it.
  function onTranscript(role: Role, text: string, final: boolean) {
    const w = words(text);
    if (!w.length) return;
    const L = live.current;
    const tok = ++L.lineTok;
    const fresh = L.lineFinal || L.lineRole !== role;
    Object.assign(L, { lineRole: role, lineFinal: final, speaker: role });
    setLine({ role, words: w });
    setReveal((r) => (fresh ? 0 : Math.min(r, w.length)));
    cancelAnimationFrame(L.capRaf);
    L.capRaf = requestAnimationFrame(() => {
      L.capRaf = requestAnimationFrame(() => {
        if (tok === L.lineTok) setReveal(w.length);
      });
    });
    setSpeaker(role);
    if (final) setFinals((f) => [...f, { role, text: text.trim() }]);
  }

  async function writeFeedback() {
    setState("writing");
    for (let attempt = 0; ; attempt++) {
      const res = await createFeedback({ interviewId: id });
      if (!live.current.alive) return;
      // R9: not retryable (nothing answered, no call) is the report page's to show.
      if (res.success || !res.retry) return router.push(`/interview/${id}/feedback`);
      if (attempt >= FEEDBACK_RETRIES) return fail(res.message, writeFeedback);
      await new Promise<void>((r) => later(r, RETRY_WAIT_MS));
      if (!live.current.alive) return;
    }
  }

  // The call is over (call-end, or the End fallback). Runs once per call.
  async function finishCall() {
    const L = live.current;
    if (L.ended) return;
    L.ended = true;
    dropCall();
    stopMedia();
    speak("interviewer", false);
    setPanel(false);
    const attach = L.attach;
    const ok = attach ? await attach : false;
    if (!L.alive) return;
    if (ok) return writeFeedback();
    if (attach) return; // attach refused: start() shows the message
    // Nothing was attached, so nothing was used: back to ready.
    L.gen++;
    L.starting = false;
    setState("ready");
  }

  async function endCall() {
    if (preview) return;
    const L = live.current;
    await vapiRef.current?.stop().catch(() => {});
    if (!L.attach) return finishCall(); // still connecting
    later(() => L.alive && finishCall(), 3000); // in case call-end never arrives
  }

  async function start() {
    const L = live.current;
    if (preview || L.starting) return;
    L.starting = true;
    const g = ++L.gen;
    L.ended = false;
    L.attach = null;
    const gone = () => !L.alive || L.ended || L.gen !== g;
    setState("connecting");
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (e) {
      return fail(denied(e) ? MIC_HELP : "Couldn't open your microphone. Try again.", start);
    }
    if (gone()) return stream.getTracks().forEach((t) => t.stop());
    wireMeter(stream);

    const vapi = await createVapi();
    if (gone()) return stopMedia();
    vapiRef.current = vapi;
    vapi.on("call-start", () => {
      Object.assign(live.current, { startedAt: Date.now(), warned: false });
      setTopic(0);
      setState("live");
    });
    vapi.on("volume-level", (v) => (live.current.vol = v));
    vapi.on("message", (msg) => {
      if (msg?.type === "speech-update") {
        speak(msg.role === "user" ? "you" : "interviewer", msg.status === "started");
      } else if (msg?.type === "transcript") {
        onTranscript(msg.role === "user" ? "you" : "interviewer", String(msg.transcript ?? ""), msg.transcriptType === "final");
      } else {
        const idx = nextTopicFromMessage(msg);
        if (idx !== null) setTopic((t) => advanceTopic(t, n, idx));
      }
    });
    // Unhandled "error" events throw on an EventEmitter.
    vapi.on("error", (e) => console.error("Vapi error:", e));
    vapi.on("call-end", () => finishCall());

    let call = null;
    try {
      call = await vapi.start(interview.practice ? process.env.NEXT_PUBLIC_VAPI_PRACTICE_ASSISTANT_ID : process.env.NEXT_PUBLIC_VAPI_ASSISTANT_ID, {
        variableValues: {
          topics: topics.map((t, i) => `${i + 1}. ${t.title}: ${t.question}`).join("\n"),
          role: title,
        },
      });
    } catch (e) {
      console.error("Vapi start failed:", e);
    }
    if (gone()) {
      // Unmounted or ended while connecting: never leave a billed call running.
      vapi.removeAllListeners();
      vapi.stop().catch(() => {});
      if (vapiRef.current === vapi) vapiRef.current = null;
      return stopMedia();
    }
    if (!call) {
      dropCall();
      stopMedia();
      return fail("Couldn't connect to the interviewer. Try again.", start);
    }

    const attach = attachCall(id, call.id).catch(() => ({ success: false, message: undefined }));
    L.attach = attach.then((r) => r.success);
    const res = await attach;
    if (!res.success) {
      dropCall();
      stopMedia();
      fail(res.message ?? "Couldn't start the interview.");
    }
  }

  // Countdown, the one-minute wrap-up, and the time fallback for the topic dots.
  useEffect(() => {
    if (state !== "live" || preview) return;
    const iv = setInterval(() => {
      const L = live.current;
      const s = Math.floor((Date.now() - L.startedAt) / 1000);
      setElapsed(s);
      setTopic((t) => advanceTopic(t, n, topicByTime(s, maxSec, n)));
      if (!L.warned && maxSec - s <= 60) {
        L.warned = true;
        vapiRef.current?.send({ type: "add-message", message: { role: "system", content: WRAP_UP } });
      }
    }, 250);
    return () => clearInterval(iv);
  }, [state, preview, n, maxSec]);

  // Unmount: end a live call and release the mic.
  useEffect(() => {
    const L = live.current;
    L.alive = true;
    return () => {
      L.alive = false;
      L.timers.forEach(clearTimeout);
      L.timers.clear();
      cancelAnimationFrame(L.capRaf);
      dropCall();
      stopMedia();
    };
  }, []);

  useEffect(() => {
    if (!panel) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPanel(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [panel]);

  const cur = Math.max(0, topic);
  const left = Math.max(0, maxSec - elapsed);
  const isLive = state === "live";
  const inCall = isLive || state === "connecting";
  const after = state === "ended" || state === "writing" || state === "error";

  const status: Record<Exclude<RoomState, "live">, string> = {
    ready: "Tap the blob to start",
    connecting: "Connecting…",
    ended: "The call ended",
    writing: "Writing your feedback…",
    error: error.message,
  };

  return (
    <div className={`room${isLive && speaker === "you" ? " you" : ""}`}>
      <header>
        <div>
          <Logo size={20} tone="dark" />
        </div>
        <div className="ctx">
          <b>{after ? title : topics[cur]?.title}</b>
          <div className={`dots${after ? " hide" : ""}`} aria-hidden>
            {topics.map((_, i) => (
              <i key={i} className={i < topic ? "d" : i === topic ? "c" : ""} />
            ))}
          </div>
          <span className={`mono${after ? " hide" : ""}`}>
            Topic {cur + 1} of {n} · {title}
          </span>
        </div>
        <div className="right">
          <span className={`timer${inCall || state === "ready" ? "" : " hide"}`} aria-label={`${clock(left)} left`}>
            {clock(left)}
            <span>LEFT</span>
          </span>
          <button className={`end${inCall ? "" : " hide"}`} onClick={endCall}>
            End interview
          </button>
        </div>
      </header>

      <main>
        <div className={`who mono${isLive ? "" : " hide"}`}>
          <i />
          <span>{speaker === "you" ? "You" : "Interviewer"}</span>
        </div>
        <button
          className="orbbtn"
          disabled={state !== "ready"}
          onClick={start}
          aria-label={state === "ready" ? "Start the interview" : undefined}
          tabIndex={state === "ready" ? 0 : -1}
        >
          <Orb
            level={isLive ? level : null}
            speaker={isLive ? speaker : "interviewer"}
            talking={isLive ? talking : state === "connecting" || state === "writing"}
          />
        </button>
        {isLive ? (
          <Captions words={line.words} revealUpTo={reveal} tone={line.role} showWho={false} />
        ) : (
          <div className="status" key={state + error.message} role="status">
            <p>{status[state]}</p>
            {state === "ended" && (
              <div className="acts">
                <button className="cb" onClick={() => !preview && writeFeedback()}>
                  Get my feedback
                </button>
                <Link className="cb" href="/">
                  Back to Home
                </Link>
              </div>
            )}
            {state === "error" && (
              <div className="acts">
                {error.retry && (
                  <button className="cb" onClick={error.retry}>
                    Try again
                  </button>
                )}
                <Link className="cb" href="/">
                  Back to Home
                </Link>
              </div>
            )}
          </div>
        )}
      </main>

      <footer>
        {isLive ? (
          <>
            <button
              className={`cb mic${muted ? " off" : ""}`}
              aria-pressed={muted}
              onClick={() => {
                vapiRef.current?.setMuted(!muted);
                setMuted(!muted);
              }}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
                <rect x="9" y="3" width="6" height="11" rx="3" />
                <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
              </svg>
              <span>{muted ? "Unmute" : "Mute"}</span>
            </button>
            <button
              className="cb"
              onClick={() =>
                vapiRef.current?.send({ type: "add-message", message: { role: "system", content: "Repeat your last question." } })
              }
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
                <path d="M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4" />
              </svg>
              Repeat question
            </button>
            <button className="cb" aria-expanded={panel} onClick={() => setPanel((p) => !p)}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
                <path d="M5 5h14v10H9l-4 4z" />
              </svg>
              Transcript
            </button>
          </>
        ) : state === "ready" ? (
          <p className="privacy">
            This interview is recorded so you can replay your answers.
            <Link href="/privacy">Privacy →</Link>
          </p>
        ) : null}
      </footer>

      {panel && (
        <aside className="panel" aria-label="Transcript">
          <div className="ph">
            <span className="mono">Transcript</span>
            <button onClick={() => setPanel(false)}>Close</button>
          </div>
          {finals.length ? (
            <ol>
              {finals.map((l, i) => (
                <li key={i} className={l.role}>
                  <span className="mono">{l.role === "you" ? "You" : "Interviewer"}</span>
                  {l.text}
                </li>
              ))}
            </ol>
          ) : (
            <p className="none">No lines yet.</p>
          )}
        </aside>
      )}
    </div>
  );
}
