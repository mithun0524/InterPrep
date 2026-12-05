// Creates or updates the two saved Vapi assistants from lib/vapi/assistant-config.ts.
// Usage: node scripts/sync-assistant.mjs [--dry-run] [--interview-id ID] [--practice-id ID]
// Node 22 needs: node --experimental-strip-types scripts/sync-assistant.mjs
import { assistantConfig } from "../lib/vapi/assistant-config.ts";

const args = process.argv.slice(2);
const flag = (n) => {
  const i = args.indexOf(n);
  return i >= 0 ? args[i + 1] : undefined;
};
const kinds = { interview: flag("--interview-id"), practice: flag("--practice-id") };

if (args.includes("--dry-run")) {
  console.log(JSON.stringify({ interview: assistantConfig("interview"), practice: assistantConfig("practice") }, null, 2));
  process.exit(0);
}

const key = process.env.VAPI_PRIVATE_KEY;
if (!key) {
  console.error("VAPI_PRIVATE_KEY is not set. Export it (Vapi dashboard > API Keys > private key) and re-run, or use --dry-run.");
  process.exit(1);
}

for (const [kind, id] of Object.entries(kinds)) {
  const res = await fetch(`https://api.vapi.ai/assistant${id ? `/${id}` : ""}`, {
    method: id ? "PATCH" : "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify(assistantConfig(kind)),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error(`${kind}: ${res.status} ${JSON.stringify(body)}`);
    process.exit(1);
  }
  console.log(`${kind}: ${body.id}`);
}
console.log("Put these in .env.local: NEXT_PUBLIC_VAPI_ASSISTANT_ID (interview), NEXT_PUBLIC_VAPI_PRACTICE_ASSISTANT_ID (practice).");
