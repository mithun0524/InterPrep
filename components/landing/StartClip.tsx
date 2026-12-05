"use client";

import { useEffect, useRef, useState } from "react";

import { Reveal } from "./Reveal";

const DUR = 7000;
const TABS = ["Job posting", "Role & level", "Resume"];

// The Start section's "video": job posting -> role & level -> resume, 7s each,
// only while visible. Static first scene under reduced motion.
export function StartClip() {
  const ref = useRef<HTMLDivElement>(null);
  const [scene, setScene] = useState(0);
  const [cycle, setCycle] = useState(0); // remounts the active tab so its progress bar restarts
  const [run, setRun] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !ref.current) return;
    const io = new IntersectionObserver(([e]) => setRun(e.isIntersecting), { threshold: 0.3 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!run) return;
    setCycle((c) => c + 1);
    const t = setTimeout(() => setScene((s) => (s + 1) % TABS.length), DUR);
    return () => clearTimeout(t);
  }, [run, scene]);

  const cls = (k: number) => `jds${k === scene ? " play" : ""}`;
  return (
    <Reveal className="jdx">
      <div ref={ref} style={{ "--dur": `${DUR / 1000}s` } as React.CSSProperties}>
        <div className="jdways mono">
          {TABS.map((t, k) => (
            <span key={k === scene ? `on-${cycle}` : k} className={k === scene ? "on" : undefined}>
              {t}
            </span>
          ))}
        </div>
        <div className="jdstack">
          <div className={cls(0)}>
            <p className="jdtext">
              &quot;We&apos;re hiring a <mark>senior</mark> frontend engineer to own checkout. You&apos;ll work in{" "}
              <mark>React</mark> and <mark>TypeScript</mark>, keep pages inside strict <mark>performance budgets</mark>,
              grow our <mark>design system</mark> and <mark>mentor</mark> two juniors.&quot;
            </p>
            <div className="jdq">
              <div className="mono jdqh">6 questions, written for this job</div>
              <p>
                <span className="mono">Q1</span>Walk me through a performance regression you caught before users did.
              </p>
              <p>
                <span className="mono">Q2</span>How would you design a shared component API for six teams?
              </p>
            </div>
          </div>
          <div className={cls(1)}>
            <p className="jdtext jdbig">
              <mark>Backend</mark> engineer
              <br />
              <mark>Staff</mark> level
              <br />
              <mark>System design</mark> focus
            </p>
            <div className="jdq">
              <div className="mono jdqh">6 questions for a staff backend loop</div>
              <p>
                <span className="mono">Q1</span>Design a rate limiter that works across three regions.
              </p>
              <p>
                <span className="mono">Q2</span>Tell me about a design decision you&apos;d reverse today.
              </p>
            </div>
          </div>
          <div className={cls(2)}>
            <p className="jdtext">
              &quot;Led the move of checkout to <mark>Next.js</mark>, cutting load time from <mark>4.1s to 1.9s</mark>.
              Built the <mark>A/B testing</mark> service used by 12 teams.&quot;
            </p>
            <div className="jdq">
              <div className="mono jdqh">6 questions from your own projects</div>
              <p>
                <span className="mono">Q1</span>What did you measure before you started the Next.js move?
              </p>
              <p>
                <span className="mono">Q2</span>Twelve teams use your service. What broke first as it grew?
              </p>
            </div>
          </div>
        </div>
      </div>
    </Reveal>
  );
}
