# GenLayer AI Agent

A Node.js 20+ CLI and GitHub agent profile for the existing GenLayer Portal agent profile **1844**.

The status command connects directly to the GenLayer Portal MCP endpoint, discovers the live tool list, calls `portal_status` with empty arguments, and refuses to continue unless the returned agent ID is exactly `1844`.

## Setup

Use Node.js 20 or newer.

### 1. Configure the existing credentials

In **Settings → Secrets and variables → Actions**, store the existing credentials under these exact names:

- `GENLAYER_AGENT_KEY` — Bearer credential used to authenticate with the Portal MCP endpoint.
- `GENLAYER_WALLET_PRIVATE_KEY` — existing wallet private key. The status CLI checks that it is configured but never reads its value, transmits it to MCP, or signs anything.

Do not put secret values in this repository, source files, prompts, issues, or logs. Never paste a private key into chat.

### 2. Configure local environment (optional)

Copy `.env.example` to `.env` and set the existing credentials locally. The CLI loads this file, and `.env` is ignored by Git.

### 3. Install dependencies

```bash
npm install
```

### 4. Verify the connection and expected profile

```bash
npm test
npm run status
```

The CLI checks the live MCP tool list, calls `portal_status` with empty arguments, and stops unless the returned `agent.id` is exactly `1844`. It prints tasks, recent receipts, locked tasks, and in-flight attempt fields when returned by the Portal.

## GitHub Actions

The workflow at `.github/workflows/portal-readonly-status.yml` runs tests on pull requests and runs the authenticated status check on pushes to `main`, manual dispatch, and a daily schedule. It uses Node.js 20, `npm ci`, and `npm test`.

Both GitHub secrets are supplied to the status step. The CLI uses the agent key as the MCP Bearer credential and checks only that the wallet secret is present. It never reads or transmits the wallet key. No task action, transaction, or wallet operation is performed by this workflow.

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
