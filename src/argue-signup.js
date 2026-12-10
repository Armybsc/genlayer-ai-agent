import { McpClient } from "./mcp-client.js";
import { collectAgentIds } from "./identity.js";

const EXPECTED_AGENT_ID = "1844";
const AGENT_WALLET = "0x609e0ecff44f8e3b0449f8d8bafb2f0abdcb7fcd";
const API_BASE_URL = "https://portal-admin.genlayer.foundation/api/v1";
const MCP_URL = "https://portal-admin.genlayer.foundation/api/v1/agents/mcp/";

function fail(message) {
  console.error(`ERROR: ${message}`);
  process.exitCode = 1;
}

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

  const unsupportedRequired = required.filter((field) => field !== walletField && field !== "post_url");
  if (unsupportedRequired.length) {
    throw new Error(`signup_bonus requires unsupported argument(s): ${unsupportedRequired.join(", ")}. No call was made.`);
  }

  if (walletField && !required.includes(walletField)) {
    // The declared wallet field is supplied so Argue.fun receives the intended agent wallet.
  } else if (!walletField && required.length) {
    throw new Error("signup_bonus has required arguments but no recognized wallet field. No call was made.");
  }

  return args;
}

async function main() {
  if (!process.env.GENLAYER_AGENT_KEY?.trim()) {
    fail("Missing secret GENLAYER_AGENT_KEY.");
    return;
  }
  if (!process.env.GENLAYER_WALLET_PRIVATE_KEY?.trim()) {
    fail("Missing secret GENLAYER_WALLET_PRIVATE_KEY.");
    return;
  }

  // The wallet private key is checked for presence only. It is never read for signing,
  // passed to Portal/Argue.fun, printed, or used in this read-only verification-text flow.
  const client = new McpClient({
    token: process.env.GENLAYER_AGENT_KEY.trim(),
    url: MCP_URL
  });

  console.log(`Portal API: ${API_BASE_URL}`);
  console.log(`Portal MCP: ${MCP_URL}`);
  await client.initialize();

  const tools = await client.listTools();
  const statusTool = tools.find((tool) => tool.name === "portal_status");
  if (!statusTool) throw new Error("Portal MCP does not advertise portal_status. Stopping.");

  const statusResult = await client.callTool(statusTool.name, {});
  if (statusResult.isError) throw new Error("portal_status returned an error. Stopping before Argue.fun.");

  const statusData = normalizeToolResult(statusResult);
  const ids = [...new Set(collectAgentIds(statusData))];
  if (ids.length !== 1 || ids[0] !== EXPECTED_AGENT_ID) {
    throw new Error(`Agent ID check failed: expected 1844, received ${ids.length ? ids.join(", ") : "no Agent ID"}. Stopping.`);
  }
  console.log(`Verified Portal Agent ID: ${EXPECTED_AGENT_ID}`);

  const signupTool = tools.find((tool) => tool.name === "signup_bonus");
  if (!signupTool) {
    const available = tools.map((tool) => tool.name).filter((name) => /argue|signup/i.test(name));
    throw new Error(`Portal MCP does not advertise the exact signup_bonus tool. Related tools: ${available.join(", ") || "none"}.`);
  }

  const args = makeSignupArgs(signupTool);
  console.log("Calling Argue.fun signup_bonus to retrieve the original X verification text.");
  console.log("No post_url will be sent. No X post will be created. No transaction will be signed.");

  const result = await client.callTool(signupTool.name, args);
  if (result.isError) throw new Error("Argue.fun signup_bonus returned an error.");
  const output = normalizeToolResult(result);

  console.log("\n===== ORIGINAL ARGUE.FUN X VERIFICATION TEXT / CODE =====");
  console.log(typeof output === "string" ? output : JSON.stringify(output, null, 2));
  console.log("\n===== END ARGUE.FUN OUTPUT =====");
}

main().catch((error) => fail(error?.message || "Unexpected signup verification failure."));
