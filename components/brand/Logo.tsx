import { MorphO } from "./MorphO";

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
      <MorphO
        stroke={stroke}
        style={{ width: size * 0.95, height: size * 0.95, marginLeft: 1 }}
      />
      R
    </span>
  );
}
