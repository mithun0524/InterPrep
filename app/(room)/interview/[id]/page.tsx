import { notFound, redirect } from "next/navigation";

import { InterviewRoom } from "@/components/app/InterviewRoom";
import { getCurrentUser } from "@/lib/actions/auth.action";
import { getFeedbackByInterviewId, getInterviewById } from "@/lib/interviews";

// The room has its own top bar, so it sits outside the (app) shell; it guards auth itself.
export default async function InterviewPage({ params }: RouteParams) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  const interview = await getInterviewById(id, user.id);
  if (!interview) notFound();

  // Scored interviews (legacy ones too, which may have no vapiCallId) go to the report.
  const feedback = await getFeedbackByInterviewId({ interviewId: id, userId: user.id });
  if (feedback) redirect(`/interview/${id}/feedback`);

  return (
    <InterviewRoom
      interview={{
        id,
        title: interview.title,
        topics: interview.topics,
        practice: interview.source.kind === "practice",
      }}
      started={!!interview.vapiCallId}
    />
  );
}
