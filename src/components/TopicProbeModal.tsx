import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, CircleNotch, Compass, X } from '@phosphor-icons/react';
import { SPRING_SHEET } from '../lib/springs';

function normalizeQuestion(q, index) {
  if (typeof q === 'string') {
    return { id: `q_${index}`, prompt: q, concept: '', hint: '' };
  }
  return {
    id: q?.id ?? `q_${index}`,
    prompt: q?.prompt || q?.question || q?.text || '',
    concept: q?.concept || q?.label || '',
    hint: q?.hint || '',
  };
}

export default function TopicProbeModal({
  topicTitle,
  scope,
  questions = [],
  loading = false,
  evaluating = false,
  onSubmitAnswers,
  onSkip,
  onClose,
}) {
  const normalized = questions.map(normalizeQuestion);
  const [answers, setAnswers] = useState({});

  useEffect(() => {
    setAnswers({});
  }, [topicTitle, questions.length]);

  function handleChange(id, value) {
    setAnswers((prev) => ({ ...prev, [id]: value }));
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (loading || evaluating) return;
    const answersMap = {};
    for (const q of normalized) {
      answersMap[q.id] = (answers[q.id] || '').trim();
    }
    onSubmitAnswers?.(answersMap);
  }

  const busy = loading || evaluating;

  return (
    <motion.div
      className="sheet-scrim"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={evaluating ? undefined : onClose}
    >
      <motion.div
        className="sheet-panel"
        style={{ maxWidth: 540 }}
        initial={{ opacity: 0, y: 18, rotateX: 6, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12, scale: 0.97 }}
        transition={SPRING_SHEET}
        onClick={(e) => e.stopPropagation()}
      >
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 }}>
              <div
                className="t-caption"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  color: 'var(--status-cyan, var(--feedback-cyan, #0e7490))',
                  fontWeight: 550,
                  letterSpacing: '0.01em',
                }}
              >
                <Compass size={14} weight="light" />
                <span>Diagnostic Probe</span>
              </div>
              <div className="t-title" style={{ color: 'var(--label)' }}>
                {topicTitle || 'New topic'}
              </div>
              {scope ? (
                <div className="t-caption" style={{ color: 'var(--label-2)' }}>
                  {scope}
                </div>
              ) : null}
            </div>

            {onClose ? (
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                onClick={onClose}
                disabled={evaluating}
                aria-label="Close"
              >
                <X size={16} weight="light" />
              </button>
            ) : null}
          </div>

          {/* Body */}
          {loading ? (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 10,
                padding: '32px 16px',
                borderRadius: 'var(--r-md)',
                background: 'var(--bg-subtle)',
                border: '1px solid var(--hairline)',
              }}
            >
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 1.1, ease: 'linear' }}
                style={{
                  display: 'flex',
                  color: 'var(--status-cyan, var(--feedback-cyan, #0e7490))',
                }}
              >
                <CircleNotch size={22} weight="light" />
              </motion.div>
              <div className="t-body" style={{ color: 'var(--label)', fontWeight: 500 }}>
                Mapping your baseline…
              </div>
              <div className="t-caption" style={{ color: 'var(--label-2)', textAlign: 'center', maxWidth: 340 }}>
                Preparing a few quick questions to tailor your learning path.
              </div>
            </div>
          ) : (
            <>
              <div className="t-caption" style={{ color: 'var(--label-2)' }}>
                Answer briefly in your own words, or leave blank if you don&apos;t know yet.
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {normalized.map((q, idx) => (
                  <div
                    key={q.id}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                      padding: '12px 14px',
                      borderRadius: 'var(--r-md)',
                      background: 'var(--bg-subtle)',
                      border: '1px solid var(--hairline)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
                      <label
                        htmlFor={`probe-q-${q.id}`}
                        className="t-body"
                        style={{ color: 'var(--label)', fontWeight: 520, lineHeight: 1.4 }}
                      >
                        <span style={{ color: 'var(--label-3)', marginRight: 6 }}>{idx + 1}.</span>
                        {q.prompt}
                      </label>
                      {q.concept ? (
                        <span
                          className="t-caption"
                          style={{
                            flexShrink: 0,
                            padding: '1px 7px',
                            borderRadius: 999,
                            background: 'var(--bg-surface)',
                            border: '1px solid var(--hairline)',
                            color: 'var(--label-2)',
                          }}
                        >
                          {q.concept}
                        </span>
                      ) : null}
                    </div>

                    {q.hint ? (
                      <div className="t-caption" style={{ color: 'var(--label-3)' }}>
                        {q.hint}
                      </div>
                    ) : null}

                    <textarea
                      id={`probe-q-${q.id}`}
                      className="textarea"
                      rows={2}
                      style={{ minHeight: 58, resize: 'vertical' }}
                      placeholder="I don't know yet"
                      value={answers[q.id] || ''}
                      onChange={(e) => handleChange(q.id, e.target.value)}
                      disabled={evaluating}
                      autoFocus={idx === 0}
                    />
                  </div>
                ))}
              </div>
            </>
          )}

          {/* Footer */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              paddingTop: 4,
            }}
          >
            <button
              type="button"
              className="btn btn-ghost"
              onClick={onSkip}
              disabled={evaluating}
            >
              <span>Skip probe</span>
            </button>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={busy || normalized.length === 0}
            >
              {evaluating ? (
                <>
                  <motion.span
                    animate={{ rotate: 360 }}
                    transition={{ repeat: Infinity, duration: 1.0, ease: 'linear' }}
                    style={{ display: 'inline-flex' }}
                  >
                    <CircleNotch size={15} weight="light" />
                  </motion.span>
                  <span>Building plan…</span>
                </>
              ) : (
                <>
                  <span>Build my plan</span>
                  <ArrowRight size={15} weight="light" />
                </>
              )}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}
