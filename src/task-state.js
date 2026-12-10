const BASE = "https://points-admin.genlayer.foundation/api/v1";
const token = process.env.GENLAYER_AGENT_KEY?.trim();
if (!token) throw new Error("Missing GENLAYER_AGENT_KEY.");
async function get(path) {
  const url = new URL(path, BASE + "/");
  const response = await fetch(url, {
    method: "GET",
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
    redirect: "manual",
    signal: AbortSignal.timeout(20000)
  });
  if ([301, 302, 303, 307, 308].includes(response.status)) {
    const location = response.headers.get("Location") || "";
    const target = new URL(location, url);
    if (target.origin !== new URL(BASE).origin) {
      throw new Error(`Refusing cross-origin redirect to ${target.hostname}.`);
    }
    throw new Error(`Unexpected same-origin redirect for ${path}; inspect endpoint before retrying.`);
  }
  if (!response.ok) throw new Error(`Portal GET ${path} returned HTTP ${response.status}.`);
  return response.json();
}
function show(title, data) {
  console.log(`\n=== ${title} ===`);
  console.log(JSON.stringify(data, null, 2));
}
const [wizard, odyssey] = await Promise.all([get("wizard/"), get("trials/")]);
show("Wizard of Coin — read-only state", {
  is_active: wizard.is_active,
  user: wizard.user,
  chain: wizard.chain,
  active_attempt: wizard.active_attempt ?? wizard.attempt ?? null
});
show("Gen Odyssey — read-only state", {
  user: odyssey.user,
  chain: odyssey.chain,
  completed_stops: odyssey.completed_stops ?? null,
  active_attempt: odyssey.active_attempt ?? odyssey.attempt ?? null
});
console.log("\nRead-only inspection only: no attempt created, no wallet used, no transaction signed.");
