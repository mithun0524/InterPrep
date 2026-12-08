"use client";

import { useEffect, useRef } from "react";

type Speaker = "interviewer" | "you";
type RGB = [number, number, number];

// Same palettes and maths as the `// fluid voice orb` block in docs/design/candor/landing.html.
const PALETTES: Record<Speaker, RGB[]> = {
  interviewer: [[185, 176, 255], [124, 92, 255], [160, 130, 255], [255, 122, 89]],
  you: [[126, 240, 193], [90, 200, 170], [150, 230, 205], [185, 176, 255]],
};
const C = 380; // drawing space; the canvas is 760px (2x)
const R = 118;
const BLOBS = [0, 1, 2, 3].map((i) => ({ a: i * 1.7, s: 0.35 + i * 0.12, r: 0.55 + i * 0.08 }));

// level (0..1) overrides the internal idle/talk animation, e.g. a live audio meter.
export function Orb({
  level = null,
  speaker,
  talking,
  size = 380,
  className = "",
}: {
  level?: number | null;
  speaker: Speaker;
  talking: boolean;
  size?: number;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const props = useRef({ level, speaker, talking });
  props.current = { level, speaker, talking };

  useEffect(() => {
    const cv = ref.current;
    const cx = cv?.getContext("2d");
    if (!cv || !cx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let cur = PALETTES[props.current.speaker].map((c) => [...c]);
    let lvl = 0;
    let raf = 0;
    let visible = true;

    function frame(ts: number) {
      const t = ts / 1000;
      const { level, speaker, talking } = props.current;
      const target = PALETTES[speaker];
      cur = cur.map((c, i) => c.map((v, j) => v + (target[i][j] - v) * 0.04));
      const want =
        level != null ? level : talking ? 0.55 + 0.45 * Math.abs(Math.sin(t * 7) * Math.sin(t * 3.3)) : 0.12;
      lvl += (want - lvl) * 0.12;
      const ctx = cx!;
      ctx.setTransform(2, 0, 0, 2, 0, 0);
      ctx.clearRect(0, 0, C, C);
      // outer glow
      const g = ctx.createRadialGradient(C / 2, C / 2, R * 0.6, C / 2, C / 2, R * 1.6);
      g.addColorStop(0, `rgba(${cur[1]},${0.22 + lvl * 0.2})`);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, C, C);
      const rr = R * (1 + lvl * 0.06);
      const edge = (th: number) =>
        rr * (1 + lvl * (0.055 * Math.sin(3 * th + t * 1.9) + 0.035 * Math.sin(5 * th - t * 2.7) + 0.018 * Math.sin(8 * th + t * 4.1)));
      const shape = () => {
        ctx.beginPath();
        for (let k = 0; k <= 120; k++) {
          const th = (k / 120) * Math.PI * 2;
          const r = edge(th);
          const x = C / 2 + Math.cos(th) * r;
          const y = C / 2 + Math.sin(th) * r;
          if (k) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
        }
        ctx.closePath();
      };
      // level ring
      const n = 96;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const k = Math.abs(Math.sin(i * 0.7 + t * 5) * Math.cos(i * 0.23 - t * 2));
        const len = 3 + k * 22 * lvl;
        ctx.strokeStyle = `rgba(${cur[0]},${0.25 + k * 0.5 * lvl})`;
        ctx.lineWidth = 2;
        ctx.lineCap = "round";
        ctx.beginPath();
        const e = edge(a) + 12;
        ctx.moveTo(C / 2 + Math.cos(a) * e, C / 2 + Math.sin(a) * e);
        ctx.lineTo(C / 2 + Math.cos(a) * (e + len), C / 2 + Math.sin(a) * (e + len));
        ctx.stroke();
      }
      // orb body
      const body = `rgb(${cur[1].map((v) => v * 0.7 | 0)})`;
      ctx.save();
      ctx.shadowColor = `rgba(${cur[0]},.55)`;
      ctx.shadowBlur = 40;
      shape();
      ctx.fillStyle = body;
      ctx.fill();
      ctx.restore();
      ctx.save();
      shape();
      ctx.clip();
      ctx.fillStyle = body;
      ctx.fillRect(0, 0, C, C);
      ctx.filter = "blur(26px)";
      ctx.globalCompositeOperation = "screen";
      BLOBS.forEach((b, i) => {
        const x = C / 2 + Math.cos(t * b.s + b.a) * R * 0.55;
        const y = C / 2 + Math.sin(t * b.s * 1.3 + b.a) * R * 0.5;
        const r = R * (b.r + lvl * 0.25);
        const gg = ctx.createRadialGradient(x, y, 0, x, y, r);
        gg.addColorStop(0, `rgba(${cur[i]},.8)`);
        gg.addColorStop(1, `rgba(${cur[i]},0)`);
        ctx.fillStyle = gg;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.filter = "none";
      ctx.globalCompositeOperation = "source-over";
      const hi = ctx.createRadialGradient(C / 2 - R * 0.35, C / 2 - R * 0.45, 0, C / 2, C / 2, rr);
      hi.addColorStop(0, "rgba(255,255,255,.22)");
      hi.addColorStop(0.5, "rgba(255,255,255,0)");
      hi.addColorStop(1, "rgba(0,0,20,.35)");
      ctx.fillStyle = hi;
      ctx.fillRect(0, 0, C, C);
      ctx.restore();
      if (!reduce && visible) raf = requestAnimationFrame(frame);
    }

    if (reduce) {
      frame(0); // still frame
      return;
    }
    // pause the loop while off screen
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      cancelAnimationFrame(raf);
      if (visible) raf = requestAnimationFrame(frame);
    });
    io.observe(cv);
    return () => {
      io.disconnect();
      visible = false;
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <canvas ref={ref} className={className} width={760} height={760} style={{ width: size, height: size }} />
  );
}
