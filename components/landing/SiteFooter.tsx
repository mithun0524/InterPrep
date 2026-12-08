import Link from "next/link";

import { Logo } from "@/components/brand/Logo";

export function SiteFooter() {
  return (
    <footer className="ft">
      <div className="wrap">
        <div className="ftcta">
          <h2>
            Practise The Interview
            <br />
            <em>Before It Counts</em>
          </h2>
          <p>Fifteen minutes, out loud, with honest feedback at the end.</p>
          <Link className="cgo" href="/sign-up">
            Start a free interview →
          </Link>
        </div>
        <div className="ftrow">
          <span className="ftlogo">
            <Logo size={18} tone="dark" />
          </span>
          <div className="ftlinks">
            <a href="https://mithunchavan.me">Built by Mithun Chavan</a>
            <a href="https://github.com/mithun0524/InterPrep">GitHub</a>
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
          </div>
          <span className="ftc">© 2026</span>
        </div>
      </div>
    </footer>
  );
}
