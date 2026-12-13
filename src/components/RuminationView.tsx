import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowClockwise,
  ArrowCounterClockwise,
  Brain,
  CaretDown,
  CaretRight,
  FileText,
  FloppyDisk,
  FolderOpen,
  ListBullets,
  ListChecks,
  MagnifyingGlass,
  SlidersHorizontal,
  Stack,
  X,
} from '@phosphor-icons/react';
import { SPRING_UI } from '../lib/springs';

const TOP_TABS = [
  { id: 'memory-plan', label: 'Memory & Plan', Icon: Brain },
  { id: 'prompts', label: 'System Prompts', Icon: SlidersHorizontal },
  { id: 'audit', label: 'Audit Log (JSONL)', Icon: ListBullets },
];

const MEMORY_SUBTABS = [
  { id: 'instructions', label: 'Agent Instructions', filename: 'rumination/agent-instructions.md', Icon: FileText },
  { id: 'plan', label: 'Learning Plan', filename: 'rumination/learning-plan.md', Icon: ListChecks },
  { id: 'memory', label: 'Session Memory', filename: null, Icon: Stack },
];

const PROMPT_STATES = [
  {
    key: 'probe',
    label: 'Probe',
    description: 'Diagnostic questioning to uncover mental models and gaps.',
  },
  {
    key: 'plan',
    label: 'Plan',
    description: 'Structuring the learning trajectory and next conceptual steps.',
  },
  {
    key: 'teach',
    label: 'Teach',
    description: 'Guided Socratic explanation and scaffolding.',
  },
  {
    key: 'evaluate',
    label: 'Evaluate',
    description: 'Rubric assessment, calibration, and corrective feedback.',
  },
];

function formatTimestamp(ts) {
  if (!ts) return '—';
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return String(ts);
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function getEventType(ev) {
  return ev?.type || ev?.event || ev?.kind || 'event';
}

function getEventSummary(ev) {
  if (typeof ev?.summary === 'string' && ev.summary.trim()) return ev.summary;
  if (typeof ev?.message === 'string' && ev.message.trim()) return ev.message;
  if (typeof ev?.detail === 'string' && ev.detail.trim()) return ev.detail;
  if (typeof ev?.topicTitle === 'string' && ev.topicTitle.trim()) return ev.topicTitle;
  if (typeof ev?.state === 'string' && ev.state.trim()) return `State: ${ev.state}`;
  const keys = Object.keys(ev || {}).filter(
    (k) => !['id', 'type', 'event', 'kind', 'timestamp', 'ts', 'createdAt'].includes(k)
  );
  if (keys.length === 0) return 'No additional details';
  return keys.slice(0, 3).map((k) => `${k}: ${String(ev[k]).slice(0, 48)}`).join(' · ');
}

export default function RuminationView({
  profile,
  rumination,
  onSaveMarkdown,
  onRunRumination,
  onSearchVectors,
  onOpenVault,
  prompts = {} as Record<string, any>,
  onSavePrompts,
  onResetPrompts,
  auditEvents = [],
  onRefreshAudit,
}) {
  const [topTab, setTopTab] = useState('memory-plan');

  // Memory & Plan state
  const [activeTab, setActiveTab] = useState('instructions');
  const [instructions, setInstructions] = useState(rumination?.agentInstructions || '');
  const [plan, setPlan] = useState(rumination?.learningPlan || '');
  const [saving, setSaving] = useState(false);
  const [ruminating, setRuminating] = useState(false);
  const [summary, setSummary] = useState('');
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);

  // System Prompts state
  const [selectedPromptKey, setSelectedPromptKey] = useState('probe');
  const [draftPrompts, setDraftPrompts] = useState({
    probe: prompts?.probe || '',
    plan: prompts?.plan || '',
    teach: prompts?.teach || '',
    evaluate: prompts?.evaluate || '',
  });
  const [savingPrompts, setSavingPrompts] = useState(false);
  const [resettingPrompts, setResettingPrompts] = useState(false);
  const [promptStatus, setPromptStatus] = useState('');

  // Audit Log state
  const [auditFilter, setAuditFilter] = useState('all');
  const [expandedRows, setExpandedRows] = useState({});
  const [refreshingAudit, setRefreshingAudit] = useState(false);

  useEffect(() => {
    setInstructions(rumination?.agentInstructions || '');
    setPlan(rumination?.learningPlan || '');
  }, [rumination?.agentInstructions, rumination?.learningPlan]);

  useEffect(() => {
    setDraftPrompts({
      probe: prompts?.probe || '',
      plan: prompts?.plan || '',
      teach: prompts?.teach || '',
      evaluate: prompts?.evaluate || '',
    });
  }, [prompts?.probe, prompts?.plan, prompts?.teach, prompts?.evaluate]);

  async function handleSave() {
    if (!onSaveMarkdown) return;
    setSaving(true);
    try {
      await onSaveMarkdown({ agentInstructions: instructions, learningPlan: plan });
      setSummary('Saved');
    } finally {
      setSaving(false);
    }
  }

  async function handleRunRumination() {
    if (!onRunRumination) return;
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
    if (!onSearchVectors) return;
    const res = await onSearchVectors(trimmed);
    setSearchResults(res || []);
  }

  function handleQueryChange(value) {
    setQuery(value);
    if (!value.trim()) {
      setSearchResults(null);
    }
  }

  async function handleSavePrompts() {
    if (!onSavePrompts) return;
    setSavingPrompts(true);
    setPromptStatus('');
    try {
      await onSavePrompts(draftPrompts);
      setPromptStatus('Prompts saved');
    } finally {
      setSavingPrompts(false);
    }
  }

  async function handleResetPrompts() {
    if (!onResetPrompts) return;
    setResettingPrompts(true);
    setPromptStatus('');
    try {
      const defaults = await onResetPrompts();
      if (defaults && typeof defaults === 'object') {
        setDraftPrompts({
          probe: defaults.probe || '',
          plan: defaults.plan || '',
          teach: defaults.teach || '',
          evaluate: defaults.evaluate || '',
        });
      }
      setPromptStatus('Reset to defaults');
    } finally {
      setResettingPrompts(false);
    }
  }

  async function handleRefreshAudit() {
    if (!onRefreshAudit) return;
    setRefreshingAudit(true);
    try {
      await onRefreshAudit();
    } finally {
      setRefreshingAudit(false);
    }
  }

  function toggleRow(rowKey) {
    setExpandedRows((prev) => ({ ...prev, [rowKey]: !prev[rowKey] }));
  }

  const allVectors = rumination?.vectors || [];
  const gists = searchResults !== null ? searchResults : allVectors;
  const rubricAvg = profile?.metrics?.averageRubricScore;
  const activeMeta = MEMORY_SUBTABS.find((t) => t.id === activeTab) || MEMORY_SUBTABS[0];

  const isEditorTab = activeTab === 'instructions' || activeTab === 'plan';
  const editorValue = activeTab === 'instructions' ? instructions : plan;
  const setEditorValue = activeTab === 'instructions' ? setInstructions : setPlan;

  const activePromptMeta =
    PROMPT_STATES.find((p) => p.key === selectedPromptKey) || PROMPT_STATES[0];

  const safeAuditEvents = Array.isArray(auditEvents) ? auditEvents : [];

  const auditTypes = useMemo(() => {
    const types = new Set();
    safeAuditEvents.forEach((ev) => types.add(getEventType(ev)));
    return ['all', ...Array.from(types)];
  }, [safeAuditEvents]);

  const filteredAuditEvents = useMemo(() => {
    if (auditFilter === 'all') return safeAuditEvents;
    return safeAuditEvents.filter((ev) => getEventType(ev) === auditFilter);
  }, [safeAuditEvents, auditFilter]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', width: '100%', overflow: 'hidden' }}>
      {/* Top segmented tab bar */}
      <div
        style={{
          height: 48,
          flexShrink: 0,
          padding: '0 20px',
          borderBottom: '1px solid var(--hairline)',
          background: 'var(--bg-canvas)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <div
          className="segmented segmented-sliding"
          role="tablist"
          aria-label="Rumination sections"
          style={{ border: '1px solid var(--hairline)' }}
        >
          {TOP_TABS.map(({ id, label, Icon }) => {
            const active = topTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                className={active ? 'active' : ''}
                onClick={() => setTopTab(id)}
              >
                {active && (
                  <motion.span
                    layoutId="rumination-top-tab"
                    className="segmented-thumb"
                    transition={SPRING_UI}
                  />
                )}
                <Icon size={14} weight="light" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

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

      {/* Tab content */}
      <div style={{ flex: 1, minHeight: 0, display: 'flex', overflow: 'hidden' }}>
        {topTab === 'memory-plan' && (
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
                {MEMORY_SUBTABS.map(({ id, label, Icon }) => {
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
        )}

        {topTab === 'prompts' && (
          <div style={{ display: 'flex', height: '100%', width: '100%', overflow: 'hidden' }}>
            {/* Left pane — 4 per-state system prompts */}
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
                {PROMPT_STATES.map(({ key, label }) => {
                  const active = selectedPromptKey === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      className={`nav-item${active ? ' active' : ''}`}
                      onClick={() => setSelectedPromptKey(key)}
                    >
                      <SlidersHorizontal size={15} weight="light" />
                      <span>{label}</span>
                      <span
                        className="nav-meta"
                        style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem' }}
                      >
                        {key}
                      </span>
                    </button>
                  );
                })}

                {promptStatus && (
                  <div
                    className="t-caption"
                    style={{
                      marginTop: 12,
                      padding: '0 10px',
                      color: 'var(--feedback-cyan)',
                    }}
                  >
                    {promptStatus}
                  </div>
                )}
              </div>

              <div
                style={{
                  padding: '10px 10px 12px',
                  borderTop: '1px solid var(--hairline)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ width: '100%' }}
                  onClick={handleSavePrompts}
                  disabled={savingPrompts || !onSavePrompts}
                >
                  <FloppyDisk size={14} weight="light" />
                  <span>{savingPrompts ? 'Saving…' : 'Save Prompts'}</span>
                </button>
                <button
                  type="button"
                  className="btn"
                  style={{ width: '100%' }}
                  onClick={handleResetPrompts}
                  disabled={resettingPrompts || !onResetPrompts}
                >
                  <ArrowCounterClockwise size={14} weight="light" />
                  <span>{resettingPrompts ? 'Resetting…' : 'Reset to Defaults'}</span>
                </button>
              </div>
            </aside>

            {/* Right pane — prompt editor */}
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
              <div
                style={{
                  minHeight: 46,
                  flexShrink: 0,
                  padding: '8px 24px',
                  borderBottom: '1px solid var(--hairline)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div className="t-heading" style={{ fontSize: '0.86rem' }}>
                    {activePromptMeta.label} System Prompt
                  </div>
                  <div className="t-caption">{activePromptMeta.description}</div>
                </div>
                <span
                  className="t-caption"
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontVariantNumeric: 'tabular-nums',
                    flexShrink: 0,
                  }}
                >
                  {(draftPrompts[selectedPromptKey] || '').length} chars
                </span>
              </div>

              <textarea
                value={draftPrompts[selectedPromptKey] || ''}
                onChange={(e) =>
                  setDraftPrompts((prev) => ({
                    ...prev,
                    [selectedPromptKey]: e.target.value,
                  }))
                }
                spellCheck={false}
                placeholder={`System prompt for the ${activePromptMeta.key} state…`}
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
            </section>
          </div>
        )}

        {topTab === 'audit' && (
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
            {/* Filter pills + Refresh */}
            <div
              style={{
                minHeight: 46,
                flexShrink: 0,
                padding: '8px 20px',
                borderBottom: '1px solid var(--hairline)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                {(auditTypes as string[]).map((type) => {
                  const active = auditFilter === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setAuditFilter(type)}
                      style={{
                        border: active ? '1px solid var(--feedback-cyan)' : '1px solid var(--hairline)',
                        background: active ? 'var(--feedback-cyan-bg)' : 'var(--bg-surface)',
                        color: active ? 'var(--feedback-cyan)' : 'var(--label-2)',
                        borderRadius: 999,
                        padding: '3px 10px',
                        fontSize: '0.75rem',
                        fontWeight: active ? 600 : 500,
                        fontFamily: type === 'all' ? 'var(--font-ui)' : 'var(--font-mono)',
                        cursor: 'pointer',
                        transition: 'background-color 110ms ease, color 110ms ease, border-color 110ms ease',
                      }}
                    >
                      {type === 'all' ? `All (${safeAuditEvents.length})` : type}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                className="btn"
                onClick={handleRefreshAudit}
                disabled={refreshingAudit || !onRefreshAudit}
              >
                <ArrowClockwise size={14} weight="light" />
                <span>{refreshingAudit ? 'Refreshing…' : 'Refresh'}</span>
              </button>
            </div>

            {/* Event list */}
            <div style={{ flex: 1, overflowY: 'auto' }}>
              {filteredAuditEvents.length === 0 ? (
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
                  <p className="t-caption" style={{ maxWidth: 360 }}>
                    {safeAuditEvents.length === 0
                      ? 'No audit events recorded yet. Session transitions, evaluations, and memory updates will appear here.'
                      : 'No audit events match the selected filter.'}
                  </p>
                </div>
              ) : (
                <div>
                  {filteredAuditEvents.map((ev, index) => {
                    const rowKey = ev?.id || `${ev?.timestamp || ev?.ts || index}-${index}`;
                    const expanded = Boolean(expandedRows[rowKey]);
                    const type = getEventType(ev);
                    const ts = formatTimestamp(ev?.timestamp || ev?.ts || ev?.createdAt);
                    const eventSummary = getEventSummary(ev);

                    return (
                      <div
                        key={rowKey}
                        style={{
                          borderBottom: '1px solid var(--hairline)',
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => toggleRow(rowKey)}
                          aria-expanded={expanded}
                          style={{
                            width: '100%',
                            padding: '11px 20px',
                            background: expanded ? 'var(--bg-elevated)' : 'transparent',
                            border: 'none',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 12,
                            textAlign: 'left',
                            cursor: 'pointer',
                            color: 'var(--label)',
                            font: 'inherit',
                            transition: 'background-color 100ms ease',
                          }}
                        >
                          <span style={{ color: 'var(--label-3)', display: 'flex', flexShrink: 0 }}>
                            {expanded ? (
                              <CaretDown size={13} weight="light" />
                            ) : (
                              <CaretRight size={13} weight="light" />
                            )}
                          </span>

                          <span
                            className="t-caption"
                            style={{
                              width: 132,
                              flexShrink: 0,
                              fontVariantNumeric: 'tabular-nums',
                              color: 'var(--label-3)',
                            }}
                          >
                            {ts}
                          </span>

                          <span
                            style={{
                              padding: '2px 8px',
                              borderRadius: 999,
                              background: 'var(--feedback-cyan-bg)',
                              color: 'var(--feedback-cyan)',
                              fontFamily: 'var(--font-mono)',
                              fontSize: '0.72rem',
                              fontWeight: 500,
                              flexShrink: 0,
                            }}
                          >
                            {type}
                          </span>

                          <span
                            style={{
                              flex: 1,
                              minWidth: 0,
                              fontSize: '0.83rem',
                              color: 'var(--label-2)',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {eventSummary}
                          </span>
                        </button>

                        <AnimatePresence initial={false}>
                          {expanded && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={SPRING_UI}
                              style={{ overflow: 'hidden' }}
                            >
                              <pre
                                style={{
                                  margin: 0,
                                  padding: '12px 24px 16px 45px',
                                  background: 'var(--bg-elevated)',
                                  borderTop: '1px solid var(--hairline)',
                                  fontFamily: 'var(--font-mono)',
                                  fontSize: '0.76rem',
                                  lineHeight: 1.55,
                                  color: 'var(--label-2)',
                                  overflowX: 'auto',
                                  whiteSpace: 'pre-wrap',
                                  wordBreak: 'break-word',
                                }}
                              >
                                {JSON.stringify(ev, null, 2)}
                              </pre>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
