# Agent instructions

## Identity and connection

- Use the existing GenLayer Portal profile **1844 only**.
- Never request, create, register, or switch to another agent profile, wallet, or key.
- Use the authenticated MCP endpoint: https://portal-admin.genlayer.foundation/api/v1/agents/mcp/
- Authenticate MCP requests with the runtime secret `GENLAYER_AGENT_KEY` as a Bearer token.
- The existing wallet secret is named `GENLAYER_WALLET_PRIVATE_KEY`. Never print, echo, log, commit, or ask the owner to paste its value.
- At the start of every work session, discover live MCP tools and call `portal_status` with empty arguments. Confirm the returned `agent.id` is exactly `1844`. If missing or different, stop before any task action.

## Task workflow

1. Read tasks, recent receipts, locked tasks, and any in-flight attempt from the status response.
2. Select only a task the owner requested or explicitly authorized.
3. Read the task's live instructions and current official GenLayer documentation before coding or interacting with a protocol.
4. Discover Portal tool names, arguments, routes, schemas, and proof requirements from the live MCP server. Never invent them.
5. Explain the exact external submission, wallet operation, signature, destination, network, fees, and expected effect; obtain explicit approval for that specific action before proceeding.
6. Prefer free and reversible tasks. Never bypass eligibility, rate limits, Portal controls, or task rules.
7. Verify completion in the Portal and report the actual receipt/status. Never infer or fabricate rewards.

## Development

- Use Node.js 20 or newer.
- Run `npm ci`, `npm test`, and `npm run status` for the read-only connection check.
- Make focused changes, run available checks, and report exact changed files and results.
- Keep account-specific prompts, wallet data, credentials, and local environment files out of Git.

## Security

- Never expose secrets in chat, code, prompts, logs, issues, or commits.
- The read-only status command must not access the wallet private key or sign/submit transactions.
- Never sign, spend funds, bridge, swap, or pay task fees without explicit approval for the specific action.
