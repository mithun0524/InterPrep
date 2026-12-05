import { notFound } from "next/navigation";

import { Home } from "@/components/app/Home";
import { TopBar } from "@/components/app/TopBar";
import { Landing } from "@/components/landing/Landing";
import { fixtures } from "@/lib/fixtures";

// Dev only, fixtures only: must never touch Firebase (no getCurrentUser, no readers).
const SCREENS = ["landing", "home", "room", "report", "progress"];

function Placeholder({ name, title }: { name: string; title: string }) {
  return (
    <main className="mx-auto max-w-[1120px] px-10 py-10">
      <p className="font-mono text-[11px] uppercase tracking-[.14em] text-ink-2">{name}</p>
      <h1 className="font-display text-4xl font-light">{title}</h1>
      <p className="mt-3 text-ink-2">Coming soon</p>
    </main>
  );
}

export default async function PreviewPage({ params }: { params: Promise<{ screen: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { screen } = await params;
  if (!SCREENS.includes(screen)) notFound();

  if (screen === "landing") return <Landing />;

  const active = screen === "progress" ? "progress" : "home";
  return (
    <div className="min-h-screen bg-paper text-ink">
      <TopBar active={active} usage={fixtures.usage} userInitial="M" />
      {screen === "home" ? (
        <Home user={{ name: "Mithun" }} interviews={fixtures.interviews} />
      ) : (
        <Placeholder name={screen} title={fixtures.report.interview.title} />
      )}
    </div>
  );
}
