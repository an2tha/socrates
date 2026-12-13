import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Sparkles, X, Compass } from 'lucide-react';
import { SPRING_SHEET } from '../lib/springs';

const RESEARCH_STAGES = ['Mapping concepts…', 'Drawing 2D board…', 'Building checkpoints…'];
const FORMATS = ['Abitur', 'TMS', 'SAT', 'Essay', 'Free'];

export default function NewTopicModal({ defaultExamFormat, onClose, onCreate }) {
  const [title, setTitle] = useState('');
  const [examFormat, setExamFormat] = useState(defaultExamFormat || 'Abitur');
  const [rubric, setRubric] = useState('');
  const [researching, setResearching] = useState(false);
  const [stageIdx, setStageIdx] = useState(0);

  useEffect(() => {
    if (!researching) return;
    const id = setInterval(() => setStageIdx((i) => (i + 1) % RESEARCH_STAGES.length), 2000);
    return () => clearInterval(id);
  }, [researching]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!title.trim() || researching) return;
    setResearching(true);
    try {
      await onCreate({ title: title.trim(), examFormat, rubric: rubric.trim() });
      onClose();
    } catch {
      setResearching(false);
    }
  }

  return (
    <motion.div
      className="sheet-scrim"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={() => !researching && onClose()}
    >
      <motion.div
        className="sheet-panel"
        initial={{ opacity: 0, y: 20, rotateX: 8, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
        exit={{ opacity: 0, y: 14, scale: 0.96 }}
        transition={SPRING_SHEET}
        onClick={(e) => e.stopPropagation()}
      >
        {researching ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, padding: '32px 12px' }}>
            <div className="research-orb">
              <Compass size={26} />
            </div>
            <div className="t-title">{title}</div>
            <span className="t-caption">{RESEARCH_STAGES[stageIdx]}</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <input
                className="spotlight-input"
                style={{ fontSize: '1.3rem', borderBottom: 'none', padding: 0 }}
                autoFocus
                placeholder="New topic…"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
              <button type="button" className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Close">
                <X size={16} />
              </button>
            </div>

            <div className="segmented" style={{ alignSelf: 'flex-start' }}>
              {FORMATS.map((f) => (
                <button
                  key={f}
                  type="button"
                  className={examFormat === f ? 'active' : ''}
                  onClick={() => setExamFormat(f)}
                >
                  {f}
                </button>
              ))}
            </div>

            <textarea
              className="textarea"
              style={{ minHeight: 76 }}
              placeholder="Rubric or constraints (optional)"
              value={rubric}
              onChange={(e) => setRubric(e.target.value)}
            />

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="submit" className="btn btn-primary" disabled={!title.trim()}>
                <Sparkles size={14} />
                <span>Research</span>
              </button>
            </div>
          </form>
        )}
      </motion.div>
    </motion.div>
  );
}
