# AI coaching draft

The manager picks a coaching focus and supplies a fictional observation. Groq drafts two editable parts: employee-facing feedback, and a practical action with a way to check progress. The service sends the chosen metric’s label and a redacted fictional comment, not numerical ratings, identities, or review history. The manager can edit the source, dismiss the draft, or copy it into the review for further editing. Only Save monthly review persists anything. Employees see only the final saved review.

The model is instructed not to invent examples, score or rank an employee, or make employment decisions. Managers must still check the output against their observations. Review can be saved manually when the provider fails or rate-limits.

Before any real-data use: evaluate specificity, unsupported claims and bias on anonymised examples; add production login, team permissions, and change history. Never enter real employee information in this demo.
