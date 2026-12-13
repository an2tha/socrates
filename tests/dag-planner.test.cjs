const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  buildTopicDag,
  findMissingPrerequisite,
  getDagStatus,
} = require('../electron/services/dagPlanner');
const { AntigravityService } = require('../electron/services/antigravity');
const { CodexService, createAgentService } = require('../electron/services/codex');

test('buildTopicDag normalizes prereqIds, defaults missing prereqs to previous step, and computes depths', () => {
  const rawSteps = [
    { id: 's1', title: 'Foundations', prereqIds: ['nonexistent', 's1'] },
    { id: 's2', title: 'Branch A', prereqIds: ['s1', 's1'] },
    { id: 's3', title: 'Branch B', prereqIds: ['s1'] },
    { id: 's4', title: 'Synthesis', prereqIds: ['s2', 's3'] },
    { id: 's5', title: 'Extension' }, // no prereqIds -> defaults to s4
  ];

  const dag = buildTopicDag(rawSteps);

  assert.equal(dag.nodes.length, 5);
  assert.deepEqual(dag.nodes[0], { id: 's1', title: 'Foundations', prereqIds: [], depth: 0 });
  assert.deepEqual(dag.nodes[1], { id: 's2', title: 'Branch A', prereqIds: ['s1'], depth: 1 });
  assert.deepEqual(dag.nodes[2], { id: 's3', title: 'Branch B', prereqIds: ['s1'], depth: 1 });
  assert.deepEqual(dag.nodes[3], { id: 's4', title: 'Synthesis', prereqIds: ['s2', 's3'], depth: 2 });
  assert.deepEqual(dag.nodes[4], { id: 's5', title: 'Extension', prereqIds: ['s4'], depth: 3 });

  assert.deepEqual(dag.edges, [
    { from: 's1', to: 's2' },
    { from: 's1', to: 's3' },
    { from: 's2', to: 's4' },
    { from: 's3', to: 's4' },
    { from: 's4', to: 's5' },
  ]);

  assert.deepEqual(dag.steps.map((s) => s.prereqIds), [[], ['s1'], ['s1'], ['s2', 's3'], ['s4']]);
});

test('buildTopicDag breaks cycles cleanly and produces a valid acyclic graph', () => {
  const rawSteps = [
    { id: 'a', title: 'A', prereqIds: ['c'] },
    { id: 'b', title: 'B', prereqIds: ['a'] },
    { id: 'c', title: 'C', prereqIds: ['b'] },
  ];

  const dag = buildTopicDag(rawSteps);

  // Verify no cycles exist by checking every edge goes from lower depth to higher depth
  const depthById = new Map(dag.nodes.map((n) => [n.id, n.depth]));
  for (const edge of dag.edges) {
    assert.ok(
      depthById.get(edge.from) < depthById.get(edge.to),
      `Expected acyclic edge ${edge.from} -> ${edge.to}`
    );
  }
  assert.equal(dag.nodes.length, 3);
});

test('findMissingPrerequisite returns earliest unmastered prerequisite and skips requiresCheck: false', () => {
  const steps = [
    { id: 's1', title: 'Notation', prereqIds: [], requiresCheck: false },
    { id: 's2', title: 'Core Mechanism', prereqIds: ['s1'], requiresCheck: true },
    { id: 's3', title: 'Edge Case', prereqIds: ['s2'], requiresCheck: true },
    { id: 's4', title: 'Synthesis', prereqIds: ['s3'], requiresCheck: true },
  ];

  // s1 does not require check, so earliest unmastered prereq of s4 is s2
  const missing1 = findMissingPrerequisite(steps, {}, 's4');
  assert.equal(missing1?.id, 's2');

  // Once s2 is mastered, earliest unmastered prereq of s4 is s3
  const missing2 = findMissingPrerequisite(steps, { s2: { verdict: 'strong' } }, 's4');
  assert.equal(missing2?.id, 's3');

  // Once s2 and s3 are mastered, no missing prerequisite
  const missing3 = findMissingPrerequisite(
    steps,
    { s2: { verdict: 'strong' }, s3: { verdict: 'strong' } },
    's4'
  );
  assert.equal(missing3, null);
});

test('getDagStatus classifies nodes as mastered, current, available, or locked', () => {
  const steps = [
    { id: 's1', title: 'Root', prereqIds: [], requiresCheck: true },
    { id: 's2', title: 'Branch A', prereqIds: ['s1'], requiresCheck: true },
    { id: 's3', title: 'Branch B', prereqIds: ['s1'], requiresCheck: true },
    { id: 's4', title: 'Merge', prereqIds: ['s2', 's3'], requiresCheck: true },
  ];

  const checkpoints = {
    s1: { verdict: 'strong' },
    s2: { verdict: 'partial' },
  };

  const result = getDagStatus(steps, checkpoints, 's2');
  const statusById = Object.fromEntries(result.nodes.map((n) => [n.id, n.status]));

  assert.equal(statusById.s1, 'mastered');
  assert.equal(statusById.s2, 'current');
  assert.equal(statusById.s3, 'available');
  assert.equal(statusById.s4, 'locked');
  assert.equal(result.edges.length, 4);
});

test('probeTopic, evaluateProbe, and researchTopic with probeResult work across Antigravity and Codex', async () => {
  const service = new AntigravityService();
  let capturedPrompt = '';

  service.promptJson = async ({ prompt }) => {
    capturedPrompt = prompt;
    return {
      questions: [
        { id: 'q1', prompt: 'Why does DNA replicate 5 to 3?', concept: 'DNA polymerase directionality' },
        { id: 'q2', prompt: 'What happens without ligase?', concept: 'Okazaki fragment joining' },
      ],
    };
  };

  const probe = await service.probeTopic({ topic: 'DNA Replication', scope: 'Molecular Biology' });
  assert.equal(probe.questions.length, 2);
  assert.equal(probe.questions[0].id, 'q1');
  assert.match(capturedPrompt, /DNA Replication/);

  service.promptJson = async ({ prompt }) => {
    capturedPrompt = prompt;
    return {
      summary: 'Knows base pairing, struggles with lagging strand.',
      knownConcepts: ['Base pairing'],
      gaps: ['Okazaki fragments'],
      recommendedFocus: 'Focus on lagging strand synthesis.',
    };
  };

  const evaluation = await service.evaluateProbe({
    topic: 'DNA Replication',
    questions: probe.questions,
    answers: { q1: 'A pairs with T', q2: 'Not sure' },
  });
  assert.deepEqual(evaluation.knownConcepts, ['Base pairing']);
  assert.deepEqual(evaluation.gaps, ['Okazaki fragments']);

  service.promptJsonStream = async ({ prompt }) => {
    capturedPrompt = prompt;
    return {
      overview: 'Targeted plan',
      steps: [
        { id: 'step-1', title: 'Lagging Strand', prereqIds: [], explanation: 'Synthesized discontinuously.' },
        { id: 'step-2', title: 'DNA Ligase', prereqIds: ['step-1'], explanation: 'Seals nicks.' },
      ],
    };
  };

  const researched = await service.researchTopic({
    title: 'DNA Replication',
    probeResult: evaluation,
  });
  assert.match(capturedPrompt, /Base pairing/);
  assert.match(capturedPrompt, /Okazaki fragments/);
  assert.deepEqual(researched.steps[1].prereqIds, ['step-1']);
  assert.equal(researched.dag.edges.length, 1);

  // Verify CodexService inherits probeTopic and evaluateProbe via createAgentService
  const answer = (value) => ({ type: 'item.completed', item: { type: 'agent_message', text: JSON.stringify(value) } });
  const mockClient = {
    startThread() {
      return {
        async runStreamed() {
          return {
            events: (async function* () {
              yield answer({ questions: [{ id: 'p1', prompt: 'Explain entropy.', concept: 'Entropy' }] });
            })(),
          };
        },
      };
    },
  };
  const routed = createAgentService(() => ({ sdk: { provider: 'codex' } }), { client: mockClient });
  const codexProbe = await routed.probeTopic({ topic: 'Thermodynamics' });
  assert.equal(codexProbe.provider, 'codex');
  assert.equal(codexProbe.questions[0].concept, 'Entropy');
});
