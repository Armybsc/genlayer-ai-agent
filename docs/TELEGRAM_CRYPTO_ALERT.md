# Telegram Crypto Alerts

GitHub Actions checks CoinGecko prices every 15 minutes and sends a Telegram message when a watched coin's 24-hour percentage move reaches the configured threshold.

## Required GitHub Actions secrets

Add these under **Settings → Secrets and variables → Actions → New repository secret**:

- `TELEGRAM_BOT_TOKEN`: token from Telegram's official `@BotFather`.
- `TELEGRAM_CHAT_ID`: your private chat ID (or group chat ID).

Never commit either value or paste it into source files.

## Defaults

Edit `crypto-alerts.json`:

- Coins: BTC, ETH, SOL
- Threshold: absolute 24-hour move of 5%
- Cooldown: 6 hours per coin
- Quote currency: USD

Coin IDs must use CoinGecko API IDs. You can add or remove entries in the `coins` array.

## Start

After adding both secrets, open **Actions → Telegram Crypto Alerts → Run workflow** to test. The scheduled run then checks every 15 minutes. The workflow stores per-coin cooldown timestamps in `state/crypto-alerts.json` to avoid repeated messages.

The bot must have permission to message the selected chat. For a private chat, open the bot in Telegram and press **Start** first. Market data and alerts are informational, not investment advice.
