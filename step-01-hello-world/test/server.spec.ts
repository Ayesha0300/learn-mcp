import { describe, it, expect } from "vitest";

const MCP_URL = "https://learn-mcp-step-01.ayesha-bashir.workers.dev/mcp";

async function callGreet(name: string) {
  const res = await fetch(MCP_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: "greet", arguments: { name } },
    }),
  });
  return res.text();
}

describe("learn-mcp-step-01 live server", () => {
  it("handles 20 concurrent greet calls without mixing responses", async () => {
    const names = Array.from({ length: 20 }, (_, i) => `User-${i + 1}`);
    const results = await Promise.all(names.map((n) => callGreet(n)));

    results.forEach((body, i) => {
      expect(body).toContain(`Hello, ${names[i]}!`);
    });
  }, 15000);
});
