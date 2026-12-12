import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";

const config = JSON.parse(await readFile("crypto-alerts.json", "utf8"));
const token = process.env.TELEGRAM_BOT_TOKEN;
const chatId = process.env.TELEGRAM_CHAT_ID;
if (!token || !chatId) throw new Error("Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID GitHub Actions secret.");
if (!Array.isArray(config.coins) || config.coins.length === 0) throw new Error("crypto-alerts.json must contain at least one coin.");

const ids = config.coins.map((coin) => coin.id).join(",");
const url = new URL("https://api.coingecko.com/api/v3/simple/price");
url.search = new URLSearchParams({ ids, vs_currencies: config.currency || "usd", include_24hr_change: "true" });
const response = await fetch(url, { headers: { accept: "application/json" } });
if (!response.ok) throw new Error(`CoinGecko returned HTTP ${response.status}`);
const prices = await response.json();

const statePath = "state/crypto-alerts.json";
await mkdir("state", { recursive: true });
let state = {};
if (existsSync(statePath)) state = JSON.parse(await readFile(statePath, "utf8"));
const now = Date.now();
const cooldownMs = (config.cooldown_hours ?? 6) * 60 * 60 * 1000;
const threshold = Math.abs(config.threshold_pct ?? 5);
const messages = [];

for (const coin of config.coins) {
  const quote = prices[coin.id];
  if (!quote || typeof quote[config.currency || "usd"] !== "number") {
    console.warn(`No price data for ${coin.id}; skipping.`);
    continue;
  }
  const price = quote[config.currency || "usd"];
  const currency = config.currency || "usd";
  const change = quote[`${currency}_24h_change`];
  const pct = Number(change);
  if (!Number.isFinite(pct) || Math.abs(pct) < threshold) continue;

  const lastSent = state[coin.id]?.last_sent_at ? Date.parse(state[coin.id].last_sent_at) : 0;
  if (now - lastSent < cooldownMs) continue;

  const direction = pct >= 0 ? "📈 NAIK" : "📉 TURUN";
  messages.push(`<b>${coin.name} (${coin.symbol})</b>\n${direction} <b>${pct >= 0 ? "+" : ""}${pct.toFixed(2)}%</b> dalam 24 jam\nHarga: <b>${new Intl.NumberFormat("en-US", { style: "currency", currency: (config.currency || "usd").toUpperCase(), maximumFractionDigits: 8 }).format(price)}</b>`);
  state[coin.id] = { last_sent_at: new Date(now).toISOString(), last_price: price, last_change_pct: pct };
}

if (messages.length) {
  const telegram = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text: `🚨 <b>CRYPTO PRICE ALERT</b>\n\n${messages.join("\n\n")}\n\n<i>Data: CoinGecko • Bukan saran investasi.</i>`, parse_mode: "HTML", disable_web_page_preview: true })
  });
  const result = await telegram.json();
  if (!telegram.ok || !result.ok) throw new Error(`Telegram send failed: ${result.description || telegram.status}`);
  console.log(`Sent ${messages.length} crypto alert(s).`);
} else {
  console.log("No new alerts; prices are below threshold or still in cooldown.");
}

await writeFile(statePath, JSON.stringify(state, null, 2) + "\n");
