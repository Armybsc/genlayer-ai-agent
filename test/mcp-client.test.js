import test from "node:test";
import assert from "node:assert/strict";
import { collectAgentIds } from "../src/status.js";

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
