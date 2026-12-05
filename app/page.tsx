import { Home } from "@/components/app/Home";
import { AppShell } from "@/components/app/AppShell";
import { Landing } from "@/components/landing/Landing";
import { getInterviewsByUserId } from "@/lib/interviews";
import { getCurrentUser } from "@/lib/actions/auth.action";

export default async function Page() {
  const user = await getCurrentUser();
  if (!user) return <Landing />;

  const interviews = await getInterviewsByUserId(user.id);
  return (
    <AppShell user={user} active="home">
      <Home user={user} interviews={interviews} />
    </AppShell>
  );
}
