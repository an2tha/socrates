const fs = require('fs');
const path = require('path');

const DIMENSIONS = 256;

function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9äöüß\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2);
}

function hashToken(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function embedText(text) {
  const vec = new Float32Array(DIMENSIONS);
  const tokens = tokenize(text);
  if (tokens.length === 0) return Array.from(vec);

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    const idx = hashToken(t) % DIMENSIONS;
    const sign = (hashToken(t + '#') & 1) === 0 ? 1 : -1;
    vec[idx] += sign * 1.0;

    // Character 3-grams for fuzzy semantic overlap
    if (t.length >= 4) {
      for (let j = 0; j <= t.length - 3; j++) {
        const gram = t.slice(j, j + 3);
        const gIdx = hashToken(gram) % DIMENSIONS;
        const gSign = (hashToken(gram + '$') & 1) === 0 ? 1 : -1;
        vec[gIdx] += gSign * 0.35;
      }
    }

    // Word bigrams
    if (i + 1 < tokens.length) {
      const bi = `${t}_${tokens[i + 1]}`;
      const bIdx = hashToken(bi) % DIMENSIONS;
      vec[bIdx] += 0.65;
    }
  }

  let norm = 0;
  for (let i = 0; i < DIMENSIONS; i++) norm += vec[i] * vec[i];
  norm = Math.sqrt(norm) || 1;
  for (let i = 0; i < DIMENSIONS; i++) vec[i] = Number((vec[i] / norm).toFixed(5));
  return Array.from(vec);
}

function cosineSimilarity(a, b) {
  if (!a || !b || a.length !== b.length) return 0;
  let dot = 0;
  for (let i = 0; i < a.length; i++) dot += a[i] * b[i];
  return dot;
}

class LocalVectorStore {
  constructor(vaultDir) {
    this.filePath = path.join(vaultDir, 'vectors.json');
    this.entries = [];
    this.load();
  }

  load() {
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = JSON.parse(fs.readFileSync(this.filePath, 'utf8'));
        this.entries = Array.isArray(raw.entries) ? raw.entries : [];
      }
    } catch {
      this.entries = [];
    }
  }

  save() {
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    fs.writeFileSync(
      this.filePath,
      JSON.stringify({ version: 1, updatedAt: new Date().toISOString(), entries: this.entries }, null, 2),
      'utf8'
    );
  }

  upsert({ id, kind, topicId, title, gist, tags = [], metadata = {} }) {
    const entryId = id || `${kind || 'gist'}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const textForEmbedding = [title, gist, tags.join(' '), metadata.examFormat || ''].filter(Boolean).join('\n');
    const vector = embedText(textForEmbedding);
    const record = {
      id: entryId,
      kind: kind || 'session_gist',
      topicId: topicId || null,
      title: title || 'Session gist',
      gist: gist || '',
      tags,
      metadata,
      vector,
      createdAt: new Date().toISOString(),
    };

    const existingIndex = this.entries.findIndex((e) => e.id === entryId);
    if (existingIndex >= 0) {
      this.entries[existingIndex] = record;
    } else {
      this.entries.unshift(record);
    }
    this.save();
    return this.stripVector(record);
  }

  query(queryText, limit = 5) {
    const qVec = embedText(queryText);
    return this.entries
      .map((entry) => ({
        ...this.stripVector(entry),
        score: Number(cosineSimilarity(qVec, entry.vector).toFixed(3)),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  }

  list(limit = 50) {
    return this.entries.slice(0, limit).map((e) => this.stripVector(e));
  }

  stripVector(entry) {
    const { vector, ...rest } = entry;
    return rest;
  }
}

module.exports = { LocalVectorStore };
