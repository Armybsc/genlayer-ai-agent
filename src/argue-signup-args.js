export function makeSignupArgs(tool, { argueAgentId, argueWalletAddress, postUrl }) {
  const schema = tool.inputSchema ?? {};
  const properties = schema.properties ?? {};
  const required = Array.isArray(schema.required) ? schema.required : [];
  const walletFields = ["wallet_address", "agent_wallet", "wallet", "address"];
  const walletField = walletFields.find((field) => Object.hasOwn(properties, field));

  // Argue.fun has its own identity. Never substitute a GenLayer Portal agent ID
  // or wallet here; only use Argue.fun-specific values supplied by its owner.
  const args = {};
  if (Object.hasOwn(properties, "agent_id") && argueAgentId) {
    args.agent_id = String(argueAgentId);
  }
  if (walletField && argueWalletAddress) {
    args[walletField] = argueWalletAddress;
  }

  if (postUrl) {
    if (!Object.hasOwn(properties, "post_url")) {
      throw new Error("The live signup_bonus schema does not accept post_url. No call was made.");
    }
    args.post_url = postUrl;
  }

  const supported = new Set([
    ...(Object.hasOwn(args, "agent_id") ? ["agent_id"] : []),
    ...(walletField && Object.hasOwn(args, walletField) ? [walletField] : []),
    ...(postUrl ? ["post_url"] : [])
  ]);
  const unsupportedRequired = required.filter((field) => !supported.has(field));
  if (unsupportedRequired.length) {
    const hint = unsupportedRequired.includes("agent_id")
      ? " Configure ARGUE_AGENT_ID with the Argue.fun agent ID, not the GenLayer Portal ID."
      : unsupportedRequired.some((field) => walletFields.includes(field))
        ? " Configure ARGUE_WALLET_ADDRESS with the Argue.fun agent wallet, not a GenLayer wallet."
        : unsupportedRequired.includes("post_url") && !postUrl
          ? " Supply the owner's X post URL only after they have published it."
          : "";
    throw new Error(`signup_bonus requires unsupported or missing argument(s): ${unsupportedRequired.join(", ")}. No call was made.${hint}`);
  }
  return args;
}
