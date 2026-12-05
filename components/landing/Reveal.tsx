"use client";

import { useEffect, useRef, useState } from "react";

// Adds .in once, the first time the element is a quarter visible. Also runs the
// count-ups inside it ([data-count]); the server renders the final number.
export function Reveal({
  as: Tag = "div",
  className = "",
  children,
  ...rest
}: { as?: "div" | "h2"; className?: string; children: React.ReactNode } & React.HTMLAttributes<HTMLElement>) {
  const ref = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setInView(true);
      return;
    }
    const counts = [...el.querySelectorAll<HTMLElement>("[data-count]")];
    counts.forEach((c) => (c.textContent = "0"));
    const timers: ReturnType<typeof setInterval>[] = [];
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        setInView(true);
        counts.forEach((c) => {
          const to = Number(c.dataset.count);
          let n = 0;
          const t = setInterval(() => {
            n += Math.ceil((to - n) / 8);
            c.textContent = String(n);
            if (n >= to) clearInterval(t);
          }, 40);
          timers.push(t);
        });
        io.disconnect();
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      timers.forEach(clearInterval);
      counts.forEach((c) => (c.textContent = c.dataset.count ?? ""));
    };
  }, []);

  return (
    <Tag ref={ref as React.Ref<never>} className={`reveal ${className}${inView ? " in" : ""}`} {...rest}>
      {children}
    </Tag>
  );
}
