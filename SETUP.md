# Going live with Candor

Steps to take this branch to production at candor.mithunchavan.me. Do them in order: steps 1 to 4 must be done before `main` gets this code, because `main` deploys straight to production.

## 1. Firestore index (required, or Home breaks)

Candor counts interviews per month with a new index on `interviews (userId, callStartedAt)`. Without it, every signed-in page errors.

```bash
npx firebase-tools login
npx firebase-tools use <your-firebase-project-id>
npx firebase-tools deploy --only firestore
```

The index takes a few minutes to build. Check it shows **Enabled** in Firebase console > Firestore > Indexes.

## 2. Vapi assistants (required, or no report gets scored)

Reports are only scored for calls made by Candor's own two assistants.

```bash
export VAPI_PRIVATE_KEY=<Vapi dashboard > API Keys > private key>
node scripts/sync-assistant.mjs
```

It prints two ids. Re-running with `--interview-id ID --practice-id ID` updates the same assistants instead of making new ones.

## 3. Vercel environment variables

Vercel > Project > Settings > Environment Variables, for Production and Preview:

| Variable | Value |
|---|---|
| `VAPI_PRIVATE_KEY` | Vapi private key (server only) |
| `NEXT_PUBLIC_VAPI_ASSISTANT_ID` | interview assistant id from step 2 |
| `NEXT_PUBLIC_VAPI_PRACTICE_ASSISTANT_ID` | practice assistant id from step 2 |

The Firebase, Gemini and `NEXT_PUBLIC_VAPI_WEB_TOKEN` variables from before still apply; `.env.example` lists all of them.

## 4. Sign-in providers

Firebase console > Authentication > Sign-in method, turn on:

- **Email/Password**. This also sends the "Forgot password?" emails.
- **Google**. No extra keys.
- **GitHub**. Create an OAuth app at GitHub > Settings > Developer settings > OAuth Apps, paste its client id and secret into Firebase, and use the callback URL Firebase shows.

Then Authentication > Settings > Authorized domains: add `candor.mithunchavan.me`.

## 5. Domain and Vapi key

- Vercel > Project > Settings > Domains: add `candor.mithunchavan.me` and set the DNS record Vercel shows.
- Vapi dashboard > API Keys > public key: restrict allowed origins to `https://candor.mithunchavan.me`.

## 6. Check on a preview deploy, then ship

Push this branch and open its Vercel preview. Sign up, start an interview, and check:

- [ ] Sign up with email lands on Home. Google and GitHub buttons open and sign you in.
- [ ] Start an interview, answer one question, end it. The report appears with a score.
- [ ] Press End while the call is still connecting. You land back on a usable room.
- [ ] Captions appear in order, and the topic changes when the interviewer moves on.
- [ ] The replay plays on the report page.
- [ ] Start and end a call without answering. Home shows "Nothing answered".

When all pass, merge into `main`:

```bash
git checkout main
git merge --no-ff design/candor-project1
git push origin main
```

## If something breaks after shipping

`git revert -m 1 <merge commit>` on `main` and push. Interviews created by Candor use a new format, so the old app may not show them correctly; reverting is for getting the site up, not a long-term state.
