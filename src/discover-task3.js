import { McpClient } from "./mcp-client.js";
import { collectAgentIds } from "./identity.js";

const EXPECTED_AGENT_ID = "1844";
const token = process.env.GENLAYER_AGENT_KEY?.trim();
const url = "https://points-admin.genlayer.foundation/api/v1/agents/mcp/";
if (!token) throw new Error("Missing GENLAYER_AGENT_KEY.");
const client = new McpClient({ token, url });
await client.initialize();
const tools = await client.listTools();
const statusTool = tools.find((tool) => tool.name === "portal_status");
if (!statusTool) throw new Error("Live MCP does not advertise portal_status.");
const result = await client.callTool(statusTool.name, {});
if (result.isError) throw new Error("portal_status failed.");
function parse(value) {
  if (typeof value !== "string") return value;
  try { return JSON.parse(value); } catch { return value; }
}
const status = result.structuredContent ?? (result.content ?? []).filter(x => x.type === "text").map(x => parse(x.text));
const ids = [...new Set(collectAgentIds(status))];
if (ids.length !== 1 || ids[0] !== EXPECTED_AGENT_ID) {
  throw new Error("Expected agent.id 1844, got " + (ids.join(", ") || "none") + "; no task action performed.");
}
console.log("=== VERIFIED AGENT 1844 STATUS ===");
console.log(JSON.stringify(status, null, 2));
console.log("=== LIVE MCP TOOL CATALOG ===");
console.log(JSON.stringify(tools.map(({name,description,inputSchema})=>({name,description,inputSchema})),null,2));
console.log("Read-only discovery only. No task tool called, no wallet accessed, no transaction signed.");
