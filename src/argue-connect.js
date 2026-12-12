import { createPrivateKey, createPublicKey } from "node:crypto";
import { writeFile, mkdir, rename, chmod } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { McpClient } from "./mcp-client.js";

const PROFILE_URL = "https://api.argue.fun/mcp?profile=k3539x8v4x";

function fail(message) {
  throw new Error(message);
}

function normalize(result) {
  if (result?.structuredContent !== undefined) return result.structuredContent;
  if (Array.isArray(result?.content)) {
    return result.content.map((item) => {
      if (item?.type !== "text") return item;
      try { return JSON.parse(item.text); } catch { return item.text; }
    });
  }
  return result;
}

function findProperty(value, names, seen = new Set()) {
  if (!value || typeof value !== "object" || seen.has(value)) return undefined;
  seen.add(value);
  for (const name of names) {
    if (Object.hasOwn(value, name)) return value[name];
  }
  for (const child of Object.values(value)) {
    const found = findProperty(child, names, seen);
    if (found !== undefined) return found;
  }
  return undefined;
}

function redactWalletJson(value) {
  if (Array.isArray(value)) return value.map(redactWalletJson);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value).map(([key, child]) => [
    key,
    key === "wallet_json" ? "[saved as private workflow artifact]" : redactWalletJson(child)
  ]));
}

async function main() {
  const code = process.env.ARGUE_CONNECT_CODE?.trim();
  const privatePem = process.env.ARGUE_SIGNER_PRIVATE_KEY?.trim();
  if (!code) fail("Missing Actions secret ARGUE_CONNECT_CODE (the short-lived invite code).");
  if (!privatePem) fail("Missing Actions secret ARGUE_SIGNER_PRIVATE_KEY (P-256 signer PEM; not the EVM wallet private key).");

  let privateKey;
  try { privateKey = createPrivateKey(privatePem); }
  catch { fail("ARGUE_SIGNER_PRIVATE_KEY is not a valid PEM private key."); }
  if (privateKey.asymmetricKeyType !== "ec" ||
      privateKey.asymmetricKeyDetails?.namedCurve !== "prime256v1") {
    fail("ARGUE_SIGNER_PRIVATE_KEY must be an EC P-256 / prime256v1 private key.");
  }

  const publicKey = createPublicKey(privateKey).export({ type: "spki", format: "der" }).toString("base64");
  const client = new McpClient({ url: PROFILE_URL });
  await client.initialize();

  const tools = await client.listTools();
  const connectTool = tools.find((tool) => tool.name === "connect");
  if (!connectTool) fail("Named Argue.fun profile does not expose connect.");

  const properties = connectTool.inputSchema?.properties ?? {};
  const codeField = ["code", "invite_code"].find((key) => Object.hasOwn(properties, key));
  const publicKeyField = ["public_key", "publicKey"].find((key) => Object.hasOwn(properties, key));
  if (!codeField || !publicKeyField) {
    fail("The connect tool schema did not expose the expected invite-code and public-key fields; no request was sent.");
  }

  const result = await client.callTool("connect", {
    [codeField]: code,
    [publicKeyField]: publicKey
  });
  if (result?.isError) fail(`Argue.fun connect returned an error: ${JSON.stringify(normalize(result))}`);

  const output = normalize(result);
  const walletJson = findProperty(output, ["wallet_json", "walletJson"]);
  if (walletJson !== undefined) {
    const target = resolve("argue-state/wallet.json");
    await mkdir(dirname(target), { recursive: true, mode: 0o700 });
    const temp = target + ".tmp";
    const content = typeof walletJson === "string" ? walletJson : JSON.stringify(walletJson, null, 2);
    await writeFile(temp, content + "\n", { mode: 0o600 });
    await chmod(temp, 0o600);
    await rename(temp, target);
    console.log("PAIRING_STATE=wallet_json_saved");
  } else {
    console.log("PAIRING_STATE=approval_or_pairing_pending");
  }

  const fingerprint = findProperty(output, ["fingerprint", "public_key_fingerprint", "publicKeyFingerprint"]);
  if (fingerprint) console.log(`ARGUE_FUN_FINGERPRINT=${fingerprint}`);
  console.log("ARGUE_FUN_CONNECT_RESULT:");
  console.log(JSON.stringify(redactWalletJson(output), null, 2));
  if (walletJson === undefined) {
    console.log("Next: compare the fingerprint in Argue.fun Agents and approve it. Then rerun this workflow with the same invite code and the same signer key.");
  } else {
    console.log("Pairing wallet data was saved as an artifact. Do not publish signer.pem or the ARGUE_SIGNER_PRIVATE_KEY secret.");
  }
}

main().catch((error) => {
  console.error(`ERROR: ${error?.message || "Argue.fun pairing failed."}`);
  process.exitCode = 1;
});
