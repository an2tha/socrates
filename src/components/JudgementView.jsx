import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { PaperPlaneRight, Sparkle, CheckCircle } from '@phosphor-icons/react';
import { SPRING_POPOVER } from '../lib/springs';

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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
        <div>
          <div className="t-eyebrow">Final Judgement · {examFormat}</div>
          <p className="t-body" style={{ marginTop: 4, maxWidth: 620 }}>
            {judgement.overallSummary}
          </p>
        </div>
        <div style={{ textAlign: 'right', flexShrink: 0 }}>
          <div className="t-eyebrow">Rubric Anchor</div>
          <div className="t-display" style={{ color: 'var(--accent-text)' }}>
            {judgement.rubricScore ?? 78}
            <span className="t-caption" style={{ fontSize: '0.85rem' }}>
              /100
            </span>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <span className="t-caption">Hover or click any highlight to inspect its reasoning trace:</span>
        <span className="hl-span cyan t-caption" style={{ color: 'var(--label)' }}>
          Clarity / Logic Link
        </span>
        <span className="hl-span yellow t-caption" style={{ color: 'var(--label)' }}>
          Missing Reasoning Trace
        </span>
        <span className="hl-span pink t-caption" style={{ color: 'var(--label)' }}>
          Rubric / Format Gap
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.35fr 1fr', gap: 18, alignItems: 'start' }}>
        {/* Annotated essay desk */}
        <div className="card">
          <div className="essay-surface">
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

        {/* Floating translucent popover inspector */}
        <AnimatePresence mode="wait">
          {activeAnn && (
            <motion.div
              key={activeAnn.id}
              initial={{ opacity: 0, y: 6, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.985 }}
              transition={SPRING_POPOVER}
              className="judgement-popover"
              style={{ position: 'sticky', top: 72, display: 'flex', flexDirection: 'column', gap: 12 }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <span className={`hl-span ${activeAnn.color || 'yellow'} t-caption`} style={{ color: 'var(--label)', fontWeight: 600 }}>
                  {activeAnn.category}
                </span>
                <span className="t-caption">Margin Note</span>
              </div>

              <p className="t-body">{activeAnn.suggestion}</p>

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
                <span className="t-eyebrow" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Sparkle size={13} weight="light" /> Feasible Reasoning Trace
                </span>
                <p className="t-body" style={{ fontSize: '0.84rem' }}>
                  {activeAnn.feasibleReasoningTrace}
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
                  <span className="t-caption" style={{ color: 'var(--status-green)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 5 }}>
                    <CheckCircle size={13} weight="light" /> Why this was flagged
                  </span>
                  <p className="t-body" style={{ fontSize: '0.83rem' }}>
                    {answers[activeAnn.id].answer}
                  </p>
                </div>
              )}

              <form onSubmit={handleAsk} style={{ display: 'flex', gap: 6, marginTop: 2 }}>
                <input
                  className="input"
                  style={{ padding: '7px 10px', fontSize: '0.82rem' }}
                  placeholder="Ask why Socratez chose this…"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                />
                <button type="submit" className="btn btn-primary btn-icon" disabled={asking || !question.trim()} aria-label="Ask why">
                  <PaperPlaneRight size={14} weight="light" />
                </button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
