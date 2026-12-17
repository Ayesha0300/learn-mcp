https://learn-mcp-step-03.ayesha-bashir.workers.dev/mcp

# Step 03 Notes — Resources and Prompts

- Deployed worker: `learn-mcp-step-03`
- KV namespace binding: `NOTES` (`c41c00c8d6b74a2b8945168fccb971ec`)
- Resource template: `note://{id}` (exposes each note as read-only `text/plain` content and sends `notifications/resources/list_changed` on note creation or deletion)
- Prompt: `summarize_notes` (optional `tag` argument: `general`, `follow-up`, `pricing`, `order`, or `all`)
- Tools retained: `list_notes`, `get_note`, `create_note`, `delete_note`

## Client Testing Observations
- **ChatGPT (custom MCP plugin):** Successfully connected to `https://learn-mcp-step-03.ayesha-bashir.workers.dev/mcp` with No authentication. Tool execution works cleanly (created note `karachi-foods-friday-price-l-o6r4t` for Karachi Foods / Ali with tag `pricing`). Resource/prompt UI pickers are not exposed separately in this ChatGPT flow, so keeping tools (`list_notes`, `get_note`) ensures every client can still access the same note data.
- **Claude / MCP Inspector:** Verified resource template (`note://{id}`) and prompt (`summarize_notes`) design alongside the tools.

## Tool, Resource, or Prompt?

| Feature | Primitive | Why It Belongs Here |
| --- | --- | --- |
| `create_note`, `delete_note` | Tool | Mutate persistent state in KV with side effects, annotations, and arguments chosen/filled during task execution. |
| `list_notes`, `get_note` | Tool | Model-controlled lookups/filtering (`customer`, `limit`, `id`) that remain reliable across clients even when resource UIs vary. |
| `note://{id}` | Resource Template | Read-only note content at a stable URI that the host app or user can read and attach to a conversation without side effects. |
| `summarize_notes` | Prompt | User-selected message template (with optional `tag`) that guides the model to summarize notes using the available tools/resources. |

## Prompts Today vs. Skills Over MCP (Step 10)
MCP prompts remain in the specification as user-selected message templates (often triggered from a menu or slash command with arguments), but they are rarely used today because client UI support is uneven and static prompt text cannot adaptively pull detailed playbooks on its own. Skills served over MCP (`skill://` resources read on demand) work better because the model decides when a task needs that procedure, loads the relevant instructions into context only when needed, and works consistently across MCP clients.

## Reflection
1. Learned: How MCP splits control across tools (model-chosen), resources (app/user-attached data at URIs like `note://{id}`), and prompts (user-chosen templates), plus how list-changed notifications notify open listeners.
2. Hard & solved: Created a dedicated KV namespace (`c41c00c8d6b74a2b8945168fccb971ec`) so Step 03 stays isolated from Step 02, and verified typechecking, deployment, and live ChatGPT testing cleanly.
3. Next on my own: Practice Step 03 scenario questions and explore Step 04 authorization with Better Auth and D1.
