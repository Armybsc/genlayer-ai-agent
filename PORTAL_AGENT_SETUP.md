# GenLayer Portal Agent Setup

This repository provides a Node.js 20+ read-only MCP status CLI and a GitHub agent profile for the owner's existing GenLayer Portal profile **1844**.

## Credentials

Configure these repository Actions secrets:

- `GENLAYER_AGENT_KEY`: Bearer credential for the authenticated Portal MCP connection.
- `GENLAYER_WALLET_PRIVATE_KEY`: existing wallet private key. The status CLI checks only that it is configured; it never reads, transmits, prints, or uses its value.

Never paste either value into chat or commit it to Git.

## Verify locally

1. Install Node.js 20 or newer.
2. Copy `.env.example` to `.env` and set the existing credentials locally.
3. Install dependencies with `npm install`.
4. Run `npm test`.
5. Run `npm run status`.

The CLI connects to:

`https://portal-admin.genlayer.foundation/api/v1/agents/mcp/`

It initializes the MCP session, discovers the live tool list, finds `portal_status`, and calls it with empty arguments. It stops unless the returned `agent.id` is exactly `1844`.

## GitHub Actions

The workflow tests the CLI on pull requests. On pushes to `main`, manual dispatch, and the daily schedule, it runs the same status command after tests pass.

Both secrets are supplied to the status step. The agent key authenticates the MCP request; the wallet secret is checked for presence only and is not used by this read-only workflow. No task is submitted and no transaction is signed.

## GitHub agent profile

The custom instructions are in `.github/agents/genlayer-portal.agent.md`. A compatible GitHub Copilot runtime must also be configured with the authenticated MCP connection. A repository secret alone does not create an interactive MCP connection.

## Scope and safety

This setup verifies the existing profile and reports the Portal status response. It does not autonomously claim tasks, submit proofs, connect wallets, or sign transactions. For task work, follow the live Portal task instructions, obtain approval for external or irreversible actions, and verify completion using the actual Portal receipt.
