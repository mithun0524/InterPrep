const D0 =
  "M24 6c9.5.4 17.4 7 17.6 17.4.2 10-7.4 18.4-17.8 18.6C13.6 42.2 6.2 34.6 6.4 24.4 6.6 13.8 14 5.6 24 6z";
const D1 =
  "M25.5 6.4c9.2 1 16.4 8.4 16 17.8-.4 9.6-8.2 18-18 17.4C13.2 41 6 33.4 6.6 23.2 7.2 13.4 15.6 5.4 25.5 6.4z";

export function Logo({
  size = 22,
  tone = "dark",
}: {
  size?: number;
  tone?: "light" | "dark";
}) {
  // tone = surface it sits on: "dark" surface uses the light-violet stroke
  const stroke = tone === "dark" ? "#b9b0ff" : "#7c6cf0";
  return (
    <span
      aria-label="Candor"
      className="inline-flex items-center font-display font-medium"
      style={{ fontSize: size, letterSpacing: ".06em", lineHeight: 1 }}
    >
      CAND
      <svg
        viewBox="0 0 48 48"
        aria-hidden="true"
        style={{ width: size * 0.95, height: size * 0.95, marginLeft: 1 }}
      >
        <path d={D0} fill="none" stroke={stroke} strokeWidth="7.5">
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
      R
    </span>
  );
}
