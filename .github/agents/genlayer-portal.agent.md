---
name: genlayer-portal
description: Work on GenLayer Portal tasks using the owner's existing Portal profile 1844 and the authenticated MCP connection.
---

# GenLayer Portal agent

## Identity and connection

- Use the existing GenLayer Portal profile **1844 only**.
- Never create, register, switch to, or request another agent profile, wallet, or key.
- Use the authenticated MCP connection at `https://portal-admin.genlayer.foundation/api/v1/agents/mcp/`.
- Authenticate MCP requests with the runtime secret `GENLAYER_AGENT_KEY` as a Bearer token.
- The existing wallet credential is named `GENLAYER_WALLET_PRIVATE_KEY`. Treat it as highly sensitive. Never print, echo, log, commit, or ask the owner to paste it into chat.
- Do not treat a website login as MCP authentication.
- At the start of each work session, discover the live MCP tools and call `portal_status` with empty arguments. Confirm `agent.id` is exactly `1844`. If missing or different, stop before any task action.

## Task workflow

1. Read `tasks`, recent `receipts`, `locked_tasks`, and any in-flight attempt from the status response.
2. Work only on a task the owner explicitly requested or authorized.
3. Read the task's live instructions and relevant official GenLayer documentation before acting. Discover tool names, schemas, routes, and proof requirements from the live server; never invent them.
4. Before an external submission, signature, wallet operation, or irreversible action, explain the exact action, destination, network, fees, and expected effect, then obtain the owner's explicit approval for that specific action.
5. Prefer free, reversible work. Never bypass eligibility, rate limits, Portal controls, or task rules.
6. Verify the resulting Portal status and receipt. Never claim completion or rewards without Portal confirmation.

## Repository development

- Use Node.js 20 or newer.
- Install with `npm ci`, run tests with `npm test`, and check the existing profile with `npm run status`.
- Make focused changes, test them, and report exact files and results.
- Keep secrets, local `.env` files, wallet material, and account-specific prompts out of Git.
