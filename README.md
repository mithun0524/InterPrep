# Candor

Candor is an AI mock-interview app. Paste a job posting (or a role and level, or a resume), talk through the interview out loud with a voice interviewer, then get a scored report with the exact moments to fix. A progress page tracks scores by topic over time.

Live at https://candor.mithunchavan.me

## What it does

- Interview from a job posting, a role and level, or a resume PDF. Up to 15 minutes, 6 topics.
- Short practice sessions on one weak area. Up to 8 minutes, 3 topics.
- Report with an overall score, category scores, per-topic quotes, follow-ups and a stronger answer, with the recording linked to each moment.
- Progress by topic across interviews.
- Free tier: 3 interviews a month (UTC month).

## Stack

- Next.js 15, React 19, TypeScript, Tailwind CSS v4
- Firebase Auth and Firestore (Admin SDK, server only)
- Vapi for voice, Google Gemini for question generation and feedback
- Zod, React Hook Form, Vitest

## Setup

Going to production? Follow [SETUP.md](SETUP.md).

Requires Node 22 or newer.

1. Install and configure.
```bash
git clone https://github.com/mithun0524/InterPrep.git
cd InterPrep
npm install
cp .env.example .env.local
```
Fill in `.env.local`. Each variable is described in `.env.example`.

2. Deploy the Firestore indexes and rules (once per Firebase project).
```bash
npx firebase-tools deploy --only firestore
```
The rules deny direct client access; all data goes through the server.

3. Create the Vapi assistants (see Vapi setup below) and set their ids in `.env.local`.

4. Run it.
```bash
npm run dev
npm test
```

## Sign-in setup

In the Firebase console, open Authentication > Sign-in method and turn on:

- **Email/Password** (also covers "Forgot password?" reset emails).
- **Google**: no extra keys needed.
- **GitHub**: create a GitHub OAuth app (Settings > Developer settings > OAuth Apps), paste its client ID and secret into Firebase, and set the app's callback URL to the one Firebase shows.

Then add your domain (for example `candor.mithunchavan.me`) under Authentication > Settings > Authorized domains, or the Google and GitHub pop-ups will refuse to open.

## Vapi setup

1. Create a Vapi private key and run the sync script once. On Node 22 add `--experimental-strip-types`.
```bash
VAPI_PRIVATE_KEY=... node scripts/sync-assistant.mjs
```
   It creates the interview (15 min) and practice (8 min) assistants and prints their ids. To update existing ones, pass `--interview-id` and `--practice-id`. `--dry-run` prints the configs without calling the API.
2. Put the ids in `.env.local`: `NEXT_PUBLIC_VAPI_ASSISTANT_ID` and `NEXT_PUBLIC_VAPI_PRACTICE_ASSISTANT_ID`.
3. In the Vapi dashboard, lock the public key to your site's origin (`https://candor.mithunchavan.me`) so it cannot be used elsewhere.

## Brand

Design mocks and brand assets live in `docs/design/candor/`. Display type is Oswald, text is Inter, mono is IBM Plex Mono.

## License

MIT. Author: [@mithun0524](https://github.com/mithun0524)
