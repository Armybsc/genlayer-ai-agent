import { McpClient, DEFAULT_MCP_URL } from "./mcp-client.js";

const EXPECTED_AGENT_ID = "1844";

function fail(message) {
  console.error(`ERROR: ${message}`);
  process.exitCode = 1;
}

function parsePossibleJson(value) {
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

export function collectAgentIds(value, found = []) {
  value = parsePossibleJson(value);
  if (Array.isArray(value)) {
    for (const item of value) collectAgentIds(item, found);
  } else if (value && typeof value === "object") {
    if (value.agent && typeof value.agent === "object" && value.agent.id !== undefined) {
      found.push(String(value.agent.id));
    }
    for (const [key, item] of Object.entries(value)) {
      if (key === "agent_id" || key === "agentId") found.push(String(item));
      else if (key !== "agent") collectAgentIds(item, found);
    }
  }
  return found;
}

function normalizeToolResult(result) {
  if (result?.structuredContent !== undefined) return result.structuredContent;
  const content = result?.content;
  if (!Array.isArray(content)) return result;
  return content.map((item) => {
    if (item?.type === "text") return parsePossibleJson(item.text);
    return item;
  });
}

function printStatus(data) {
  const wanted = [
    "agent",
    "tasks",
    "recent_receipts",
    "receipts",
    "locked_tasks",
    "in_flight_attempt"
  ];
  if (data && typeof data === "object" && !Array.isArray(data)) {
    const report = Object.fromEntries(wanted
      .filter((key) => Object.hasOwn(data, key))
      .map((key) => [key, data[key]]));
    console.log(JSON.stringify(Object.keys(report).length ? report : data, null, 2));
  } else {
    console.log(JSON.stringify(data, null, 2));
  }
}

async function main() {
  const token = process.env.GENLAYER_AGENT_KEY?.trim();
  if (!token) {
    fail("Missing GitHub Actions secret GENLAYER_AGENT_KEY.");
    return;
  }

  // The wallet key is intentionally not read or used by this read-only status command.
  // It must never be printed, sent to the MCP status endpoint, or used to sign here.
  const client = new McpClient({ token });

  console.log(`Connecting to GenLayer MCP: ${process.env.GENLAYER_MCP_URL || DEFAULT_MCP_URL}`);
  await client.initialize();

  const tools = await client.listTools();
  const statusTool = tools.find((tool) => tool.name === "portal_status");
  if (!statusTool) {
    fail("The live MCP server does not advertise portal_status. No other tool was called.");
    return;
  }

  const result = await client.callTool(statusTool.name, {});
  if (result.isError) {
    fail("portal_status returned an error. No task action was attempted.");
    return;
  }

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

main().catch((error) => {
  fail(error.message || "Unexpected status check failure.");
});
