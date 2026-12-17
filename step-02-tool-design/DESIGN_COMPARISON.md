# Good vs. Bad Tool Design Comparison

## Bad Tool (`src/bad-tool.ts`: `do_note_thing`)
- **Vague name (`do_note_thing`):** Does not match natural requests like "log a call note for Karachi Foods" or "delete that note". In clients that search tool names/descriptions on demand, it is easily missed or misapplied.
- **Weak description (`"Does stuff with notes."`):** Gives no guidance on *when* to call the tool, what side effects occur, or how to recover from mistakes.
- **Loose input schema (`input: z.any()`, `mode: z.string()`):** Allows invalid payloads, typos in `mode`, or huge strings that fail late or confuse the model.
- **Missing annotations & structured output:** The host cannot tell if a call is read-only or destructive, and downstream consumers get only plain text instead of typed `structuredContent`.

## Good Toolset (`src/index.ts`: `list_notes`, `get_note`, `create_note`, `delete_note`)
- **Clear, intent-specific names & descriptions:** Each tool has a distinct job and states clearly when to use it.
- **Tight Zod schemas:** Required fields, length limits (`min`/`max`), `.trim()`, and `z.enum(...)` constrain inputs early before handler logic runs.
- **Safety annotations:** `readOnlyHint: true` on `list_notes` and `get_note`; `destructiveHint: true` on `delete_note` so hosts can prompt for confirmation when needed.
- **Structured output + recoverable errors:** Returns both a concise text summary and `structuredContent`, and returns actionable `isError: true` messages (for example, suggesting `list_notes` when an ID is not found).
