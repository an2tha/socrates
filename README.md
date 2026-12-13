<p align="center">
  <img src="assets/banner.png" alt="Socrates GitHub Banner" width="100%">
</p>

<p align="center">
  <img src="assets/icon.png" width="72" height="72" alt="Socrates App Icon">
</p>

<h1 align="center">Socrates.</h1>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-AGPL--3.0-007aff?style=flat-square" alt="License: AGPL-3.0"></a>
  <img src="https://img.shields.io/badge/Electron-35-47848F?style=flat-square&logo=electron&logoColor=white" alt="Electron 35">
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-Ready-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript">
</p>

An Electron + React desktop application for active, Socratic learning powered by local-first storage and AI tutoring agents (**Antigravity** or **OpenAI Codex SDK**).

> **Core principle:** Maximum learning for minimum effort — **struggle is always required**. Instead of handing over answers, Socrates asks for your reasoning trace first, surfaces missing causal links, and adapts lessons to your actual gaps.

Created in [T3 Code](https://t3.codes).

---

## Features

- **Socratic Classroom & Whiteboard**: Step-by-step lessons with interactive diagrams, KaTeX math rendering, sandboxed canvases, and inline annotation clarification.
- **DAG Curriculum & Wall-Question Gates**: Topics are planned as dependency graphs (`prereqIds`). Wall-question gates require you to submit one reasoning step at a time and must be solved before advancing or fast-forwarding; rewinding returns to the previous unlocked step without resetting mastery.
- **Diagnostic Probing & Adaptive Remediation**: Pre-topic probes identify what you already know and where misconceptions live. Weak checkpoint verdicts can insert remedial chunks or route you back to missing prerequisites.
- **Output Shaping & Essay Judgement**: Practice raw reasoning traces first, then shape them into exam-ready outputs (e.g., Abitur, TMS, SAT, essays) with rubric-aligned feedback that separates conceptual gaps from formatting gaps.
- **Knowledge Graph & Memory Decay**: Visualizes concepts and their relationships across topics while tracking spaced-repetition retrievability so due propositions surface for review.
- **Rumination Loop**: Synthesizes your learning history into editable Markdown (`agent-instructions.md` and `learning-plan.md`) and indexes it in a local vector store.
- **Local Voice Dictation**: Optional offline speech-to-text via `whisper-cpp` or `openai-whisper` (`en`, `de`, `es`, `fr`).
- **Local-First Vault**: All topics, attachments, knowledge graphs, audit logs, prompts, and rumination notes live on your machine.

---

## Quick Start

### Prerequisites

- **Node.js** (v20+ recommended) and **pnpm**
- One of the supported AI agent backends:
  - **Antigravity CLI** (`agy`), or
  - **OpenAI Codex CLI** (`codex`, authenticated via `codex login`)
- *(Optional)* **ffmpeg** + **whisper-cpp** (or **openai-whisper**) for local voice dictation

### Install & Run

```bash
pnpm install
pnpm dev
```

This starts the Vite renderer dev server (`http://localhost:5173`) and launches the Electron desktop app once the server is ready.

### Available Scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Run Vite renderer and Electron main process concurrently |
| `pnpm dev:renderer` | Run only the Vite dev server |
| `pnpm dev:electron` | Wait for port `5173` and launch Electron |
| `pnpm build` | Build the production renderer bundle (`dist/`) |
| `pnpm typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `pnpm start` | Build the renderer and launch Electron in production mode |

---

## AI Provider Setup

Choose **Antigravity** or **Codex SDK** during onboarding or in **Settings** (`Cmd/Ctrl + ,`):

- **Antigravity**: Uses the local `agy` CLI (auto-discovered in `~/.local/bin/agy`, `/opt/homebrew/bin/agy`, `/usr/local/bin/agy`, or via `AGY_BIN`).
- **Codex SDK**: Uses the [official `@openai/codex-sdk`](https://github.com/openai/codex/tree/main/sdk/typescript) with read-only execution and live web search. Install the Codex CLI, run `codex login`, and refresh connection status in Settings. Leave the model field blank to use your Codex default, or enter a model ID available to your account. Set `CODEX_BIN` to point to a custom CLI executable.

---

## Testing

Run the Node built-in test suite:

```bash
node --test tests/agent-services.test.cjs
node --test tests/dag-planner.test.cjs
node --test tests/learn-harness.test.cjs
```

Or run all tests together:

```bash
node --test tests/*.test.cjs
```

---

## Documentation

Detailed guides live in the [`docs/`](docs/) directory:

- **[Architecture](docs/architecture.md)** — Process model, IPC bridge, renderer structure, services, and local vault layout.
- **[Learning Model](docs/learning-model.md)** — Probing, DAG planning, wall-question gates, remediation, memory decay, and the rumination loop.
- **[Configuration & Setup](docs/configuration.md)** — AI providers, local Whisper dictation, custom prompt overrides, keyboard shortcuts, and environment variables.

---

## License

This project is licensed under the **GNU Affero General Public License v3.0 (AGPL-3.0)** — see the [LICENSE](LICENSE) file for details.
