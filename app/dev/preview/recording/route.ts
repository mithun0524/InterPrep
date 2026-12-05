import { notFound } from "next/navigation";

// Dev only: a synthetic speech-like WAV so the report preview exercises the real replay path
// (fetch, decodeAudioData, peaks, <audio> seek) without Vapi or Firebase.
export function GET(req: Request) {
  if (process.env.NODE_ENV === "production") notFound();
  const rate = 3000;
  const seconds = 840; // fixtures.report.interview.durationSec
  const n = rate * seconds;
  const buf = Buffer.alloc(44 + n);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + n, 4);
  buf.write("WAVEfmt ", 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(1, 22); // mono
  buf.writeUInt32LE(rate, 24);
  buf.writeUInt32LE(rate, 28);
  buf.writeUInt16LE(1, 32);
  buf.writeUInt16LE(8, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(n, 40);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  let level = 0;
  for (let i = 0; i < n; i++) {
    if (i % (rate * 4) === 0) level = rnd() < 0.3 ? 0.03 : 0.2 + rnd() * 0.8; // a new turn every 4s, some pauses
    const v = Math.sin(i * 0.9) * level * (0.6 + 0.4 * Math.sin(i * 0.013));
    buf[44 + i] = 128 + Math.round(v * 120);
  }
  // Range support so <audio> can seek and finish its request like it would on real storage.
  const m = /bytes=(\d+)-(\d*)/.exec(req.headers.get("range") ?? "");
  const headers = { "content-type": "audio/wav", "accept-ranges": "bytes", "cache-control": "no-store" };
  if (!m) return new Response(buf, { headers });
  const from = +m[1];
  const to = m[2] ? Math.min(+m[2], buf.length - 1) : buf.length - 1;
  return new Response(buf.subarray(from, to + 1), {
    status: 206,
    headers: { ...headers, "content-range": `bytes ${from}-${to}/${buf.length}` },
  });
}
