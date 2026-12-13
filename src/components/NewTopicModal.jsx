import { useState, useRef } from 'react';
import { motion } from 'motion/react';
import { MagnifyingGlass, Paperclip, X } from '@phosphor-icons/react';
import { SPRING_SHEET } from '../lib/springs';
import AttachmentStrip from './AttachmentStrip';

export default function NewTopicModal({
  defaultExamFormat,
  attachments,
  onAddFiles,
  onRemoveAttachment,
  onClose,
  onCreate,
}) {
  const [title, setTitle] = useState('');
  const [scope, setScope] = useState('');
  const [rubric, setRubric] = useState(defaultExamFormat || '');
  const fileInputRef = useRef(null);

  function handleSubmit(e) {
    e.preventDefault();
    if (!title.trim()) return;
    onCreate({
      title: title.trim(),
      scope: scope.trim(),
      examFormat: rubric.trim(),
      rubric: rubric.trim(),
      attachments,
    });
  }

  function handleFileChange(e) {
    const files = e.target.files;
    if (files && files.length > 0) {
      onAddFiles?.(files);
    }
    e.target.value = '';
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
        initial={{ opacity: 0, y: 18, rotateX: 6, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12, scale: 0.97 }}
        transition={SPRING_SHEET}
        onClick={(e) => e.stopPropagation()}
      >
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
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

          <input
            className="input"
            placeholder="Scope (e.g., PCR & CRISPR only, depth, what to skip…)"
            value={scope}
            onChange={(e) => setScope(e.target.value)}
          />

          <textarea
            className="textarea"
            style={{ minHeight: 84 }}
            placeholder="Format, rubric, or constraints (e.g., Abitur, TMS, SAT, grading criteria…)"
            value={rubric}
            onChange={(e) => setRubric(e.target.value)}
          />

          <AttachmentStrip attachments={attachments} onRemove={onRemoveAttachment} />

          <input
            ref={fileInputRef}
            type="file"
            multiple
            style={{ display: 'none' }}
            onChange={handleFileChange}
          />

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => fileInputRef.current?.click()}
            >
              <Paperclip size={15} weight="light" />
              <span>Add materials</span>
            </button>

            <button type="submit" className="btn btn-primary" disabled={!title.trim()}>
              <MagnifyingGlass size={15} weight="light" />
              <span>Research</span>
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}
