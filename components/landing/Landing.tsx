import Link from "next/link";
import { Fragment } from "react";

import { Loader } from "@/components/brand/Loader";

import { Faq } from "./Faq";
import { FeedbackBand } from "./FeedbackBand";
import { GrowChart } from "./GrowChart";
import { Hero } from "./Hero";
import { HowItWorks } from "./HowItWorks";
import { Pricing } from "./Pricing";
import { Reveal } from "./Reveal";
import { SiteFooter } from "./SiteFooter";
import { StartClip } from "./StartClip";
import "./landing.css";

const ROLES = ["Frontend", "Backend", "System design", "Data", "Product", "SRE", "Behavioural", "Engineering manager", "Mobile", "ML"];

// Signed-out "/" (and /dev/preview/landing). Port of docs/design/candor/landing.html.
export function Landing() {
  return (
    <div className="landing">
      <Loader />
      <Hero />
      <div className="marquee" aria-hidden="true">
        <div>
          {[...ROLES, ...ROLES].map((r, k) => (
            <Fragment key={k}>
              <span>{r}</span>
              <span className="star">✦</span>{" "}
            </Fragment>
          ))}
        </div>
      </div>
      <section id="start" className="startsec">
        <div className="wrap startgrid">
          <div>
            <div className="tag">#0 Start</div>
            <Reveal as="h2">
              Start From
              <br />
              <em>The Job</em>
            </Reveal>
            <p className="sp">Paste a job posting, pick a role and level, or upload your resume. Questions are written for that exact job.</p>
            <div className="sgo">
              <Link className="cgo" href="/sign-up">
                Paste a job description <b>→</b>
              </Link>
              <Link className="sample dark" href="/sign-up">
                or try a sample interview
              </Link>
            </div>
          </div>
          <StartClip />
        </div>
      </section>
      <HowItWorks />
      <FeedbackBand />
      <GrowChart />
      <Pricing />
      <Faq />
      <SiteFooter />
    </div>
  );
}
