import { motion } from 'motion/react';
import { Plus, CheckCircle, CaretRight, Chalkboard } from '@phosphor-icons/react';
import DecayReviewBanner from './DecayReviewBanner';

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
  duePropositions = [],
  onReviewProposition,
  onOpenTopic,
  onNewTopic,
  onContextMenuTopic,
}) {
  const activeTopics = topics.filter((t) => !t.archived);
  const weakNodes = (graph?.nodes || [])
    .filter((n) => (n.confidence ?? 0.5) < 0.55)
    .sort((a, b) => (a.confidence ?? 0.5) - (b.confidence ?? 0.5))
    .slice(0, 3);

  const totalMasteredChunks = activeTopics.reduce(
    (sum, t) => sum + getTopicProgress(t).mastered,
    0
  );

  return (
    <div
      style={{
        position: 'relative',
        flex: 1,
        minHeight: 0,
        overflowY: 'auto',
        background: 'var(--bg-canvas)',
      }}
    >
      {/* Subtle architectural whiteboard grid backdrop */}
      <div
        aria-hidden="true"
        className="whiteboard-grid"
        style={{
          position: 'fixed',
          inset: 0,
          opacity: 0.55,
          pointerEvents: 'none',
          maskImage: 'radial-gradient(ellipse 85% 75% at 50% 35%, black 35%, transparent 100%)',
          WebkitMaskImage: 'radial-gradient(ellipse 85% 75% at 50% 35%, black 35%, transparent 100%)',
        }}
      />

      {/* Soft drifting daylight studio washes */}
      <motion.div
        aria-hidden="true"
        animate={{
          x: ['-4%', '5%', '-2%', '-4%'],
          y: ['-3%', '4%', '1%', '-3%'],
        }}
        transition={{ repeat: Infinity, duration: 18, ease: 'easeInOut' }}
        style={{
          position: 'fixed',
          width: 560,
          height: 560,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(0, 122, 255, 0.07) 0%, transparent 68%)',
          filter: 'blur(42px)',
          top: '-8%',
          right: '6%',
          pointerEvents: 'none',
        }}
      />
      <motion.div
        aria-hidden="true"
        animate={{
          x: ['4%', '-5%', '2%', '4%'],
          y: ['3%', '-4%', '-1%', '3%'],
        }}
        transition={{ repeat: Infinity, duration: 22, ease: 'easeInOut' }}
        style={{
          position: 'fixed',
          width: 480,
          height: 480,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(245, 158, 11, 0.06) 0%, transparent 68%)',
          filter: 'blur(44px)',
          bottom: '-10%',
          left: '10%',
          pointerEvents: 'none',
        }}
      />

      {/* Quiet ambient whiteboard margin geometry */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 720"
        preserveAspectRatio="xMidYMid slice"
        style={{
          position: 'fixed',
          inset: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
          opacity: 0.14,
        }}
      >
        <motion.path
          d="M 80 580 Q 240 440 420 500 T 760 410"
          fill="none"
          stroke="var(--label-3)"
          strokeWidth="1.2"
          strokeDasharray="5 7"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 0.9 }}
          transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
        />
        <motion.polygon
          points="1030,130 1072,154 1072,202 1030,226 988,202 988,154"
          fill="none"
          stroke="var(--accent)"
          strokeWidth="1.15"
          strokeLinejoin="round"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 0.7 }}
          transition={{ duration: 1.2, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
        />
        <motion.circle
          cx="1095"
          cy="520"
          r="46"
          fill="none"
          stroke="var(--label-3)"
          strokeWidth="1.15"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 0.65 }}
          transition={{ duration: 1.1, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
        />
        <motion.path
          d="M 90 190 C 130 155, 170 225, 210 190"
          fill="none"
          stroke="var(--accent)"
          strokeWidth="1.1"
          strokeLinecap="round"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 0.65 }}
          transition={{ duration: 1.1, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>

      {/* Main foreground column */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          maxWidth: 720,
          margin: '0 auto',
          padding: '48px 32px 68px',
        }}
      >
        {/* Memory Decay / Due Propositions */}
        <DecayReviewBanner
          duePropositions={duePropositions}
          onReviewProposition={onReviewProposition}
        />

        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: 16,
            marginBottom: 30,
          }}
        >
          <div>
            <h1 className="t-display" style={{ color: 'var(--label)' }}>
              Socrates
            </h1>
            {activeTopics.length > 0 && (
              <div
                className="t-caption"
                style={{ marginTop: 4, color: 'var(--label-3)', fontVariantNumeric: 'tabular-nums' }}
              >
                {activeTopics.length} {activeTopics.length === 1 ? 'topic' : 'topics'}
                {totalMasteredChunks > 0 ? ` · ${totalMasteredChunks} mastered` : ''}
              </div>
            )}
          </div>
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
              const pct = total > 0 ? Math.round((mastered / total) * 100) : 0;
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
                    padding: '15px 8px',
                    border: 'none',
                    borderBottom: '1px solid var(--hairline)',
                    borderRadius: 0,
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
                        fontSize: '0.95rem',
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
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 9 }}>
                        <span
                          aria-hidden="true"
                          style={{
                            width: 48,
                            height: 3,
                            borderRadius: 999,
                            background: 'var(--hairline)',
                            overflow: 'hidden',
                            display: 'inline-block',
                          }}
                        >
                          <span
                            style={{
                              display: 'block',
                              height: '100%',
                              width: `${pct}%`,
                              background: 'var(--accent)',
                              borderRadius: 999,
                            }}
                          />
                        </span>
                        <span
                          className="t-caption"
                          style={{
                            fontVariantNumeric: 'tabular-nums',
                            color: 'var(--label-2)',
                            minWidth: 42,
                            textAlign: 'right',
                          }}
                        >
                          {mastered} / {total}
                        </span>
                      </div>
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
              padding: '64px 0',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 12,
              textAlign: 'center',
            }}
          >
            <Chalkboard size={24} weight="light" style={{ color: 'var(--label-3)' }} />
            <p className="t-body" style={{ color: 'var(--label-2)' }}>
              No topics yet. Start one to open your whiteboard.
            </p>
            <button type="button" className="btn btn-primary" onClick={onNewTopic}>
              <Plus size={15} weight="light" />
              <span>New Topic</span>
            </button>
          </div>
        )}

        {/* Weak traces to revisit */}
        {weakNodes.length > 0 && (
          <div style={{ marginTop: 42 }}>
            <div
              className="t-caption"
              style={{
                fontWeight: 500,
                color: 'var(--label-3)',
                marginBottom: 8,
                paddingLeft: 8,
              }}
            >
              Revisit
            </div>
            <div style={{ borderTop: '1px solid var(--hairline)' }}>
              {weakNodes.map((node) => {
                const confidencePct = Math.round((node.confidence ?? 0.4) * 100);
                const linkedTopic = node.topicId
                  ? activeTopics.find((t) => t.id === node.topicId)
                  : null;
                return (
                  <div
                    key={node.id}
                    role={linkedTopic ? 'button' : undefined}
                    tabIndex={linkedTopic ? 0 : undefined}
                    onClick={linkedTopic ? () => onOpenTopic(linkedTopic.id) : undefined}
                    onKeyDown={
                      linkedTopic
                        ? (e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onOpenTopic(linkedTopic.id);
                            }
                          }
                        : undefined
                    }
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      padding: '11px 8px',
                      borderBottom: '1px solid var(--hairline)',
                      cursor: linkedTopic ? 'pointer' : 'default',
                      transition: 'background-color 110ms ease',
                    }}
                    onMouseEnter={(e) => {
                      if (linkedTopic) e.currentTarget.style.backgroundColor = 'var(--bg-subtle)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'transparent';
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 9,
                        minWidth: 0,
                      }}
                    >
                      <span
                        className="status-dot amber"
                        style={{ flexShrink: 0 }}
                        aria-hidden="true"
                      />
                      <span
                        style={{
                          fontSize: '0.86rem',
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
                        fontVariantNumeric: 'tabular-nums',
                        color: 'var(--label-3)',
                        flexShrink: 0,
                      }}
                    >
                      {confidencePct}%
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
