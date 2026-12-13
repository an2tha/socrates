<img src="assets/icon.svg" width="64" height="64" alt="">

# socratez

Created in [T3 Code](https://t3.codes).

Run `pnpm install` and `pnpm dev` to start the Electron app.

Select **Antigravity** or **Codex SDK** in Settings (also available during onboarding). Codex uses the local Codex CLI login: install the CLI and run `codex login`, then refresh the connection status. Leave its model field blank to use your Codex configured default, or enter a model ID available to your account. `CODEX_BIN` can point to a custom CLI executable. The integration uses the [official TypeScript SDK](https://github.com/openai/codex/tree/main/sdk/typescript), with read-only execution and live web search.

New or re-researched topics can include wall-question gates. Submit one reasoning step at a time; the board and conversation are saved after each successful response. These gates must be solved before advancing or fast-forwarding. Rewind returns to the previous unlocked chunk without resetting mastery. Existing topics retain their content until you explicitly re-research them.

Run `node --test tests/agent-services.test.cjs` for provider, gate, and persistence checks, and `pnpm build` for the renderer build.
