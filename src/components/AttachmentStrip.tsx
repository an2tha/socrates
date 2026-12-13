import { Paperclip, X } from '@phosphor-icons/react';

export default function AttachmentStrip({ attachments = [], onRemove }) {
  if (!attachments.length) return null;

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
      {attachments.map((att) => (
        <span
          key={att.id}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '3px 8px',
            borderRadius: 'var(--r-sm)',
            border: '1px solid var(--hairline-strong)',
            background: 'var(--bg-surface)',
            fontSize: '0.76rem',
            color: 'var(--label)',
          }}
        >
          <Paperclip size={13} weight="light" />
          <span style={{ maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {att.name}
          </span>
          {onRemove && (
            <button
              type="button"
              onClick={() => onRemove(att.id)}
              aria-label={`Remove ${att.name}`}
              style={{
                border: 'none',
                background: 'transparent',
                color: 'var(--label-2)',
                cursor: 'pointer',
                display: 'inline-flex',
                padding: 1,
              }}
            >
              <X size={12} weight="light" />
            </button>
          )}
        </span>
      ))}
    </div>
  );
}
