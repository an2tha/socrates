const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');
const { promisify } = require('util');
const { AntigravityService } = require('./antigravity');
const execFileAsync = promisify(execFile);

function findCodexBinary() {
  return [process.env.CODEX_BIN, path.join(os.homedir(), '.bun/bin/codex'),
    path.join(os.homedir(), '.local/bin/codex'), '/opt/homebrew/bin/codex', '/usr/local/bin/codex']
    .find((candidate) => candidate && fs.existsSync(candidate)) || 'codex';
}

class CodexService extends AntigravityService {
  constructor({ client, workingDirectory = os.homedir() } = {}) {
    super();
    this.bin = findCodexBinary();
    this.client = client;
    this.strictErrors = true;
    this.workingDirectory = workingDirectory;
  }

  async checkStatus() {
    const models = [{ id: '', label: 'Codex configured default' }];
    try {
      await execFileAsync(this.bin, ['login', 'status'], { timeout: 10000 });
      return { connected: true, provider: 'codex', models };
    } catch {
      return { connected: false, provider: 'codex', models,
        error: 'Install the Codex CLI and run codex login in Terminal, then refresh.' };
    }
  }

  async promptJson(options) { return this.promptJsonStream(options); }

  async promptJsonStream({ prompt, model, effort = 'medium', systemContext = '', timeoutMs = 120000, onActivity }) {
    const client = this.client || new (await import('@openai/codex-sdk')).Codex({ codexPathOverride: this.bin });
    const thread = client.startThread({
      ...(model ? { model } : {}), modelReasoningEffort: effort,
      workingDirectory: this.workingDirectory, skipGitRepoCheck: true,
      sandboxMode: 'read-only', approvalPolicy: 'never', webSearchMode: 'live',
    });
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const emit = (activity) => { if (onActivity) onActivity(activity); };
    try {
      emit({ id: 'codex-work', kind: 'think', text: 'Researching and preparing the lesson…', state: 'ACTIVE' });
      const { events } = await thread.runStreamed([
        systemContext, 'Use calm cyan (#0e7490) accents for corrective learning feedback and missing concepts instead of orange or red. Avoid generic missing-concept badges. Keep SVG labels under 40 characters and inside the viewBox, with space around shapes. Put full sentences in the explanation, not on SVG text lines.', 'Return only valid JSON matching the requested structure. No markdown fences.', prompt,
      ].filter(Boolean).join('\n\n'), { signal: controller.signal });
      let finalResponse = '';
      for await (const event of events) {
        if (event.type === 'turn.failed' || event.type === 'error') throw new Error(event.error?.message || event.message || 'Codex request failed');
        const item = event.item;
        if (!item) continue;
        const done = event.type === 'item.completed';
        if (item.type === 'agent_message' && done && (!item.phase || item.phase === 'final_answer')) finalResponse = item.text;
        // Show tool activity only. Reasoning events are deliberately not surfaced.
        if (['command_execution', 'web_search', 'mcp_tool_call'].includes(item.type)) {
          emit({ id: item.id, kind: item.type === 'web_search' ? 'search' : 'tool',
            text: item.type === 'web_search' ? `Searching: ${item.query || 'sources'}` : item.type === 'mcp_tool_call' ? `Using ${item.tool}` : 'Reading and checking source material…',
            state: done ? 'DONE' : 'ACTIVE' });
        }
      }
      const parsed = JSON.parse(finalResponse.replace(/^```(?:json)?\s*|\s*```$/g, ''));
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Codex returned an invalid response.');
      emit({ id: 'codex-work', kind: 'think', text: 'Lesson response ready', state: 'DONE' });
      return parsed;
    } finally { clearTimeout(timer); }
  }
}

function createAgentService(getProfile, options) {
  const providers = { antigravity: new AntigravityService(), codex: new CodexService(options) };
  return new Proxy({}, { get: (_target, method) => (...args) => {
    const provider = getProfile()?.sdk?.provider === 'codex' ? 'codex' : 'antigravity';
    return providers[provider][method](...args).then((result) =>
      result && typeof result === 'object' && !Array.isArray(result) ? { ...result, ...(result.source === 'antigravity' ? { source: provider } : {}), provider } : result);
  } });
}
module.exports = { CodexService, createAgentService };
