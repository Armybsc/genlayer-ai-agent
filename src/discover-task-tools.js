import { McpClient } from "./mcp-client.js";
import { collectAgentIds } from "./identity.js";

const EXPECTED_AGENT_ID = "1844";
const token = process.env.GENLAYER_AGENT_KEY?.trim();
if (!token) throw new Error("Missing GENLAYER_AGENT_KEY.");
const client = new McpClient({ token });
await client.initialize();
const tools = await client.listTools();
const statusTool = tools.find((tool) => tool.name === "portal_status");
if (!statusTool) throw new Error("Live MCP does not advertise portal_status; stopping.");
const statusResult = await client.callTool(statusTool.name, {});
if (statusResult.isError) throw new Error("portal_status returned an error; stopping.");
function parse(value) {
  if (typeof value !== "string") return value;
  try { return JSON.parse(value); } catch { return value; }
}
const status = statusResult.structuredContent ??
  (statusResult.content ?? []).filter(x => x.type === "text").map(x => parse(x.text));
const ids = [...new Set(collectAgentIds(status))];
if (ids.length !== 1 || ids[0] !== EXPECTED_AGENT_ID) {
  throw new Error(`Expected agent.id 1844, received ${ids.join(", ") || "none"}; stopping before task tools.`);
}
console.log("=== VERIFIED PORTAL STATUS: AGENT 1844 ===");
console.log(JSON.stringify(status, null, 2));
const toolNames = new Set(tools.map((tool) => tool.name));
async function callReadOnly(name, args = {}) {
  if (!toolNames.has(name)) throw new Error(`Required live MCP tool ${name} is not advertised; stopping.`);
  const result = await client.callTool(name, args);
  if (result.isError) throw new Error(`${name} returned an error: ${JSON.stringify(result.content ?? result)}`);
  const value = result.structuredContent ??
    (result.content ?? []).filter(x => x.type === "text").map(x => parse(x.text));
  console.log(`\\n=== ${name} ===`);
  console.log(JSON.stringify(value, null, 2));
}
await callReadOnly("wizard_state", {});
const receipts = Array.isArray(status?.receipts) ? status.receipts : [];
const wizardReceipt = receipts.find((receipt) => receipt.task === "wizard" && receipt.attempt_id);
if (wizardReceipt) await callReadOnly("wizard_attempt_status", { attempt_id: Number(wizardReceipt.attempt_id) });
await callReadOnly("odyssey_state", {});
console.log("\n=== LIVE MCP TOOL CATALOG ===");
console.log(JSON.stringify(tools.map(({ name, description, inputSchema }) => ({
  name, description, inputSchema
})), null, 2));
console.log("\nNo task tool was called and no wallet key was read or used.");

// Read-only status refresh.
