import { Plus, CheckCircle, CaretRight, Chalkboard } from '@phosphor-icons/react';

function getTopicProgress(topic) {
  const steps = topic?.steps || [];
  const total = steps.length;
  const mastered = steps.filter((s) => topic?.checkpoints?.[s.id]?.verdict === 'strong').length;
  return {
    total,
    mastered,
    allMastered: total > 0 && mastered === total,
  };
}

export default function DashboardView({
  topics = [],
  graph,
  onOpenTopic,
  onNewTopic,
  onContextMenuTopic,
}) {
  const activeTopics = topics.filter((t) => !t.archived);
  const weakNodes = (graph?.nodes || [])
    .filter((n) => (n.confidence ?? 0.5) < 0.55)
    .sort((a, b) => (a.confidence ?? 0.5) - (b.confidence ?? 0.5))
    .slice(0, 3);

  return (
    <div
      style={{
        flex: 1,
        minHeight: 0,
        overflowY: 'auto',
        background: 'var(--bg-canvas)',
      }}
    >
      <div
        style={{
          maxWidth: 720,
          margin: '0 auto',
          padding: '44px 32px 64px',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
            marginBottom: 28,
          }}
        >
          <h1 className="t-display" style={{ color: 'var(--label)' }}>
            Socrates
          </h1>
          <button type="button" className="btn btn-primary" onClick={onNewTopic}>
            <Plus size={15} weight="light" />
            <span>New Topic</span>
          </button>
        </div>

        {/* Active topics list */}
        {activeTopics.length > 0 ? (
          <div style={{ borderTop: '1px solid var(--hairline)' }}>
            {activeTopics.map((topic) => {
              const { total, mastered, allMastered } = getTopicProgress(topic);
              return (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => onOpenTopic(topic.id)}
                  onContextMenu={(e) => onContextMenuTopic?.(e, topic)}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 16,
                    padding: '15px 6px',
                    border: 'none',
                    borderBottom: '1px solid var(--hairline)',
                    background: 'transparent',
                    color: 'var(--label)',
                    font: 'inherit',
                    textAlign: 'left',
                    cursor: 'pointer',
                    transition: 'background-color 110ms ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = 'var(--bg-subtle)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'transparent';
                  }}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div
                      style={{
                        fontSize: '0.94rem',
                        fontWeight: 500,
                        letterSpacing: '-0.01em',
                        color: 'var(--label)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {topic.title}
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 10,
                      flexShrink: 0,
                    }}
                  >
                    {allMastered ? (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          fontSize: '0.78rem',
                          fontWeight: 500,
                          color: 'var(--status-green)',
                        }}
                      >
                        <CheckCircle size={14} weight="light" />
                        <span>Mastered</span>
                      </span>
                    ) : total > 0 ? (
                      <span
                        className="t-caption"
                        style={{
                          fontVariantNumeric: 'tabular-nums',
                          color: 'var(--label-2)',
                        }}
                      >
                        {mastered} / {total} mastered
                      </span>
                    ) : (
                      <span className="t-caption" style={{ color: 'var(--label-3)' }}>
                        In progress
                      </span>
                    )}
                    <CaretRight size={14} weight="light" style={{ color: 'var(--label-3)' }} />
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div
            style={{
              borderTop: '1px solid var(--hairline)',
              padding: '56px 0',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 12,
              textAlign: 'center',
            }}
          >
            <Chalkboard size={22} weight="light" style={{ color: 'var(--label-3)' }} />
            <p className="t-caption">No active topics yet. Start one to begin a Socratic session.</p>
          </div>
        )}

        {/* Quiet Revisit strip for weak concepts */}
        {weakNodes.length > 0 && (
          <section style={{ marginTop: 40 }}>
            <div
              className="t-caption"
              style={{
                fontWeight: 500,
                letterSpacing: '0.01em',
                color: 'var(--label-3)',
                marginBottom: 10,
              }}
            >
              Revisit
            </div>
            <div style={{ borderTop: '1px solid var(--hairline)' }}>
              {weakNodes.map((node) => (
                <div
                  key={node.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 14,
                    padding: '11px 6px',
                    borderBottom: '1px solid var(--hairline)',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      minWidth: 0,
                      flex: 1,
                    }}
                  >
                    <span className="status-dot amber" />
                    <span
                      style={{
                        fontSize: '0.86rem',
                        fontWeight: 500,
                        color: 'var(--label)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {node.label}
                    </span>
                  </div>
                  <span
                    className="t-caption"
                    style={{
                      flexShrink: 0,
                      fontVariantNumeric: 'tabular-nums',
                      color: 'var(--label-3)',
                    }}
                  >
                    {Math.round((node.confidence ?? 0.4) * 100)}%
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
