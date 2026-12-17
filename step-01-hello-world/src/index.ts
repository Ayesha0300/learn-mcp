import { createMcpHandler } from "agents/mcp/server";
import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

function createServer() {
  const server = new McpServer({
    name: "learn-mcp-step-01",
    version: "1.0.0",
  });

  server.registerTool(
    "greet",
    {
      description: "Return a friendly greeting for the given person's name.",
      inputSchema: {
        name: z.string().min(1).describe("The name of the person to greet."),
      },
    },
    async ({ name }) => {
      return {
        content: [
          {
            type: "text",
            text: `Hello, ${name}! Welcome to your remote MCP server on Cloudflare Workers.`,
          },
        ],
      };
    }
  );

  server.registerTool(
    "get_time",
    {
      description:
        "Return the current date and time, optionally formatted for a specific IANA timezone (for example, Asia/Karachi or UTC).",
      inputSchema: {
        timezone: z
          .string()
          .optional()
          .describe("Optional IANA timezone name, e.g. Asia/Karachi. Defaults to UTC."),
      },
    },
    async ({ timezone }) => {
      const tz = timezone?.trim() || "UTC";
      try {
        const now = new Date();
        const formatted = new Intl.DateTimeFormat("en-US", {
          timeZone: tz,
          dateStyle: "full",
          timeStyle: "long",
        }).format(now);

        return {
          content: [
            {
              type: "text",
              text: `Current time (${tz}): ${formatted}`,
            },
          ],
        };
      } catch {
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: `Invalid IANA timezone: "${tz}". Try something like "Asia/Karachi" or "UTC".`,
            },
          ],
        };
      }
    }
  );

  return server;
}

const handler = createMcpHandler(createServer, { route: "/mcp" });

export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext) {
    return handler(request, env, ctx);
  },
};
