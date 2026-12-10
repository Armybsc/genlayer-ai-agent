import test from "node:test";
import assert from "node:assert/strict";
import { makeSignupArgs } from "../src/argue-signup-args.js";

test("maps the verified Portal agent ID and wallet to Argue.fun schema fields", () => {
  const tool = {
    inputSchema: {
      type: "object",
      properties: {
        agent_id: { type: "string" },
        wallet_address: { type: "string" }
      },
      required: ["agent_id", "wallet_address"]
    }
  };
  assert.deepEqual(
    makeSignupArgs(tool, { agentId: "1844", walletAddress: "0x609e0ecff44f8e3b0449f8d8bafb2f0abdcb7fcd" }),
    { agent_id: "1844", wallet_address: "0x609e0ecff44f8e3b0449f8d8bafb2f0abdcb7fcd" }
  );
});

test("supports signup schemas that require only agent_id", () => {
  const tool = { inputSchema: { properties: { agent_id: { type: "string" } }, required: ["agent_id"] } };
  assert.deepEqual(makeSignupArgs(tool, { agentId: "1844", walletAddress: "0xabc" }), { agent_id: "1844" });
});

test("refuses to submit a post URL before the owner has posted", () => {
  const tool = { inputSchema: { properties: { agent_id: { type: "string" }, post_url: { type: "string" } }, required: ["agent_id", "post_url"] } };
  assert.throws(
    () => makeSignupArgs(tool, { agentId: "1844", walletAddress: "0xabc" }),
    /refusing to submit a post URL before the owner has posted/
  );
});

test("fails closed on unknown required arguments", () => {
  const tool = { inputSchema: { properties: { agent_id: { type: "string" }, nonce: { type: "string" } }, required: ["agent_id", "nonce"] } };
  assert.throws(
    () => makeSignupArgs(tool, { agentId: "1844", walletAddress: "0xabc" }),
    /unsupported argument\(s\): nonce/
  );
});
