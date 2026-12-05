# Candor: Project 1 design (rebrand, redesign, job-based interviews, topic feedback, usage limits)

Status: ready for approval · 2026-12-05 · branch `design/candor-project1`

## 1. Intent

InterPrep becomes **Candor**, hosted at `candor.mithunchavan.me`. Candor is an AI interviewer you talk to out loud. It asks real follow-up questions and tells you honestly what to fix. It is a portfolio showcase, so how it looks and feels matters as much as what it does.

What a visitor should take away from the landing page: *this is a real AI interview that gives honest feedback and will help me grow.*

Project 1 is the core of the showcase:

1. Rebrand and full UI redesign, including a new landing page.
2. Interviews built from a job posting, a role and level, or a resume.
3. Topic-based feedback with transcript replay, plus progress over attempts.
4. A free usage limit: a number of interviews per month, and a time limit per interview.

## 2. Goals, non-goals, anti-goals

**Goals**
- The approved mocks become the real app: landing, Home, interview room, report and Progress (see section 5).
- Questions are written for the user's actual target: a job posting, a role and level, or a resume.
- The interview feels like a conversation. Feedback is still broken down per topic, including how the user handled follow-ups.
- Each topic in the report can replay the user's own spoken answer.
- A retake keeps history, so progress can be shown.
- A free plan limit enforced on the server: N interviews per month, M minutes per interview.

**Non-goals (this project)**
- Payments and a real Pro plan. Pro is shown as "Soon" with a waitlist button only.
- Using Kokoro (or any self-hosted text-to-speech) as the live interviewer voice. The landing page uses pre-recorded Kokoro clips. The live interviewer stays on Vapi's current voice. See section 9.
- Phone or mobile layouts beyond "not broken". The target is desktop and laptop.
- Company-style interview loops, or interviewer personas.

**Anti-goals (failure even if it works)**
- An "AI template" look: italic serif accent words, glossy orbs, tilted sticker cards, emoji headings, boxy card grids.
- Flattering feedback. Scores and notes must name what was missing.
- A quiz feel, such as a visible "Question 3 of 6" counter or labelled follow-ups during the interview.
- A visible cost leak: the user can lift the time or usage limit just by changing data on their side.

## 3. Constraints

- Stack stays as it is: Next.js 15 App Router, React 19, Tailwind v4, Firebase Auth + Firestore through the Admin SDK only (rules deny everything), Vapi Web SDK, Gemini via `@ai-sdk/google` (`gemini-2.5-flash`), deployed on Vercel from `main`.
- No new runtime dependencies unless a platform feature can't do the job. The landing page's blob, captions and animations are plain canvas, CSS and Web Audio.
- Server actions take identity from the session only (already the case after the security fix).
- Firestore follows the always-on database rules: nothing stored that nothing reads, nothing stored that can be derived, batch reads with no N+1, and the composite index ships with the query.
- Brand rules (from the brainstorm):
  - One display face: **Oswald**. One text face: **Inter**. Mono: **IBM Plex Mono**.
  - Lavender palette.
  - Emphasis comes from colour (coral), not from italic or serif type.

## 4. Brand

- **Name:** Candor. **Domain:** `candor.mithunchavan.me` (Vercel custom domain on the existing project).
- **Logo:** the wordmark `CANDOR` in Oswald 500 caps, tracking about .06em. The **O** is an uneven blob drawn as an outline in lavender `#b9b0ff` that slowly "breathes": it morphs between two path shapes over 3.2s. Path data is in `docs/design/candor/landing.html` (`.logo`).
- **Favicon / app icon:** a lavender rounded tile with the O cut out in dark `#0d0b1e`. SVG is in the mock's `<link rel="icon">`.
- **Loader:** the O draws itself, the letters blur in around it, and the whole thing blurs out after about 1.4s. If reduced motion is on, it shows statically.
- **Palette (Lavender):**

  | Token | Value |
  |---|---|
  | `--hero` | `#0d0b1e` |
  | `--hero-2` | `#18153a` |
  | `--on-hero` | `#eeeaff` |
  | `--on-hero-2` | `#a8a2d6` |
  | `--paper` | `#efedf8` |
  | `--ink` | `#1b1640` |
  | `--ink-2` | `#5a5486` |
  | `--accent` | `#b9b0ff` |
  | `--soft` | `#dedaf2` |
  | `--coral` | `#ff7a59` |
  | `--mint` | `#7ef0c1` |
  | `--mark` | `#ffd6d2` |
  | red (low score) | `#e0361b` |
  | green (gain) | `#1f7a4d` |

- Replace `STYLE_GUIDE.md`, the old logo, the robot and avatar images, `Mona_Sans`, the gradient text and the emoji headings.

## 5. Approved screens (source of truth)

Approved HTML mocks are committed under `docs/design/candor/`. Open them in a browser; they are self-contained. The build must match them. Copy text is approved as written, except where marked TBD.

| File | Screen | Key behaviour |
|---|---|---|
| `landing.html` | Landing page (`/`, signed out) | Loader. Hero: the blob plays the Kokoro clips when tapped, with captions synced to the voice that blur in word by word, and the CTA never moves. "Start From The Job" runs like a short clip: Job posting, then Role & level, then Resume, 7s each, with a progress bar, blur crossfade and highlighter sweeps, and it pauses when off screen. How It Works: 3 tiles with blur-in content. "Feedback, Marked Up" band: answer with critique, replay bar, score bars. "Better Every Attempt" chart that draws in. Pricing (Free / Pro "Soon"). FAQ accordion (`<details>`). Closing CTA and slim footer (external links only). |
| `home.html` | Home (`/`, signed in) | Top bar: usage squares ("3 of 5 left this month") and avatar. Dark "What Are You Interviewing For?" composer with tabs Job posting / Role and level / Resume, one text box, "6 topics · about 14 min", Start. Recent Interviews rows: date, role, source · minutes, change since previous attempt, score. Progress: latest overall, change since first, trend line, two weakest categories, "Practise X →". |
| `interview-room.html` | Interview (`/interview/[id]`) | Top bar: logo; current **topic name** plus 6 dots (done / current pulsing / upcoming) and "Topic 3 of 6 · Senior Frontend"; time left; "End interview". Centre: the blob, lavender for the interviewer and mint for the user, driven by real audio level. Speaker label above it. Captions below, word blur-in. Bottom: Mute, Repeat question, Transcript. **No follow-up label** during the call. |
| `report.html` | Report (`/interview/[id]/feedback`) | Overall score, a one-line honest verdict, "Practise <weakest topic> →" and "Retake interview". Five category bars. "Topic By Topic" rows (number, topic, opening question, one-line verdict, score), with the weakest open by default. Opening a row shows: the answer with a highlighted weak phrase, what was missing, **Follow-ups · n** with ✓/✕ and a note on each, a stronger answer, and a replay bar that starts at that topic. "Next up" band. |
| `progress.html` | Progress (`/progress`) | "Better Every Attempt" heading with a 30 days / All time toggle. Overall trend: the latest score, the change since the first interview, one line, and a dot per interview with its date. **By Category:** the 5 categories, each with a sparkline, first → latest, and the change. **By Topic:** the average score per topic area, how many interviews it came up in, and a bar; the weakest area is in red with "Practise →". |

Shared motion rules:
- Text appears with a quick **blur-to-sharp**, never a typewriter.
- Scroll-reveals run once.
- Everything respects `prefers-reduced-motion`.

Pages not mocked: sign-in, sign-up and Privacy. Restyle these in the same language: a dark band and a single focus. The old `/interview` form and route go away; the Home composer replaces them.

**Top bar:** logo, **Home** and **Progress** links, the usage squares, and the avatar menu (Sign out). The "Reports" link in the older mocks is dropped, because Home's Recent Interviews list already leads to every report.

## 6. Approaches considered

### 6.1 How the interview is structured (decided by the user)

1. **A fixed list of questions with a visible counter.** Simple, and easy to give per-answer feedback. Rejected: it feels like a quiz and clashes with "asks real follow-ups".
2. **Free conversation, no structure.** Most natural. Rejected: per-topic feedback, progress and "practise your weakest" would have nothing to hang on.
3. **Chosen: a conversation on the surface, a topic plan underneath.** Gemini writes 6 topics, each with one opening question. The interviewer works through them, asks follow-ups when an answer is vague, and moves on when satisfied. If time runs short, it drops the last topics rather than cutting the user off. The UI shows the topic name and dots. The report scores each topic thread: the opening question plus its follow-ups.

### 6.2 How the transcript is split into topics

1. **The live interviewer calls a function, e.g. `next_topic(index)`, when it moves on.** The UI can update the topic dots live, and the boundaries are exact. Risk: the model may forget to call it, or call it late.
2. **Split after the call.** Gemini takes the whole transcript plus the topic list and returns the boundaries. Robust, needs no live tooling, but the live UI can't show the current topic.
3. **Chosen: both, with 2 as the source of truth.** The function call (1) drives only the live topic dots and is allowed to be wrong. The report always uses the split done after the call (2). If no function call ever arrives, the dots simply advance by elapsed time and nothing breaks.

### 6.3 Where the transcript and recording come from

1. **The browser sends the transcript it collected** (current behaviour). It has no timestamps, so replay is impossible, and a user can forge it.
2. **Chosen: the server fetches the finished call from the Vapi API** using the call id (private key, server only). The call's messages include timing (`secondsFromStart`) and a `recordingUrl` once recording is turned on. This gives trustworthy text, replay offsets per topic, and the audio, all in one place. The client sends only the `interviewId`. The server has already stored the `vapiCallId` (section 7.4). If the call data isn't ready yet, retry with backoff, with a "Writing your feedback…" state in the UI.

### 6.4 Enforcing the usage limit

1. **Count on the client.** Rejected: easy to bypass.
2. **Chosen:**
   - A server check when an interview is created and when its call starts: count this month's started interviews for the user with a Firestore `count()` aggregate (see 7.4). No usage counter is stored, because it can be derived.
   - The per-interview time limit comes from a **saved Vapi assistant** (`maxDurationSeconds`) referenced by assistant id. Today the full assistant config is sent from the browser, so a user could lift the limit. Only `variableValues` (topics, role) go from the client.
   - Lock the Vapi public key to the production origin in the Vapi dashboard.
   - Known ceiling: someone holding the public key can still start calls on our assistant outside the app. A hard cap would need server-created calls through Vapi's API, which is out of scope. Note this in code with a `ponytail:` comment.

## 7. Design

### 7.1 Creating an interview

Server action `createInterview(input)` (replaces the current one). `input` is one of three kinds:

| `kind` | `text` contains | Cap |
|---|---|---|
| `job` | the job posting | 12k characters |
| `role` | a role and level, e.g. "Staff backend, system design focus" | 300 characters |
| `resume` | the resume as plain text | 12k characters |

A resume PDF is sent as a file part to Gemini, which reads PDFs natively, so no parser dependency is needed. Size limit 2 MB, PDF type only. The PDF itself is not stored.

Steps:
1. Check the session.
2. Check the monthly limit (section 6.4). If the user is over it, return a friendly message plus the date the limit resets.
3. Validate the input with zod.
4. Gemini `generateObject` returns:
   - `title`, e.g. "Senior Frontend";
   - `level`;
   - `techstack[]` (at most 8);
   - `topics[6] = {title, area, question}`, written for this posting, role or resume. Voice-safe: no `/` or `*`.
   - `area` comes from a fixed list in `constants` (for example Performance, System design, Design systems, Debugging, Behavioural, Mentoring, Data modelling, Security, Testing, Communication). It is what groups topics across interviews on the Progress page, because free-text `title`s never match.
5. Save the interview (section 7.4) and return its id. The interview page starts the call.

The Home composer shows "6 topics · about 14 min" as static text. The old role / level / type / amount form is removed.


### 7.1a Practice interviews

"Practise <area> →" on Home, the report and Progress calls `createInterview({ kind: "practice", area })`.
- The question-writing prompt asks for **3 topics, all in that `area`**, at the level and role of the user's latest interview, or a generic level if there is none.
- It is saved with `source.kind = "practice"`.
- The room uses a second saved Vapi assistant with `maxDurationSeconds` set to 8 minutes (`VAPI_PRACTICE_ASSISTANT_ID`). The client picks the assistant from `source.kind`, and the server stores which one is allowed.
- It counts as one interview toward the monthly limit, like any other.
- The room, report and Progress treat it like any interview: 3 dots instead of 6.

### 7.2 The interview room

**States (my call).** `/interview/[id]` has three states on the same screen:
- **Ready:** the blob is idle. The topic dots are all upcoming. Text under the blob: "Tap the blob to start". It is the same gesture as the landing hero, and the browser needs a click before it allows the mic. Below that, one quiet line: "This interview is recorded so you can replay your answers. Privacy →".
- **Connecting:** the blob pulses, and the caption reads "Connecting…".
- **Live:** as in the mock.

If the mic is blocked, show one line of help and a "Try again" button.

**One call per interview (my call).** `attachCall` accepts the first call id only. If the call drops or the page is reloaded, the interview cannot be restarted. The room shows "The call ended" and moves on to feedback on what was said. A new interview starts from Home. This is what stops one interview from giving unlimited minutes.

- Start the call with `vapi.start(ASSISTANT_ID, { variableValues: { topics, role } })`. Keep the call id from the returned call, and the server saves it on the interview with `attachCall(interviewId, callId)`, which only accepts a call for the session user's own interview.
- Assistant instructions (moved into the saved assistant):
  - work through the topics in order;
  - one opening question per topic;
  - follow up when an answer is vague or has no specifics, at most 2 follow-ups per topic;
  - call `next_topic(index)` when moving on;
  - when time is short, skip the remaining topics and close;
  - closing line: this was practice, and written feedback comes next.
- **Blob:** reuse the canvas renderer from the landing page as a client component. Its level input comes from Vapi `volume-level` events while the interviewer speaks, and from mic level while the user speaks; `speech-start`/`speech-end` say who is speaking. Colour is lavender for the interviewer and mint for the user.
- **Captions:**
  - Show Vapi `transcript` messages. Partial transcripts update the current line; final transcripts commit it.
  - Words blur in.
  - The caption box has a fixed height so nothing jumps.
- **Topic dots:** move on each `next_topic` call. If no call arrives, advance by elapsed time divided by 6.
- **Time left:** count down from `maxDurationSeconds` on the client. The server limit is the real one.
- **Buttons:**
  - **Mute** uses `vapi.setMuted`.
  - **Repeat question** uses `vapi.send` to ask the assistant to repeat its last question.
  - **Transcript** opens a side panel showing the final lines so far.
  - **End interview** calls `vapi.stop()`.
- When the call ends, call `createFeedback({ interviewId })`, show the "Writing your feedback…" state, then go to the report.

### 7.3 Feedback

**Who triggers it (my call).** The room calls `createFeedback` when the call ends. The report page also calls it on the server when it opens an interview that has `vapiCallId` but no feedback. That covers a tab closed right after the call. No webhook is needed. On Home, a row without feedback shows "Report not ready" and links to the report page, which then creates it.

**Topics that were not reached (my call).**
- They appear in "Topic By Topic" as muted "Not reached" rows, with no score, and are left out of all scores.
- Feedback is created only if at least one topic has a user answer. Otherwise the report says "Nothing was answered, so there is nothing to score", and the interview does not count (see 7.4).

Server action `createFeedback({ interviewId })`:
1. Check the session and ownership.
2. Fetch the call from Vapi using the stored `vapiCallId`. Read its messages (with `secondsFromStart`) and `recordingUrl`.
3. Gemini `generateObject` with the transcript and the topic list. It returns:
   - `verdict`: one honest sentence;
   - `categoryScores[5]`: the current five categories, kept as they are so older reports still render;
   - `topics[]`, each with:
     - `index`, `score`;
     - `summary`: the one-line verdict;
     - `answerQuote`: the user's words;
     - `weakPhrase`: a substring of `answerQuote` to highlight, or null;
     - `missing`;
     - `followUps[] = {question, handledWell, note}`;
     - `stronger`;
     - `startSec`, `endSec`: the topic boundaries.
4. Clamp every score to 0–100. `totalScore` is the mean of the category scores, as today. If `weakPhrase` doesn't appear in `answerQuote`, drop it.
5. Write the feedback document, using the same deterministic id rule as today.

Report page:
- Server-rendered.
- The replay bar uses the stored `recordingUrl` and seeks to `startSec`.
- The waveform is drawn from the audio once on the client (Web Audio decode → peaks). It's purely visual, so peaks are not stored.

### 7.4 Data model (Firestore)

**`interviews/{id}`** (who reads each field is in brackets):

| Field | Read by |
|---|---|
| `userId` | everything |
| `createdAt` | Home list, monthly count |
| `title` | Home, room, report |
| `level` | room, report |
| `source: {kind}` | Home row: "Job posting · 14 min" |
| `techstack` | question writing, report |
| `topics[{title, area, question}]` | room, assistant variables, feedback, Progress (by `area`) |
| `vapiCallId` | feedback |
| `retakeOf` | the root interview id, or absent; Home change since previous, progress |
| `callStartedAt` | the monthly count: set by `attachCall`; an interview counts only once its call has started |
| `durationSec` | Home row; taken from the Vapi call at feedback time |

Dropped: `questions` (replaced by `topics`), `type`, `amount`, `coverImage` (no reader in the new UI), `finalized` (always true, no reader). Older documents without `topics` render through a small adapter: one topic per old question.

**`feedback/{userId_interviewId}`**:

| Field | Notes |
|---|---|
| `interviewId`, `userId`, `createdAt` | |
| `totalScore` | |
| `categoryScores[5]` | |
| `verdict` | replaces `finalAssessment`; old docs show `finalAssessment` |
| `topics[]` | as in section 7.3 |
| `recordingUrl` | |

Dropped from new docs: `strengths`, `areasForImprovement`. Nothing in the new report reads them.

**Retake** makes a **new** interview document: same `topics`, `retakeOf` set to the root id, a new call and new feedback. History is kept without an attempts table.
- The Home "change since previous attempt" compares the score with the latest earlier interview that has the same `retakeOf` root.
- The Progress page is computed when it loads from the same two batched reads: interviews and feedback, joined in memory. The trend is the overall score per interview. By Category takes the first and latest scores. By Topic averages the topic scores grouped by `area`. "30 days" filters by `createdAt`. Nothing is precomputed or stored.
- Both come from the batched queries that already exist (`getInterviewsByUserId` and `getFeedbackMapByUserId`), so there are no new collections.

**Indexes:** the existing `interviews(userId ASC, createdAt DESC)` covers the Home list. The monthly `count()` (`where userId == x and callStartedAt >= monthStart`) needs a new index, `interviews(userId ASC, callStartedAt ASC)`. Add it to `firestore.indexes.json`.

**What counts toward the monthly limit (my call):** an interview counts once its call has started (`callStartedAt`). The limit is checked when an interview is created *and* again in `attachCall`, so an interview created but never started costs nothing. An interview where nothing was answered (7.3) is still counted, because the minutes were used.

**Retention:** recordings live in Vapi's storage. The builder must check how long Vapi keeps them and whether `recordingUrl` expires; see section 10.

### 7.5 Landing page

- Rebuild `landing.html` as `/` for signed-out visitors. Signed-in users get Home.
- Hero audio: commit `docs/design/candor/audio/line0..2.m4a` to `public/audio/` and serve them as files instead of base64. The word timings come from `timings.json`, which was generated by the RMS-envelope script used in the brainstorm. `gen.mjs` is kept so the clips can be regenerated.
- Each animated piece is a small client component; the rest is server components:
  - the blob;
  - the Start clip;
  - the reveal observer;
  - the chart draw-in;
  - the loader.
- The FAQ uses native `<details>`.
- The top bar links (How it works / Feedback / Pricing) scroll to sections on the page. The footer links only to other pages: Built by Mithun Chavan → mithunchavan.me, GitHub, Privacy, Terms.

## 8. Decided in the brainstorm (as the user decided them)

- Name: Candor. Domain: `candor.mithunchavan.me`. Logo: Living O. Favicon: Tile.
- Lavender palette. Oswald + Inter + IBM Plex Mono. No italic-serif "AI fonts", glossy orbs or sticker cards.
- Hero: tap the blob to hear it (no separate play button). Kokoro voice for the landing clips. Captions synced to the voice with a quick blur. The CTA never moves.
- Landing keeps the original How It Works / Feedback band / Grow sections; the scroll walkthrough was rejected. The Start section plays like a video, with no card and no working form.
- Loader: wordmark with the O drawing itself and the letters blurring in immediately.
- Footer: closing CTA centred, then a slim row of external links only, with tight vertical padding.
- Interview: a conversation with topics underneath; topic name and dots shown; follow-ups not labelled live.
- Free plan: **3 interviews a month, up to 15 minutes each** (constants). Pro shown as "Soon" with a waitlist.
- "Practise <area> →" starts a **short focused interview**: 3 topics, all in that area, up to **8 minutes**. It **counts as one** interview toward the monthly limit.
- A Progress page (`/progress`) exists, per `progress.html`.

## 9. Kokoro in the live interview (deferred)

Vapi supports a custom text-to-speech provider through a server URL. Using Kokoro live would mean hosting Kokoro (on a GPU, or a CPU that is fast enough) behind an HTTPS endpoint that streams audio with low latency. That adds a running service and its cost, which is too much for a portfolio project right now. For now, the landing clips use Kokoro and the live interviewer stays on Vapi's current voice. Revisit if the voices sounding different on the landing page and in the room becomes a problem.

## 10. Left to the builder

- Update the mock copy to the decided limits (3 a month, 15 minutes): "3 of 3 left this month", Pricing, and the FAQ answer.
- Check the exact shape of the Vapi call data (message timing field names, where `recordingUrl` lives, whether recording has to be enabled on the assistant) and how long recordings are kept. If URLs expire, store only `vapiCallId` and fetch the URL when the report is opened.
- Choose the retry and backoff for fetching a call that isn't ready yet. Suggested: 5 tries over about 20s, then an error state with a "Try again" button.
- Decide how the saved assistant is managed. Suggested: a small script, `scripts/sync-assistant.mjs`, that creates or updates it from a checked-in config, plus an env var `VAPI_ASSISTANT_ID`.
- Privacy: a short real page (what is stored, that calls are recorded through Vapi, how to ask for deletion), because the room links to it. Terms: a placeholder page.
- The waitlist button needs a target, such as a mailto link or a simple form.
