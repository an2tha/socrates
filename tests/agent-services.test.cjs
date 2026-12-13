const { test } = require('node:test');
const assert = require('node:assert/strict');
const { CodexService, createAgentService } = require('../electron/services/codex');
const { AntigravityService } = require('../electron/services/antigravity');

function mockClient(events, capture = {}) {
  return { startThread(options) {
    capture.options = options;
    return { async runStreamed(prompt, turn) {
      capture.prompt = prompt;
      capture.signal = turn.signal;
      return { events: (async function* () { for (const event of events) yield event; })() };
    } };
  } };
}
const answer = (value) => ({ type: 'item.completed', item: { type: 'agent_message', text: JSON.stringify(value) } });

test('Codex streams tool activity, omits reasoning, and uses read-only local SDK settings', async () => {
  const capture = {}, activity = [];
  const service = new CodexService({ client: mockClient([
    { type: 'item.completed', item: { type: 'reasoning', text: 'private' } },
    { type: 'item.completed', item: { id: 'search-1', type: 'web_search', query: 'DNA' } },
    answer({ ok: true }),
  ], capture) });
  assert.deepEqual(await service.promptJsonStream({ prompt: 'test', onActivity: (a) => activity.push(a) }), { ok: true });
  assert.equal(capture.options.sandboxMode, 'read-only');
  assert.equal(capture.options.approvalPolicy, 'never');
  assert.equal(capture.options.model, undefined);
  assert.equal(activity.some((a) => a.text.includes('private')), false);
  assert.equal(activity.some((a) => a.text.includes('DNA')), true);
});

test('Codex failure cannot become a synthetic mastery pass', async () => {
  const service = new CodexService({ client: mockClient([{ type: 'turn.failed', error: { message: 'Not logged in' } }]) });
  await assert.rejects(service.evaluateCheckpoint({ userTrace: 'A long answer '.repeat(30) }), /Not logged in/);
});

test('Codex rejects malformed final output', async () => {
  const service = new CodexService({ client: mockClient([answer([])]) });
  await assert.rejects(service.promptJson({ prompt: 'test' }), /invalid response/);
});

test('wall questions accumulate reasoning and preserve board state without revealing criteria in returned history', async () => {
  const service = new AntigravityService();
  const board = { elements: [{ id: 'premise', type: 'box', label: 'Given' }] };
  const step = { checkpointPrompt: 'Why?', expectedTrace: 'Private rubric' };
  let captured;
  service.promptJson = async ({ prompt }) => { captured = prompt; return { verdict: 'partial', feedback: 'Valid first step', followUpNudge: 'What follows?', diagram: board }; };
  const first = await service.evaluateWallQuestion({ step, userTrace: 'Premise' });
  assert.equal(first.history.length, 1);
  assert.equal(first.verdict, 'partial');
  service.promptJson = async ({ prompt }) => { captured = prompt; return { verdict: 'strong', feedback: 'Solved', diagram: board }; };
  const second = await service.evaluateWallQuestion({ step, history: first.history, diagram: first.diagram, userTrace: 'Conclusion' });
  assert.match(captured, /Premise/);
  assert.match(captured, /premise/);
  assert.equal(second.history.length, 2);
  assert.deepEqual(first.history[0].diagram, board);
  assert.deepEqual(second.history[0].diagram, board);
  assert.deepEqual(second.history[1].diagram, board);
  assert.equal(second.verdict, 'strong');
  assert.equal(JSON.stringify(second.history).includes('Private rubric'), false);
});

test('wall question errors and invalid verdicts do not grant mastery', async () => {
  const service = new AntigravityService();
  service.promptJson = async () => ({ verdict: 'strong', feedback: 'ok' });
  await assert.rejects(service.evaluateWallQuestion({ step: {}, userTrace: 'test' }), /incomplete/);
  service.promptJson = async () => { throw new Error('offline'); };
  await assert.rejects(service.evaluateWallQuestion({ step: {}, userTrace: 'test' }), /offline/);
});

test('provider routing follows the saved profile and labels Codex responses', async () => {
  const profile = { sdk: { provider: 'codex' } };
  const service = createAgentService(() => profile, { client: mockClient([answer({ text: 'done' })]) });
  const result = await service.shapeOutput({ rawTrace: 'test' });
  assert.equal(result.provider, 'codex');
  assert.equal(result.source, 'codex');
});

test('gate history, diagram, and current position survive a vault restart', () => {
  const fs = require('fs');
  const os = require('os');
  const path = require('path');
  const { VaultService } = require('../electron/services/vault');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'socratez-gate-test-'));
  try {
    const vault = new VaultService(dir);
    const topic = { id: 'gate-test', currentStepIndex: 1, steps: [{ id: 'intro' }, { id: 'gate', kind: 'wall_question' }],
      checkpoints: { gate: { verdict: 'partial', history: [{ userTrace: 'Premise', feedback: 'Continue' }], diagram: { elements: [] } } } };
    vault.saveTopic(topic);
    const restored = new VaultService(dir).getTopic('gate-test');
    assert.equal(restored.currentStepIndex, 1);
    assert.deepEqual(restored.checkpoints, topic.checkpoints);
    assert.equal(restored.steps[1].kind, 'wall_question');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('core concept refresher requires a visual teaching sequence', async () => {
  const service = new AntigravityService();
  const pages = Array.from({ length: 3 }, (_, i) => ({ title: `Concept ${i}`, explanation: 'A concrete explanation', diagram: { svgMarkup: '<circle cx="40" cy="40" r="20" />', elements: [] } }));
  service.promptJson = async () => ({ pages });
  assert.deepEqual(await service.teachCoreConcept({ concept: { title: 'Diffusion' } }), pages);
  service.promptJson = async () => ({ pages: [{ title: 'No visual', explanation: 'Text only' }] });
  await assert.rejects(service.teachCoreConcept({ concept: {} }), /visual refresher/);
});

test('provider dispatcher preserves refresher page arrays', async () => {
  const pages = Array.from({ length: 3 }, () => ({ title: 'Concept', explanation: 'Explanation', diagram: { svgMarkup: '<circle />' } }));
  const service = createAgentService(() => ({ sdk: { provider: 'codex' } }), { client: mockClient([answer({ pages })]) });
  assert.deepEqual(await service.teachCoreConcept({ concept: {} }), pages);
});

test('string false cannot pass a fast-forward check', async () => {
  const service = new CodexService({ client: mockClient([answer({ passed: 'false' })]) });
  assert.equal((await service.evaluateFastForward({ userTrace: 'test' })).passed, false);
});
