# Configuration & Setup

This guide covers configuring AI providers, local voice dictation, prompt customization, and environment variables.

---

## AI Providers

You can switch providers at any time in **Settings** (`Cmd/Ctrl + ,`) or during onboarding.

### Antigravity (`antigravity`)
- Uses the local `agy` CLI.
- Binary lookup order:
  1. `AGY_BIN` environment variable
  2. `~/.local/bin/agy`
  3. `/usr/local/bin/agy`
  4. `/opt/homebrew/bin/agy`
  5. `agy` on `PATH`

### OpenAI Codex SDK (`codex`)
- Uses `@openai/codex-sdk` with `sandboxMode: 'read-only'`, `approvalPolicy: 'never'`, and `webSearchMode: 'live'`.
- **Setup**:
  1. Install the Codex CLI.
  2. Run `codex login` in your terminal.
  3. Open **Settings** in Socrates, select **Codex SDK**, and click **Refresh** to verify connection status.
- **Model selection**: Leave the model field blank to use your Codex configured default, or enter any model ID available to your account.
- **Effort level**: Configurable (`low`, `medium`, `high`).
- Binary lookup order:
  1. `CODEX_BIN` environment variable
  2. `~/.bun/bin/codex`
  3. `~/.local/bin/codex`
  4. `/opt/homebrew/bin/codex`
  5. `/usr/local/bin/codex`
  6. `codex` on `PATH`

---

## Local Voice Dictation (Whisper)

`Socrates` supports offline voice dictation for reasoning traces and classroom inputs. It requires `ffmpeg` plus either `whisper-cpp` or `openai-whisper`.

### Option A: `whisper-cpp` (recommended on macOS)

```bash
brew install ffmpeg whisper-cpp
mkdir -p ~/.cache/whisper
# Download a multilingual GGML model (e.g. ggml-base.bin) into ~/.cache/whisper/
```

Note: English-only models (`*.en.bin`) are skipped so multilingual dictation (`en`, `de`, `es`, `fr`) works consistently. You can also point directly to a model file with `WHISPER_MODEL_PATH`.

### Option B: `openai-whisper`

```bash
brew install ffmpeg
pip install openai-whisper
```

Once installed, check the Whisper status indicator in **Settings**.

---

## Customizing Pedagogical Prompts

`PromptStoreService` exposes four editable prompt states stored in `prompts.json` inside your vault:

| State | Purpose |
| --- | --- |
| `probe` | Diagnosing current understanding and misconceptions before teaching |
| `plan` | Designing the concept sequence and mastery checkpoints |
| `teach` | Explaining one core idea at a time with examples and visual intuition |
| `evaluate` | Assessing reasoning traces rigorously against core principles |

You can edit or reset these overrides directly from Settings without modifying source code.

---

## Appearance, Language & Rumination

- **Appearance**: `system`, `light`, or `dark` (syncs with OS theme when set to `system`).
- **UI & Dictation Languages**: English (`en`), German (`de`), Spanish (`es`), French (`fr`).
- **Rumination on Quit**: Enabled by default; runs the rumination synthesis before the app closes.

---

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Cmd/Ctrl + N` | Create a new topic |
| `Cmd/Ctrl + ,` | Open Settings (macOS app menu) |
| `Cmd/Ctrl + Shift + R` | Run Rumination Loop |
| `Cmd/Ctrl + 1` | Switch to Classroom view |

You can also reveal your local vault folder at any time via **File → Reveal Vault in Finder**.

---

## Environment Variables

| Variable | Description |
| --- | --- |
| `AGY_BIN` | Custom path to the `agy` CLI executable |
| `CODEX_BIN` | Custom path to the `codex` CLI executable |
| `WHISPER_MODEL_PATH` | Custom path to a multilingual `whisper-cpp` GGML model file |
| `VITE_DEV_SERVER_URL` | Renderer dev server URL used by Electron in development (`http://localhost:5173`) |
