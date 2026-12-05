import { redirect } from "next/navigation";

import { getInterviewById } from "@/lib/interviews";
import { getCurrentUser } from "@/lib/actions/auth.action";

// Placeholder: Task 12 replaces this.
export default async function InterviewPage({ params }: RouteParams) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  const interview = await getInterviewById(id, user.id);
  if (!interview) redirect("/");

  return (
    <main className="mx-auto max-w-[1120px] px-10 py-10">
      <h1 className="font-display text-4xl font-light">{interview.title}</h1>
      <p className="mt-3 text-ink-2">Coming soon</p>
    </main>
  );
}
