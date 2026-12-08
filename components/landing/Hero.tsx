import Link from "next/link";

import { Logo } from "@/components/brand/Logo";

import { HeroVoice } from "./HeroVoice";

export function Hero() {
  return (
    <header className="hero grain">
      <div className="wrap">
        <nav>
          <Link className="logo" href="/" aria-label="Candor">
            <Logo size={22} tone="dark" />
          </Link>
          <a href="#how">How it works</a>
          <a href="#feedback">Feedback</a>
          <a href="#pricing">Pricing</a>
          <Link href="/sign-in">Sign in</Link>
          <Link className="cta" href="/sign-up">
            Start free
          </Link>
        </nav>
        <div className="focus">
          <p className="kicker">
            <span className="ln">
              The interview that tells you the <em>truth.</em>
            </span>
          </p>
          <HeroVoice />
          <div className="fcta">
            <div className="ctarow">
              <Link className="cgo big" href="/sign-up">
                Start a free interview <b>→</b>
              </Link>
            </div>
            <a className="sample" href="#start">
              or paste a job description ↓
            </a>
          </div>
        </div>
      </div>
    </header>
  );
}
