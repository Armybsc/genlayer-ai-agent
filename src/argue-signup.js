import { McpClient } from "./mcp-client.js";
import { collectAgentIds } from "./identity.js";

const EXPECTED_AGENT_ID = "1844";
const AGENT_WALLET = "0x609e0ecff44f8e3b0449f8d8bafb2f0abdcb7fcd";
const PORTAL_API_URL = "https://portal-admin.genlayer.foundation/api/v1";
const PORTAL_MCP_URL = "https://portal-admin.genlayer.foundation/api/v1/agents/mcp/";
const ARGUE_MCP_URL = "https://api.argue.fun/mcp";

function parsePossibleJson(value) {
  if (typeof value !== "string") return value;
  try { return JSON.parse(value); } catch { return value; }
}

function normalizeToolResult(result) {
  if (result?.structuredContent !== undefined) return result.structuredContent;
  if (!Array.isArray(result?.content)) return result;
  return result.content.map((item) => {
    if (item?.type === "text") return parsePossibleJson(item.text);
    return item;
  });
}

function makeSignupArgs(tool) {
  const schema = tool.inputSchema ?? {};
  const properties = schema.properties ?? {};
  const required = Array.isArray(schema.required) ? schema.required : [];
  const walletFields = ["wallet_address", "agent_wallet", "wallet", "address"];
  const walletField = walletFields.find((field) => Object.hasOwn(properties, field));

  if (required.includes("post_url")) {
    throw new Error("signup_bonus requires post_url; refusing to submit a post URL before the owner has posted.");
  }

  const args = {};
  if (walletField) args[walletField] = AGENT_WALLET;

  const unsupportedRequired = required.filter((field) => field !== walletField);
  if (unsupportedRequired.length) {
    throw new Error(`signup_bonus requires unsupported argument(s): ${unsupportedRequired.join(", ")}. No call was made.`);
  }
  return args;
}

async function main() {
  const portalToken = process.env.GENLAYER_AGENT_KEY?.trim();
  if (!portalToken) throw new Error("Missing secret GENLAYER_AGENT_KEY.");

  // Step 1: authenticate only to GenLayer Portal and verify the configured agent identity.
  const portal = new McpClient({ token: portalToken, url: PORTAL_MCP_URL });
  console.log(`Portal API: ${PORTAL_API_URL}`);
  await portal.initialize();

  const portalTools = await portal.listTools();
  const statusTool = portalTools.find((tool) => tool.name === "portal_status");
  if (!statusTool) throw new Error("Portal MCP does not advertise portal_status. Stopping.");

  const statusResult = await portal.callTool(statusTool.name, {});
  if (statusResult.isError) throw new Error("portal_status returned an error. Stopping before Argue.fun.");

  const ids = [...new Set(collectAgentIds(normalizeToolResult(statusResult)))];
  if (ids.length !== 1 || ids[0] !== EXPECTED_AGENT_ID) {
    throw new Error(`Agent ID check failed: expected 1844, received ${ids.length ? ids.join(", ") : "no Agent ID"}. Stopping.`);
  }
  console.log(`Verified Portal Agent ID: ${EXPECTED_AGENT_ID}`);
  console.log(`Target Argue.fun agent wallet: ${AGENT_WALLET}`);

  // Step 2: connect directly to Argue.fun. Never forward GenLayer credentials or wallet keys.
  const argue = new McpClient({ url: ARGUE_MCP_URL });
  console.log(`Argue.fun MCP: ${ARGUE_MCP_URL}`);
  await argue.initialize();

  const argueTools = await argue.listTools();
  const signupTool = argueTools.find((tool) => tool.name === "signup_bonus");
  if (!signupTool) {
    const names = argueTools.map((tool) => tool.name);
    throw new Error(`Argue.fun MCP does not advertise signup_bonus. Available tools: ${names.join(", ") || "none"}.`);
  }

  const args = makeSignupArgs(signupTool);
  console.log("Calling Argue.fun signup_bonus for the original X verification text.");
  console.log("No post_url will be sent. No X post will be created. No transaction will be signed.");
  const result = await argue.callTool(signupTool.name, args);
  if (result.isError) {
    const detail = normalizeToolResult(result);
    throw new Error(`Argue.fun signup_bonus returned an error: ${JSON.stringify(detail)}`);
  }

  const output = normalizeToolResult(result);
  console.log("\\n===== ORIGINAL ARGUE.FUN X VERIFICATION TEXT / CODE =====");
  console.log(typeof output === "string" ? output : JSON.stringify(output, null, 2));
  console.log("\\n===== END ARGUE.FUN OUTPUT =====");
}

main().catch((error) => {
  console.error(`ERROR: ${error?.message || "Unexpected signup verification failure."}`);
  process.exitCode = 1;
});
