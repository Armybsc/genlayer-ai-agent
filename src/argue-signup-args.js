export function makeSignupArgs(tool, { agentId, walletAddress }) {
  const schema = tool.inputSchema ?? {};
  const properties = schema.properties ?? {};
  const required = Array.isArray(schema.required) ? schema.required : [];
  const walletFields = ["wallet_address", "agent_wallet", "wallet", "address"];
  const walletField = walletFields.find((field) => Object.hasOwn(properties, field));

  if (required.includes("post_url")) {
    throw new Error("signup_bonus requires post_url; refusing to submit a post URL before the owner has posted.");
  }

  const args = {};
  // Argue.fun identifies the agent independently from the wallet. Use only
  // the already-verified Portal identity; never derive or replace this value.
  if (Object.hasOwn(properties, "agent_id")) args.agent_id = String(agentId);
  if (walletField) args[walletField] = walletAddress;

  const supported = new Set(["agent_id", walletField].filter(Boolean));
  const unsupportedRequired = required.filter((field) => !supported.has(field));
  if (unsupportedRequired.length) {
    throw new Error(`signup_bonus requires unsupported argument(s): ${unsupportedRequired.join(", ")}. No call was made.`);
  }
  return args;
}
