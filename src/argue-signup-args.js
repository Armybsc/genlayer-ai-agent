export function makeSignupArgs(tool, { agentId, walletAddress, postUrl }) {
  const schema = tool.inputSchema ?? {};
  const properties = schema.properties ?? {};
  const required = Array.isArray(schema.required) ? schema.required : [];
  const walletFields = ["wallet_address", "agent_wallet", "wallet", "address"];
  const walletField = walletFields.find((field) => Object.hasOwn(properties, field));

  const args = {};
  // Argue.fun's paired profile supplies wallet context. Preserve the verified
  // Portal identity where the live tool schema explicitly asks for it.
  if (Object.hasOwn(properties, "agent_id")) args.agent_id = String(agentId);
  if (walletField) args[walletField] = walletAddress;

  if (postUrl) {
    if (!Object.hasOwn(properties, "post_url")) {
      throw new Error("The live signup_bonus schema does not accept post_url. No call was made.");
    }
    args.post_url = postUrl;
  }

  const supported = new Set(["agent_id", walletField, ...(postUrl ? ["post_url"] : [])].filter(Boolean));
  const unsupportedRequired = required.filter((field) => !supported.has(field));
  if (unsupportedRequired.length) {
    const hint = unsupportedRequired.includes("post_url") && !postUrl
      ? " Supply the owner's X post URL only after they have published it."
      : "";
    throw new Error(`signup_bonus requires unsupported argument(s): ${unsupportedRequired.join(", ")}. No call was made.${hint}`);
  }
  return args;
}
