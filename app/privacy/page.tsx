import { StaticPage } from "@/components/StaticPage";

export const metadata = { title: "Privacy · Candor" };

export default function Privacy() {
  return (
    <StaticPage title="Privacy">
      <p>
        <b className="text-ink">What we store.</b> Your account (name and
        email), your interviews, and the feedback written for them.
      </p>
      <p>
        <b className="text-ink">Calls.</b> Interview calls are recorded and
        stored by Vapi, our voice provider, so you can replay them in your
        report.
      </p>
      <p>
        <b className="text-ink">AI processing.</b> Your answers and any job
        posting or resume you add are processed by Google Gemini to write
        questions and feedback.
      </p>
      <p>
        <b className="text-ink">Deletion on request.</b> To have your data
        deleted, contact me through my{" "}
        <a
          href="https://github.com/mithun0524"
          className="font-medium text-ink underline"
          target="_blank"
          rel="noreferrer"
        >
          GitHub profile
        </a>
        .
      </p>
    </StaticPage>
  );
}
