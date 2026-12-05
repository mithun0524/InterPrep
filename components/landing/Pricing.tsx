import Link from "next/link";

import { FREE_MONTHLY_INTERVIEWS, INTERVIEW_MAX_SECONDS } from "@/constants/limits";

import { Reveal } from "./Reveal";

export const FREE_LIMIT_COPY = `${FREE_MONTHLY_INTERVIEWS} interviews a month, up to ${INTERVIEW_MAX_SECONDS / 60} minutes each`;

export function Pricing() {
  return (
    <section id="pricing">
      <div className="wrap">
        <div className="tag">#5 Pricing</div>
        <h2>
          Start <em>Free</em>
        </h2>
        <Reveal className="plans2">
          <div className="pl">
            <div className="ph2">
              <span className="pn">Free</span>
              <span className="pp">$0</span>
            </div>
            <p className="pd">Everything you need to practise properly.</p>
            <ul>
              <li>{FREE_LIMIT_COPY}</li>
              <li>Questions from the job posting or your resume</li>
              <li>Feedback on every answer, with a stronger version</li>
              <li>Replay any answer</li>
            </ul>
            <Link className="cgo" href="/sign-up">
              Start a free interview →
            </Link>
          </div>
          <div className="pl soon">
            <div className="ph2">
              <span className="pn">Pro</span>
              <span className="pp">Soon</span>
            </div>
            <p className="pd">For when you are interviewing every week.</p>
            <ul>
              <li>More interviews and longer sessions</li>
              <li>Full history and progress by category</li>
              <li>Company-style interview loops</li>
            </ul>
            {/* R7: no email in the UI; the waitlist points at the GitHub profile for now. */}
            <a className="ghost" href="https://github.com/mithun0524" target="_blank" rel="noopener noreferrer">
              Join the waitlist
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
