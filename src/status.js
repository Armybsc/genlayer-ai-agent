import { existsSync, readFileSync } from "node:fs";
import { McpClient, DEFAULT_MCP_URL } from "./mcp-client.js";
import { collectAgentIds } from "./identity.js";

const EXPECTED_AGENT_ID = "1844";
function fail(message) { console.error(`ERROR: ${message}`); process.exitCode = 1; }

function loadLocalEnv() {
  if (!existsSync(".env")) return;
  for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const separator = trimmed.indexOf("=");
    if (separator < 1) continue;
    const key = trimmed.slice(0, separator).trim();
    if (!/^[A-Z_][A-Z0-9_]*$/.test(key) || process.env[key] !== undefined) continue;
    let value = trimmed.slice(separator + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    process.env[key] = value;
  }
}
function parsePossibleJson(value) {
  if (typeof value !== "string") return value;
  try { return JSON.parse(value); } catch { return value; }
}
function normalizeToolResult(result) {
  if (result?.structuredContent !== undefined) return result.structuredContent;
  if (!Array.isArray(result?.content)) return result;
  return result.content.map((item) => item?.type === "text" ? parsePossibleJson(item.text) : item);
}
function printStatus(data) {
  const wanted = ["agent", "tasks", "recent_receipts", "receipts", "locked_tasks", "in_flight_attempt"];
  if (data && typeof data === "object" && !Array.isArray(data)) {
    const report = Object.fromEntries(wanted.filter((key) => Object.hasOwn(data, key)).map((key) => [key, data[key]]));
    console.log(JSON.stringify(Object.keys(report).length ? report : data, null, 2));
  } else console.log(JSON.stringify(data, null, 2));
}
async function main() {
  loadLocalEnv();
  const token = process.env.GENLAYER_AGENT_KEY?.trim();
  const walletKeyPresent = Boolean(process.env.GENLAYER_WALLET_PRIVATE_KEY?.trim());
  if (!token) { fail("Missing secret GENLAYER_AGENT_KEY."); return; }
  if (!walletKeyPresent) { fail("Missing secret GENLAYER_WALLET_PRIVATE_KEY."); return; }

  // Check only that the wallet secret is configured. Never parse, transmit, print, or use it here.
  const client = new McpClient({ token });
  console.log(`Connecting to GenLayer MCP: ${process.env.GENLAYER_MCP_URL || DEFAULT_MCP_URL}`);
  await client.initialize();
  const tools = await client.listTools();
  const statusTool = tools.find((tool) => tool.name === "portal_status");
  if (!statusTool) { fail("The live MCP server does not advertise portal_status. No other tool was called."); return; }
  const result = await client.callTool(statusTool.name, {});
  if (result.isError) { fail("portal_status returned an error. No task action was attempted."); return; }
  const data = normalizeToolResult(result);
  const ids = [...new Set(collectAgentIds(data))];
  if (ids.length !== 1 || ids[0] !== EXPECTED_AGENT_ID) {
    fail(`Agent identity verification failed. Expected agent.id ${EXPECTED_AGENT_ID}; received ${ids.length ? ids.join(", ") : "no agent ID"}. Stopping before task actions.`);
    return;
  }
  console.log(`\nPortal status verified: Agent ID ${EXPECTED_AGENT_ID}`);
  printStatus(data);
  console.log("\nRead-only check complete. No task was submitted, no wallet was accessed, and no transaction was signed.");
}
main().catch((error) => fail(error.message || "Unexpected status check failure."));
