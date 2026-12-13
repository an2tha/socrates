const fs = require('fs');
const path = require('path');

const PROMPT_STATES = ['probe', 'plan', 'teach', 'evaluate'];

const DEFAULT_PROMPTS = Object.freeze({
  probe:
    'Diagnose the learner’s current understanding and hidden misconceptions using brief, targeted Socratic questions before introducing new material.',
  plan:
    'Design a focused, progressive sequence of concepts and mastery checkpoints tailored to the learner’s diagnosed gaps and goals.',
  teach:
    'Explain one core idea at a time using concrete examples, clear mental models, and visual intuition, checking comprehension before moving on.',
  evaluate:
    'Assess the learner’s reasoning rigorously against core principles, providing specific feedback and an honest verdict without leaking private rubrics.',
});

class PromptStoreService {
  constructor(vaultDir) {
    this.vaultDir = vaultDir;
    this.filePath = path.join(vaultDir, 'prompts.json');
  }

  _readOverrides() {
    try {
      if (!fs.existsSync(this.filePath)) {
        return {};
      }
      const raw = JSON.parse(fs.readFileSync(this.filePath, 'utf8'));
      const source = raw && typeof raw.overrides === 'object' && raw.overrides !== null ? raw.overrides : raw;
      return this._sanitizeOverrides(source);
    } catch {
      return {};
    }
  }

  _sanitizeOverrides(input) {
    const cleaned = {};
    if (!input || typeof input !== 'object') return cleaned;
    for (const state of PROMPT_STATES) {
      if (typeof input[state] === 'string' && input[state].trim().length > 0) {
        cleaned[state] = input[state].trim();
      }
    }
    return cleaned;
  }

  getPrompts() {
    const defaults = { ...DEFAULT_PROMPTS };
    const overrides = this._readOverrides();
    const effective = {};
    for (const state of PROMPT_STATES) {
      effective[state] = overrides[state] || defaults[state];
    }
    return { defaults, overrides, effective };
  }

  savePrompts(overrides = {}) {
    const cleaned = this._sanitizeOverrides(overrides);
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    fs.writeFileSync(
      this.filePath,
      JSON.stringify(
        {
          version: 1,
          updatedAt: new Date().toISOString(),
          overrides: cleaned,
        },
        null,
        2
      ),
      'utf8'
    );
    return this.getPrompts();
  }

  resetPrompts() {
    return this.savePrompts({});
  }
}

module.exports = {
  PromptStoreService,
  DEFAULT_PROMPTS,
  PROMPT_STATES,
};
