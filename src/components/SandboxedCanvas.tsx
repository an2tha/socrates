import { useState } from 'react';
import { Stack, Cube, ArrowCounterClockwise } from '@phosphor-icons/react';

export default function SandboxedCanvas({ title, html, height = undefined }: { title?: string; html?: string; height?: number }) {
  const [mode, setMode] = useState('2d');
  const [reloadKey, setReloadKey] = useState(0);

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        minHeight: 0,
        background: 'transparent',
        overflow: 'hidden',
      }}
    >
      {/* Quiet floating bottom-right controls */}
      <div
        style={{
          position: 'absolute',
          bottom: 12,
          right: 16,
          zIndex: 4,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 2,
          padding: 3,
          borderRadius: 999,
          background: 'var(--glass-popover)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          border: '1px solid var(--hairline)',
        }}
      >
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => setMode((m) => (m === '2d' ? '3d' : '2d'))}
          title={mode === '2d' ? 'Switch to 3D view' : 'Switch to 2D board'}
          aria-label={mode === '2d' ? 'Switch to 3D view' : 'Switch to 2D board'}
          style={{
            minHeight: 22,
            padding: '2px 8px',
            borderRadius: 999,
            fontSize: '0.72rem',
            gap: 4,
          }}
        >
          {mode === '2d' ? <Stack size={13} weight="light" /> : <Cube size={13} weight="light" />}
          <span>{mode === '2d' ? '2D' : '3D'}</span>
        </button>

        {mode === '2d' && (
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={() => setReloadKey((k) => k + 1)}
            title="Reset visual"
            aria-label="Reset visual"
            style={{
              minWidth: 22,
              minHeight: 22,
              padding: 3,
              borderRadius: 999,
            }}
          >
            <ArrowCounterClockwise size={13} weight="light" />
          </button>
        )}
      </div>

      {mode === '2d' ? (
        <iframe
          key={reloadKey}
          sandbox="allow-scripts"
          title={title || 'Interactive 2D Visual'}
          srcDoc={html}
          style={{
            width: '100%',
            height: '100%',
            border: 'none',
            display: 'block',
            background: 'transparent',
          }}
        />
      ) : (
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
            color: 'var(--label-2)',
          }}
        >
          <Cube size={26} weight="light" />
          <span className="t-caption">3D activates on spatial topics</span>
          <button type="button" className="btn" onClick={() => setMode('2d')}>
            Back to 2D
          </button>
        </div>
      )}
    </div>
  );
}
