# Architecture

`Socrates` is a local-first Electron desktop application with a React + TypeScript renderer and a Node.js main process that manages persistence, AI agent orchestration, and local speech-to-text.

---

## High-Level Overview

```text
┌──────────────────────────────────────────────────────────┐
│                 Renderer (React 19 + TS)                 │
│  src/App.tsx, src/components/*, src/lib/*, src/types/*   │
└───────────────────────────┬──────────────────────────────┘
                            │ window.socratez (contextBridge)
┌───────────────────────────▼──────────────────────────────┐
│               Preload (electron/preload.js)              │
│          Typed IPC invoke/event bridge (SocratezBridge)  │
└───────────────────────────┬──────────────────────────────┘
                            │ ipcMain / webContents.send
┌───────────────────────────▼──────────────────────────────┐
│              Main Process (electron/main.js)             │
│  ┌─────────────┐ ┌──────────────┐ ┌───────────────────┐  │
│  │ VaultService│ │ AgentService │ │ MemoryDecayService│  │
│  │ VectorStore │ │ (AGY / Codex)│ │ PromptStoreService│  │
│  │ AuditLog    │ │ Whisper      │ │ dagPlanner        │  │
│  └──────┬──────┘ └──────────────┘ └───────────────────┘  │
└─────────┼────────────────────────────────────────────────┘
          ▼
    Local Vault (JSON + Markdown + Attachments)
```

---

## Tech Stack

- **Desktop shell**: Electron 35 (`electron/main.js`, `electron/preload.js`)
- **UI**: React 19, TypeScript, Vite 6, Motion (`motion`), Phosphor Icons (`@phosphor-icons/react`), KaTeX (`katex`)
- **AI Providers**: Antigravity CLI (`agy`) and OpenAI Codex SDK (`@openai/codex-sdk`)
- **Testing**: Node.js built-in test runner (`node --test tests/*.test.cjs`)

---

## Directory Structure

```text
socratez/
├── assets/                 # App icon (icon.svg)
├── docs/                   # Project documentation
├── electron/
│   ├── main.js             # App lifecycle, native menus, IPC handlers
│   ├── preload.js          # Exposes window.socratez via contextBridge
│   └── services/
│       ├── antigravity.js  # Antigravity CLI adapter & lesson/eval prompts
│       ├── codex.js        # Codex SDK adapter & provider proxy factory
│       ├── dagPlanner.js   # Dependency graph normalization & prereq routing
│       ├── memoryDecay.js  # Forgetting-curve retrievability & due reviews
│       ├── promptStore.js  # Editable system prompt overrides (probe/plan/teach/evaluate)
│       ├── auditLog.js     # Structured event log for learning & agent actions
│       ├── vault.js        # Local vault persistence (profile, topics, graph, rumination)
│       ├── vectorStore.js  # Local vector indexing & semantic search
│       └── whisper.js      # Offline audio transcription (whisper-cpp / openai-whisper)
├── src/
│   ├── App.tsx             # Top-level state, view routing, IPC subscriptions
│   ├── main.tsx            # React entry point
│   ├── index.css           # Global styles and theme variables
│   ├── components/         # Views & modals (Classroom, Dashboard, KnowledgeGraph, etc.)
│   ├── lib/                # i18n, dictation helpers, motion springs
│   └── types/              # TypeScript interfaces (socrates.ts, vite-env.d.ts)
└── tests/                  # Unit & integration tests (*.test.cjs)
```

---

## Core Services (`electron/services/`)

### `vault.js` & `vectorStore.js`
Manages the local vault directory on disk:
- `profile.json` — User preferences, active provider/model, appearance, language, last session state, and performance metrics.
- `topics/` — Individual topic JSON files containing steps, checkpoints, attachments, practice traces, shaped drafts, and judgements.
- `rumination/` — `agent-instructions.md`, `learning-plan.md`, and `sessions/` snapshots.
- `attachments/` — Ingested reference files dropped into topics.
- `propositions.json` — Spaced-repetition propositions managed by `MemoryDecayService`.
- `prompts.json` — User overrides for the four pedagogical prompt states.
- Local vector index managed by `LocalVectorStore` for semantic search (`socratez:search-vectors`).

### `antigravity.js` & `codex.js`
`createAgentService(getProfile, options)` in `codex.js` returns a Proxy that dispatches all AI operations to either `AntigravityService` or `CodexService` depending on `profile.sdk.provider`:
- `AntigravityService` invokes the `agy` CLI and parses structured JSON responses.
- `CodexService` extends `AntigravityService`, overriding `checkStatus()` and `promptJsonStream()` to stream tool/search activity via `@openai/codex-sdk` in `read-only` sandbox mode with live web search enabled.

### `dagPlanner.js`
Normalizes topic steps into a directed acyclic graph (DAG):
- Filters `prereqIds` to valid step IDs and removes self-loops.
- Breaks cycles via DFS so every topic remains traversable.
- Provides `findMissingPrerequisite` to route learners back to an unmastered prerequisite when a checkpoint fails.

### `memoryDecay.js`
Tracks concept propositions with exponential forgetting-curve retrievability:
$$\text{retrievability} = \exp\left(-\frac{\text{daysSince}}{\text{stabilityDays}}\right)$$
Surfaces due propositions in the UI via `DecayReviewBanner`.

### `promptStore.js` & `auditLog.js`
- `PromptStoreService` manages defaults and user overrides for `probe`, `plan`, `teach`, and `evaluate` prompts.
- `AuditLogService` records timestamped learning and system events for inspection in the app.

### `whisper.js`
Detects local `ffmpeg` and either `whisper-cpp` (`whisper-cli`/`whisper-cpp` + a multilingual `ggml-*.bin` model) or `openai-whisper` (`whisper`), transcribing recorded audio buffers locally without sending audio to external APIs.

---

## IPC Bridge (`electron/preload.js`)

The renderer communicates exclusively through `window.socratez` (typed as `SocratezBridge` in `src/types/socrates.ts`):
- **Request/Response (`ipcRenderer.invoke`)**: Bootstrap, profile updates, SDK/Whisper status, topic CRUD, probing, research/re-research, checkpoint evaluation, fast-forward, output shaping, essay judgement, canvas Q&A, vector search, rumination, prompts, and audit log.
- **Push Events (`ipcRenderer.on`)**:
  - `socratez:theme-updated` — OS/appearance dark-mode changes.
  - `socratez:menu-action` — Native menu bar commands (`new-topic`, `open-settings`, `run-rumination`, view switches).
  - `socratez:research-activity` — Live status updates while an agent researches or prepares a topic.
