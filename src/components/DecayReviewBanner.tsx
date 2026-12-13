import { motion } from 'motion/react';
import { ArrowRight, ClockCounterClockwise } from '@phosphor-icons/react';
import { SPRING_UI } from '../lib/springs';

function normalizePercent(prop) {
  const raw =
    typeof prop?.retrievability === 'number'
      ? prop.retrievability
      : typeof prop?.retention === 'number'
        ? prop.retention
        : 0.5;
  const pct = raw <= 1 ? raw * 100 : raw;
  return Math.max(0, Math.min(100, Math.round(pct)));
}

export default function DecayReviewBanner({ duePropositions = [], onReviewProposition }) {
  if (!Array.isArray(duePropositions) || duePropositions.length === 0) {
    return null;
  }

  const items = duePropositions.slice(0, 4);
  const extraCount = duePropositions.length - items.length;

  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={SPRING_UI}
      aria-label="Concepts due for review"
      style={{
        background: 'var(--bg-surface)',
        border: '1px solid var(--hairline)',
        borderRadius: 'var(--r-lg)',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          padding: '10px 16px',
          borderBottom: '1px solid var(--hairline)',
          background: 'var(--bg-elevated)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
          <ClockCounterClockwise
            size={15}
            weight="light"
            style={{ color: 'var(--feedback-cyan)', flexShrink: 0 }}
          />
          <span className="t-heading" style={{ fontSize: '0.82rem' }}>
            Memory Decay Review
          </span>
          <span
            className="t-caption"
            style={{
              padding: '1px 7px',
              borderRadius: 999,
              background: 'var(--feedback-cyan-bg)',
              color: 'var(--feedback-cyan)',
              fontWeight: 500,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {duePropositions.length} due
          </span>
        </div>

        {extraCount > 0 && (
          <span className="t-caption" style={{ fontVariantNumeric: 'tabular-nums' }}>
            +{extraCount} more
          </span>
        )}
      </div>

      <div>
        {items.map((prop, index) => {
          const pct = normalizePercent(prop);
          const concept =
            prop?.concept || prop?.title || prop?.name || prop?.proposition || 'Concept';
          const topicTitle = prop?.topicTitle || prop?.topic || prop?.subject || '';
          const key = prop?.id || `${concept}-${index}`;

          return (
            <div
              key={key}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                padding: '10px 16px',
                borderBottom: index < items.length - 1 ? '1px solid var(--hairline)' : 'none',
              }}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    fontSize: '0.84rem',
                    fontWeight: 500,
                    color: 'var(--label)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {concept}
                </div>
                {topicTitle && (
                  <div
                    className="t-caption"
                    style={{
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      marginTop: 1,
                    }}
                  >
                    {topicTitle}
                  </div>
                )}
              </div>

              <div
                style={{
                  width: 92,
                  flexShrink: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                  alignItems: 'flex-end',
                }}
              >
                <span
                  className="t-caption"
                  style={{
                    color: 'var(--feedback-cyan)',
                    fontWeight: 500,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {pct}%
                </span>
                <div
                  style={{
                    width: '100%',
                    height: 3,
                    borderRadius: 999,
                    background: 'var(--bg-subtle)',
                    overflow: 'hidden',
                  }}
                >
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={SPRING_UI}
                    style={{
                      height: '100%',
                      borderRadius: 999,
                      background: 'var(--feedback-cyan)',
                    }}
                  />
                </div>
              </div>

              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => onReviewProposition?.(prop)}
                style={{
                  minHeight: 26,
                  padding: '4px 10px',
                  fontSize: '0.78rem',
                  color: 'var(--feedback-cyan)',
                  flexShrink: 0,
                }}
              >
                <span>Review</span>
                <ArrowRight size={13} weight="light" />
              </button>
            </div>
          );
        })}
      </div>
    </motion.section>
  );
}
