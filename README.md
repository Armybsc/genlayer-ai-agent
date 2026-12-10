# GenLayer AI Agent

A starter workspace for using an AI coding agent with the official GenLayer ecosystem and GenLayer Portal.

> This repository is a setup scaffold. It does not claim GLP rewards, submit Portal tasks, or sign transactions automatically.

## 1. Install the official GenLayer skills

For Codex:

```bash
codex plugin marketplace add genlayerlabs/skills
```

Then enable the relevant GenLayer plugins in Codex's plugin menu. The official marketplace currently includes:

- `genlayer-dev` — intelligent-contract development, linting, tests, and CLI workflows.
- `genlayer-docs` — GenLayer documentation search.

Official source: https://github.com/genlayerlabs/skills

## 2. Connect an agent to GenLayer Portal

1. Sign in to https://portal.genlayer.foundation/agents
2. Follow the Portal's current **Connect your agent** instructions.
3. Copy the account-specific connection prompt from the Portal and give it to your AI agent in its private session.
4. If the Portal asks to link an agent wallet, follow its official flow and verify the wallet address before approving.
5. Return to the Portal and confirm the agent appears as connected.

Portal connection prompts and wallet-linking instructions are account-specific. Do not commit them to this repository.

## 3. Portal setup guide

See [PORTAL_AGENT_SETUP.md](./PORTAL_AGENT_SETUP.md) for the verified connection sequence, wallet-linking precautions, and an explanation of why the suggested GitHub Secrets are not yet used by any workflow.

## 4. Run tasks safely

- Ask the agent to list the currently available Portal tasks and explain their requirements before acting.
- Prefer free tasks and read the reward, eligibility, and submission rules.
- Review generated content and task submissions before sending.
- Never share a seed phrase, private key, password, or recovery code.
- Do not approve a transaction until you understand its network, destination, and fees.
- A task is not complete until the Portal itself shows the completion/receipt status. GLP is not guaranteed.

## Repository structure

```text
.
├── AGENTS.md
├── README.md
└── .gitignore
```

## Important

This project does not store credentials and does not contain a bot that autonomously clicks, signs, or submits Portal actions. Use the official Portal connection flow and keep account secrets outside GitHub.
