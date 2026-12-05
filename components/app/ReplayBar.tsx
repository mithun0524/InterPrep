"use client";

import { useEffect, useId, useState } from "react";

import { clock, peaksOf } from "@/lib/report";

const BARS = 90;

// One <audio> element and one peak pass per recording, shared by every topic row on the page.
type Shared = { audio: HTMLAudioElement; owner: string | null; peaks: Promise<{ peaks: number[]; duration: number } | null> };
// ponytail: never evicted, one entry per recording opened this session; add LRU if reports get browsed in bulk.
const shared = new Map<string, Shared>();

function sharedFor(url: string): Shared {
  let s = shared.get(url);
  if (!s) {
    const audio = new Audio();
    audio.preload = "metadata";
    audio.src = url;
    s = { audio, owner: null, peaks: decodePeaks(url) };
    shared.set(url, s);
  }
  return s;
}

// The recording lives on Vapi's storage: if CORS blocks the fetch or decode fails, the bars stay
// flat and play/seek still work through the <audio> element (which needs no CORS).
async function decodePeaks(url: string) {
  try {
    const buf = await (await fetch(url)).arrayBuffer();
    // A low-rate offline context resamples on decode, so a 15 min call stays a few MB in memory.
    const decoded = await new OfflineAudioContext(1, 1, 3000).decodeAudioData(buf);
    return { peaks: peaksOf(decoded.getChannelData(0), BARS), duration: decoded.duration };
  } catch {
    return null;
  }
}

export function ReplayBar({
  url,
  startSec,
  endSec,
  durationSec,
}: {
  url: string;
  startSec: number;
  endSec: number | null;
  durationSec: number | null;
}) {
  const me = useId();
  const [peaks, setPeaks] = useState<number[] | null>(null);
  const [duration, setDuration] = useState<number | null>(durationSec);
  const [now, setNow] = useState(startSec);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const s = sharedFor(url);
    const a = s.audio;
    let live = true;
    s.peaks.then((p) => {
      if (!live || !p) return;
      setPeaks(p.peaks);
      setDuration((d) => d ?? p.duration);
    });
    const sync = () => {
      if (Number.isFinite(a.duration) && a.duration > 0) setDuration(a.duration);
      const mine = s.owner === me;
      if (mine && endSec !== null && a.currentTime >= endSec) a.pause();
      setPlaying(mine && !a.paused);
      if (mine) setNow(a.currentTime);
    };
    const events = ["loadedmetadata", "timeupdate", "play", "pause", "ended"] as const;
    events.forEach((e) => a.addEventListener(e, sync));
    sync();
    return () => {
      live = false;
      events.forEach((e) => a.removeEventListener(e, sync));
      if (s.owner === me) a.pause();
    };
  }, [url, me, endSec]);

  const toggle = () => {
    const s = sharedFor(url);
    const a = s.audio;
    if (s.owner === me && !a.paused) return a.pause();
    // Resume inside the topic, otherwise start from its beginning.
    const inside = s.owner === me && a.currentTime >= startSec && (endSec === null || a.currentTime < endSec);
    s.owner = me;
    if (!inside) a.currentTime = startSec;
    a.play().catch(() => setPlaying(false));
  };

  const total = duration ?? endSec ?? startSec;
  const pct = (v: number) => (total > 0 ? Math.min(100, (v / total) * 100) : 0);
  const end = endSec ?? total;

  return (
    <div className="replay">
      <button
        type="button"
        className={`play${playing ? " on" : ""}`}
        aria-label={playing ? "Pause" : "Play this topic"}
        onClick={toggle}
      />
      <div className="rw" aria-hidden>
        <div className="rwb">
          {Array.from({ length: BARS }, (_, i) => {
            const mid = ((i + 0.5) / BARS) * total;
            const h = peaks ? 15 + peaks[i] * 85 : 30;
            return <i key={i} style={{ height: `${h}%` }} className={mid >= startSec && mid <= end ? "f" : undefined} />;
          })}
        </div>
        <span className="ph" style={{ left: `${pct(now)}%` }} />
      </div>
      <span className="rt">
        {clock(now)} / {clock(total)}
      </span>
    </div>
  );
}
