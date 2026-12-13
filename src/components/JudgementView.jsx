import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { PaperPlaneRight, Path, CheckCircle } from '@phosphor-icons/react';
import { SPRING_POPOVER } from '../lib/springs';
import RichText from './RichText';

function buildHighlightedSegments(text, annotations = []) {
  if (!text) return [];
  const matches = [];
  for (const ann of annotations) {
    if (!ann.quote) continue;
    const idx = text.indexOf(ann.quote);
    if (idx >= 0) {
      matches.push({ start: idx, end: idx + ann.quote.length, ann });
    }
  }
  matches.sort((a, b) => a.start - b.start);

  const segments = [];
  let cursor = 0;
  for (const m of matches) {
    if (m.start < cursor) continue;
    if (m.start > cursor) {
      segments.push({ text: text.slice(cursor, m.start), ann: null });
    }
    segments.push({ text: text.slice(m.start, m.end), ann: m.ann });
    cursor = m.end;
  }
  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor), ann: null });
  }
  return segments;
}

export default function JudgementView({ topicTitle, examFormat, judgement, onClarify }) {
  const [activeAnn, setActiveAnn] = useState(judgement?.annotations?.[0] || null);
  const [question, setQuestion] = useState('');
  const [answers, setAnswers] = useState({});
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    setActiveAnn(judgement?.annotations?.[0] || null);
    setQuestion('');
    setAnswers({});
  }, [judgement]);

  if (!judgement) return null;

  const segments = buildHighlightedSegments(judgement.essayText || '', judgement.annotations || []);

  async function handleAsk(e) {
    e.preventDefault();
    if (!activeAnn || !question.trim() || asking) return;
    setAsking(true);
    try {
      const res = await onClarify({
        topicTitle,
        quote: activeAnn.quote,
        suggestion: activeAnn.suggestion,
        feasibleReasoningTrace: activeAnn.feasibleReasoningTrace,
        question: question.trim(),
      });
      setAnswers((prev) => ({
        ...prev,
        [activeAnn.id]: { question: question.trim(), answer: res.answer },
      }));
      setQuestion('');
    } finally {
      setAsking(false);
    }
  }

  return (
    <div
      style={{
        height: '100%',
        minHeight: 0,
        display: 'grid',
        gridTemplateColumns: '3fr 2fr',
        overflow: 'hidden',
      }}
    >
      {/* Left (60%): Clean essay surface + quiet score badge */}
      <div
        style={{
          height: '100%',
          minHeight: 0,
          overflowY: 'auto',
          borderRight: '1px solid var(--hairline)',
          padding: '24px 32px',
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 16,
            paddingBottom: 16,
            borderBottom: '1px solid var(--hairline)',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
            {examFormat && <span className="t-caption">{examFormat}</span>}
            {judgement.overallSummary && (
              <p className="t-body" style={{ color: 'var(--label-2)', maxWidth: 560 }}>
                {judgement.overallSummary}
              </p>
            )}
          </div>

          <div
            style={{
              flexShrink: 0,
              display: 'inline-flex',
              alignItems: 'baseline',
              gap: 3,
              padding: '5px 11px',
              borderRadius: 999,
              background: 'var(--accent-tint)',
              color: 'var(--accent-text)',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            <span style={{ fontSize: '1.05rem', fontWeight: 600, letterSpacing: '-0.02em' }}>
              {judgement.rubricScore ?? 78}
            </span>
            <span style={{ fontSize: '0.74rem', opacity: 0.8 }}>/100</span>
          </div>
        </div>

        {/* Quiet highlight legend */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span className="hl-span cyan t-caption" style={{ color: 'var(--label)', cursor: 'default' }}>
            Clarity / Logic Link
          </span>
          <span className="hl-span yellow t-caption" style={{ color: 'var(--label)', cursor: 'default' }}>
            Missing Reasoning Trace
          </span>
          <span className="hl-span pink t-caption" style={{ color: 'var(--label)', cursor: 'default' }}>
            Rubric / Format Gap
          </span>
        </div>

        {/* Annotated essay surface */}
        <div className="essay-surface" style={{ paddingBottom: 24 }}>
          {segments.map((seg, i) =>
            seg.ann ? (
              <span
                key={seg.ann.id || i}
                tabIndex={0}
                role="button"
                className={`hl-span ${seg.ann.color || 'yellow'} ${activeAnn?.id === seg.ann.id ? 'selected' : ''}`}
                onMouseEnter={() => setActiveAnn(seg.ann)}
                onClick={() => setActiveAnn(seg.ann)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setActiveAnn(seg.ann);
                  }
                }}
              >
                {seg.text}
              </span>
            ) : (
              <span key={i}>{seg.text}</span>
            )
          )}
        </div>
      </div>

      {/* Right (40%): Floating translucent inspector */}
      <div
        style={{
          height: '100%',
          minHeight: 0,
          overflowY: 'auto',
          padding: '24px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'flex-start',
        }}
      >
        <AnimatePresence mode="wait">
          {activeAnn ? (
            <motion.div
              key={activeAnn.id}
              initial={{ opacity: 0, y: 6, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.985 }}
              transition={SPRING_POPOVER}
              className="floating-inspector"
              style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <span
                  className={`hl-span ${activeAnn.color || 'yellow'} t-caption`}
                  style={{ color: 'var(--label)', fontWeight: 600, cursor: 'default' }}
                >
                  {activeAnn.category}
                </span>
                <span className="t-caption">Margin Note</span>
              </div>

              <p className="t-body"><RichText text={activeAnn.suggestion} /></p>

              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 'var(--r-sm)',
                  background: 'var(--bg-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                }}
              >
                <span className="t-caption" style={{ fontWeight: 600, color: 'var(--label-2)', display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Path size={13} weight="light" />
                  <span>Reasoning Trace</span>
                </span>
                <p className="t-body" style={{ fontSize: '0.84rem' }}>
                  <RichText text={activeAnn.feasibleReasoningTrace} />
                </p>
              </div>

              {answers[activeAnn.id] && (
                <div
                  style={{
                    padding: '10px 12px',
                    borderRadius: 'var(--r-sm)',
                    background: 'var(--status-green-bg)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                  }}
                >
                  <span
                    className="t-caption"
                    style={{ color: 'var(--status-green)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 5 }}
                  >
                    <CheckCircle size={13} weight="light" />
                    <span>Why Socrates flagged this</span>
                  </span>
                  <p className="t-body" style={{ fontSize: '0.83rem' }}>
                    <RichText text={answers[activeAnn.id].answer} />
                  </p>
                </div>
              )}

              <form onSubmit={handleAsk} style={{ display: 'flex', gap: 6, marginTop: 2 }}>
                <input
                  className="input"
                  style={{ padding: '7px 10px', fontSize: '0.82rem' }}
                  placeholder="Ask why Socrates flagged this…"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                />
                <button
                  type="submit"
                  className="btn btn-primary btn-icon"
                  disabled={asking || !question.trim()}
                  aria-label="Ask Socrates"
                >
                  <PaperPlaneRight size={14} weight="light" />
                </button>
              </form>
            </motion.div>
          ) : (
            <div style={{ padding: '16px 4px' }}>
              <p className="t-caption">Select any highlighted passage to inspect its reasoning trace.</p>
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
