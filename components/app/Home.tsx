// Placeholder: Task 11 replaces this.
export function Home({ user, interviews }: { user: { name: string }; interviews: Interview[] }) {
  return (
    <main className="mx-auto max-w-[1120px] px-10 py-10">
      <h1 className="font-display text-5xl font-light">Hello, {user.name}</h1>
      <p className="mt-3 text-ink-2">{interviews.length} interviews. Home is coming soon.</p>
    </main>
  );
}
