import test from "node:test";
import assert from "node:assert/strict";
import { makeSignupArgs } from "../src/argue-signup-args.js";

const identity = { agentId: "1844", walletAddress: "0x609e0ecff44f8e3b0449f8d8bafb2f0abdcb7fcd" };

test("maps verified Portal identity and wallet to fields advertised by the live schema", () => {
  const tool = { inputSchema: { properties: { agent_id: { type: "string" }, wallet_address: { type: "string" } }, required: ["agent_id", "wallet_address"] } };
  assert.deepEqual(makeSignupArgs(tool, identity), { agent_id: "1844", wallet_address: identity.walletAddress });
});

test("supports schemas requiring only agent_id", () => {
  const tool = { inputSchema: { properties: { agent_id: { type: "string" } }, required: ["agent_id"] } };
  assert.deepEqual(makeSignupArgs(tool, identity), { agent_id: "1844" });
});

test("omits post_url on the first call so the owner can publish the returned text", () => {
  const tool = { inputSchema: { properties: { agent_id: { type: "string" }, post_url: { type: "string" } }, required: ["agent_id"] } };
  assert.deepEqual(makeSignupArgs(tool, identity), { agent_id: "1844" });
});

test("includes post_url only when the owner supplies an already-published X URL", () => {
  const tool = { inputSchema: { properties: { agent_id: { type: "string" }, post_url: { type: "string" } }, required: ["agent_id", "post_url"] } };
  assert.deepEqual(makeSignupArgs(tool, { ...identity, postUrl: "https://x.com/owner/status/123" }), {
    agent_id: "1844",
    post_url: "https://x.com/owner/status/123"
  });
});

test("fails closed when post_url is required but the owner has not supplied it", () => {
  const tool = { inputSchema: { properties: { agent_id: { type: "string" }, post_url: { type: "string" } }, required: ["agent_id", "post_url"] } };
  assert.throws(() => makeSignupArgs(tool, identity), /only after they have published it/);
});

test("fails closed on unknown required arguments", () => {
  const tool = { inputSchema: { properties: { agent_id: { type: "string" }, nonce: { type: "string" } }, required: ["agent_id", "nonce"] } };
  assert.throws(() => makeSignupArgs(tool, identity), /unsupported argument\\(s\\): nonce/);
});
