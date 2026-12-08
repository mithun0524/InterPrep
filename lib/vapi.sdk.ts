// Loaded on demand: only a room that starts a call constructs Vapi (never the dev preview).
export async function createVapi() {
  const { default: Vapi } = await import("@vapi-ai/web");
  return new Vapi(process.env.NEXT_PUBLIC_VAPI_WEB_TOKEN!);
}
