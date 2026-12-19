# Crystal People Lite — technical note

**Scope.** A browser-based monthly check-in for a fictional 20-person team. Managers select an employee and month, score output quality, attendance and teamwork (1–5), add feedback, and save. Employees see their own scores and feedback in reverse chronological order.

**Architecture.** React and Vite serve the UI. A Supabase Edge Function validates demo session tokens and role, then reads or writes Supabase Postgres. The composite primary key is workspace + employee + month. Repeated saves update the same review. Database checks enforce score ranges; each save records its UTC timestamp. History is fetched from the server, not browser storage.

**Isolation.** An opaque, random workspace capability keeps independent reviewer sessions separate. Login issues one-hour role tokens, stored only as hashes in the database. The function derives employee access from the token; anonymous table access is revoked and RLS is enabled. Open demo login is intentional and all records must be fictional. It is not production HR authentication.

**AI.** A manager can ask Groq to turn a rough comment into one actionable coaching step. Only the comment is sent, with basic contact-detail redaction; names, employee IDs and scores are not included as separate fields. The manager can edit or dismiss the suggestion, and only explicit Save writes the review. An AI error never prevents manual work.

**Next.** Add company SSO and manager-to-team membership, an audit trail and review locking. Evaluate suggestions on anonymised examples for specificity, factual grounding, and bias; expand rate limits and data-retention controls before onboarding real users.
