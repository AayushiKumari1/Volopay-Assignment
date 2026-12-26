// Tools that Claude can call. No AI API is used here: only normal database work.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";
import { Request, requestShape, createRequest, findById } from "./store.js";

const reply = (data) => ({ content: [{ type: "text", text: JSON.stringify(data) }] });

function buildServer(baseUrl) {
  const server = new McpServer({ name: "changelog", version: "1.0.0" });

  server.registerTool("create_change_request", {
    description: "Save client feedback as a DRAFT change request. Split it into separate items. The user reviews and publishes it in the dashboard.",
    inputSchema: requestShape,
  }, async (input) => {
    const doc = await createRequest(input, "claude");
    return reply({ id: doc.id, status: "draft", review: `${baseUrl}/#/r/${doc.id}` });
  });

  server.registerTool("list_change_requests", {
    description: "List the 50 most recently updated change requests with decision counts.",
    inputSchema: {},
  }, async () => {
    const docs = await Request.find().sort("-updatedAt").limit(50);
    return reply(docs.map((d) => ({
      id: d.id, client: d.client, title: d.title, published: d.published,
      approved: d.items.filter((i) => i.decision === "approved").length,
      rejected: d.items.filter((i) => i.decision === "rejected").length,
      total: d.items.length,
    })));
  });

  server.registerTool("get_change_request", {
    description: "Read one change request, including the client's decisions and comments.",
    inputSchema: { id: z.string() },
  }, async ({ id }) => {
    const d = await findById(id);
    return reply({
      client: d.client, title: d.title, dueDate: d.dueDate, published: d.published,
      items: d.items.map((i) => ({
        title: i.title, description: i.description, priority: i.priority,
        decision: i.decision, comment: i.comment,
      })),
    });
  });

  return server;
}

export async function handleMcp(req, res, baseUrl) {
  const server = buildServer(baseUrl);
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  res.on("close", () => { transport.close(); server.close(); });
  await server.connect(transport);
  await transport.handleRequest(req, res, req.body);
}
