const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

class AuditLogService {
  constructor(vaultDir) {
    this.vaultDir = vaultDir;
    this.filePath = path.join(vaultDir, 'logs', 'sessions.jsonl');
  }

  appendEvent({ type, topicId = null, topicTitle = null, summary = '', payload = null } = {}) {
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    const entry = {
      id: `evt-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      ts: new Date().toISOString(),
      type: type || 'event',
      topicId: topicId ?? null,
      topicTitle: topicTitle ?? null,
      summary: summary ?? '',
      payload: payload ?? null,
    };
    fs.appendFileSync(this.filePath, `${JSON.stringify(entry)}\n`, 'utf8');
    return entry;
  }

  readEvents({ limit = 100, type = null, topicId = null } = {}) {
    if (!fs.existsSync(this.filePath)) {
      return [];
    }
    const content = fs.readFileSync(this.filePath, 'utf8');
    const lines = content.split(/\r?\n/);
    const events = [];

    for (let i = lines.length - 1; i >= 0; i--) {
      const line = lines[i].trim();
      if (!line) continue;
      let parsed;
      try {
        parsed = JSON.parse(line);
      } catch {
        continue;
      }
      if (!parsed || typeof parsed !== 'object') continue;
      if (type && parsed.type !== type) continue;
      if (topicId && parsed.topicId !== topicId) continue;
      events.push(parsed);
      if (typeof limit === 'number' && limit >= 0 && events.length >= limit) {
        break;
      }
    }

    return events;
  }

  clear() {
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    fs.writeFileSync(this.filePath, '', 'utf8');
  }
}

module.exports = {
  AuditLogService,
};
