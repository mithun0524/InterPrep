"use client";

import { useEffect, useRef, useState } from "react";

import { Captions } from "@/components/voice/Captions";
import { Orb } from "@/components/voice/Orb";
import TIMES from "@/public/audio/timings.json";

type Line = { who: "interviewer" | "you"; t: string; flag?: string; note?: string };
const SCRIPT: Line[] = [
  { who: "interviewer", t: "You said you cut load time by 40%. What did you try first that didn't work?" },
  {
    who: "you",
    t: "We added a cache in front of the API first. It should've been fine, but the numbers barely moved.",
    flag: "It should've been fine,",
    note: "Honest note −12 · that's a guess. What did the profile show?",
  },
  { who: "interviewer", t: "So what did the profile actually show?" },
];
const LINES = SCRIPT.map((l) => {
  const words = l.t.split(" ");
  if (!l.flag) return { ...l, words };
  const fw = l.flag.split(" ");
  const from = words.findIndex((_, i) => fw.every((w, j) => words[i + j] === w));
  return { ...l, words, flagRange: [from, from + fw.length] as [number, number] };
});

// Hero voice: the orb is the play control. Captions run silently after the loader;
// tapping the orb plays the Kokoro clips and drives the orb from an AnalyserNode.
export function HeroVoice() {
  const [waiting, setWaiting] = useState(true);
  const [line, setLine] = useState(0);
  const [upTo, setUpTo] = useState(0);
  const [noteOn, setNoteOn] = useState(false);
  const [talking, setTalking] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [level, setLevel] = useState<number | null>(null);
  const toggleRef = useRef<() => void>(() => {});

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const clips = [0, 1, 2].map((i) => {
      const a = new Audio(`/audio/line${i}.m4a`);
      a.preload = "auto";
      return a;
    });
    let li = 0;
    let token = 0;
    let sound = false;
    let cur: HTMLAudioElement | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let iv: ReturnType<typeof setInterval> | undefined;
    let actx: AudioContext | null = null;
    let meterRaf = 0;
    let alive = true;

    const finish = (l: Line, tok: number) => {
      if (tok !== token) return;
      setTalking(false);
      setNoteOn(true);
      timer = setTimeout(say, l.note ? 3800 : 2000);
    };

    function say() {
      clearTimeout(timer);
      clearInterval(iv);
      const tok = ++token;
      const idx = li % LINES.length;
      li++;
      const l = LINES[idx];
      setLine(idx);
      setUpTo(0);
      setNoteOn(false);
      setTalking(true);
      const n = l.words.length;
      if (reduce && !sound) {
        setUpTo(n);
        finish(l, tok);
        return;
      }
      if (sound) {
        const au = clips[idx];
        au.currentTime = 0;
        cur = au;
        const T = TIMES[idx];
        const tick = () => {
          if (tok !== token) return;
          const c = au.currentTime + 0.04;
          setUpTo(T.filter((st) => st <= c).length);
          if (!au.ended && !au.paused) requestAnimationFrame(tick);
        };
        au.onended = () => {
          if (tok !== token) return;
          setUpTo(n);
          finish(l, tok);
        };
        au.play()
          .then(() => requestAnimationFrame(tick))
          .catch(() => {
            if (!alive) return;
            setSound(false);
            li--;
            say();
          });
        return;
      }
      let k = 0;
      iv = setInterval(() => {
        if (tok !== token) return clearInterval(iv);
        if (k < n) setUpTo(++k);
        else {
          clearInterval(iv);
          finish(l, tok);
        }
      }, 170);
    }

    function setSound(on: boolean) {
      sound = on;
      setSoundOn(on);
      if (!on) {
        cur?.pause();
        setLevel(null);
      }
    }

    function wireAudio() {
      if (actx) return actx;
      actx = new AudioContext();
      const an = actx.createAnalyser();
      an.fftSize = 512;
      const buf = new Float32Array(an.fftSize);
      clips.forEach((c) => actx!.createMediaElementSource(c).connect(an));
      an.connect(actx.destination);
      let last: number | null = null;
      const meter = () => {
        an.getFloatTimeDomainData(buf);
        let e = 0;
        for (const v of buf) e += v * v;
        const r = Math.sqrt(e / buf.length);
        const next = sound && cur && !cur.paused ? Math.min(1, 0.18 + r * 5) : null;
        if (next !== last) setLevel((last = next));
        meterRaf = requestAnimationFrame(meter);
      };
      meter();
      return actx;
    }

    toggleRef.current = () => {
      wireAudio().resume();
      setSound(!sound);
      li = Math.max(0, li - 1);
      say();
    };

    const start = () => {
      setWaiting(false);
      timer = setTimeout(say, 700);
    };
    if (window.__candorLoaderDone) start();
    else window.addEventListener("candor:loaderdone", start, { once: true });

    return () => {
      alive = false;
      token++;
      clearTimeout(timer);
      clearInterval(iv);
      cancelAnimationFrame(meterRaf);
      window.removeEventListener("candor:loaderdone", start);
      clips.forEach((c) => c.pause());
      (actx as AudioContext | null)?.close();
    };
  }, []);

  const l = LINES[line];
  return (
    <div className="stage voice" data-wait={waiting || undefined}>
      <div
        className={`orbwrap${soundOn ? " on" : ""}`}
        role="button"
        tabIndex={0}
        aria-pressed={soundOn}
        aria-label="Play the interview audio"
        onClick={() => toggleRef.current()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            toggleRef.current();
          }
        }}
      >
        <Orb className="orbcv" size={440} level={level} speaker={l.who} talking={talking} />
        <span className="orbhint">{soundOn ? "Tap to mute" : "Tap to hear"}</span>
      </div>
      <Captions
        words={l.words}
        revealUpTo={upTo}
        tone={l.who}
        flag={"flagRange" in l ? l.flagRange : undefined}
        note={l.note}
        noteOn={noteOn}
      />
    </div>
  );
}
