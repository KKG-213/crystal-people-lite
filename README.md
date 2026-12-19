# Crystal People Lite

A React and Supabase prototype for monthly employee check-ins. All names and example reviews are fictional.

## Reviewer walkthrough

1. Choose **Manager**, then **Enter demo**. Select a team member and month, set the three ratings, and add a comment such as “Handover notes tend to miss changes to stock counts.”
2. Click **Suggest next step** to request an editable coaching action (requires the hosted AI secret). Review, change, use, or dismiss the suggestion. Click **Save monthly review**.
3. In the same tab, choose **Switch role → Employee**, select the same fictional employee, and confirm the saved review. Refresh to verify persistence. Select a different employee on the login screen to try a different timeline.

## Local development
```sh
npm ci
cp .env.example .env
# Edit VITE_CRYSTAL_API_URL to point to your deployed Edge Function.
npm run dev
npm run build
```

Apply the SQL migration in `supabase/migrations` in a new Supabase project. Deploy `supabase/functions/crystal-people` with the gateway JWT check disabled for its demo bootstrap endpoint; the function validates its own short-lived opaque role tokens before any read or write. Add your allowed frontend origin as `CRYSTAL_ALLOWED_ORIGINS` (comma-separated if needed). Set `GROQ_API_KEY` only in Supabase Edge Function Secrets. Optionally set `GROQ_MODEL`; the default is `qwen/qwen3.8-27b`, with GPT-OSS 20B as a fallback.

## Data and limits

- One review per demo workspace, employee, and month; saving it again updates the same row. Scores are constrained to integers 1–5.
- Fictional reviewer workspaces are separated using a random tab-scoped workspace capability. Server-issued tokens are role-bound, hashed at rest and expire after one hour. Employees are always scoped to the profile in their token, not the requested employee ID.
- RLS is enabled and direct anonymous table access is revoked. Only the Edge Function queries Supabase. The two initial sample rows are not counted as test submissions.
- This is a deliberately open demo, not a production HR system. A visitor can choose any fictional demo role within their workspace. Do not enter actual employee information. Production needs SSO, manager-to-team mapping, audit history, retention and stronger abuse controls.
- [One-page technical note](docs/technical-note.md) · [AI rationale](docs/ai-rationale.md)
