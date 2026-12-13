import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { MagnifyingGlass, X, Compass } from '@phosphor-icons/react';
import { SPRING_SHEET } from '../lib/springs';
import AttachmentStrip from './AttachmentStrip';

const RESEARCH_STAGES = ['Mapping concepts…', 'Drawing 2D board…', 'Building checkpoints…'];

export default function NewTopicModal({ defaultExamFormat, attachments, onRemoveAttachment, onClose, onCreate }) {
  const [title, setTitle] = useState('');
  const [rubric, setRubric] = useState(defaultExamFormat || '');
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
      await onCreate({
        title: title.trim(),
        examFormat: rubric.trim(),
        rubric: rubric.trim(),
        attachments,
      });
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
        initial={{ opacity: 0, y: 18, rotateX: 6, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12, scale: 0.97 }}
        transition={SPRING_SHEET}
        onClick={(e) => e.stopPropagation()}
      >
        {researching ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, padding: '32px 12px' }}>
            <div className="research-orb">
              <Compass size={24} weight="light" />
            </div>
            <div className="t-title">{title}</div>
            <span className="t-caption">{RESEARCH_STAGES[stageIdx]}</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <input
                className="spotlight-input"
                style={{ fontSize: '1.4rem', borderBottom: 'none', padding: 0 }}
                autoFocus
                placeholder="New topic…"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
              <button type="button" className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Close">
                <X size={16} weight="light" />
              </button>
            </div>

            <textarea
              className="textarea"
              style={{ minHeight: 84 }}
              placeholder="Format, rubric, or constraints (e.g., Abitur, TMS, SAT, grading criteria…)"
              value={rubric}
              onChange={(e) => setRubric(e.target.value)}
            />

            <AttachmentStrip attachments={attachments} onRemove={onRemoveAttachment} />

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="submit" className="btn btn-primary" disabled={!title.trim()}>
                <MagnifyingGlass size={15} weight="light" />
                <span>Research</span>
              </button>
            </div>
          </form>
        )}
      </motion.div>
    </motion.div>
  );
}
