const fs = require('fs');
const path = require('path');
const { LocalVectorStore } = require('./vectorStore');

const DEFAULT_AGENT_INSTRUCTIONS = `# Socrates Agent Instructions

## Core Principle
- Goal: Maximum learning for minimum effort. **Struggle is always required.**
- Never hand over complete answers before the learner has attempted a reasoning trace.
- Adapt explanations to the learner's mental model, but anchor all adaptations to hard performance metrics (rubric scores, delayed recall, and misconception closure) so difficulty never softens just to please the learner.

## Reasoning Trace Coaching
- Ask for raw reasoning first (short text or voice brain-dump) before introducing output shaping.
- Surface missing intermediate steps explicitly and map them to the learner's knowledge graph.
- When judging exam outputs (Abitur, TMS, SAT, essays), separate conceptual reasoning gaps from format/rubric gaps.
`;

const DEFAULT_LEARNING_PLAN = `# Socrates Learning Plan

## Current Focus
- Complete onboarding baseline and map initial reasoning traces.

## Active Struggle Targets
- Practice articulating intermediate causal links without skipping steps.
- Connect new concepts back to existing nodes in the knowledge graph.

## Performance Anchors
- Track rubric alignment scores across output-shaped exercises.
- Revisit weak (thin-trace) interconnections before introducing unrelated topics.
`;

function slugify(str) {
  return String(str || 'topic')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'topic';
}

class VaultService {
  constructor(vaultDir) {
    this.vaultDir = vaultDir;
    this.topicsDir = path.join(vaultDir, 'topics');
    this.ruminationDir = path.join(vaultDir, 'rumination');
    this.sessionsDir = path.join(this.ruminationDir, 'sessions');
    this.attachmentsDir = path.join(vaultDir, 'attachments');
    this.ensureStructure();
    this.vectorStore = new LocalVectorStore(vaultDir);
  }

  ensureStructure() {
    fs.mkdirSync(this.vaultDir, { recursive: true });
    fs.mkdirSync(this.topicsDir, { recursive: true });
    fs.mkdirSync(this.ruminationDir, { recursive: true });
    fs.mkdirSync(this.sessionsDir, { recursive: true });
    fs.mkdirSync(this.attachmentsDir, { recursive: true });

    const instructionsPath = path.join(this.ruminationDir, 'agent-instructions.md');
    if (!fs.existsSync(instructionsPath)) {
      fs.writeFileSync(instructionsPath, DEFAULT_AGENT_INSTRUCTIONS, 'utf8');
    }

    const planPath = path.join(this.ruminationDir, 'learning-plan.md');
    if (!fs.existsSync(planPath)) {
      fs.writeFileSync(planPath, DEFAULT_LEARNING_PLAN, 'utf8');
    }

    const profilePath = path.join(this.vaultDir, 'profile.json');
    if (!fs.existsSync(profilePath)) {
      fs.writeFileSync(
        profilePath,
        JSON.stringify(
          {
            onboarded: false,
            appearance: 'system',
            language: 'en',
            sdk: {
              provider: 'antigravity',
              model: 'gemini-4-neon-medium',
              effort: 'medium',
            },
            whisper: {
              enabled: true,
              model: 'base',
              language: 'de',
            },
            ruminationOnQuit: true,
            focusArea: '',
            defaultExamFormat: '',
            lastSession: {
              view: 'dashboard',
              activeTopicId: null,
            },
            metrics: {
              sessionsCompleted: 0,
              averageRubricScore: null,
              rubricHistory: [],
              delayedRecallRate: null,
            },
          },
          null,
          2
        ),
        'utf8'
      );
    }

    const graphPath = path.join(this.vaultDir, 'graph.json');
    if (!fs.existsSync(graphPath)) {
      fs.writeFileSync(
        graphPath,
        JSON.stringify({ nodes: [], edges: [], updatedAt: new Date().toISOString() }, null, 2),
        'utf8'
      );
    }
  }

  getProfile() {
    try {
      return JSON.parse(fs.readFileSync(path.join(this.vaultDir, 'profile.json'), 'utf8'));
    } catch {
      this.ensureStructure();
      return JSON.parse(fs.readFileSync(path.join(this.vaultDir, 'profile.json'), 'utf8'));
    }
  }

  updateProfile(patch) {
    const current = this.getProfile();
    const nextLanguage = patch.language ?? patch.whisper?.language ?? current.language ?? current.whisper?.language ?? 'en';
    const next = {
      ...current,
      ...patch,
      language: nextLanguage,
      sdk: { ...current.sdk, ...(patch.sdk || {}) },
      whisper: { ...current.whisper, ...(patch.whisper || {}), language: nextLanguage },
      metrics: { ...current.metrics, ...(patch.metrics || {}) },
      lastSession: { ...(current.lastSession || {}), ...(patch.lastSession || {}) },
    };
    fs.writeFileSync(path.join(this.vaultDir, 'profile.json'), JSON.stringify(next, null, 2), 'utf8');
    return next;
  }

  getGraph() {
    try {
      return JSON.parse(fs.readFileSync(path.join(this.vaultDir, 'graph.json'), 'utf8'));
    } catch {
      return { nodes: [], edges: [], updatedAt: new Date().toISOString() };
    }
  }

  saveGraph(graph) {
    const next = {
      nodes: Array.isArray(graph.nodes) ? graph.nodes : [],
      edges: Array.isArray(graph.edges) ? graph.edges : [],
      updatedAt: new Date().toISOString(),
    };
    fs.writeFileSync(path.join(this.vaultDir, 'graph.json'), JSON.stringify(next, null, 2), 'utf8');
    return next;
  }

  mergeGraphDelta({ nodes = [], edges = [] }) {
    const graph = this.getGraph();
    const nodeMap = new Map(graph.nodes.map((n) => [n.id, n]));

    for (const raw of nodes) {
      if (!raw || !raw.label) continue;
      const id = raw.id || slugify(raw.label);
      const prev = nodeMap.get(id);
      if (prev) {
        nodeMap.set(id, {
          ...prev,
          ...raw,
          id,
          confidence: Math.min(1, Math.max(0.1, raw.confidence ?? prev.confidence ?? 0.5)),
          practiceCount: (prev.practiceCount || 1) + 1,
          updatedAt: new Date().toISOString(),
        });
      } else {
        nodeMap.set(id, {
          id,
          label: raw.label,
          topicId: raw.topicId || null,
          kind: raw.kind || 'concept', // 'concept' | 'claim' | 'reasoning_trace' | 'misconception'
          confidence: Math.min(1, Math.max(0.1, raw.confidence ?? 0.45)),
          summary: raw.summary || '',
          practiceCount: 1,
          updatedAt: new Date().toISOString(),
        });
      }
    }

    const edgeKey = (e) => `${e.source}__${e.target}`;
    const edgeMap = new Map(graph.edges.map((e) => [edgeKey(e), e]));

    for (const raw of edges) {
      if (!raw || !raw.source || !raw.target || raw.source === raw.target) continue;
      const src = nodeMap.has(raw.source) ? raw.source : slugify(raw.source);
      const tgt = nodeMap.has(raw.target) ? raw.target : slugify(raw.target);
      if (!nodeMap.has(src) || !nodeMap.has(tgt)) continue;
      const key = `${src}__${tgt}`;
      const prev = edgeMap.get(key);
      if (prev) {
        edgeMap.set(key, {
          ...prev,
          weight: Math.min(1, Number(((prev.weight || 0.3) + (raw.weightDelta || 0.18)).toFixed(2))),
          relation: raw.relation || prev.relation || 'supports',
        });
      } else {
        edgeMap.set(key, {
          source: src,
          target: tgt,
          weight: Math.min(1, Math.max(0.15, raw.weight ?? 0.35)),
          relation: raw.relation || 'connects',
        });
      }
    }

    return this.saveGraph({
      nodes: Array.from(nodeMap.values()),
      edges: Array.from(edgeMap.values()),
    });
  }

  listTopics() {
    const files = fs.readdirSync(this.topicsDir).filter((f) => f.endsWith('.json'));
    return files
      .map((f) => {
        try {
          return JSON.parse(fs.readFileSync(path.join(this.topicsDir, f), 'utf8'));
        } catch {
          return null;
        }
      })
      .filter(Boolean)
      .sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt));
  }

  getTopic(id) {
    const filePath = path.join(this.topicsDir, `${id}.json`);
    if (!fs.existsSync(filePath)) return null;
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  }

  saveTopic(topic) {
    const id = topic.id || `${slugify(topic.title)}-${Date.now().toString(36).slice(-4)}`;
    const now = new Date().toISOString();
    const record = {
      ...topic,
      id,
      createdAt: topic.createdAt || now,
      updatedAt: now,
    };
    fs.writeFileSync(path.join(this.topicsDir, `${id}.json`), JSON.stringify(record, null, 2), 'utf8');

    // Also mirror the topic brief as plain Markdown in the vault
    if (record.briefMarkdown) {
      fs.writeFileSync(path.join(this.topicsDir, `${id}-brief.md`), record.briefMarkdown, 'utf8');
    }
    return record;
  }

  deleteTopic(id) {
    if (id) {
      const jsonPath = path.join(this.topicsDir, `${id}.json`);
      const briefPath = path.join(this.topicsDir, `${id}-brief.md`);
      if (fs.existsSync(jsonPath)) fs.unlinkSync(jsonPath);
      if (fs.existsSync(briefPath)) fs.unlinkSync(briefPath);

      // Prune graph nodes & edges belonging to the deleted topic
      const graph = this.getGraph();
      const keptNodes = (graph.nodes || []).filter((n) => n.topicId !== id);
      const keptIds = new Set(keptNodes.map((n) => n.id));
      const keptEdges = (graph.edges || []).filter((e) => keptIds.has(e.source) && keptIds.has(e.target));
      this.saveGraph({ nodes: keptNodes, edges: keptEdges });

      // Prune vector entries belonging to the deleted topic
      this.vectorStore.entries = (this.vectorStore.entries || []).filter((e) => e.topicId !== id);
      this.vectorStore.save();
    }
    return {
      topics: this.listTopics(),
      graph: this.getGraph(),
      vectors: this.vectorStore.list(30),
    };
  }

  updateTopicMeta(id, patch) {
    const existing = this.getTopic(id);
    if (!existing) {
      return { topic: null, topics: this.listTopics() };
    }
    const allowed = {};
    if (patch && typeof patch === 'object') {
      if (typeof patch.title === 'string' && patch.title.trim()) allowed.title = patch.title.trim();
      if (typeof patch.examFormat === 'string') allowed.examFormat = patch.examFormat;
      if (typeof patch.rubric === 'string') allowed.rubric = patch.rubric;
      if (typeof patch.archived === 'boolean') allowed.archived = patch.archived;
    }
    const topic = this.saveTopic({ ...existing, ...allowed, id });
    return { topic, topics: this.listTopics() };
  }

  recordRubricScore(topicId, score) {
    const profile = this.getProfile();
    const history = [...(profile.metrics.rubricHistory || []), { topicId, score, at: new Date().toISOString() }].slice(
      -30
    );
    const avg = Math.round(history.reduce((sum, item) => sum + item.score, 0) / history.length);
    return this.updateProfile({
      metrics: {
        ...profile.metrics,
        sessionsCompleted: (profile.metrics.sessionsCompleted || 0) + 1,
        rubricHistory: history,
        averageRubricScore: avg,
      },
    });
  }

  getRuminationFiles() {
    const instructionsPath = path.join(this.ruminationDir, 'agent-instructions.md');
    const planPath = path.join(this.ruminationDir, 'learning-plan.md');
    const sessionFiles = fs
      .readdirSync(this.sessionsDir)
      .filter((f) => f.endsWith('.md'))
      .sort()
      .reverse()
      .slice(0, 15)
      .map((name) => ({
        name,
        content: fs.readFileSync(path.join(this.sessionsDir, name), 'utf8'),
      }));

    return {
      vaultDir: this.vaultDir,
      agentInstructions: fs.readFileSync(instructionsPath, 'utf8'),
      learningPlan: fs.readFileSync(planPath, 'utf8'),
      sessions: sessionFiles,
      vectors: this.vectorStore.list(30),
    };
  }

  saveRuminationMarkdown({ agentInstructions, learningPlan, sessionLog }) {
    if (typeof agentInstructions === 'string') {
      fs.writeFileSync(path.join(this.ruminationDir, 'agent-instructions.md'), agentInstructions, 'utf8');
    }
    if (typeof learningPlan === 'string') {
      fs.writeFileSync(path.join(this.ruminationDir, 'learning-plan.md'), learningPlan, 'utf8');
    }
    if (sessionLog && sessionLog.content) {
      const stamp = new Date().toISOString().replace(/[:.]/g, '-');
      const name = `${stamp}-${slugify(sessionLog.title || 'rumination')}.md`;
      fs.writeFileSync(path.join(this.sessionsDir, name), sessionLog.content, 'utf8');
    }
    return this.getRuminationFiles();
  }

  ingestFile({ name, sourcePath, base64, mimeType = '' }) {
    const safeBase = path.basename(name || (sourcePath ? path.basename(sourcePath) : 'attachment'));
    const id = `att-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const storedPath = path.join(this.attachmentsDir, `${id}-${safeBase}`);

    let size = 0;
    if (sourcePath && fs.existsSync(sourcePath)) {
      fs.copyFileSync(sourcePath, storedPath);
      size = fs.statSync(storedPath).size;
    } else if (base64) {
      const buf = Buffer.from(base64, 'base64');
      fs.writeFileSync(storedPath, buf);
      size = buf.length;
    }

    const ext = path.extname(safeBase).toLowerCase();
    const textExts = new Set([
      '.txt', '.md', '.markdown', '.json', '.csv', '.tsv', '.xml', '.html', '.htm',
      '.css', '.js', '.jsx', '.ts', '.tsx', '.py', '.java', '.c', '.cpp', '.rs', '.go', '.tex', '.yml', '.yaml',
    ]);

    let textPreview = '';
    if (textExts.has(ext) || mimeType.startsWith('text/')) {
      try {
        textPreview = fs.readFileSync(storedPath, 'utf8').slice(0, 6000);
      } catch {
        textPreview = '';
      }
    }

    return {
      id,
      name: safeBase,
      storedPath,
      mimeType: mimeType || ext.replace('.', '') || 'file',
      size,
      textPreview,
      addedAt: new Date().toISOString(),
    };
  }

  resetVault() {
    const clearDir = (dir) => {
      if (!fs.existsSync(dir)) return;
      for (const entry of fs.readdirSync(dir)) {
        fs.rmSync(path.join(dir, entry), { recursive: true, force: true });
      }
    };

    clearDir(this.topicsDir);
    clearDir(this.attachmentsDir);
    clearDir(this.sessionsDir);

    const filesToRemove = [
      path.join(this.vaultDir, 'vectors.json'),
      path.join(this.vaultDir, 'graph.json'),
      path.join(this.vaultDir, 'profile.json'),
      path.join(this.ruminationDir, 'agent-instructions.md'),
      path.join(this.ruminationDir, 'learning-plan.md'),
    ];

    for (const filePath of filesToRemove) {
      if (fs.existsSync(filePath)) {
        fs.rmSync(filePath, { force: true });
      }
    }

    this.ensureStructure();
    this.vectorStore.entries = [];
    this.vectorStore.save();
    this.vectorStore.load();

    return {
      profile: this.getProfile(),
      topics: [],
      graph: this.getGraph(),
      rumination: this.getRuminationFiles(),
    };
  }
}

module.exports = { VaultService, slugify };
