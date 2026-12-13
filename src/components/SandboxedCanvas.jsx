import { useState } from 'react';
import { Layers, Box, RotateCcw } from 'lucide-react';

export default function SandboxedCanvas({ title, html, subtitle, height = 310 }) {
  const [mode, setMode] = useState('2d');
  const [reloadKey, setReloadKey] = useState(0);

  return (
    <div className="board-frame">
      <div className="board-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Layers size={15} style={{ color: 'var(--accent-text)' }} />
          <div>
            <div className="t-heading" style={{ fontSize: '0.88rem' }}>
              {title || 'Interactive Board'}
            </div>
            {subtitle && <div className="t-caption">{subtitle}</div>}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <div className="segmented" role="tablist" aria-label="Visual mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === '2d'}
              className={mode === '2d' ? 'active' : ''}
              onClick={() => setMode('2d')}
            >
              2D Canvas
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === '3d'}
              className={mode === '3d' ? 'active' : ''}
              onClick={() => setMode('3d')}
            >
              3D Spatial
            </button>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={() => setReloadKey((k) => k + 1)}
            title="Reset interactive board"
            aria-label="Reset interactive board"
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
            gap: 10,
            padding: 24,
            textAlign: 'center',
          }}
        >
          <div className="pill accent">
            <Box size={13} /> Optional Spatial Mode
          </div>
          <p className="t-body" style={{ maxWidth: 420, color: 'var(--label-2)' }}>
            2D interactive diagrams are the default for fast, reliable causal clarity. 3D spatial views activate on
            geometry, anatomy, and molecular topics.
          </p>
          <button type="button" className="btn" onClick={() => setMode('2d')}>
            Return to 2D Canvas
          </button>
        </div>
      )}
    </div>
  );
}
