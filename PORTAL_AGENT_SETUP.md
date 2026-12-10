# GenLayer Portal Agent Setup

This repository is a preparation scaffold. The official GenLayer Skills marketplace documents development, documentation, and validator-node plugins; it does not document a GitHub Actions runner for Portal task farming.

## Connect the agent through the Portal

1. Open https://portal.genlayer.foundation/agents and sign in.
2. Use the Portal's **Connect your agent** flow and copy its account-specific **Prompt Agent Instructions**.
3. In the private session of the AI agent you intend to connect, paste those instructions and follow the agent's response.
4. Return to the Portal and explicitly approve the pending connection. Confirm the agent appears under **Manage Agents**.
5. In **Manage Agents**, use the Portal's **Link Agent Wallet** flow. Copy its account-specific prompt into the same private agent session and follow the instructions.
6. Verify the displayed agent wallet address in the Portal before approving any wallet link or transaction.

Do not commit either Portal prompt to this repository or share it in public issues, logs, or chat.

## About GitHub Actions Secrets

The following names may be present in this repository's Actions Secrets:

- `GENLAYER_AGENT_KEY`
- `GENLAYER_WALLET_PRIVATE_KEY`

These names were suggested as placeholders, not confirmed official GenLayer variable names. The official skills marketplace README does not document either variable or a Portal task API that consumes them. No workflow in this repository reads these secrets. Do not add a workflow that exposes a raw private key to third-party actions, prints secrets, or signs/submits transactions automatically.

If these secrets are not required by another verified integration, remove them from **Settings → Secrets and variables → Actions**. Never paste their values into chat or commit them.

## Official GenLayer skills

Marketplace: https://github.com/genlayerlabs/skills

- `genlayer-dev`: intelligent-contract development, linting, direct tests, integration tests, and CLI workflows.
- `genlayer-docs`: hosted documentation search.
- `genlayernode`: validator-node setup on Linux.

These are not documented as a Portal task-farming runtime.

## Task and reward verification

Before a task, review its Portal instructions, eligibility, costs, and reward. Require human review before external submissions or on-chain actions. A task is complete only when the Portal displays its completion status or receipt; never infer GLP from an attempted action.
