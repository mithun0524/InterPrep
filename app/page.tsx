import { Home } from "@/components/app/Home";
import { AppShell } from "@/components/app/AppShell";
import { Landing } from "@/components/landing/Landing";
import { getFeedbackMapByUserId, getInterviewsByUserId } from "@/lib/interviews";
import { getUsage } from "@/lib/usage";
import { getCurrentUser } from "@/lib/actions/auth.action";

export default async function Page() {
  const user = await getCurrentUser();
  if (!user) return <Landing />;

  // One batched read each, in parallel.
  const [interviews, feedbackMap, usage] = await Promise.all([
    getInterviewsByUserId(user.id),
    getFeedbackMapByUserId(user.id),
    getUsage(user.id),
  ]);
  return (
    <AppShell user={user} active="home" usage={usage}>
      <Home interviews={interviews} feedbackMap={feedbackMap} usage={usage} now={new Date()} />
    </AppShell>
  );
}
