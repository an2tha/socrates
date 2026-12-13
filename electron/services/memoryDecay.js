const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const MS_PER_DAY = 86400000;

function computeRetrievability(prop, nowMs = Date.now()) {
  if (!prop || !prop.lastReviewedAt) return 0;
  const lastMs =
    typeof prop.lastReviewedAt === 'number'
      ? prop.lastReviewedAt
      : Date.parse(prop.lastReviewedAt);
  if (!Number.isFinite(lastMs)) return 0;
  const daysSince = Math.max(0, (nowMs - lastMs) / MS_PER_DAY);
  const stability = Math.max(0.5, Number(prop.stabilityDays) || 1);
  const raw = Math.exp(-daysSince / stability);
  return Math.max(0, Math.min(1, raw));
}

class MemoryDecayService {
  constructor(vaultDir) {
    this.vaultDir = vaultDir;
    this.filePath = path.join(vaultDir, 'propositions.json');
    this.propositions = [];
    this.load();
  }

  load() {
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = JSON.parse(fs.readFileSync(this.filePath, 'utf8'));
        this.propositions = Array.isArray(raw.propositions) ? raw.propositions : [];
      } else {
        this.propositions = [];
      }
    } catch {
      this.propositions = [];
    }
  }

  save() {
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    fs.writeFileSync(
      this.filePath,
      JSON.stringify(
        {
          version: 1,
          updatedAt: new Date().toISOString(),
          propositions: this.propositions,
        },
        null,
        2
      ),
      'utf8'
    );
  }

  computeRetrievability(prop, nowMs = Date.now()) {
    return computeRetrievability(prop, nowMs);
  }

  recordReview({ id, topicId, topicTitle, concept, verdict, nowMs = Date.now() }) {
    const normalizedConcept = String(concept || '').trim().toLowerCase();
    let existing = null;

    if (id) {
      existing = this.propositions.find((p) => p.id === id) || null;
    }
    if (!existing && topicId && normalizedConcept) {
      existing =
        this.propositions.find(
          (p) =>
            p.topicId === topicId &&
            String(p.concept || '').trim().toLowerCase() === normalizedConcept
        ) || null;
    }

    const prevStability = existing ? Number(existing.stabilityDays) || 1 : 1;
    const prevStrength = existing ? Number(existing.strength) || 0.5 : 0.5;
    const prevReviewCount = existing ? Number(existing.reviewCount) || 0 : 0;

    let stabilityDays;
    let strength;

    if (verdict === 'strong') {
      stabilityDays = Number(Math.min(180, Math.max(1, prevStability * 2.2)).toFixed(2));
      strength = Number(Math.min(1, prevStrength + 0.15).toFixed(3));
    } else {
      stabilityDays = Number(Math.max(0.5, prevStability * 0.5).toFixed(2));
      strength = Number(Math.max(0.15, prevStrength - 0.15).toFixed(3));
    }

    const lastReviewedAt = new Date(nowMs).toISOString();
    const nextReviewAt = new Date(nowMs + stabilityDays * MS_PER_DAY).toISOString();

    if (existing) {
      if (topicId !== undefined) existing.topicId = topicId;
      if (topicTitle !== undefined) existing.topicTitle = topicTitle;
      if (concept !== undefined) existing.concept = concept;
      existing.stabilityDays = stabilityDays;
      existing.strength = strength;
      existing.reviewCount = prevReviewCount + 1;
      existing.lastReviewedAt = lastReviewedAt;
      existing.nextReviewAt = nextReviewAt;
    } else {
      existing = {
        id: id || `prop-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
        topicId: topicId || null,
        topicTitle: topicTitle || '',
        concept: concept || '',
        stabilityDays,
        strength,
        reviewCount: 1,
        lastReviewedAt,
        nextReviewAt,
      };
      this.propositions.push(existing);
    }

    this.save();
    return {
      ...existing,
      retrievability: computeRetrievability(existing, nowMs),
    };
  }

  getPropositions(nowMs = Date.now()) {
    return this.propositions
      .map((prop) => ({
        ...prop,
        retrievability: computeRetrievability(prop, nowMs),
      }))
      .sort((a, b) => a.retrievability - b.retrievability);
  }

  getDuePropositions({ threshold = 0.72, limit = 8, nowMs = Date.now() } = {}) {
    const all = this.getPropositions(nowMs);
    const due = all.filter((prop) => prop.retrievability <= threshold);
    return typeof limit === 'number' && limit >= 0 ? due.slice(0, limit) : due;
  }
}

module.exports = {
  MemoryDecayService,
  computeRetrievability,
};
