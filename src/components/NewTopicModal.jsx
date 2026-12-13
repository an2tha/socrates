import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Sparkles, X, Compass } from 'lucide-react';
import { SPRING_SHEET } from '../lib/springs';

const RESEARCH_STAGES = [
  'Mapping prerequisite concepts and common misconceptions…',
  'Building interactive 2D whiteboard visuals…',
  'Designing struggle checkpoints and rubric anchors…',
];

export default function NewTopicModal({ defaultExamFormat, onClose, onCreate }) {
  const [title, setTitle] = useState('');
  const [examFormat, setExamFormat] = useState(defaultExamFormat || 'Abitur');
  const [rubric, setRubric] = useState('');
  const [researching, setResearching] = useState(false);
  const [stageIdx, setStageIdx] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!researching) return;
    const id = setInterval(() => {
      setStageIdx((i) => (i + 1) % RESEARCH_STAGES.length);
    }, 2400);
    return () => clearInterval(id);
  }, [researching]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!title.trim() || researching) return;
    setResearching(true);
    setError('');
    try {
      await onCreate({ title: title.trim(), examFormat, rubric: rubric.trim() });
      onClose();
    } catch (err) {
      setError(err.message || 'Could not research topic.');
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
        initial={{ opacity: 0, y: 18, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 14, scale: 0.97 }}
        transition={SPRING_SHEET}
        onClick={(e) => e.stopPropagation()}
      >
        {researching ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, padding: '28px 12px', textAlign: 'center' }}>
            <div className="research-orb">
              <Compass size={24} />
            </div>
            <div className="t-title">Researching “{title}”</div>
            <p className="t-body" style={{ color: 'var(--label-2)', maxWidth: 380 }}>
              {RESEARCH_STAGES[stageIdx]}
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div className="t-title">New Topic</div>
                <p className="t-caption">Socratez researches the topic first, then builds your interactive board.</p>
              </div>
              <button type="button" className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Close">
                <X size={16} />
              </button>
            </div>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span className="t-caption">Topic</span>
              <input
                className="input"
                autoFocus
                placeholder="e.g., Oxidative phosphorylation, Weimar Constitution Article 48…"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span className="t-caption">Target Output Format</span>
              <select className="select" value={examFormat} onChange={(e) => setExamFormat(e.target.value)}>
                <option value="Abitur">Abitur</option>
                <option value="TMS Aufgaben">TMS Aufgaben</option>
                <option value="SAT">SAT</option>
                <option value="University Essay">University Essay</option>
                <option value="Deep Mastery">Deep Mastery (No Exam Format)</option>
              </select>
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span className="t-caption">Constraints or Rubric (optional)</span>
              <textarea
                className="textarea"
                style={{ minHeight: 82 }}
                placeholder="Paste grading rubric, word limits, or required operators (e.g. 'Erörtern', 'Compare & Contrast')…"
                value={rubric}
                onChange={(e) => setRubric(e.target.value)}
              />
            </label>

            {error && <div className="pill red">{error}</div>}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="btn btn-ghost" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={!title.trim()}>
                <Sparkles size={14} />
                <span>Research &amp; Open Board</span>
              </button>
            </div>
          </form>
        )}
      </motion.div>
    </motion.div>
  );
}
