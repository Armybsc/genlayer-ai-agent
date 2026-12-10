import { McpClient } from "./mcp-client.js";
import { collectAgentIds } from "./identity.js";
import { makeSignupArgs } from "./argue-signup-args.js";

const EXPECTED_AGENT_ID = "1844";
const AGENT_WALLET = "0x609e0ecff44f8e3b0449f8d8bafb2f0abdcb7fcd";
const PORTAL_API_URL = "https://portal-admin.genlayer.foundation/api/v1";
const PORTAL_MCP_URL = "https://portal-admin.genlayer.foundation/api/v1/agents/mcp/";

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

function getArgueProfileUrl() {
  const raw = process.env.ARGUE_MCP_URL?.trim();
  if (!raw) throw new Error("Missing ARGUE_MCP_URL secret. Configure the named MCP URL copied from the Argue.fun Agents page after pairing and approval.");
  let url;
  try { url = new URL(raw); } catch { throw new Error("ARGUE_MCP_URL is not a valid URL."); }
  if (url.protocol !== "https:" || url.hostname !== "api.argue.fun" || url.pathname !== "/mcp" || !url.searchParams.get("profile")) {
    throw new Error("ARGUE_MCP_URL must be the HTTPS named profile endpoint copied from Argue.fun Agents (api.argue.fun/mcp?profile=...). The unprofiled public MCP endpoint is read-only for this workflow.");
  }
  return url.toString();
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

  // Step 2: use only the named, owner-approved Argue.fun profile endpoint.
  // Never forward GenLayer credentials or wallet keys to Argue.fun.
  const argue = new McpClient({ url: getArgueProfileUrl() });
  console.log("Using the owner-configured Argue.fun named profile MCP endpoint.");
  await argue.initialize();

  const argueTools = await argue.listTools();
  const signupTool = argueTools.find((tool) => tool.name === "signup_bonus");
  if (!signupTool) {
    const names = argueTools.map((tool) => tool.name);
    throw new Error(`Argue.fun profile MCP does not advertise signup_bonus. Available tools: ${names.join(", ") || "none"}.`);
  }

  const postUrl = process.env.ARGUE_POST_URL?.trim() || undefined;
  if (postUrl) {
    let parsed;
    try { parsed = new URL(postUrl); } catch { throw new Error("ARGUE_POST_URL must be the public URL of the owner's already-published X post."); }
    if (parsed.protocol !== "https:" || !["x.com", "www.x.com", "twitter.com", "www.twitter.com"].includes(parsed.hostname) || !/\/status\/\d+/.test(parsed.pathname)) {
      throw new Error("ARGUE_POST_URL must be a public X/Twitter status URL. No call was made.");
    }
  }

  const args = makeSignupArgs(signupTool, {
    agentId: EXPECTED_AGENT_ID,
    walletAddress: AGENT_WALLET,
    postUrl
  });
  console.log(postUrl
    ? "Submitting the X post URL supplied by the owner after publication."
    : "Requesting the original X verification text from Argue.fun.");
  console.log("No X post will be created by this workflow. No wallet transaction will be signed.");
  const result = await argue.callTool(signupTool.name, args);
  if (result.isError) {
    const detail = normalizeToolResult(result);
    throw new Error(`Argue.fun signup_bonus returned an error: ${JSON.stringify(detail)}`);
  }

  const output = normalizeToolResult(result);
  console.log(postUrl
    ? "\\n===== ARGUE.FUN SIGNUP BONUS RESULT ====="
    : "\\n===== ORIGINAL ARGUE.FUN X VERIFICATION TEXT / CODE =====");
  console.log(typeof output === "string" ? output : JSON.stringify(output, null, 2));
  console.log("\\n===== END ARGUE.FUN OUTPUT =====");
}

main().catch((error) => {
  console.error(`ERROR: ${error?.message || "Unexpected signup verification failure."}`);
  process.exitCode = 1;
});
