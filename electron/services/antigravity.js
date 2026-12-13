const { spawn } = require('child_process');
const path = require('path');
const os = require('os');
const fs = require('fs');

function findAgyBinary() {
  const candidates = [
    process.env.AGY_BIN,
    path.join(os.homedir(), '.local', 'bin', 'agy'),
    '/usr/local/bin/agy',
    '/opt/homebrew/bin/agy',
  ].filter(Boolean);

  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return 'agy';
}

function runProcess(bin, args, { timeoutMs = 45000, cwd } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(bin, args, {
      cwd: cwd || process.cwd(),
      env: { ...process.env, PATH: `${path.join(os.homedir(), '.local', 'bin')}:/opt/homebrew/bin:/usr/local/bin:${process.env.PATH || ''}` },
    });

    let stdout = '';
    let stderr = '';
    let settled = false;

    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        child.kill('SIGTERM');
        reject(new Error(`Antigravity CLI timed out after ${Math.round(timeoutMs / 1000)}s`));
      }
    }, timeoutMs);

    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString();
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });

    child.on('error', (err) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        reject(err);
      }
    });

    child.on('close', (code) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        if (code === 0) {
          resolve({ stdout: stdout.trim(), stderr: stderr.trim() });
        } else {
          reject(new Error(stderr.trim() || stdout.trim() || `agy exited with code ${code}`));
        }
      }
    });
  });
}

function extractJson(text) {
  if (!text) throw new Error('Empty response from Antigravity');
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    // Strip markdown fences or leading/trailing commentary
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced) {
      return JSON.parse(fenced[1].trim());
    }
    const firstBrace = trimmed.indexOf('{');
    const lastBrace = trimmed.lastIndexOf('}');
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      return JSON.parse(trimmed.slice(firstBrace, lastBrace + 1));
    }
    throw new Error('Could not parse structured JSON from Antigravity output');
  }
}

function buildInteractiveCanvasHtml(title, conceptA, conceptB, misconception) {
  const safeTitle = String(title || 'Concept Model').replace(/</g, '&lt;');
  const safeA = String(conceptA || 'Premise / Mechanism').replace(/</g, '&lt;');
  const safeB = String(conceptB || 'Observed Outcome').replace(/</g, '&lt;');
  const safeM = String(misconception || 'Skipping the causal bridge').replace(/</g, '&lt;');

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif;
    background: transparent;
    color: #141413;
    padding: 14px 16px;
    user-select: none;
  }
  @media (prefers-color-scheme: dark) {
    body { color: #f2efe9; }
    .note { color: #a8a39a; }
    button { border-color: rgba(242,239,233,0.22); }
    button.active { background: #f2efe9; color: #161513; border-color: #f2efe9; }
  }
  .wrap { display: flex; flex-direction: column; gap: 12px; }
  .bar { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .title { font-family: "New York", "Iowan Old Style", Georgia, serif; font-size: 14px; font-weight: 600; }
  .controls { display: flex; gap: 6px; }
  button {
    font: inherit; font-size: 11.5px; font-weight: 500; padding: 4px 10px;
    border-radius: 4px; border: 1px solid rgba(20,20,19,0.22);
    background: transparent; color: inherit; cursor: pointer;
  }
  button.active { background: #141413; color: #fbfaf7; border-color: #141413; }
  canvas { width: 100%; height: 220px; border-radius: 4px; border: 1px solid rgba(120,115,105,0.24); display: block; }
  .note { font-family: "New York", Georgia, serif; font-size: 13px; line-height: 1.5; color: #57544e; }
</style>
</head>
<body>
  <div class="wrap">
    <div class="bar">
      <span class="title">${safeTitle}</span>
      <div class="controls">
        <button id="btn-solid" class="active">Trace</button>
        <button id="btn-gap">Gap</button>
      </div>
    </div>
    <canvas id="c" width="640" height="220"></canvas>
    <p id="caption" class="note">Select a node to inspect how "${safeA}" connects to "${safeB}".</p>
  </div>
  <script>
    const canvas = document.getElementById('c');
    const ctx = canvas.getContext('2d');
    const caption = document.getElementById('caption');
    const dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    let mode = 'solid';
    let selected = 1;

    const nodes = [
      { x: 110, y: 112, r: 44, label: ${JSON.stringify(safeA.slice(0, 22))}, detail: 'Premise: establish the governing mechanism first.' },
      { x: 320, y: 112, r: 46, label: 'Causal Bridge', detail: 'Intermediate trace: the link most often skipped.' },
      { x: 530, y: 112, r: 44, label: ${JSON.stringify(safeB.slice(0, 22))}, detail: 'Conclusion: valid only when backed by the causal bridge.' },
    ];

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = dark ? '#1d1c19' : '#fbfaf7';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.lineWidth = mode === 'solid' ? 2.4 : 1.3;
      ctx.setLineDash(mode === 'solid' ? [] : [5, 5]);
      ctx.strokeStyle = mode === 'solid' ? (dark ? '#f2efe9' : '#141413') : (dark ? '#f59cbc' : '#b83d6b');

      ctx.beginPath();
      ctx.moveTo(nodes[0].x + nodes[0].r, nodes[0].y);
      ctx.lineTo(nodes[1].x - nodes[1].r, nodes[1].y);
      ctx.moveTo(nodes[1].x + nodes[1].r, nodes[1].y);
      ctx.lineTo(nodes[2].x - nodes[2].r, nodes[2].y);
      ctx.stroke();
      ctx.setLineDash([]);

      if (mode === 'gap') {
        ctx.fillStyle = dark ? 'rgba(232, 126, 164, 0.24)' : 'rgba(244, 168, 194, 0.42)';
        ctx.fillRect(205, 22, 230, 28);
        ctx.fillStyle = dark ? '#f2efe9' : '#141413';
        ctx.font = 'italic 12px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText(${JSON.stringify(safeM.slice(0, 32))}, 320, 40);
      }

      nodes.forEach((n, idx) => {
        const active = idx === selected;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fillStyle = active
          ? (dark ? '#f2efe9' : '#141413')
          : (dark ? '#161513' : '#f7f5f0');
        ctx.fill();
        ctx.lineWidth = active ? 2 : 1.1;
        ctx.strokeStyle = dark ? 'rgba(242,239,233,0.45)' : 'rgba(20,20,19,0.45)';
        ctx.stroke();

        ctx.fillStyle = active ? (dark ? '#161513' : '#fbfaf7') : (dark ? '#f2efe9' : '#141413');
        ctx.font = '600 11.5px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText(n.label, n.x, n.y + 4);
      });
    }

    canvas.addEventListener('click', (e) => {
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) * (canvas.width / rect.width);
      const y = (e.clientY - rect.top) * (canvas.height / rect.height);
      nodes.forEach((n, idx) => {
        if (Math.hypot(x - n.x, y - n.y) <= n.r + 6) {
          selected = idx;
          caption.textContent = n.detail;
          draw();
        }
      });
    });

    document.getElementById('btn-solid').onclick = () => {
      mode = 'solid';
      document.getElementById('btn-solid').classList.add('active');
      document.getElementById('btn-gap').classList.remove('active');
      caption.textContent = 'Solid trace: premise connects explicitly through the causal bridge.';
      draw();
    };
    document.getElementById('btn-gap').onclick = () => {
      mode = 'gap';
      document.getElementById('btn-gap').classList.add('active');
      document.getElementById('btn-solid').classList.remove('active');
      caption.textContent = 'Dashed trace: skipping the bridge weakens recall.';
      draw();
    };
    draw();
  </script>
</body>
</html>`;
}

function formatAttachments(attachments = []) {
  if (!attachments || attachments.length === 0) return '';
  const lines = attachments.map((a) => {
    const preview = a.textPreview ? `\nExcerpt:\n${a.textPreview.slice(0, 1500)}` : '';
    return `- ${a.name} (${a.mimeType}, path: ${a.storedPath})${preview}`;
  });
  return `\nAttached learner files:\n${lines.join('\n')}\n`;
}

class AntigravityService {
  constructor() {
    this.bin = findAgyBinary();
  }

  async checkStatus() {
    try {
      const { stdout } = await runProcess(this.bin, ['models'], { timeoutMs: 12000 });
      const models = stdout
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line && !line.startsWith('Fetching'))
        .map((line) => {
          const [id, ...rest] = line.split(/\t+|\s{2,}/);
          return { id: id.trim(), label: rest.join(' ').trim() || id.trim() };
        });
      return {
        connected: true,
        binary: this.bin,
        models: models.length
          ? models
          : [{ id: 'gemini-4-neon-medium', label: 'Gemini 4 Neon (Medium)' }],
      };
    } catch (err) {
      return {
        connected: false,
        binary: this.bin,
        error: err.message,
        models: [{ id: 'gemini-4-neon-medium', label: 'Gemini 4 Neon (Medium)' }],
      };
    }
  }

  async promptJson({ prompt, model = 'gemini-4-neon-medium', effort = 'medium', systemContext = '', timeoutMs = 45000 }) {
    const fullPrompt = [
      systemContext ? `SYSTEM CONTEXT:\n${systemContext}\n` : '',
      'Respond ONLY with valid JSON. No markdown fences, no commentary outside the JSON object.',
      prompt,
    ]
      .filter(Boolean)
      .join('\n\n');

    const args = ['--print', '--output-format', 'text', '--disable-slash-commands'];
    if (model) args.push('--model', model);
    if (effort) args.push('--effort', effort);
    args.push(fullPrompt);

    const { stdout } = await runProcess(this.bin, args, { timeoutMs });
    return extractJson(stdout);
  }

  async analyzeOnboarding({ focusArea, examFormat, rawReasoning, attachments = [], model, effort, agentInstructions }) {
    const targetLabel = examFormat || 'Structured Response';
    const prompt = `You are Socratez, a Socratic tutor whose goal is maximum learning for minimum effort while preserving productive struggle.
The learner is onboarding.
Focus area: ${focusArea}
Target format / rubric: ${targetLabel}
Learner's raw reasoning trace:
"""
${rawReasoning}
"""${formatAttachments(attachments)}

Return a JSON object with:
{
  "baselineSummary": "2-sentence crisp assessment of their current mental model",
  "strengths": ["short bullet", "short bullet"],
  "blindSpots": ["specific missing intermediate reasoning step"],
  "shapedOutput": "A concise example showing how their raw reasoning translates into ${examFormat} format",
  "socraticNudge": "One sharp question that forces productive struggle without giving away the answer",
  "reasoningModel": {
    "nodes": [
      { "id": "slug", "label": "Short Node Name", "kind": "concept|claim|reasoning_trace|misconception", "confidence": 0.4, "summary": "1 sentence" }
    ],
    "edges": [
      { "source": "slug1", "target": "slug2", "weight": 0.35, "relation": "causes|supports|gaps" }
    ]
  },
  "gist": "1-2 sentence compressed session gist for vector memory"
}`;

    try {
      const data = await this.promptJson({ prompt, model, effort, systemContext: agentInstructions });
      return {
        source: 'antigravity',
        ...data,
        canvasHtml: buildInteractiveCanvasHtml(
          `${focusArea} — Reasoning Model`,
          data.reasoningModel?.nodes?.[0]?.label || focusArea,
          data.reasoningModel?.nodes?.[data.reasoningModel.nodes.length - 1]?.label || examFormat,
          data.blindSpots?.[0] || 'Unstated causal link'
        ),
      };
    } catch (err) {
      const baseSlug = focusArea.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 24) || 'focus';
      return {
        source: 'offline-fallback',
        fallbackReason: err.message,
        baselineSummary: `You have an intuitive starting point on ${focusArea}, with a clear target framing for ${examFormat}. To lock this in, we need to make the hidden middle step explicit rather than jumping straight to the conclusion.`,
        strengths: [
          `Anchored your raw trace directly to ${focusArea}`,
          `Identified a concrete outcome relevant to ${examFormat}`,
        ],
        blindSpots: [
          `Missing explicit causal bridge explaining *why* your premise guarantees the conclusion`,
          `Boundary condition not yet tested (when does this rule break down?)`,
        ],
        shapedOutput: `[${examFormat} Framing] Starting from the core mechanism of ${focusArea}, ${rawReasoning.slice(0, 140).trim()}... — therefore, under standard rubric criteria, state the governing principle first, show the intermediate transformation, and close with the bounded conclusion.`,
        socraticNudge: `If a strict ${examFormat} grader asked "what happens if your first assumption fails?", which intermediate step in your reasoning would collapse first?`,
        reasoningModel: {
          nodes: [
            { id: `${baseSlug}-premise`, label: `${focusArea} Core`, kind: 'concept', confidence: 0.65, summary: 'Core concept introduced in onboarding.' },
            { id: `${baseSlug}-bridge`, label: 'Causal Bridge', kind: 'reasoning_trace', confidence: 0.35, summary: 'Intermediate trace that needs deliberate practice.' },
            { id: `${baseSlug}-format`, label: `${examFormat} Output`, kind: 'claim', confidence: 0.55, summary: `Exam-conformed phrasing for ${examFormat}.` },
          ],
          edges: [
            { source: `${baseSlug}-premise`, target: `${baseSlug}-bridge`, weight: 0.3, relation: 'requires' },
            { source: `${baseSlug}-bridge`, target: `${baseSlug}-format`, weight: 0.45, relation: 'shapes' },
          ],
        },
        canvasHtml: buildInteractiveCanvasHtml(
          `${focusArea} — Reasoning Model`,
          focusArea,
          `${examFormat} Output`,
          'Skipping the causal bridge'
        ),
        gist: `Onboarding on ${focusArea} (${examFormat}). Baseline captured; needs stronger intermediate causal trace.`,
      };
    }
  }

  async researchTopic({ title, examFormat, rubric, attachments = [], memoryContext, model, effort, agentInstructions }) {
    const prompt = `You are Socratez. Research the topic "${title}" for a learner targeting "${examFormat || 'Deep Mastery'}".
Constraints / Rubric: ${rubric || 'Standard conceptual mastery + clear causal reasoning'}
Relevant prior learner memory: ${memoryContext || 'None yet'}${formatAttachments(attachments)}

Return a JSON object with:
{
  "overview": "2-sentence crisp framing of why this topic matters and where learners stumble",
  "steps": [
    {
      "id": "step-1",
      "title": "Short step title",
      "explanation": "Concise, high-signal explanation (3-4 sentences). Do not over-explain.",
      "checkpointPrompt": "A short reasoning-trace question that forces struggle before moving on",
      "expectedTrace": "The key reasoning step the learner should surface",
      "visualConceptA": "Short label A",
      "visualConceptB": "Short label B",
      "visualGap": "Common misconception"
    }
  ],
  "briefMarkdown": "# Brief: ${title}\\n\\nConcise recall brief in Markdown with ## Key Reasoning Traces to Adopt",
  "practicePrompt": "A realistic ${examFormat || 'essay'} practice prompt respecting the rubric",
  "nodes": [
    { "id": "slug", "label": "Concept", "kind": "concept|reasoning_trace", "confidence": 0.4, "summary": "1 sentence" }
  ],
  "edges": [
    { "source": "slug1", "target": "slug2", "weight": 0.35, "relation": "connects" }
  ]
}
Include exactly 3 steps.`;

    try {
      const data = await this.promptJson({ prompt, model, effort, systemContext: agentInstructions, timeoutMs: 55000 });
      const steps = (data.steps || []).map((s, idx) => ({
        ...s,
        id: s.id || `step-${idx + 1}`,
        canvasHtml: buildInteractiveCanvasHtml(
          s.title || title,
          s.visualConceptA || title,
          s.visualConceptB || 'Outcome',
          s.visualGap || 'Unstated step'
        ),
      }));
      return { source: 'antigravity', ...data, steps };
    } catch (err) {
      const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 22) || 'topic';
      const steps = [
        {
          id: 'step-1',
          title: `Core Mechanism of ${title}`,
          explanation: `${title} is best understood by separating the underlying driver from its surface symptoms. Rather than memorizing definitions, anchor on what changes when a single variable shifts. Notice what stays invariant across cases.`,
          checkpointPrompt: `In your own words (2–3 sentences), what is the single driving mechanism behind ${title}, and what breaks if it is removed?`,
          expectedTrace: `Identify the governing mechanism and state the counterfactual when it is absent.`,
          canvasHtml: buildInteractiveCanvasHtml(`${title}: Core Mechanism`, 'Driver', 'Invariant Effect', 'Memorizing without mechanism'),
        },
        {
          id: 'step-2',
          title: 'Causal Chain & Edge Cases',
          explanation: `Most exam errors on ${title} happen in the middle link: students name the starting condition and the final result, skipping the transformation between them. Testing an edge case exposes whether your mental model actually predicts reality.`,
          checkpointPrompt: `Trace the step-by-step chain from input to outcome in ${title}. Where is the most fragile link?`,
          expectedTrace: `Explicitly articulate the intermediate step and name one boundary condition.`,
          canvasHtml: buildInteractiveCanvasHtml(`${title}: Causal Chain`, 'Condition', 'Edge-Case Result', 'Skipping intermediate transform'),
        },
        {
          id: 'step-3',
          title: `Applying ${title} under ${examFormat || 'Rubric'} Constraints`,
          explanation: `High-scoring responses under ${examFormat || 'strict rubrics'} map each conceptual step to explicit evidence and concise terminology. Keep your raw reasoning sharp first, then shape the prose to match the rubric.`,
          checkpointPrompt: `Draft a raw reasoning trace answering why ${title} matters in a real ${examFormat || 'exam'} scenario.`,
          expectedTrace: `Connect mechanism + evidence + bounded conclusion.`,
          canvasHtml: buildInteractiveCanvasHtml(`${title}: Rubric Alignment`, 'Raw Reasoning', `${examFormat || 'Rubric'} Answer`, 'Vague phrasing without proof'),
        },
      ];
      return {
        source: 'offline-fallback',
        fallbackReason: err.message,
        overview: `A structured 3-step struggle sequence for ${title}, tuned for ${examFormat || 'deep mastery'}.`,
        steps,
        briefMarkdown: `# Brief: ${title}\n\n## Core Mechanism\n- Separate the governing driver from surface outcomes.\n\n## Key Reasoning Traces to Adopt\n- **Counterfactual check:** State what fails if the main premise is removed.\n- **Causal bridge:** Never jump from premise to conclusion without the intermediate mechanism.\n- **Rubric framing (${examFormat || 'Standard'}):** Lead with the claim, back it with the mechanism, close with boundary conditions.\n`,
        practicePrompt: `Write a concise ${examFormat || 'structured'} response explaining ${title}, explicitly stating the causal mechanism and one boundary condition where the standard model must be qualified.${rubric ? ` Rubric: ${rubric}` : ''}`,
        nodes: [
          { id: `${slug}-core`, label: title, kind: 'concept', confidence: 0.4, summary: `Primary topic node for ${title}.` },
          { id: `${slug}-mech`, label: `${title} Mechanism`, kind: 'reasoning_trace', confidence: 0.3, summary: 'Causal mechanism reasoning trace.' },
          { id: `${slug}-edge`, label: `${title} Boundary`, kind: 'reasoning_trace', confidence: 0.25, summary: 'Boundary condition & edge-case trace.' },
        ],
        edges: [
          { source: `${slug}-core`, target: `${slug}-mech`, weight: 0.35, relation: 'explained_by' },
          { source: `${slug}-mech`, target: `${slug}-edge`, weight: 0.25, relation: 'bounded_by' },
        ],
      };
    }
  }

  async evaluateCheckpoint({ topicTitle, stepTitle, checkpointPrompt, expectedTrace, userTrace, attachments = [], model, effort, agentInstructions }) {
    const prompt = `You are Socratez evaluating a learner's reasoning trace. Struggle is required—do NOT hand over the answer if they missed a step; nudge them clearly.
Topic: ${topicTitle}
Step: ${stepTitle}
Question: ${checkpointPrompt}
Target trace: ${expectedTrace}
Learner's reasoning trace:
"""
${userTrace}
"""${formatAttachments(attachments)}

Return JSON:
{
  "verdict": "strong|partial|gap",
  "feedback": "2-3 crisp sentences evaluating their reasoning trace",
  "missingTrace": "The specific intermediate trace still weak or missing (empty string if strong)",
  "followUpNudge": "One concise Socratic follow-up prompt",
  "confidenceDelta": 0.15
}`;

    try {
      const data = await this.promptJson({ prompt, model, effort, systemContext: agentInstructions });
      return { source: 'antigravity', ...data };
    } catch (err) {
      const len = userTrace.trim().split(/\s+/).length;
      const verdict = len >= 22 ? 'strong' : len >= 10 ? 'partial' : 'gap';
      return {
        source: 'offline-fallback',
        fallbackReason: err.message,
        verdict,
        feedback:
          verdict === 'strong'
            ? `Solid reasoning trace—you articulated a clear causal chain for ${stepTitle}. Now pressure-test it against a counterexample before locking it in.`
            : `You captured part of the idea, but the intermediate link in ${stepTitle} is still compressed. Spell out *why* your first claim forces the next one.`,
        missingTrace: verdict === 'strong' ? '' : expectedTrace || 'Explicit intermediate causal step',
        followUpNudge: `What single piece of evidence would disprove your trace for ${stepTitle}?`,
        confidenceDelta: verdict === 'strong' ? 0.2 : 0.1,
      };
    }
  }

  async shapeOutput({ topicTitle, examFormat, rubric, rawTrace, attachments = [], model, effort, agentInstructions }) {
    const prompt = `You are Socratez in Output-Shaping mode.
Transform the learner's raw reasoning trace into a clean response conforming to "${examFormat || 'Structured Response'}" without inventing concepts they didn't reason through (flag gaps instead).
Topic: ${topicTitle}
Rubric: ${rubric || 'Clear thesis, causal proof, boundary condition'}
Raw reasoning trace:
"""
${rawTrace}
"""${formatAttachments(attachments)}

Return JSON:
{
  "shapedDraft": "The shaped output matching ${examFormat}",
  "structuralNotes": ["What changed to fit ${examFormat}", "Where the learner still needs to supply evidence"]
}`;

    try {
      const data = await this.promptJson({ prompt, model, effort, systemContext: agentInstructions });
      return { source: 'antigravity', ...data };
    } catch (err) {
      return {
        source: 'offline-fallback',
        fallbackReason: err.message,
        shapedDraft: `In addressing ${topicTitle} (${examFormat || 'Structured Response'}), the central claim rests on the following mechanism: ${rawTrace.trim()} To satisfy rubric precision, this relationship holds specifically when the governing premise is active, and must be qualified at boundary conditions.`,
        structuralNotes: [
          `Opened with an explicit thesis statement anchored to ${examFormat || 'the rubric'}.`,
          'Preserved your raw causal reasoning while separating premise, mechanism, and qualification.',
        ],
      };
    }
  }

  async judgeEssay({ topicTitle, examFormat, rubric, essayText, attachments = [], model, effort, agentInstructions }) {
    const prompt = `You are Socratez performing Final Judgement on a learner's written response.
Topic: ${topicTitle}
Format: ${examFormat || 'Essay'}
Rubric: ${rubric || 'Conceptual accuracy, explicit causal reasoning traces, format alignment'}
Learner's text:
"""
${essayText}
"""${formatAttachments(attachments)}

Pick 2 to 4 exact substrings from the learner's text and annotate them using ONLY these 3 non-offensive highlight colors:
- "cyan": Clarity / logic flow refinement
- "yellow": Missing or weak reasoning trace
- "pink": Format / rubric alignment gap

Return JSON:
{
  "rubricScore": 78,
  "overallSummary": "2 crisp sentences summarizing performance against the rubric",
  "annotations": [
    {
      "id": "ann-1",
      "quote": "exact substring from learner's text",
      "color": "cyan|yellow|pink",
      "category": "Short label",
      "suggestion": "Concrete suggestion on how to strengthen this span",
      "feasibleReasoningTrace": "The feasible reasoning trace the learner would naturally use to fix this"
    }
  ],
  "gist": "1-2 sentence session gist for vector DB"
}`;

    try {
      const data = await this.promptJson({ prompt, model, effort, systemContext: agentInstructions, timeoutMs: 50000 });
      return { source: 'antigravity', ...data };
    } catch (err) {
      // Split essay into sentences to create realistic, exact-substring annotations
      const sentences = essayText
        .split(/(?<=[.!?])\s+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 12);

      const picks = sentences.slice(0, 3);
      const colors = ['yellow', 'cyan', 'pink'];
      const categories = ['Missing Reasoning Trace', 'Clarity & Logic Link', `${examFormat || 'Rubric'} Alignment`];
      const suggestions = [
        'Spell out the intermediate mechanism here rather than jumping straight to the conclusion.',
        'Tighten this phrasing so the cause-and-effect direction is unmistakable.',
        `Tie this claim explicitly back to the ${examFormat || 'rubric'} criteria with a boundary condition.`,
      ];
      const traces = [
        'Because X alters the governing constraint, Y follows step-by-step via Z.',
        'If A increases while B stays constant, then C must shift in the opposite direction.',
        `Under ${examFormat || 'exam'} conditions, state the rule, show the proof step, then note the exception.`,
      ];

      const annotations = (picks.length ? picks : [essayText.trim().slice(0, 80)]).map((quote, idx) => ({
        id: `ann-${idx + 1}`,
        quote,
        color: colors[idx % colors.length],
        category: categories[idx % categories.length],
        suggestion: suggestions[idx % suggestions.length],
        feasibleReasoningTrace: traces[idx % traces.length],
      }));

      return {
        source: 'offline-fallback',
        fallbackReason: err.message,
        rubricScore: Math.min(92, Math.max(58, 64 + Math.min(25, Math.floor(essayText.length / 22)))),
        overallSummary: `Your response on ${topicTitle} establishes a clear direction, but a few spans compress the intermediate reasoning trace. Hover each highlight to inspect the mapped reasoning trace and ask follow-up questions.`,
        annotations,
        gist: `Judged ${examFormat || 'essay'} on ${topicTitle}. Flagged ${annotations.length} reasoning and rubric refinements.`,
      };
    }
  }

  async clarifyAnnotation({ topicTitle, quote, suggestion, feasibleReasoningTrace, question, model, effort, agentInstructions }) {
    const prompt = `You are Socratez answering a learner's inline hover-box question about why you highlighted a span in their essay.
Topic: ${topicTitle}
Highlighted quote: "${quote}"
Your suggestion: ${suggestion}
Mapped feasible reasoning trace: ${feasibleReasoningTrace}
Learner's question: "${question}"

Return JSON:
{
  "answer": "Concise, direct 2-3 sentence explanation of why this was flagged and how the reasoning trace helps, without being sycophantic."
}`;

    try {
      const data = await this.promptJson({ prompt, model, effort, systemContext: agentInstructions });
      return { source: 'antigravity', ...data };
    } catch (err) {
      return {
        source: 'offline-fallback',
        fallbackReason: err.message,
        answer: `This span was highlighted because "${quote.slice(0, 48)}..." leaves the causal step implicit. Using the trace "${feasibleReasoningTrace}" makes your logic verifiable to both you and a rubric grader.`,
      };
    }
  }

  async runRumination({ profile, graph, recentGists, currentInstructions, currentPlan, model, effort }) {
    const weakEdges = (graph.edges || []).filter((e) => e.weight < 0.45);
    const weakNodes = (graph.nodes || []).filter((n) => n.confidence < 0.5);

    const prompt = `You are Socratez running your background Rumination Loop.
Review the learner's hard performance metrics, weak graph traces, and recent session gists.
Update the plain-Markdown agent instructions and learning plan—anchored to hard metrics so you NEVER soften struggle just to please the learner.

Metrics: ${JSON.stringify(profile.metrics || {})}
Weak nodes: ${JSON.stringify(weakNodes.slice(0, 8))}
Thin traces (weak edges): ${JSON.stringify(weakEdges.slice(0, 8))}
Recent session gists: ${JSON.stringify(recentGists.slice(0, 8))}
Current agent-instructions.md:
"""
${currentInstructions}
"""
Current learning-plan.md:
"""
${currentPlan}
"""

Return JSON:
{
  "summary": "2-sentence summary of what changed in this rumination pass",
  "agentInstructions": "Full updated Markdown for agent-instructions.md",
  "learningPlan": "Full updated Markdown for learning-plan.md",
  "sessionLogMarkdown": "# Rumination Pass\\n\\nConcise reflection log in Markdown",
  "nudgedTraces": ["Specific reasoning trace to nudge in future sessions"]
}`;

    try {
      const data = await this.promptJson({ prompt, model, effort, timeoutMs: 50000 });
      return { source: 'antigravity', ...data };
    } catch (err) {
      const stamp = new Date().toLocaleDateString();
      const weakLabel = weakNodes[0]?.label || 'intermediate causal links';
      const avg = profile.metrics?.averageRubricScore ?? 'N/A';
      return {
        source: 'offline-fallback',
        fallbackReason: err.message,
        summary: `Reflected on ${recentGists.length} session gists and ${weakEdges.length} thin traces. Prioritized ${weakLabel} while keeping struggle anchored to rubric score (${avg}).`,
        agentInstructions: `${currentInstructions.trim()}\n\n## Rumination Update (${stamp})\n- Nudge learner to explicitly verbalize **${weakLabel}** before output shaping.\n- Keep rubric score anchor active (current average: ${avg}).\n`,
        learningPlan: `${currentPlan.trim()}\n\n## Next Priority (${stamp})\n- Strengthen thin interconnection around **${weakLabel}** via a cold recall prompt before starting new material.\n`,
        sessionLogMarkdown: `# Rumination Log (${stamp})\n\n- **Average Rubric Score:** ${avg}\n- **Weak Nodes:** ${weakNodes.length}\n- **Thin Traces:** ${weakEdges.length}\n- **Action:** Updated \`agent-instructions.md\` and \`learning-plan.md\` to nudge explicit causal bridging.\n`,
        nudgedTraces: [weakLabel],
      };
    }
  }
}

module.exports = { AntigravityService };
