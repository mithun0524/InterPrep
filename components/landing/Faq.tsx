import { FREE_LIMIT_COPY } from "@/constants/limits";

import { Reveal } from "./Reveal";

const FAQS = [
  [
    "Is the interviewer a real AI voice?",
    "Yes. You speak out loud and it answers out loud, in real time. It listens to what you said and asks follow-ups, the way a person on the panel would.",
  ],
  [
    "How honest is the feedback?",
    "It scores every answer and says what was missing, even when the answer sounded fine. You also get a stronger version of the answer to compare against. No generic praise.",
  ],
  [
    "Can I practise for a specific job posting?",
    "Paste the posting, pick a role and level, or add your resume. The questions are written for that job and your own projects.",
  ],
  [
    "Is it free?",
    `Yes. You get ${FREE_LIMIT_COPY}, with feedback on every answer. Pro, with more interviews and longer sessions, is coming later.`,
  ],
];

export function Faq() {
  return (
    <section id="faq">
      <div className="wrap faqgrid">
        <div>
          <div className="tag">#6 Questions</div>
          <h2>FAQs</h2>
        </div>
        <Reveal className="faq2">
          {FAQS.map(([q, a]) => (
            <details key={q}>
              <summary>
                <span>{q}</span>
                <i />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
