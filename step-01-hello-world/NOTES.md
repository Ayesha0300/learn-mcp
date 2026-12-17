# Step 01: Hello World (Remote MCP Server)

## Live Endpoint
- **URL:** https://learn-mcp-step-01.ayesha-bashir.workers.dev/mcp
- **Transport:** Streamable HTTP (stateless `createMcpHandler`)

## Tools
- `greet(name)`: Returns a greeting message.
- `get_time(timezone?)`: Returns the current date/time (defaults to `UTC`, tested with `Asia/Karachi`).

## Commands
- `npm run typecheck` — Generate Worker types and typecheck with TypeScript
- `npm run dev` — Run locally at `http://localhost:8787/mcp`
- `npm run deploy` — Deploy to Cloudflare Workers

## Verification
- Verified locally with MCP Inspector (`greet` and `get_time`).
- Deployed to Cloudflare Workers and connected to Claude custom connector (`Ayesha-bashir MCP`).
- Both tools tested live inside a Claude chat.
