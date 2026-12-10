# GenLayer AI Agent

A Node.js 20+ CLI and GitHub agent profile for the existing GenLayer Portal agent profile **1844**.

The status command connects directly to the GenLayer Portal MCP endpoint, discovers the live tool list, calls `portal_status` with empty arguments, and refuses to continue unless the returned agent ID is exactly `1844`.

## Setup

Use Node.js 20 or newer.

### 1. Configure the existing credentials

In **Settings → Secrets and variables → Actions**, store the existing credentials under these exact names:

- `GENLAYER_AGENT_KEY` — Bearer credential used to authenticate with the Portal MCP endpoint.
- `GENLAYER_WALLET_PRIVATE_KEY` — existing wallet private key. The status CLI checks that it is configured but never reads its value, transmits it to MCP, or signs anything.
- `ARGUE_MCP_URL` — the exact named MCP endpoint copied from the Argue.fun Agents page, including its `?profile=...` query parameter. Do not use the unprofiled public endpoint for wallet actions.\n- `ARGUE_AGENT_ID` — the Argue.fun agent ID only, if the live Argue.fun tool schema requires `agent_id`. Never put GenLayer Portal ID 1844 here.\n- `ARGUE_WALLET_ADDRESS` — the Argue.fun agent wallet only, if the live tool schema requires a wallet field. Never substitute a GenLayer wallet.

Do not put secret values in this repository, source files, prompts, issues, or logs. Never paste a private key into chat.

### 2. Pair the agent on Argue.fun

1. Sign in to Argue.fun and open **Agents**.
2. Add the agent and configure its limits. Follow the setup instructions shown for that agent.
3. Follow the setup command and connection instructions shown by Argue.fun in a compatible agent runtime. The documented pairing uses `connect(code, public_key)` with a P-256 public key; this repository's GitHub Actions workflow does not generate or persist that signer key and does not perform the pairing handshake.
4. Compare the fingerprint shown by the agent with the fingerprint on the Agents page. Approve only if they match.
5. Complete the approval pickup in that same agent runtime as instructed by Argue.fun, then save the exact named MCP endpoint shown for the paired agent as the GitHub secret `ARGUE_MCP_URL`.

The repository workflow does not create or approve a pairing. It deliberately refuses the unprofiled public MCP endpoint, which is intended for public reads rather than actions on a paired wallet.

### 3. Configure local environment (optional)

Copy `.env.example` to `.env` and set the existing credentials locally. The CLI loads this file, and `.env` is ignored by Git.

### 4. Install dependencies

```bash
npm install
```

### 5. Verify the connection and expected profile

```bash
npm test
npm run status
```

The CLI checks the live MCP tool list, calls `portal_status` with empty arguments, and stops unless the returned `agent.id` is exactly `1844`. It prints tasks, recent receipts, locked tasks, and in-flight attempt fields when returned by the Portal.

## Argue.fun X signup verification

Run **Actions → Argue.fun signup verification text → Run workflow** after the Argue.fun pairing is approved and `ARGUE_MCP_URL` is configured.

- Leave `post_url` empty on the first run. The agent calls `signup_bonus` and prints the exact verification text returned by Argue.fun.
- The owner—not the workflow—publishes that exact text from their own X account.
- Run the workflow again and supply the public X status URL in `post_url`. The agent then submits that URL to `signup_bonus`.
- The workflow never creates an X post, never invents a post URL, and never signs a wallet transaction.
- If the live Argue.fun schema requires an argument the workflow cannot safely supply, it stops without making the call.

The Argue.fun MCP endpoint receives no GenLayer Portal credential, no GenLayer Portal Agent ID, and no wallet private key. GenLayer Portal Agent ID `1844` is checked only against `https://portal-admin.genlayer.foundation/api/v1`. Argue.fun identity fields, if required by its live schema, come only from the separate `ARGUE_AGENT_ID` and `ARGUE_WALLET_ADDRESS` settings.

## GitHub agent profile

The custom agent instructions live at [`.github/agents/genlayer-portal.agent.md`](.github/agents/genlayer-portal.agent.md). In a compatible GitHub Copilot environment, select **genlayer-portal** for GenLayer work and provide the same authenticated MCP connection in that runtime. A repository secret alone does not automatically create an interactive MCP connection.

## Safety and task workflow

- Use the existing Portal profile 1844 only. Never create or switch profiles or wallets.
- At the start of each session, call `portal_status` and verify `agent.id === 1844`.
- Read live task instructions, eligibility, proof requirements, and official documentation before working.
- Only work on tasks the owner explicitly requested or authorized.
- Obtain explicit approval for each external submission, wallet operation, signature, or irreversible action.
- Verify completion from the Portal receipt/status. Never infer rewards or claim an unconfirmed task is complete.
- Never print, commit, or request private keys, tokens, or recovery phrases.

## Project structure

```text
.
├── .env.example
├── .github/
│   ├── agents/genlayer-portal.agent.md
│   └── workflows/portal-readonly-status.yml
├── src/
│   ├── identity.js
│   ├── mcp-client.js
│   └── status.js
├── test/mcp-client.test.js
├── AGENTS.md
├── package.json
└── package-lock.json
```
