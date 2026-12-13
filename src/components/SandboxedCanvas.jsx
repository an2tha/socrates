import { useState } from 'react';
import { Layers, Box, RotateCcw } from 'lucide-react';

export default function SandboxedCanvas({ title, html, height = 330 }) {
  const [mode, setMode] = useState('2d');
  const [reloadKey, setReloadKey] = useState(0);

  return (
    <div className="board-frame">
      <div className="board-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Layers size={15} style={{ color: 'var(--accent-text)' }} />
          <span className="t-heading" style={{ fontSize: '0.88rem' }}>
            {title || 'Board'}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <div className="segmented" role="tablist" aria-label="Canvas mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === '2d'}
              className={mode === '2d' ? 'active' : ''}
              onClick={() => setMode('2d')}
            >
              2D
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === '3d'}
              className={mode === '3d' ? 'active' : ''}
              onClick={() => setMode('3d')}
            >
              3D
            </button>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={() => setReloadKey((k) => k + 1)}
            title="Reset board"
            aria-label="Reset board"
          >
            <RotateCcw size={14} />
          </button>
        </div>
      </div>

      {mode === '2d' ? (
        <iframe
          key={reloadKey}
          className="board-iframe"
          style={{ height }}
          sandbox="allow-scripts"
          title={title || 'Interactive 2D Visual'}
          srcDoc={html}
        />
      ) : (
        <div
          style={{
            height,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 12,
            color: 'var(--label-2)',
          }}
        >
          <Box size={28} style={{ color: 'var(--accent-text)' }} />
          <span className="t-caption">3D activates on spatial topics</span>
          <button type="button" className="btn" onClick={() => setMode('2d')}>
            2D Board
          </button>
        </div>
      )}
    </div>
  );
}
