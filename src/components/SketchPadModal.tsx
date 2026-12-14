import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  X,
  PenNib,
  Eraser,
  ArrowUUpLeft,
  Trash,
  Check,
} from '@phosphor-icons/react';
import { SPRING_SHEET } from '../lib/springs';

export interface CompressedSketch {
  name: string;
  base64: string;
  mimeType: 'image/jpeg';
  dataUrl: string;
}

interface SketchPadModalProps {
  prompt?: string;
  onClose: () => void;
  onAttach: (sketch: CompressedSketch) => void;
}

interface StrokePoint {
  x: number;
  y: number;
}

interface Stroke {
  points: StrokePoint[];
  color: string;
  width: number;
  eraser?: boolean;
}

const INK_COLORS = [
  { id: 'ink', label: 'Ink', value: '#1d1d1f' },
  { id: 'blue', label: 'Blue', value: '#0071e3' },
  { id: 'cyan', label: 'Cyan', value: '#0e7490' },
  { id: 'green', label: 'Green', value: '#16a34a' },
];

export default function SketchPadModal({
  prompt = '',
  onClose,
  onAttach,
}: SketchPadModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const strokesRef = useRef<Stroke[]>([]);
  const activeStrokeRef = useRef<Stroke | null>(null);

  const [tool, setTool] = useState<'pen' | 'eraser'>('pen');
  const [color, setColor] = useState<string>(INK_COLORS[0].value);
  const [strokeWidth, setStrokeWidth] = useState<number>(2.5);
  const [strokeCount, setStrokeCount] = useState<number>(0);

  function redrawAll() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const w = canvas.width / dpr;
    const h = canvas.height / dpr;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);

    // Subtle dot grid
    ctx.fillStyle = 'rgba(0, 0, 0, 0.06)';
    for (let x = 20; x < w; x += 24) {
      for (let y = 20; y < h; y += 24) {
        ctx.fillRect(x, y, 1.2, 1.2);
      }
    }

    const drawStroke = (s: Stroke) => {
      if (s.points.length === 0) return;
      ctx.beginPath();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = s.eraser ? '#ffffff' : s.color;
      ctx.lineWidth = s.eraser ? s.width * 5 : s.width;
      ctx.moveTo(s.points[0].x, s.points[0].y);
      for (let i = 1; i < s.points.length; i++) {
        ctx.lineTo(s.points[i].x, s.points[i].y);
      }
      if (s.points.length === 1) {
        ctx.lineTo(s.points[0].x + 0.1, s.points[0].y + 0.1);
      }
      ctx.stroke();
    };

    for (const s of strokesRef.current) drawStroke(s);
    if (activeStrokeRef.current) drawStroke(activeStrokeRef.current);
    ctx.restore();
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
    redrawAll();
  }, []);

  function getPoint(e: React.PointerEvent<HTMLCanvasElement>): StrokePoint {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getPoint(e);
    activeStrokeRef.current = {
      points: [pt],
      color,
      width: strokeWidth,
      eraser: tool === 'eraser',
    };
    redrawAll();
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!activeStrokeRef.current) return;
    activeStrokeRef.current.points.push(getPoint(e));
    redrawAll();
  }

  function handlePointerUp() {
    if (!activeStrokeRef.current) return;
    strokesRef.current = [...strokesRef.current, activeStrokeRef.current];
    activeStrokeRef.current = null;
    setStrokeCount(strokesRef.current.length);
    redrawAll();
  }

  function handleUndo() {
    if (strokesRef.current.length === 0) return;
    strokesRef.current = strokesRef.current.slice(0, -1);
    setStrokeCount(strokesRef.current.length);
    redrawAll();
  }

  function handleClear() {
    strokesRef.current = [];
    activeStrokeRef.current = null;
    setStrokeCount(0);
    redrawAll();
  }

  function handleAttach() {
    const src = canvasRef.current;
    if (!src || strokesRef.current.length === 0) return;

    // Export a clean, compressed JPEG capped at 1024px wide for fast VLM evaluation
    const maxW = 1024;
    const scale = Math.min(1, maxW / src.width);
    const out = document.createElement('canvas');
    out.width = Math.max(1, Math.round(src.width * scale));
    out.height = Math.max(1, Math.round(src.height * scale));
    const octx = out.getContext('2d');
    if (!octx) return;

    octx.fillStyle = '#ffffff';
    octx.fillRect(0, 0, out.width, out.height);
    octx.drawImage(src, 0, 0, out.width, out.height);

    const dataUrl = out.toDataURL('image/jpeg', 0.72);
    const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : '';
    onAttach({
      name: `sketch-${Date.now().toString(36)}.jpg`,
      base64,
      mimeType: 'image/jpeg',
      dataUrl,
    });
  }

  return (
    <motion.div
      className="sheet-scrim"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      style={{ zIndex: 120 }}
    >
      <motion.div
        className="sheet-panel"
        initial={{ opacity: 0, y: 18, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 14, scale: 0.97 }}
        transition={SPRING_SHEET}
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 'min(860px, 92vw)',
          maxWidth: '92vw',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ minWidth: 0 }}>
            <div className="t-heading" style={{ color: 'var(--label)' }}>
              Draw your response
            </div>
            {prompt && (
              <div
                className="t-caption"
                style={{
                  color: 'var(--label-2)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {prompt}
              </div>
            )}
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={onClose}
            aria-label="Close sketch pad"
          >
            <X size={15} weight="light" />
          </button>
        </div>

        {/* Minimal Drawing Toolbar */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div className="segmented">
              <button
                type="button"
                className={tool === 'pen' ? 'active' : ''}
                onClick={() => setTool('pen')}
              >
                <PenNib size={13} weight="light" />
                <span>Pen</span>
              </button>
              <button
                type="button"
                className={tool === 'eraser' ? 'active' : ''}
                onClick={() => setTool('eraser')}
              >
                <Eraser size={13} weight="light" />
                <span>Eraser</span>
              </button>
            </div>

            {tool === 'pen' && (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, paddingLeft: 4 }}>
                {INK_COLORS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    aria-label={c.label}
                    onClick={() => setColor(c.value)}
                    style={{
                      width: 18,
                      height: 18,
                      borderRadius: '50%',
                      background: c.value,
                      border: color === c.value ? '2px solid var(--accent)' : '1px solid var(--hairline-strong)',
                      cursor: 'pointer',
                      padding: 0,
                    }}
                  />
                ))}
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setStrokeWidth((w) => (w === 2.5 ? 4.5 : 2.5))}
                  style={{ fontSize: '0.73rem', padding: '2px 8px', minHeight: 24 }}
                >
                  {strokeWidth === 2.5 ? 'Fine' : 'Bold'}
                </button>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={handleUndo}
              disabled={strokeCount === 0}
              style={{ fontSize: '0.76rem', padding: '4px 9px' }}
            >
              <ArrowUUpLeft size={13} weight="light" />
              <span>Undo</span>
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={handleClear}
              disabled={strokeCount === 0}
              style={{ fontSize: '0.76rem', padding: '4px 9px' }}
            >
              <Trash size={13} weight="light" />
              <span>Clear</span>
            </button>
          </div>
        </div>

        {/* Blank Drawing Canvas */}
        <div
          style={{
            width: '100%',
            height: 420,
            borderRadius: 'var(--r-md)',
            border: '1px solid var(--hairline-strong)',
            overflow: 'hidden',
            background: '#ffffff',
            touchAction: 'none',
          }}
        >
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{
              width: '100%',
              height: '100%',
              display: 'block',
              cursor: tool === 'eraser' ? 'cell' : 'crosshair',
            }}
          />
        </div>

        {/* Footer */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span className="t-caption" style={{ color: 'var(--label-3)' }}>
            Exported as a compressed JPEG for Socrates to judge.
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={strokeCount === 0}
              onClick={handleAttach}
            >
              <Check size={14} weight="light" />
              <span>Attach Sketch</span>
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
