import test from "node:test";
import assert from "node:assert/strict";
import { collectAgentIds } from "../src/identity.js";

test("collects the nested Portal agent ID", () => {
  assert.deepEqual(collectAgentIds({ agent: { id: 1844 }, tasks: [] }), ["1844"]);
});
test("collects an agent ID from JSON text content", () => {
  assert.deepEqual(collectAgentIds([{ type: "text", text: JSON.stringify({ agent: { id: 1844 } }) }]), ["1844"]);
});
test("does not infer an agent ID from unrelated numeric fields", () => {
  assert.deepEqual(collectAgentIds({ tasks: [{ id: 1844 }], receipts: [] }), []);
});
test("detects mismatching IDs instead of silently accepting them", () => {
  assert.deepEqual(collectAgentIds({ agent: { id: 1342 } }), ["1342"]);
});

import { McpClient } from "../src/mcp-client.js";

test("refuses cross-host redirects without forwarding credentials", async () => {
  let calls = 0;
  const client = new McpClient({
    token: "test-token",
    fetchImpl: async () => {
      calls += 1;
      return new Response(null, {
        status: 301,
        headers: { Location: "https://portal-admin.genlayer.foundation/api/v1/agents/mcp/" }
      });
    }
  });
  await assert.rejects(client.request("initialize", {}), /refusing to forward credentials to a different host/);
  assert.equal(calls, 1);
});
