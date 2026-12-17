https://learn-mcp-step-02.ayesha-bashir.workers.dev/mcp

# Step 02 Notes — Stockroom Tool Design & Cloudflare KV

- Deployed worker: `learn-mcp-step-02`
- KV namespace binding: `NOTES` (`3d9953431de64ca2aee5ea7aba754a7b`)
- Tools implemented: `list_notes`, `get_note`, `create_note`, `delete_note`
- Comparison artifacts: `src/bad-tool.ts` and `DESIGN_COMPARISON.md`
- Verified tool selection and KV persistence in Claude and ChatGPT (`claude.png`, `chatgpt.png`)

## Reflection
1. Learned: Clear tool names/descriptions, tight Zod schemas, safety annotations (`readOnlyHint`, `destructiveHint`), structured outputs, and recoverable errors help models pick and use tools reliably while Workers KV keeps state shared across stateless requests.
2. Hard & solved: Fixed the TypeScript `McpServerFactory` signature mismatch in `src/index.ts` and set ChatGPT MCP authentication to no auth so the server connected cleanly.
3. Next on my own: Explore MCP resources and prompts in Step 03 and practice more CCDV-F 1.1 scenario questions.
