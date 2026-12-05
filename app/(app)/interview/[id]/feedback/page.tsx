import { notFound, redirect } from "next/navigation";

import { ReportMessage, ReportView } from "@/components/app/ReportView";
import { createFeedback } from "@/lib/actions/general.action";
import { getCurrentUser } from "@/lib/actions/auth.action";
import { getFeedbackByInterviewId, getInterviewById } from "@/lib/interviews";

export default async function FeedbackPage({ params }: RouteParams) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  const interview = await getInterviewById(id, user.id);
  if (!interview) notFound();

  const read = () => getFeedbackByInterviewId({ interviewId: id, userId: user.id });
  let feedback = await read();
  if (feedback) return <ReportView interview={interview} feedback={feedback} />;

  // Never called: nothing to score yet, so back to the room.
  if (!interview.vapiCallId) redirect(`/interview/${id}`);

  // Covers a tab closed right after the call: write the feedback now (can take ~16s), once.
  const res = await createFeedback({ interviewId: id });
  if (res.success) feedback = await read();
  if (feedback) return <ReportView interview={interview} feedback={feedback} />;

  return (
    <ReportMessage
      title={interview.title}
      message={res.success ? "Your call is still processing. Try again in a moment." : res.message}
      retry={res.success || res.retry}
    />
  );
}
