import { useState, useEffect } from 'react';
import {
  Brain,
  FileText,
  FloppyDisk,
  FolderOpen,
  ListChecks,
  MagnifyingGlass,
  Stack,
  X,
} from '@phosphor-icons/react';

const TABS = [
  { id: 'instructions', label: 'Agent Instructions', filename: 'rumination/agent-instructions.md', Icon: FileText },
  { id: 'plan', label: 'Learning Plan', filename: 'rumination/learning-plan.md', Icon: ListChecks },
  { id: 'memory', label: 'Session Memory', filename: null, Icon: Stack },
];

export default function RuminationView({
  profile,
  rumination,
  onSaveMarkdown,
  onRunRumination,
  onSearchVectors,
  onOpenVault,
}) {
  const [activeTab, setActiveTab] = useState('instructions');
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
      setSummary('Saved');
    } finally {
      setSaving(false);
    }
  }

  async function handleRunRumination() {
    setRuminating(true);
    setSummary('');
    try {
      const res = await onRunRumination();
      setSummary(res?.summary || 'Rumination complete');
    } finally {
      setRuminating(false);
    }
  }

  async function handleSearch(e) {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      setSearchResults(null);
      return;
    }
    const res = await onSearchVectors(trimmed);
    setSearchResults(res || []);
  }

  function handleQueryChange(value) {
    setQuery(value);
    if (!value.trim()) {
      setSearchResults(null);
    }
  }

  const allVectors = rumination?.vectors || [];
  const gists = searchResults !== null ? searchResults : allVectors;
  const rubricAvg = profile?.metrics?.averageRubricScore;
  const activeMeta = TABS.find((t) => t.id === activeTab) || TABS[0];

  const isEditorTab = activeTab === 'instructions' || activeTab === 'plan';
  const editorValue = activeTab === 'instructions' ? instructions : plan;
  const setEditorValue = activeTab === 'instructions' ? setInstructions : setPlan;

  return (
    <div style={{ display: 'flex', height: '100%', width: '100%', overflow: 'hidden' }}>
      {/* Left pane — native macOS Notes-style list */}
      <aside
        style={{
          width: 240,
          flexShrink: 0,
          borderRight: '1px solid var(--hairline)',
          background: 'var(--bg-sidebar)',
          display: 'flex',
          flexDirection: 'column',
          userSelect: 'none',
        }}
      >
        <div style={{ flex: 1, padding: '12px 10px', display: 'flex', flexDirection: 'column', gap: 2 }}>
          {TABS.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                className={`nav-item${active ? ' active' : ''}`}
                onClick={() => setActiveTab(id)}
              >
                <Icon size={15} weight="light" />
                <span>{label}</span>
                {id === 'memory' && <span className="nav-meta">{allVectors.length}</span>}
              </button>
            );
          })}

          {rubricAvg != null && (
            <div
              className="t-caption"
              style={{
                marginTop: 12,
                padding: '0 10px',
                color: 'var(--label-3)',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              Rubric average {rubricAvg}/100
            </div>
          )}

          {summary && (
            <div
              className="t-caption"
              style={{
                marginTop: 8,
                padding: '0 10px',
                color: 'var(--status-green)',
              }}
            >
              {summary}
            </div>
          )}
        </div>

        <div
          style={{
            padding: '10px 10px 12px',
            borderTop: '1px solid var(--hairline)',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <button
            type="button"
            className="btn btn-primary"
            style={{ flex: 1 }}
            onClick={handleRunRumination}
            disabled={ruminating}
          >
            <Brain size={15} weight="light" />
            <span>{ruminating ? 'Ruminating…' : 'Run Rumination'}</span>
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={onOpenVault}
            title="Open Vault"
            aria-label="Open Vault"
          >
            <FolderOpen size={16} weight="light" />
          </button>
        </div>
      </aside>

      {/* Right pane — borderless full-height editor or hairline-separated memory list */}
      <section
        style={{
          flex: 1,
          minWidth: 0,
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          background: 'var(--bg-canvas)',
        }}
      >
        {isEditorTab ? (
          <>
            <div
              style={{
                height: 46,
                flexShrink: 0,
                padding: '0 24px',
                borderBottom: '1px solid var(--hairline)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.78rem',
                  color: 'var(--label-2)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {activeMeta.filename}
              </span>
              <button
                type="button"
                className="btn"
                onClick={handleSave}
                disabled={saving}
              >
                <FloppyDisk size={14} weight="light" />
                <span>{saving ? 'Saving…' : 'Save'}</span>
              </button>
            </div>

            <textarea
              value={editorValue}
              onChange={(e) => setEditorValue(e.target.value)}
              spellCheck={false}
              placeholder={
                activeTab === 'instructions'
                  ? 'Plain-Markdown guidance that shapes how Socrates questions and coaches you…'
                  : 'Plain-Markdown learning plan updated by Socrates across sessions…'
              }
              style={{
                flex: 1,
                width: '100%',
                height: '100%',
                background: 'transparent',
                border: 'none',
                outline: 'none',
                resize: 'none',
                padding: '24px 28px',
                fontFamily: 'var(--font-mono)',
                fontSize: '0.84rem',
                lineHeight: 1.65,
                color: 'var(--label)',
              }}
            />
          </>
        ) : (
          <>
            <form
              onSubmit={handleSearch}
              style={{
                height: 46,
                flexShrink: 0,
                padding: '0 24px',
                borderBottom: '1px solid var(--hairline)',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <MagnifyingGlass size={15} weight="light" style={{ color: 'var(--label-3)', flexShrink: 0 }} />
              <input
                type="text"
                value={query}
                onChange={(e) => handleQueryChange(e.target.value)}
                placeholder="Search past session gists…"
                style={{
                  flex: 1,
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  font: 'inherit',
                  fontSize: '0.86rem',
                  color: 'var(--label)',
                }}
              />
              {query && (
                <button
                  type="button"
                  className="btn btn-ghost btn-icon"
                  aria-label="Clear search"
                  onClick={() => handleQueryChange('')}
                >
                  <X size={14} weight="light" />
                </button>
              )}
            </form>

            <div style={{ flex: 1, overflowY: 'auto' }}>
              {gists.length === 0 ? (
                <div
                  style={{
                    height: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: 32,
                    textAlign: 'center',
                  }}
                >
                  <p className="t-caption" style={{ maxWidth: 340 }}>
                    {searchResults !== null
                      ? 'No matching session gists.'
                      : 'Session gists are captured automatically by Socrates after onboarding and each judged session.'}
                  </p>
                </div>
              ) : (
                <div>
                  {gists.map((g) => (
                    <div
                      key={g.id}
                      style={{
                        padding: '16px 24px',
                        borderBottom: '1px solid var(--hairline)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 4,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                        <span className="t-heading" style={{ fontSize: '0.86rem' }}>
                          {g.title}
                        </span>
                        {typeof g.score === 'number' && (
                          <span
                            className="t-caption"
                            style={{
                              color: 'var(--accent-text)',
                              fontVariantNumeric: 'tabular-nums',
                              flexShrink: 0,
                            }}
                          >
                            {Math.round(g.score * 100)}% match
                          </span>
                        )}
                      </div>
                      <p className="t-body" style={{ color: 'var(--label-2)', fontSize: '0.83rem' }}>
                        {g.gist}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
