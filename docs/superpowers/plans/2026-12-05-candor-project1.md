# Candor Project 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebrand InterPrep as Candor, rebuild every screen from the approved mocks, and add job-based interviews, topic-based feedback with replay, a Progress page and a server-enforced free usage limit.

**Architecture:**
- Pure logic goes in small `lib/` modules with Vitest tests: limits, Vapi call parsing, feedback normalising, progress maths and input schemas.
- Server actions in `lib/actions/` wire that logic to Firestore (Admin SDK), Gemini and the Vapi REST API.
- UI is server components plus a few client components for motion and voice. They match the mocks in `docs/design/candor/`.
- A dev-only `/dev/preview/[screen]` route renders each screen with fixture data, so screens can be screenshot-checked without sign-in or live services.

**Tech Stack:**
- Next.js 15 App Router, React 19, Tailwind v4.
- Firebase Admin (Firestore).
- `@vapi-ai/web` 2.x plus the Vapi REST API.
- `ai` + `@ai-sdk/google` (`gemini-2.5-flash`), zod.
- Vitest, a new devDependency.
- Playwright from the local npx cache, only for screenshots.

**Spec:** `docs/superpowers/specs/2026-12-05-candor-project1-design.md`. Read it together with this plan. Section numbers below (§) refer to it.

## Global Constraints

- **Name and domain:** the product is **Candor** everywhere: UI copy, `<title>`, metadata, README. The domain is `candor.mithunchavan.me`.
- **Fonts:** Oswald (display), Inter (text), IBM Plex Mono (mono), loaded through `next/font/google`. No italic or serif accent type, no emoji headings, no gradient text, no glossy orbs.
- **Palette:** use exactly the tokens in §4: `--hero #0d0b1e`, `--hero-2 #18153a`, `--on-hero #eeeaff`, `--on-hero-2 #a8a2d6`, `--paper #efedf8`, `--ink #1b1640`, `--ink-2 #5a5486`, `--accent #b9b0ff`, `--soft #dedaf2`, `--coral #ff7a59`, `--mint #7ef0c1`, `--mark #ffd6d2`, red `#e0361b`, green `#1f7a4d`.
- **Motion:** text appears with a blur-to-sharp effect, never a typewriter. Scroll reveals run once. Every animation has a `prefers-reduced-motion: reduce` fallback.
- **Limits:**
  - `FREE_MONTHLY_INTERVIEWS = 3`.
  - `INTERVIEW_MAX_SECONDS = 900` (15 min).
  - `PRACTICE_MAX_SECONDS = 480` (8 min).
  - `TOPICS_PER_INTERVIEW = 6`, `TOPICS_PER_PRACTICE = 3`.
- **Input caps:**
  - job text: 12,000 characters;
  - role text: 300 characters;
  - resume text: 12,000 characters;
  - resume PDF: at most 2 MB, `application/pdf` only.
- **Dependencies:** no new runtime dependencies. Vitest is the only new devDependency.
- **Identity:** server actions take identity only from `getCurrentUser()`, never from arguments.
- **Firestore:**
  - every stored field has a reader as listed in §7.4;
  - no stored counters;
  - no N+1 reads;
  - a new query ships together with its index in `firestore.indexes.json`.
- **Copy:** UI copy is short and factual, with no em dashes. Copy in the mocks is approved as written. The limit copy reads "3 interviews a month, up to 15 minutes each".
- **Git:**
  - commit messages have no Claude attribution or co-author trailers;
  - never squash-merge;
  - work on branch `feat/candor-project1`, cut from `design/candor-project1`;
  - do not push or open a PR unless the user asks.
- **Laptop:** this is a work laptop. Don't kill processes, and don't install anything outside npm devDependencies.

## Review Focus

1. **A user starting a second call on the same interview** (reload, double tap, a second tab) must be refused by the server. → Task 6 test `acceptCall rejects a second call id`.
2. **A Vapi call that isn't finished or isn't ready** (`status` not `ended`, or no messages yet) when feedback is requested must give "retry later", not an empty or zero-score report. → Task 4 test `parseCall marks not-ready calls`.
3. **A user who never spoke, or answered only one topic,** must get the "Nothing was answered" state, or "Not reached" rows that are left out of scores. Topics never reached must not count as zeros. → Task 7 tests `normalizeFeedback excludes unreached topics` and `detects nothing answered`.
4. **Old Firestore documents** (with `questions`, `finalAssessment`, `strengths` and no `topics`) must still show on Home, the report and Progress without crashing. → Task 2 test `adaptLegacyInterview`, plus the Task 7 legacy feedback test.
5. **The limit at the month boundary and in other time zones:** the count uses UTC month start, and the reset date shown is the 1st of next month in UTC. → Task 3 tests `monthStartUtc` and `nextResetUtc` at 23:59 on the 31st.

---

## File structure

| Path | Responsibility |
|---|---|
| `vitest.config.ts` | Vitest with the `@/` alias |
| `constants/index.ts` | add limits, `TOPIC_AREAS`, the source labels; remove `interviewer`, `mappings` and `MAX_QUESTIONS` |
| `types/index.d.ts` | the new `Interview`, `Topic`, `Feedback`, `TopicFeedback` and `InterviewSource` types |
| `lib/interview-model.ts` | `adaptLegacyInterview` and `adaptLegacyFeedback` |
| `lib/usage.ts` | month maths plus `countStartedThisMonth` |
| `lib/vapi/call.ts` | `parseCall` and `fetchCall` (REST, private key, retry) |
| `lib/vapi/assistant-config.ts` | the saved-assistant config for `"interview"` and `"practice"` |
| `scripts/sync-assistant.mjs` | creates or updates the two assistants through the Vapi API and prints their ids |
| `lib/schemas.ts` | the zod schemas for `createInterview` input and the Gemini outputs |
| `lib/feedback.ts` | `normalizeFeedback` |
| `lib/progress.ts` | `computeProgress`, `deltaVsPrevious`, `homeSummary` |
| `lib/actions/general.action.ts` | `createInterview`, `retakeInterview`, `attachCall`, `createFeedback`, `getUsage` |
| `lib/interviews.ts` | readers (existing) plus `getLatestInterview` |
| `app/globals.css` | Tailwind v4 `@theme` tokens, the base type and motion utilities; old styles removed |
| `app/layout.tsx` | fonts, metadata, icon |
| `app/icon.svg` | the tile favicon |
| `components/brand/Logo.tsx` | the Living O wordmark |
| `components/brand/Loader.tsx` | the wordmark loader (client) |
| `components/voice/Orb.tsx` | the canvas blob (client), ported from the landing mock |
| `components/voice/Captions.tsx` | the word blur-in caption line (client) |
| `components/landing/*` | the landing sections: `Hero`, `StartClip`, `HowItWorks`, `FeedbackBand`, `GrowChart`, `Pricing`, `Faq`, `SiteFooter`, `Reveal` |
| `components/app/*` | `TopBar`, `Composer`, `RecentList`, `ProgressPanel`, `ReportView`, `TopicRow`, `ReplayBar`, `ProgressView`, `InterviewRoom` |
| `app/page.tsx` | `/`: Landing when signed out, Home when signed in |
| `app/(app)/layout.tsx` | auth guard plus `TopBar` for `/interview/*` and `/progress` |
| `app/(app)/interview/[id]/page.tsx`, `.../feedback/page.tsx`, `app/(app)/progress/page.tsx` | the screens |
| `app/(auth)/*` | sign-in and sign-up, restyled |
| `app/privacy/page.tsx`, `app/terms/page.tsx` | static pages |
| `app/dev/preview/[screen]/page.tsx` | dev-only fixture renders (404 in production) |
| `lib/fixtures.ts` | fixture data matching the mocks' numbers |
| `public/audio/line0..2.m4a`, `public/audio/timings.json` | the landing hero clips |

Delete:
- `app/(root)/` (moved);
- `components/InterviewForm.tsx`, `InterviewCard.tsx`, `DisplayTechIcons.tsx`, `Agent.tsx`;
- `public/robot.png`, `ai-avatar.png`, `user-avatar.png`, `pattern.png`, `covers/`, `logo.svg`;
- `STYLE_GUIDE.md`, which is replaced by `docs/design/candor/` plus the README brand section.

---

### Task 0: Branch, test runner, environment

**Files:** Create `vitest.config.ts`, `lib/__tests__/smoke.test.ts`. Modify `package.json`, `.env.example`.

- [ ] **Step 1:** Run `git switch design/candor-project1 && git switch -c feat/candor-project1`.
- [ ] **Step 2:** Run `npm i -D vitest@^3`. Add the script `"test": "vitest run"`. Create `vitest.config.ts` with `resolve.alias { "@": path.resolve(__dirname) }` and `test.environment "node"`.
- [ ] **Step 3:** Write `lib/__tests__/smoke.test.ts` with `expect(1 + 1).toBe(2)`. Run `npm test`. Expected: 1 passed.
- [ ] **Step 4:** Add the following to `.env.example`, each with a comment:
  - `VAPI_PRIVATE_KEY=` (server only, for fetching calls);
  - `NEXT_PUBLIC_VAPI_ASSISTANT_ID=`;
  - `NEXT_PUBLIC_VAPI_PRACTICE_ASSISTANT_ID=`.
- [ ] **Step 5:** Commit: `chore: add vitest and Candor env keys`.

### Task 1: Brand foundation (tokens, fonts, logo, favicon, loader)

**Files:**
- Modify `app/globals.css` (replace the `@theme` block; remove the old `.card-*`, `.btn-*`, `.gradient-text`, `pattern` and `hero-*` classes once Tasks 10–15 have replaced their users) and `app/layout.tsx`.
- Create `app/icon.svg`, `components/brand/Logo.tsx`, `components/brand/Loader.tsx`.

**Interfaces:**
- Produces:
  - `<Logo size?: number tone?: "light" | "dark" />`;
  - `<Loader />`, which renders once per full page load and dispatches `window` event `"candor:loaderdone"` when it finishes;
  - Tailwind colours `hero`, `hero-2`, `on-hero`, `on-hero-2`, `paper`, `ink`, `ink-2`, `accent`, `soft`, `coral`, `mint`, `mark`, `bad` (`#e0361b`), `good` (`#1f7a4d`);
  - font utilities `font-display`, `font-sans`, `font-mono`.

- [ ] **Step 1:** In `app/layout.tsx`:
  - Replace `Mona_Sans` with `Oswald({ weight: ["300", "400", "500"] })`, `Inter({ weight: ["400", "500", "600"] })` and `IBM_Plex_Mono({ weight: ["400", "500"] })`, exposed as CSS variables.
  - Metadata: title `"Candor · AI interview practice"`; description `"An AI interviewer you talk to out loud. Real follow-ups, honest feedback."`.
  - Remove `className="dark"` and the `pattern` class.
- [ ] **Step 2:** In `app/globals.css`, set `@theme` with the token names above. Leave the shadcn `:root` block alone; `components/ui` still uses it.
- [ ] **Step 3:** Create `app/icon.svg`. Copy the tile SVG from the `<link rel="icon">` in `docs/design/candor/landing.html`, URL-decoded.
- [ ] **Step 4:** Create `Logo.tsx`: `CAND` + the SVG O + `R`. Copy the two blob paths and the 3.2s `<animate>` exactly from the `.logo` markup in `landing.html`. Stroke `#b9b0ff` on dark, `#7c6cf0` on light (`tone`).
- [ ] **Step 5:** Create `Loader.tsx` (client) from the `#loader` markup and CSS in `landing.html`:
  - Letter delays 0, .05, .1, .15, .2s.
  - The O draws over .8s with `stroke-dasharray: 1.05 1`.
  - Fade out at 1400ms (200ms under reduced motion).
  - Remove itself after 700ms.
- [ ] **Step 6:** Run `npm run build`. Expected: compiles.
- [ ] **Step 7:** Commit: `feat(brand): Candor tokens, fonts, logo, favicon, loader`.

### Task 2: Types, constants and the legacy adapter

**Files:**
- Modify `types/index.d.ts`, `constants/index.ts`.
- Create `lib/interview-model.ts`, `lib/__tests__/interview-model.test.ts`.

**Interfaces — Produces:**
```ts
type SourceKind = "job" | "role" | "resume" | "practice";
interface Topic { title: string; area: TopicArea; question: string }
interface Interview { id; userId; createdAt; title; level; source: { kind: SourceKind }; techstack: string[];
  topics: Topic[]; vapiCallId?: string; callStartedAt?: string; retakeOf?: string; durationSec?: number }
interface FollowUp { question: string; handledWell: boolean; note: string }
interface TopicFeedback { index: number; reached: boolean; score: number | null; summary: string; answerQuote: string;
  weakPhrase: string | null; missing: string; followUps: FollowUp[]; stronger: string; startSec: number | null; endSec: number | null }
interface Feedback { id; interviewId; userId; createdAt; totalScore: number; categoryScores: {name; score; comment}[];
  verdict: string; topics: TopicFeedback[]; recordingUrl: string | null }
// constants
export const TOPIC_AREAS = ["Performance","System design","Design systems","Debugging","Behavioural","Mentoring",
  "Data modelling","Security","Testing","Communication"] as const; export type TopicArea = typeof TOPIC_AREAS[number];
export const FREE_MONTHLY_INTERVIEWS = 3, INTERVIEW_MAX_SECONDS = 900, PRACTICE_MAX_SECONDS = 480,
  TOPICS_PER_INTERVIEW = 6, TOPICS_PER_PRACTICE = 3;
export const SOURCE_LABEL: Record<SourceKind,string> = { job:"Job posting", role:"Role and level", resume:"Resume", practice:"Practice" };
export function adaptLegacyInterview(raw: Record<string, unknown> & { id: string }): Interview
export function adaptLegacyFeedback(raw: Record<string, unknown> & { id: string }): Feedback
```

- [ ] **Step 1:** Write the tests:
  - `adaptLegacyInterview` on `{questions:["Q1","Q2"], role:"Frontend", level:"Mid", type:"Technical"}` returns:
    - `title "Frontend"`;
    - `source.kind "role"`;
    - `topics.length 2`;
    - `topics[0]` equal to `{title:"Topic 1", area:"Communication", question:"Q1"}`.
  - A raw document that already has `topics` is returned unchanged except for the `id`.
  - `adaptLegacyFeedback` on `{finalAssessment:"x", strengths:[...], categoryScores:[...]}` returns:
    - `verdict "x"`;
    - `topics []`;
    - `recordingUrl null`.
- [ ] **Step 2:** Run `npm test -- interview-model`. Expected: FAIL (module missing).
- [ ] **Step 3:** Implement the types, the constants and `lib/interview-model.ts`. Delete `interviewer`, `mappings` and `MAX_QUESTIONS` from constants, and fix their imports when Tasks 5 and 12 replace the users. Make `getInterviewById`, `getInterviewsByUserId`, `getFeedbackByInterviewId` and `getFeedbackMapByUserId` in `lib/interviews.ts` pass every document through the adapters.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(model): topic-based interview and feedback types with legacy adapter`.

### Task 3: Usage limit

**Files:**
- Create `lib/usage.ts`, `lib/__tests__/usage.test.ts`.
- Modify `firestore.indexes.json`.

**Interfaces — Produces:**
```ts
export function monthStartUtc(now: Date): Date
export function nextResetUtc(now: Date): Date
export async function countStartedThisMonth(userId: string, now?: Date): Promise<number>   // Firestore count()
export async function getUsage(userId: string): Promise<{ used: number; limit: number; left: number; resetsOn: string }>
```

- [ ] **Step 1:** Write the tests:
  - `monthStartUtc(new Date("2026-12-31T23:59:00Z"))` returns `"2026-12-01T00:00:00.000Z"`.
  - `nextResetUtc(new Date("2026-12-31T23:59:00Z"))` returns `"2027-01-01T00:00:00.000Z"`.
  - `monthStartUtc(new Date("2026-03-01T00:00:00Z"))` returns `"2026-03-01T00:00:00.000Z"`.
- [ ] **Step 2:** Run `npm test -- usage`. Expected: FAIL.
- [ ] **Step 3:** Implement:
  - `countStartedThisMonth`: `db.collection("interviews").where("userId","==",u).where("callStartedAt",">=",monthStartUtc(now).toISOString()).count().get()`.
  - `getUsage`: `left = max(0, limit - used)`; `resetsOn` is the ISO date.
  - Add this index to `firestore.indexes.json`: `{collectionGroup:"interviews", fields:[userId ASC, callStartedAt ASC]}`.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(usage): monthly started-interview count with UTC reset`.

### Task 4: Vapi call fetch and parse

**Files:** Create `lib/vapi/call.ts`, `lib/__tests__/vapi-call.test.ts`, `lib/__tests__/fixtures/vapi-call-ended.json`.

**Interfaces — Produces:**
```ts
interface CallLine { role: "assistant" | "user"; text: string; startSec: number }
type ParsedCall = { ready: true; lines: CallLine[]; recordingUrl: string | null; durationSec: number; startedAt: string | null }
               | { ready: false }
export function parseCall(json: unknown): ParsedCall
export async function fetchCall(callId: string, opts?: { tries?: number; delayMs?: number }): Promise<ParsedCall>
```

- [ ] **Step 1:** First check the real shape. Read the Vapi API reference for `GET https://api.vapi.ai/call/{id}` (WebFetch `https://docs.vapi.ai/api-reference/calls/get`), and write the fixture to match it. The parser must handle:
  - `messages[]` items `{role: "bot"|"assistant"|"user"|"system", message, secondsFromStart}`;
  - the recording at `artifact.recordingUrl` or the top-level `recordingUrl`;
  - `status`, `startedAt`, `endedAt`.

  If the docs show different field names, follow the docs and note the change in the commit body.
- [ ] **Step 2:** Write the tests:
  - The ended fixture gives `ready true`:
    - `lines` without system lines;
    - `role "bot"` mapped to `"assistant"`;
    - `startSec` taken from `secondsFromStart`;
    - `recordingUrl` set;
    - `durationSec = round(endedAt - startedAt)`.
  - `parseCall marks not-ready calls`: `{status:"in-progress"}` gives `{ready:false}`, and so does `{status:"ended", messages:[]}`.
  - Garbage input (`null`, `"x"`) gives `{ready:false}`.
- [ ] **Step 3:** Run `npm test -- vapi-call`. Expected: FAIL.
- [ ] **Step 4:** Implement `parseCall`. For `fetchCall`:
  - use `fetch` with `Authorization: Bearer ${process.env.VAPI_PRIVATE_KEY}`;
  - retry while the call is not ready: default 5 tries, 4000ms apart;
  - throw on any non-2xx other than 404.
  - Import `"server-only"`.
- [ ] **Step 5:** Run `npm test`. Expected: PASS.
- [ ] **Step 6:** Commit: `feat(vapi): fetch and parse finished calls server-side`.

### Task 5: Saved assistants

**Files:**
- Create `lib/vapi/assistant-config.ts`, `scripts/sync-assistant.mjs`, `lib/__tests__/assistant-config.test.ts`.
- Modify `README.md` (setup section).

**Interfaces — Produces:** `export function assistantConfig(kind: "interview" | "practice"): Record<string, unknown>`. The client reads `NEXT_PUBLIC_VAPI_ASSISTANT_ID` or `NEXT_PUBLIC_VAPI_PRACTICE_ASSISTANT_ID`.

- [ ] **Step 1:** Write the tests:
  - `assistantConfig("interview").maxDurationSeconds === 900`.
  - `assistantConfig("practice").maxDurationSeconds === 480`.
  - Both have `artifactPlan.recordingEnabled === true`. Check the exact key against the Vapi docs, as in Task 4 Step 1.
  - Both define a function tool named `next_topic` with an integer parameter `index`.
  - The system prompt contains `{{topics}}` and `{{role}}`, and the phrase `at most 2 follow-up questions`.
- [ ] **Step 2:** Run `npm test -- assistant-config`. Expected: FAIL.
- [ ] **Step 3:** Implement. Keep the current transcriber, voice and model settings from the old `interviewer` constant. The system prompt follows §7.2:
  - work through the topics in order;
  - one opening question per topic;
  - at most 2 follow-up questions per topic when an answer is vague or has no specifics;
  - call `next_topic` with the new 0-based index when moving on;
  - when about 1 minute is left, skip the remaining topics and close;
  - closing line: this was practice, and written feedback comes next.

  `scripts/sync-assistant.mjs` reads `VAPI_PRIVATE_KEY`. It POSTs to `/assistant` when no id is given, or PATCHes `/assistant/{id}` when `--interview-id` or `--practice-id` is passed, and prints the ids. It imports `lib/vapi/assistant-config.ts` directly, run as `node --experimental-strip-types scripts/sync-assistant.mjs` on Node 22 (available through nvm), so the config is never duplicated.
- [ ] **Step 4:** Run `npm test`. Expected: PASS. Add README steps: run the script, put the ids in the env, and lock the public key to the origin in the Vapi dashboard.
- [ ] **Step 5:** Commit: `feat(vapi): saved interview and practice assistants with time limits`.

### Task 6: Creating interviews and attaching calls

**Files:**
- Create `lib/schemas.ts`, `lib/__tests__/schemas.test.ts`, `lib/__tests__/attach.test.ts`.
- Modify `lib/actions/general.action.ts`, `lib/interviews.ts`.

**Interfaces — Produces:**
```ts
// lib/schemas.ts
export const createInterviewInput = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("job"), text: z.string().trim().min(40).max(12000) }),
  z.object({ kind: z.literal("role"), text: z.string().trim().min(3).max(300) }),
  z.object({ kind: z.literal("resume"), text: z.string().trim().min(40).max(12000).optional(),
             pdfBase64: z.string().max(2_800_000).optional() }).refine(v => v.text || v.pdfBase64),
  z.object({ kind: z.literal("practice"), area: z.enum(TOPIC_AREAS) }) ]);
export const generatedPlan = (n: number) => z.object({ title: z.string().max(60), level: z.string().max(30),
  techstack: z.array(z.string()).max(8), topics: z.array(z.object({ title: z.string().max(60), area: z.enum(TOPIC_AREAS),
  question: z.string().max(300) })).length(n) });
export function acceptCall(i: Pick<Interview,"vapiCallId">, callId: string, usedThisMonth: number):
  { ok: true } | { ok: false; reason: "already-started" | "limit" }
// actions
export async function createInterview(input: z.infer<typeof createInterviewInput>): Promise<{success:true;id:string}|{success:false;message:string}>
export async function retakeInterview(interviewId: string): Promise<same>
export async function attachCall(interviewId: string, callId: string): Promise<{success:boolean; message?: string}>
export async function getLatestInterview(userId: string): Promise<Interview | null>   // lib/interviews.ts
```

- [ ] **Step 1:** Write the tests:
  - Schema:
    - a 12,001-character job fails;
    - a 301-character role fails;
    - a resume with neither text nor PDF fails;
    - `practice` with area `"System design"` passes;
    - `practice` with area `"Cooking"` fails;
    - `generatedPlan(6)` rejects 5 topics.
  - `acceptCall`:
    - `acceptCall rejects a second call id`: `{vapiCallId:"a"}` with `"b"` gives `already-started`;
    - the same id `"a"` again gives `{ok:true}` (an idempotent retry);
    - no `vapiCallId` with `usedThisMonth 3` gives `limit`;
    - with `usedThisMonth 2` gives `ok`.
- [ ] **Step 2:** Run `npm test -- schemas attach`. Expected: FAIL.
- [ ] **Step 3:** Implement:
  - **`createInterview`:**
    1. Session.
    2. `getUsage`. If `left === 0`, return `"You've used your 3 interviews this month. More on <resetsOn as '1 Jan'>."`.
    3. Parse.
    4. Gemini `generateObject` with `generatedPlan(n)`:
       - `n` is 3 for practice, else 6;
       - the prompt includes the source text, or a PDF file part (`{type:"file", data, mimeType:"application/pdf"}`) when `pdfBase64` is given;
       - for practice, the prompt asks for all topics in `area`, at the level of `getLatestInterview`, otherwise "Mid";
       - the voice-safety rule stays in the prompt.
    5. Strip `/` and `*` from the questions.
    6. Save the §7.4 fields only.
  - **`retakeInterview`:** copies `title`, `level`, `source`, `techstack` and `topics`. Sets `retakeOf` to `orig.retakeOf ?? orig.id`. It also checks the limit.
  - **`attachCall`:** inside `db.runTransaction`: read the interview (ownership), run `countStartedThisMonth`, run `acceptCall`, then set `vapiCallId` and `callStartedAt = now`. Add the comment `// ponytail: a holder of the public Vapi key can still start calls outside the app; hard cap needs server-created calls.`
  - Remove the old `createInterview` and `interviewSetupSchema`.
- [ ] **Step 4:** Run `npm test`. Expected: PASS. Run `npx tsc --noEmit`. Expected: errors only in files that Tasks 10–15 replace (list them in the commit body).
- [ ] **Step 5:** Commit: `feat(interviews): job/role/resume/practice creation, retake, one-call attach with limit`.

### Task 7: Feedback

**Files:**
- Create `lib/feedback.ts`, `lib/__tests__/feedback.test.ts`.
- Modify `lib/schemas.ts` (add `generatedFeedback`) and `lib/actions/general.action.ts` (`createFeedback`).

**Interfaces — Produces:**
```ts
export const generatedFeedback = (n: number) => z.object({ verdict: z.string(), categoryScores: z.array(z.object({
  name: z.enum(["Communication","Technical knowledge","Problem solving","Cultural fit","Confidence & clarity"]),
  score: z.number(), comment: z.string() })).length(5), topics: z.array(z.object({ index: z.number().int(),
  reached: z.boolean(), score: z.number().nullable(), summary: z.string(), answerQuote: z.string(),
  weakPhrase: z.string().nullable(), missing: z.string(), followUps: z.array(z.object({ question: z.string(),
  handledWell: z.boolean(), note: z.string() })).max(2), stronger: z.string(), startSec: z.number().nullable(),
  endSec: z.number().nullable() })).length(n) });
export function normalizeFeedback(raw: z.infer<ReturnType<typeof generatedFeedback>>):
  { kind: "scored"; totalScore: number; categoryScores; verdict; topics: TopicFeedback[] } | { kind: "nothing-answered" }
export async function createFeedback(p: { interviewId: string }):
  Promise<{ success: true } | { success: false; retry: boolean; message: string }>
```

- [ ] **Step 1:** Write the tests:
  - **Clamping:** a score of 140 becomes 100; -5 becomes 0; 71.6 becomes 72.
  - **Total:** `totalScore` is the rounded mean of the 5 category scores.
  - **`weakPhrase`:** dropped (set to null) when it isn't a substring of `answerQuote`, case-sensitive.
  - **`normalizeFeedback excludes unreached topics`:** a topic with `reached:false` gets `score null` and `followUps []`.
  - **`detects nothing answered`:** every topic having `reached:false` gives `{kind:"nothing-answered"}`.
  - **Order:** topics are sorted by `index`.
- [ ] **Step 2:** Run `npm test -- feedback`. Expected: FAIL.
- [ ] **Step 3:** Implement `normalizeFeedback`. Then `createFeedback`:
  1. Session and ownership.
  2. If there's no `vapiCallId`, fail with `retry false`.
  3. `fetchCall`. If it's not ready, fail with `retry true` and the message "Your call is still processing. Try again in a moment."
  4. Gemini with the transcript lines (`[mm:ss] Role: text`) and the topic list. The rules in the prompt:
     - do not flatter;
     - mark a topic `reached:false` when it has no user answer;
     - `startSec`/`endSec` come from the line timestamps.
  5. `normalizeFeedback`.
     - On `nothing-answered`, store nothing and return `{success:false, retry:false, message:"Nothing was answered, so there is nothing to score."}`.
     - Otherwise write `feedback/{existing?.id ?? userId_interviewId}` with the §7.4 fields, plus `recordingUrl`, and update the interview's `durationSec`.

  Keep the existing transcript size caps (400 lines, 60k characters).
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(feedback): topic feedback from server-fetched Vapi call`.

### Task 8: Progress and Home maths

**Files:** Create `lib/progress.ts`, `lib/__tests__/progress.test.ts`.

**Interfaces — Produces:**
```ts
interface Attempt { interview: Interview; feedback: Feedback }
export function joinAttempts(interviews: Interview[], fb: Record<string, Feedback>): Attempt[]  // oldest→newest, feedback only
export function deltaVsPrevious(a: Attempt, all: Attempt[]): number | null   // same retake root, latest earlier
export function computeProgress(all: Attempt[], range: "30d" | "all", now: Date): {
  latest: number | null; sinceFirst: number | null; trend: { date: string; score: number }[];
  byCategory: { name: string; first: number; latest: number; series: number[] }[];
  byArea: { area: TopicArea; avg: number; count: number }[];  // sorted desc by avg
  weakestArea: TopicArea | null; weakestCategories: { name: string; score: number }[] }  // 2 lowest latest
```

- [ ] **Step 1:** Write the tests. Use fixtures built from the mock numbers: attempts 50, 54, 63, 71 on 24 Nov, 28 Nov, 2 Dec and 5 Dec 2026; the last two have the same root.
  - `sinceFirst 21`, `latest 71`.
  - `deltaVsPrevious` of the 5 Dec attempt is `+8`; of the 24 Nov attempt it is `null`.
  - `byArea` with System design topic scores 58, 55, 58 gives `avg 57`, `count 3`.
  - `weakestArea "System design"`.
  - Unreached topics (`score null`) are left out of `byArea`.
  - `range "30d"` with `now = 2027-01-10` drops attempts from before 11 Dec.
  - Empty input gives `latest null`, `trend []`, `weakestArea null`.
- [ ] **Step 2:** Run `npm test -- progress`. Expected: FAIL.
- [ ] **Step 3:** Implement. Pure functions; averages are rounded.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(progress): attempt join, retake delta, progress aggregates`.

### Task 9: Routing, app shell, auth and static pages, dev preview

**Files:**
- Create `app/page.tsx`, `app/(app)/layout.tsx`, `components/app/TopBar.tsx`, `app/privacy/page.tsx`, `app/terms/page.tsx`, `app/dev/preview/[screen]/page.tsx`, `lib/fixtures.ts`.
- Move `app/(root)/interview/[id]/**` to `app/(app)/interview/[id]/**`.
- Delete `app/(root)/`.
- Modify `app/(auth)/layout.tsx`, `components/AuthForm.tsx`.

**Interfaces:**
- Consumes: `getUsage` (Task 3), `Logo` (Task 1).
- Produces:
  - `<TopBar active: "home" | "progress" usage: {left: number; limit: number} userInitial: string />`;
  - `fixtures`: `{ interviews, feedbackMap, report, usage }`, with the numbers matching `home.html`, `report.html` and `progress.html`;
  - preview screens `landing`, `home`, `room`, `report`, `progress`.

- [ ] **Step 1:** `app/page.tsx`: when `getCurrentUser()` is null, render `<Landing />` (Task 10). Otherwise render `<Home user />` (Task 11). Until those tasks land, render placeholders.
- [ ] **Step 2:** `app/(app)/layout.tsx`: redirect to `/sign-in` when there's no session. Render the `TopBar` per `home.html`:
  - logo;
  - Home and Progress links;
  - usage squares (filled = left) with "N of 3 left this month";
  - avatar initial with a menu containing Sign out (a server action as today).
- [ ] **Step 3:** Restyle sign-in and sign-up: a dark `hero` band, `Logo`, one centred form, Inter inputs, and an `accent` button. Copy: "Sign in to Candor" / "Create your Candor account".
- [ ] **Step 4:** Privacy page (short, real): what is stored (account, interviews, feedback), that calls are recorded and stored by Vapi for replay, Gemini processing, and deletion on request through the GitHub profile contact. Terms: a placeholder paragraph.
- [ ] **Step 5:** `app/dev/preview/[screen]/page.tsx`: call `notFound()` when `process.env.NODE_ENV === "production"`; otherwise render the named screen component with `fixtures`.
- [ ] **Step 6:** Run `npm run build`. Expected: compiles. Run `npm run dev`, then open `/privacy` and `/dev/preview/home`. Expected: they render (placeholders are fine).
- [ ] **Step 7:** Commit: `feat(app): landing/home split, app shell, auth restyle, privacy, dev preview`.

### Task 10: Landing page

**Files:**
- Create `components/landing/{Landing,Hero,StartClip,HowItWorks,FeedbackBand,GrowChart,Pricing,Faq,SiteFooter,Reveal}.tsx`, `components/voice/{Orb,Captions}.tsx`, `public/audio/*`.
- Delete the old assets listed in File structure.

**Interfaces:**
- Produces:
  - `<Orb level?: number | null speaker: "interviewer" | "you" talking: boolean size?: number />`. `level` overrides the internal idle or talk animation.
  - `<Captions words: string[] revealUpTo: number tone: "interviewer" | "you" />`.
  - `<Reveal>`, which adds `.in` once on intersection (threshold .25).
- Consumed by Task 12.

- [ ] **Step 1:** Copy `docs/design/candor/audio/line0..2.m4a` and `timings.json` to `public/audio/`.
- [ ] **Step 2:** Port `Orb` from the `// fluid voice orb` block in `landing.html`:
  - the same palettes, blob maths and level ring;
  - a 760px canvas shown at 380px;
  - pause its rAF loop when off screen.
- [ ] **Step 3:** Build `Hero` as in `landing.html`:
  - tap or Enter/Space on the orb toggles sound;
  - clips play through an `<audio>` element with a `MediaElementSource` → `AnalyserNode` feeding `Orb level`;
  - captions reveal word `k` when `timings[line][k] <= currentTime + .04`;
  - the caption box is a fixed `128px`, so the CTA never moves;
  - the "Tap to hear" / "Tap to mute" hint;
  - starts after `"candor:loaderdone"`.
- [ ] **Step 4:** Build the remaining sections as in the mock's markup and CSS. Copy is verbatim except the limit copy, which follows Global Constraints.
  - **StartClip:** 3 scenes, 7s each; tab progress bar; blur crossfade; highlighter sweeps; runs only while visible; static under reduced motion.
  - **HowItWorks:** 3 tiles; subgrid alignment; blur-in.
  - **FeedbackBand:** the replay bar and the score bars.
  - **GrowChart:** the line draws in.
  - **Pricing:** Free / Pro "Soon"; the waitlist button is `mailto:` the address in the Privacy page.
  - **Faq:** `<details>`.
  - **SiteFooter:** the closing CTA plus a single row of links.
  - The top bar anchors are `#how`, `#feedback` and `#pricing`.
- [ ] **Step 5:** Verify:
  1. Run `npm run dev`.
  2. Screenshot `/dev/preview/landing` and `docs/design/candor/landing.html` at 1440×900, full page. Use Playwright from the npx cache: `EXE=$(ls -d ~/Library/Caches/ms-playwright/chromium_headless_shell-1223/*/chrome-headless-shell) PW=~/.npm/_npx/a80a913f4f8f2557/node_modules/playwright node scripts/shot.mjs <url> <out.png>`. `scripts/shot.mjs` is a 10-line helper you create here, and it also logs page errors.
  3. Expected: zero page errors, and the same sections in the same order with matching type and colour.
  4. Also check that the CTA's y position is the same at caption line 1 and at line 2.
- [ ] **Step 6:** Commit: `feat(landing): Candor landing from approved mock`.

### Task 11: Home

**Files:** Create `components/app/{Home,Composer,RecentList,ProgressPanel}.tsx`.

**Interfaces:** Consumes `createInterview` and `retakeInterview` (Task 6), `getUsage` (Task 3), `joinAttempts`, `deltaVsPrevious` and `computeProgress` (Task 8).

- [ ] **Step 1:** Build `Composer` (client) per `home.html`:
  - Tabs Job posting / Role and level / Resume, with the same placeholders as the mock.
  - The Resume tab also accepts a dropped or picked PDF (≤ 2 MB, read as base64 on the client).
  - Meta text: "6 topics · about 14 min".
  - Submitting calls `createInterview`, then `router.push('/interview/'+id)`.
  - When the limit is reached, the button is disabled and the line reads "No interviews left this month. More on <date>."
- [ ] **Step 2:** Build `RecentList`:
  - Each row shows date (`5 Dec`), title, `SOURCE_LABEL · N min`, the delta (green `+8`, hidden when null), the score and an arrow, and links to `/interview/[id]/feedback`.
  - A row without feedback shows "Report not ready" instead of a score.
  - Empty state: one centred line, "Your interviews will show up here."
- [ ] **Step 3:** Build `ProgressPanel`: `latest`, "+N since your first", the trend line, the 2 lowest categories, and a "Practise <weakestArea> →" button that calls `createInterview({kind:"practice", area})`.
- [ ] **Step 4:** Verify: screenshot `/dev/preview/home` against `docs/design/candor/home.html`. Expected: matches, except the limit copy shows 3.
- [ ] **Step 5:** Commit: `feat(home): composer, recent interviews, progress panel`.

### Task 12: Interview room

**Files:**
- Create `components/app/InterviewRoom.tsx`.
- Modify `app/(app)/interview/[id]/page.tsx`.
- Delete `components/Agent.tsx`.

**Interfaces:** Consumes `Orb` and `Captions` (Task 10), `attachCall` and `createFeedback` (Tasks 6–7), and the assistant env ids (Task 5).

- [ ] **Step 1:** The page loads the interview. If it already has feedback, redirect to the report. If it has `vapiCallId` but no feedback, render the room in its "ended" state.
- [ ] **Step 2:** `InterviewRoom` (client) has the states `ready | connecting | live | ended | writing | error`, laid out per `interview-room.html` plus §7.2:
  - **ready:** the caption reads "Tap the blob to start"; the privacy line links to `/privacy`.
  - **Start:**
    1. `vapi.start(assistantId, { variableValues: { topics: numbered list, role: title } })`;
    2. `attachCall(id, call.id)`;
    3. on `{success:false}`, `vapi.stop()` and show the message.
  - **Events:**
    - `volume-level` (the interviewer's voice) drives `Orb level` while the interviewer speaks. While the user speaks, the level comes from a separate `getUserMedia` `AnalyserNode` (RMS), created on Start and closed on end;
    - `speech-start`/`speech-end` and the transcript role set `speaker`;
    - `message` with `transcript` updates the captions (partial vs final);
    - a `tool-calls` message for `next_topic` moves the dots, with an elapsed-time fallback (`maxSeconds / topics.length`).
  - The top bar shows the topic title, the dots, `Topic n of N · {title}`, the countdown from `INTERVIEW_MAX_SECONDS` or `PRACTICE_MAX_SECONDS`, and End interview.
  - **Buttons:**
    - Mute: `vapi.setMuted`.
    - Repeat question: `vapi.send({type:"add-message", message:{role:"system", content:"Repeat your last question."}})`.
    - Transcript: a side panel listing the final lines.
  - **Call end:** set `writing`, then call `createFeedback`, retrying up to 3 times on `retry:true`, then `router.push` to the report. On a final failure, show the message with "Try again".
  - **Mic blocked:** one line of help and "Try again".
  - No follow-up label anywhere.
- [ ] **Step 3:** Verify: screenshot `/dev/preview/room?state=live` against `docs/design/candor/interview-room.html`. Expected: matches, with no page errors. Also screenshot `state=ready` and `state=writing`.
- [ ] **Step 4:** Commit: `feat(room): live interview room with topics, captions, orb`.

### Task 13: Report

**Files:**
- Create `components/app/{ReportView,TopicRow,ReplayBar}.tsx`.
- Modify `app/(app)/interview/[id]/feedback/page.tsx`.

- [ ] **Step 1:** The page:
  - If there's no feedback and there is a `vapiCallId`, call `createFeedback` on the server once, then re-read.
  - If there's still none, show the message state: "Your call is still processing" with a refresh button, or "Nothing was answered…".
  - If there's no `vapiCallId`, redirect to the room.
- [ ] **Step 2:** `ReportView` per `report.html`:
  - meta row;
  - a large `totalScore`;
  - `verdict`;
  - "Practise <weakest reached topic's area> →" (`createInterview` practice);
  - "Retake interview" (`retakeInterview`, then push to the room);
  - 5 category bars, red under 65.
- [ ] **Step 3:** `TopicRow` (`<details>`):
  - Rows sorted by `index`.
  - The weakest reached topic is open by default.
  - Unreached rows are muted, say "Not reached", show no score and can't be opened.
  - The open body shows the answer with `<mark>` on `weakPhrase`, `missing`, "Follow-ups · n" with ✓/✕ and notes, and `stronger`.
- [ ] **Step 4:** `ReplayBar` (client):
  - An `<audio preload="metadata" src={recordingUrl}>`.
  - Play seeks to `startSec`.
  - The waveform is 90 bars from a one-time `decodeAudioData` peak pass. The bars between `startSec` and `endSec` are red, and the playhead follows `currentTime`.
  - With no `recordingUrl`, hide the bar.
- [ ] **Step 5:** The "Next up" band names the weakest area and says "One short interview on it takes about 8 minutes."
- [ ] **Step 6:** Verify: screenshot `/dev/preview/report` against `docs/design/candor/report.html`. Expected: matches.
- [ ] **Step 7:** Commit: `feat(report): topic-by-topic report with follow-ups and replay`.

### Task 14: Progress page

**Files:** Create `app/(app)/progress/page.tsx`, `components/app/ProgressView.tsx`.

- [ ] **Step 1:** The page makes two batched reads (`getInterviewsByUserId`, `getFeedbackMapByUserId`), then `joinAttempts`, then `computeProgress(range from ?range=30d|all, default all)`.
- [ ] **Step 2:** `ProgressView` per `progress.html`:
  - The 30 days / All time segmented links.
  - The trend panel: latest, "+N since your first", "N interviews.", and the chart.
  - By Category rows with sparklines.
  - By Topic rows. The weakest is red with "Practise →" (practice interview).
  - The tab title is "Candor · Progress".
  - Empty state: "Finish an interview to see your progress."
- [ ] **Step 3:** Verify: screenshot `/dev/preview/progress` against `docs/design/candor/progress.html`. Expected: matches.
- [ ] **Step 4:** Commit: `feat(progress): progress page`.

### Task 15: Cleanup and final verification

**Files:** Modify `app/globals.css` (remove dead classes), `README.md` (Candor name, setup, brand section), `package.json` (`"name": "candor"`). Delete `STYLE_GUIDE.md` and the unused components.

- [ ] **Step 1:** Run `grep -rniE "interprep|mona|gradient-text|robot.png|🚀|📚|🎯" app components lib constants README.md`. Expected: no matches (the repo URL is allowed in README).
- [ ] **Step 2:** Run `npm test && npx tsc --noEmit && npm run lint && npm run build`. Expected: all pass.
- [ ] **Step 3:** Screenshot all 5 preview screens plus `/sign-in` and `/privacy`. Expected: no page errors. Then reduce motion (`emulateMedia({reducedMotion:"reduce"})`) and check the landing page renders statically.
- [ ] **Step 4:** Commit: `chore: remove InterPrep leftovers, update README`.
- [ ] **Step 5:** Hand-off notes for the user (do not run these yourself):
  - deploy the Firestore index;
  - run `scripts/sync-assistant.mjs` with their Vapi private key;
  - set the 3 new env vars on Vercel;
  - add the `candor.mithunchavan.me` domain;
  - lock the Vapi public key to that origin.
