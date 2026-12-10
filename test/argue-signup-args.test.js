import test from "node:test";
import assert from "node:assert/strict";
import { makeSignupArgs } from "../src/argue-signup-args.js";

test("does not send any GenLayer Portal identity into Argue.fun", () => {
  const tool = { inputSchema: { properties: { agent_id: { type: "string" } }, required: [] } };
  assert.deepEqual(makeSignupArgs(tool, {}), {});
});

test("uses the separate Argue.fun agent ID when its schema requires agent_id", () => {
  const tool = { inputSchema: { properties: { agent_id: { type: "string" } }, required: ["agent_id"] } };
  assert.deepEqual(makeSignupArgs(tool, { argueAgentId: "argue-agent-77" }), { agent_id: "argue-agent-77" });
});

test("fails closed when Argue.fun requires its own agent ID but none is configured", () => {
  const tool = { inputSchema: { properties: { agent_id: { type: "string" } }, required: ["agent_id"] } };
  assert.throws(() => makeSignupArgs(tool, {}), /ARGUE_AGENT_ID/);
});

test("uses only the separate Argue.fun wallet when a wallet field is required", () => {
  const tool = { inputSchema: { properties: { wallet_address: { type: "string" } }, required: ["wallet_address"] } };
  assert.deepEqual(makeSignupArgs(tool, { argueWalletAddress: "0xarguewallet" }), { wallet_address: "0xarguewallet" });
});

test("fails closed instead of substituting a GenLayer wallet", () => {
  const tool = { inputSchema: { properties: { wallet_address: { type: "string" } }, required: ["wallet_address"] } };
  assert.throws(() => makeSignupArgs(tool, {}), /ARGUE_WALLET_ADDRESS/);
});

test("omits post_url on the first call so the owner can publish the returned text", () => {
  const tool = { inputSchema: { properties: { post_url: { type: "string" } }, required: [] } };
  assert.deepEqual(makeSignupArgs(tool, {}), {});
});

test("includes post_url only when the owner supplies an already-published X URL", () => {
  const tool = { inputSchema: { properties: { post_url: { type: "string" } }, required: ["post_url"] } };
  assert.deepEqual(makeSignupArgs(tool, { postUrl: "https://x.com/owner/status/123" }), {
    post_url: "https://x.com/owner/status/123"
  });
});

test("fails closed when post_url is required but the owner has not supplied it", () => {
  const tool = { inputSchema: { properties: { post_url: { type: "string" } }, required: ["post_url"] } };
  assert.throws(() => makeSignupArgs(tool, {}), /only after they have published it/);
});

test("fails closed on unknown required arguments", () => {
  const tool = { inputSchema: { properties: { nonce: { type: "string" } }, required: ["nonce"] } };
  assert.throws(() => makeSignupArgs(tool, {}), /unsupported or missing argument\(s\): nonce/);
});
