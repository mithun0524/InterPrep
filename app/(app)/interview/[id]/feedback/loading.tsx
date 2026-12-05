import "@/components/app/report.css";

// Shown while the server writes a missing report (up to ~16s).
export default function Loading() {
  return (
    <main className="rep">
      <section className="msg" aria-busy>
        <span className="mono">Report</span>
        <h1>Getting your report ready…</h1>
      </section>
    </main>
  );
}
