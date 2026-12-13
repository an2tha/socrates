import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { X, SlidersHorizontal } from '@phosphor-icons/react';
import { SPRING_SHEET } from '../lib/springs';

export default function MetaLearningModal({ onClose, onSubmit }) {
  const [text, setText] = useState('');

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  function handleSubmit(e?: { preventDefault?: () => void }) {
    e?.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    onClose();
    onSubmit(trimmed);
  }

  return (
    <motion.div
      className="sheet-scrim"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        className="sheet-panel"
        initial={{ opacity: 0, y: 18, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 14, scale: 0.97 }}
        transition={SPRING_SHEET}
        onClick={(e) => e.stopPropagation()}
      >
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <SlidersHorizontal size={17} weight="light" />
              <h2 className="t-title">Meta-learning</h2>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-icon"
              onClick={onClose}
              aria-label="Close meta-learning"
            >
              <X size={16} weight="light" />
            </button>
          </div>

          <textarea
            className="textarea"
            autoFocus
            style={{ minHeight: 112 }}
            placeholder="Tell Socrates how to teach you… e.g. 'Push harder on edge cases, skip simple analogies, keep explanations under 2 lines'"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && text.trim()) {
                e.preventDefault();
                handleSubmit();
              }
            }}
          />

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={!text.trim()}>
              <span>Apply</span>
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}
