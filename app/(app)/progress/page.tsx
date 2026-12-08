import { redirect } from "next/navigation";

import { ProgressView } from "@/components/app/ProgressView";
import { getCurrentUser } from "@/lib/actions/auth.action";
import { getFeedbackMapByUserId, getInterviewsByUserId } from "@/lib/interviews";
import { getUsage } from "@/lib/usage";

export const metadata = { title: "Candor · Progress" };

export default async function ProgressPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  const { range } = await searchParams;

  // Two batched reads in parallel; getUsage is request-cached, so this shares AppShell's count.
  const [interviews, feedbackMap, usage] = await Promise.all([
    getInterviewsByUserId(user.id),
    getFeedbackMapByUserId(user.id),
    getUsage(user.id),
  ]);
  return (
    <ProgressView
      interviews={interviews}
      feedbackMap={feedbackMap}
      range={range === "30d" ? "30d" : "all"}
      now={new Date()}
      limited={usage.left === 0}
    />
  );
}
