const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { MemoryDecayService, computeRetrievability } = require('../electron/services/memoryDecay');
const { AuditLogService } = require('../electron/services/auditLog');
const { PromptStoreService, DEFAULT_PROMPTS, PROMPT_STATES } = require('../electron/services/promptStore');

const MS_PER_DAY = 86400000;

function withTempVault(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'socratez-learn-harness-'));
  try {
    return fn(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

test('computeRetrievability follows Ebbinghaus decay curve and clamps to [0, 1]', () => {
  const baseMs = Date.parse('2026-01-01T00:00:00.000Z');
  const prop = { stabilityDays: 2, lastReviewedAt: new Date(baseMs).toISOString() };

  assert.equal(computeRetrievability(prop, baseMs), 1);
  assert.equal(computeRetrievability(prop, baseMs - MS_PER_DAY), 1);

  const afterTwoDays = computeRetrievability(prop, baseMs + 2 * MS_PER_DAY);
  assert.ok(Math.abs(afterTwoDays - Math.exp(-1)) < 1e-9);

  const afterLongTime = computeRetrievability(prop, baseMs + 1000 * MS_PER_DAY);
  assert.ok(afterLongTime >= 0 && afterLongTime < 0.001);

  assert.equal(computeRetrievability(null, baseMs), 0);
  assert.equal(computeRetrievability({}, baseMs), 0);
});

test('MemoryDecayService records strong and weak reviews, persists, and returns due propositions sorted by retrievability', () => {
  withTempVault((vaultDir) => {
    const t0 = Date.parse('2026-02-01T12:00:00.000Z');
    const svc = new MemoryDecayService(vaultDir);

    const p1 = svc.recordReview({
      id: 'prop-1',
      topicId: 'calculus',
      topicTitle: 'Calculus',
      concept: 'Chain rule',
      verdict: 'strong',
      nowMs: t0,
    });
    assert.equal(p1.id, 'prop-1');
    assert.equal(p1.reviewCount, 1);
    assert.equal(p1.stabilityDays, 2.2);
    assert.equal(p1.strength, 0.65);
    assert.equal(p1.retrievability, 1);

    const p1Again = svc.recordReview({
      id: 'prop-1',
      verdict: 'strong',
      nowMs: t0 + MS_PER_DAY,
    });
    assert.equal(p1Again.reviewCount, 2);
    assert.equal(p1Again.stabilityDays, 4.84);
    assert.equal(p1Again.strength, 0.8);

    const p2 = svc.recordReview({
      id: 'prop-2',
      topicId: 'calculus',
      topicTitle: 'Calculus',
      concept: 'Integration by parts',
      verdict: 'weak',
      nowMs: t0,
    });
    assert.equal(p2.stabilityDays, 0.5);
    assert.equal(p2.strength, 0.35);

    // Reload from disk to verify persistence
    const reloaded = new MemoryDecayService(vaultDir);
    const checkMs = t0 + 2 * MS_PER_DAY;
    const all = reloaded.getPropositions(checkMs);
    assert.equal(all.length, 2);
    assert.equal(all[0].id, 'prop-2'); // lower retrievability first
    assert.equal(all[1].id, 'prop-1');
    assert.ok(all[0].retrievability < all[1].retrievability);

    const due = reloaded.getDuePropositions({ threshold: 0.72, limit: 8, nowMs: checkMs });
    assert.equal(due.length, 1);
    assert.equal(due[0].id, 'prop-2');

    // Weak review on p1 shrinks stability and strength
    const p1Weak = reloaded.recordReview({
      id: 'prop-1',
      verdict: 'partial',
      nowMs: checkMs,
    });
    assert.equal(p1Weak.stabilityDays, 2.42);
    assert.equal(p1Weak.strength, 0.65);
  });
});

test('AuditLogService appends JSONL events, reads newest-first with filters, skips malformed lines, and clears', () => {
  withTempVault((vaultDir) => {
    const log = new AuditLogService(vaultDir);
    assert.deepEqual(log.readEvents(), []);

    const e1 = log.appendEvent({
      type: 'probe',
      topicId: 't1',
      topicTitle: 'Linear Algebra',
      summary: 'Initial probe',
      payload: { score: 0.5 },
    });
    const e2 = log.appendEvent({
      type: 'evaluate',
      topicId: 't2',
      topicTitle: 'Probability',
      summary: 'Bayes rule check',
      payload: { verdict: 'strong' },
    });
    const e3 = log.appendEvent({
      type: 'evaluate',
      topicId: 't1',
      topicTitle: 'Linear Algebra',
      summary: 'Eigenvalues check',
      payload: { verdict: 'partial' },
    });

    // Inject a malformed line into the JSONL file
    fs.appendFileSync(log.filePath, '{not-valid-json\n', 'utf8');

    const all = log.readEvents();
    assert.equal(all.length, 3);
    assert.equal(all[0].id, e3.id);
    assert.equal(all[1].id, e2.id);
    assert.equal(all[2].id, e1.id);

    const evalOnly = log.readEvents({ type: 'evaluate' });
    assert.equal(evalOnly.length, 2);
    assert.equal(evalOnly[0].id, e3.id);
    assert.equal(evalOnly[1].id, e2.id);

    const t1Eval = log.readEvents({ type: 'evaluate', topicId: 't1' });
    assert.equal(t1Eval.length, 1);
    assert.equal(t1Eval[0].id, e3.id);

    const limited = log.readEvents({ limit: 2 });
    assert.equal(limited.length, 2);
    assert.equal(limited[0].id, e3.id);
    assert.equal(limited[1].id, e2.id);

    log.clear();
    assert.deepEqual(log.readEvents(), []);
  });
});

test('PromptStoreService returns defaults, persists overrides, ignores unknown/blank states, and resets', () => {
  withTempVault((vaultDir) => {
    const store = new PromptStoreService(vaultDir);

    const initial = store.getPrompts();
    for (const state of PROMPT_STATES) {
      assert.equal(initial.defaults[state], DEFAULT_PROMPTS[state]);
      assert.equal(initial.effective[state], DEFAULT_PROMPTS[state]);
    }
    assert.deepEqual(initial.overrides, {});

    const updated = store.savePrompts({
      probe: 'Ask two crisp diagnostic questions.',
      teach: '   ',
      unknownState: 'should be ignored',
    });
    assert.deepEqual(updated.overrides, { probe: 'Ask two crisp diagnostic questions.' });
    assert.equal(updated.effective.probe, 'Ask two crisp diagnostic questions.');
    assert.equal(updated.effective.teach, DEFAULT_PROMPTS.teach);
    assert.equal(updated.overrides.unknownState, undefined);

    // Reload from disk
    const reloaded = new PromptStoreService(vaultDir).getPrompts();
    assert.deepEqual(reloaded.overrides, { probe: 'Ask two crisp diagnostic questions.' });
    assert.equal(reloaded.effective.probe, 'Ask two crisp diagnostic questions.');

    const reset = store.resetPrompts();
    assert.deepEqual(reset.overrides, {});
    assert.equal(reset.effective.probe, DEFAULT_PROMPTS.probe);
  });
});
