import { useState, useEffect } from 'react';
import { Brain, FolderOpen, FloppyDisk, MagnifyingGlass, Sparkle } from '@phosphor-icons/react';

export default function RuminationView({ profile, rumination, onSaveMarkdown, onRunRumination, onSearchVectors, onOpenVault }) {
  const [instructions, setInstructions] = useState(rumination?.agentInstructions || '');
  const [plan, setPlan] = useState(rumination?.learningPlan || '');
  const [saving, setSaving] = useState(false);
  const [ruminating, setRuminating] = useState(false);
  const [summary, setSummary] = useState('');
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);

  useEffect(() => {
    setInstructions(rumination?.agentInstructions || '');
    setPlan(rumination?.learningPlan || '');
  }, [rumination?.agentInstructions, rumination?.learningPlan]);

  async function handleSave() {
    setSaving(true);
    try {
      await onSaveMarkdown({ agentInstructions: instructions, learningPlan: plan });
      setSummary('Saved plain-Markdown instructions and learning plan.');
    } finally {
      setSaving(false);
    }
  }

  async function handleRunRumination() {
    setRuminating(true);
    setSummary('');
    try {
      const res = await onRunRumination();
      setSummary(res.summary || 'Rumination pass complete.');
    } finally {
      setRuminating(false);
    }
  }

  async function handleSearch(e) {
    e.preventDefault();
    if (!query.trim()) {
      setSearchResults(null);
      return;
    }
    const res = await onSearchVectors(query.trim());
    setSearchResults(res || []);
  }

  const gists = searchResults !== null ? searchResults : rumination?.vectors || [];

  return (
    <div className="classroom-container">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div className="t-eyebrow">Self-Improvement &amp; Local Vault</div>
          <h1 className="t-title" style={{ marginTop: 3 }}>
            Rumination Loop
          </h1>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="btn" onClick={onOpenVault}>
            <FolderOpen size={15} weight="light" />
            <span>Reveal Vault</span>
          </button>
          <button type="button" className="btn btn-primary" onClick={handleRunRumination} disabled={ruminating}>
            <Brain size={15} weight="light" />
            <span>{ruminating ? 'Ruminating…' : 'Run Rumination Now'}</span>
          </button>
        </div>
      </div>

      {/* Hard performance anchors */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
        <div className="card-compact">
          <div className="t-eyebrow">Rubric Anchor</div>
          <div className="t-title" style={{ marginTop: 4 }}>
            {profile?.metrics?.averageRubricScore != null ? `${profile.metrics.averageRubricScore}/100` : 'No scores yet'}
          </div>
          <div className="t-caption">Prevents Socratez from softening struggle</div>
        </div>
        <div className="card-compact">
          <div className="t-eyebrow">Vector Memory</div>
          <div className="t-title" style={{ marginTop: 4 }}>
            {(rumination?.vectors || []).length} gists
          </div>
          <div className="t-caption">Compressed session context</div>
        </div>
        <div className="card-compact">
          <div className="t-eyebrow">Shutdown Rumination</div>
          <div className="t-title" style={{ marginTop: 4 }}>
            {profile?.ruminationOnQuit ? 'Active' : 'Manual'}
          </div>
          <div className="t-caption">Updates plain-Markdown plans on quit</div>
        </div>
      </div>

      {summary && (
        <div className="pill green" style={{ alignSelf: 'flex-start', padding: '6px 12px' }}>
          <Sparkle size={13} weight="light" /> {summary}
        </div>
      )}

      {/* Editable plain-Markdown agent instructions & learning plan */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="t-eyebrow">rumination/agent-instructions.md</div>
          <textarea
            className="textarea"
            style={{ minHeight: 240, fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
          />
        </div>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="t-eyebrow">rumination/learning-plan.md</div>
          <textarea
            className="textarea"
            style={{ minHeight: 240, fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}
            value={plan}
            onChange={(e) => setPlan(e.target.value)}
          />
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button type="button" className="btn" onClick={handleSave} disabled={saving}>
          <FloppyDisk size={15} weight="light" />
          <span>{saving ? 'Saving…' : 'Save Markdown Files'}</span>
        </button>
      </div>

      {/* Vector DB lookup */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <span className="t-heading">Session Gists (Local Vector DB)</span>
          <form onSubmit={handleSearch} style={{ display: 'flex', gap: 6, width: 300 }}>
            <input
              className="input"
              style={{ padding: '6px 10px' }}
              placeholder="Semantic search past sessions…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button type="submit" className="btn btn-icon" aria-label="Search vector DB">
              <MagnifyingGlass size={15} weight="light" />
            </button>
          </form>
        </div>

        {gists.length === 0 ? (
          <p className="t-caption">Session gists are captured automatically after onboarding and each judged session.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {gists.map((g) => (
              <div
                key={g.id}
                style={{
                  padding: '10px 12px',
                  borderRadius: 'var(--r-sm)',
                  background: 'var(--bg-grouped)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 3,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <span className="t-heading" style={{ fontSize: '0.85rem' }}>
                    {g.title}
                  </span>
                  {typeof g.score === 'number' && <span className="pill accent">Similarity {g.score}</span>}
                </div>
                <p className="t-body" style={{ color: 'var(--label-2)', fontSize: '0.83rem' }}>
                  {g.gist}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
