"use client";

import { useEffect, useRef } from "react";

const D0 =
  "M24 6c9.5.4 17.4 7 17.6 17.4.2 10-7.4 18.4-17.8 18.6C13.6 42.2 6.2 34.6 6.4 24.4 6.6 13.8 14 5.6 24 6z";
const D1 =
  "M25.5 6.4c9.2 1 16.4 8.4 16 17.8-.4 9.6-8.2 18-18 17.4C13.2 41 6 33.4 6.6 23.2 7.2 13.4 15.6 5.4 25.5 6.4z";

// The morphing O. Client component so it can freeze the SMIL loop under
// prefers-reduced-motion (static first path); Logo stays server-safe.
export function MorphO({
  stroke,
  className,
  style,
  drawn,
}: {
  stroke: string;
  className?: string;
  style?: React.CSSProperties;
  drawn?: boolean;
}) {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const svg = ref.current;
    if (svg && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      svg.setCurrentTime(0);
      svg.pauseAnimations();
    }
  }, []);
  return (
    <svg ref={ref} className={className} style={style} viewBox="0 0 48 48" aria-hidden="true">
      <path d={D0} pathLength={drawn ? 1 : undefined} fill="none" stroke={stroke} strokeWidth="7.5">
        <animate
          attributeName="d"
          dur="3.2s"
          repeatCount="indefinite"
          values={`${D0};${D1};${D0}`}
          calcMode="spline"
          keySplines=".45 0 .55 1;.45 0 .55 1"
        />
      </path>
    </svg>
  );
}
