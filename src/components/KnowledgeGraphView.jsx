import { useState, useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Compass, Plus, Sparkle } from '@phosphor-icons/react';
import { projectMomentum, rubberband, SPRING_POPOVER } from '../lib/springs';

const DEFAULT_WIDTH = 960;
const DEFAULT_HEIGHT = 600;
const PAD_X = 76;
const PAD_Y = 56;

function layoutInitialPositions(nodes, width, height) {
  const map = {};
  const count = nodes.length;
  const rx = Math.max(90, Math.min(width * 0.34, 130 + count * 18));
  const ry = Math.max(70, Math.min(height * 0.30, 80 + count * 12));
  nodes.forEach((n, idx) => {
    const angle = (idx / Math.max(1, count)) * Math.PI * 2 - Math.PI / 2;
    map[n.id] = {
      x: width / 2 + Math.cos(angle) * rx,
      y: height / 2 + Math.sin(angle) * ry,
    };
  });
  return map;
}

function formatKind(kind) {
  if (!kind) return 'Concept';
  return kind
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function KnowledgeGraphView({ graph, onNewTopic }) {
  const nodes = graph?.nodes || [];
  const edges = graph?.edges || [];

  const containerRef = useRef(null);
  const svgRef = useRef(null);
  const dragRef = useRef(null);
  const animRef = useRef(null);

  const [size, setSize] = useState({ width: DEFAULT_WIDTH, height: DEFAULT_HEIGHT });
  const [positions, setPositions] = useState(() =>
    layoutInitialPositions(nodes, DEFAULT_WIDTH, DEFAULT_HEIGHT)
  );
  const [selectedId, setSelectedId] = useState(nodes[0]?.id || null);
  const [draggingId, setDraggingId] = useState(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    function updateSize() {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setSize((prev) => {
          if (Math.abs(prev.width - rect.width) < 1 && Math.abs(prev.height - rect.height) < 1) {
            return prev;
          }
          return { width: rect.width, height: rect.height };
        });
      }
    }

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [nodes.length < 2]);

  useEffect(() => {
    setPositions((prev) => {
      const defaults = layoutInitialPositions(nodes, size.width, size.height);
      const next = {};
      const hadPrev = Object.keys(prev).length > 0;
      for (const n of nodes) {
        if (hadPrev && prev[n.id]) {
          next[n.id] = {
            x: Math.max(PAD_X, Math.min(size.width - PAD_X, prev[n.id].x)),
            y: Math.max(PAD_Y, Math.min(size.height - PAD_Y, prev[n.id].y)),
          };
        } else {
          next[n.id] = defaults[n.id];
        }
      }
      return next;
    });
    if (!selectedId && nodes[0]) setSelectedId(nodes[0].id);
  }, [nodes.length, size.width, size.height]);

  useEffect(() => {
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, []);

  function toSvgPoint(clientX, clientY) {
    const svg = svgRef.current;
    if (!svg) return { x: size.width / 2, y: size.height / 2 };
    const rect = svg.getBoundingClientRect();
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  }

  function handlePointerDown(e, nodeId) {
    e.stopPropagation();
    if (animRef.current) cancelAnimationFrame(animRef.current);
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = toSvgPoint(e.clientX, e.clientY);
    const current = positions[nodeId] || { x: size.width / 2, y: size.height / 2 };
    setSelectedId(nodeId);
    setDraggingId(nodeId);
    dragRef.current = {
      nodeId,
      grabOffsetX: pt.x - current.x,
      grabOffsetY: pt.y - current.y,
      history: [{ x: current.x, y: current.y, t: performance.now() }],
    };
  }

  function handlePointerMove(e) {
    const drag = dragRef.current;
    if (!drag) return;
    const pt = toSvgPoint(e.clientX, e.clientY);
    let nx = pt.x - drag.grabOffsetX;
    let ny = pt.y - drag.grabOffsetY;

    const maxX = Math.max(PAD_X, size.width - PAD_X);
    const maxY = Math.max(PAD_Y, size.height - PAD_Y);

    if (nx < PAD_X) nx = PAD_X - rubberband(PAD_X - nx, 160);
    if (nx > maxX) nx = maxX + rubberband(nx - maxX, 160);
    if (ny < PAD_Y) ny = PAD_Y - rubberband(PAD_Y - ny, 140);
    if (ny > maxY) ny = maxY + rubberband(ny - maxY, 140);

    const now = performance.now();
    drag.history.push({ x: nx, y: ny, t: now });
    if (drag.history.length > 5) drag.history.shift();

    setPositions((prev) => ({ ...prev, [drag.nodeId]: { x: nx, y: ny } }));
  }

  function handlePointerUp() {
    const drag = dragRef.current;
    if (!drag) return;
    dragRef.current = null;
    setDraggingId(null);

    const h = drag.history;
    const last = h[h.length - 1];
    const first = h[0];
    const dt = Math.max(0.016, (last.t - first.t) / 1000);
    const vx = (last.x - first.x) / dt;
    const vy = (last.y - first.y) / dt;

    const maxX = Math.max(PAD_X, size.width - PAD_X);
    const maxY = Math.max(PAD_Y, size.height - PAD_Y);
    const targetX = Math.max(PAD_X, Math.min(maxX, last.x + projectMomentum(vx, 0.985)));
    const targetY = Math.max(PAD_Y, Math.min(maxY, last.y + projectMomentum(vy, 0.985)));

    let curX = last.x;
    let curY = last.y;
    let velX = vx * 0.016;
    let velY = vy * 0.016;
    const nodeId = drag.nodeId;

    function step() {
      const k = 0.14;
      const d = 0.72;
      velX = (velX + (targetX - curX) * k) * d;
      velY = (velY + (targetY - curY) * k) * d;
      curX += velX;
      curY += velY;

      setPositions((prev) => ({ ...prev, [nodeId]: { x: curX, y: curY } }));

      if (Math.hypot(targetX - curX, targetY - curY) > 0.6 || Math.hypot(velX, velY) > 0.25) {
        animRef.current = requestAnimationFrame(step);
      }
    }
    animRef.current = requestAnimationFrame(step);
  }

  const selectedNode = nodes.find((n) => n.id === selectedId) || null;
  const weakNodes = nodes.filter((n) => (n.confidence ?? 0.5) < 0.55);

  if (nodes.length < 2) {
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          padding: 32,
          gap: 10,
        }}
      >
        <Compass size={28} weight="light" style={{ color: 'var(--label-3)', marginBottom: 4 }} />
        <h2 className="t-title">Your Knowledge Graph is taking shape</h2>
        <p className="t-body" style={{ color: 'var(--label-2)', maxWidth: 400 }}>
          Concepts appear here as Socrates maps your reasoning traces. Thin lines mark weak links;
          solid lines mark durable mastery.
        </p>
        <button type="button" className="btn btn-primary" onClick={onNewTopic} style={{ marginTop: 8 }}>
          <Plus size={15} weight="light" />
          <span>New Topic</span>
        </button>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        background: 'var(--bg-canvas)',
      }}
    >
      <svg
        ref={svgRef}
        width={size.width}
        height={size.height}
        viewBox={`0 0 ${size.width} ${size.height}`}
        style={{
          width: '100%',
          height: '100%',
          display: 'block',
          touchAction: 'none',
          userSelect: 'none',
        }}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        {/* Edges: thin dashed = weak interconnection, thicker solid = strong interconnection */}
        {edges.map((e, i) => {
          const p1 = positions[e.source];
          const p2 = positions[e.target];
          if (!p1 || !p2) return null;
          const strong = (e.weight ?? 0.35) >= 0.48;
          const strokeWidth = strong ? 2.2 + (e.weight || 0.5) * 2.2 : 1.25;
          return (
            <line
              key={`${e.source}-${e.target}-${i}`}
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke={strong ? 'var(--accent-text)' : 'var(--label-3)'}
              strokeOpacity={strong ? 0.65 : 0.42}
              strokeWidth={strokeWidth}
              strokeDasharray={strong ? undefined : '4 4'}
              strokeLinecap="round"
            />
          );
        })}

        {/* Draggable Tactile Dots with Labels Below */}
        {nodes.map((n) => {
          const pos = positions[n.id];
          if (!pos) return null;
          const isSelected = n.id === selectedId;
          const isDragging = n.id === draggingId;
          const conf = n.confidence ?? 0.5;
          const radius = 10 + conf * 6;

          const fill = isSelected
            ? 'var(--accent-fill)'
            : n.kind === 'misconception'
              ? 'var(--hl-pink-bg)'
              : n.kind === 'reasoning_trace'
                ? 'var(--hl-cyan-bg)'
                : 'var(--bg-elevated)';

          const stroke = isSelected
            ? 'var(--accent)'
            : n.kind === 'misconception'
              ? 'var(--hl-pink-border)'
              : n.kind === 'reasoning_trace'
                ? 'var(--hl-cyan-border)'
                : 'var(--hairline-strong)';

          return (
            <g
              key={n.id}
              transform={`translate(${pos.x}, ${pos.y})`}
              style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
              onPointerDown={(e) => handlePointerDown(e, n.id)}
            >
              {/* Generous invisible hit area for effortless dragging */}
              <circle r={Math.max(24, radius + 10)} fill="transparent" />

              {isSelected && (
                <circle
                  r={radius + 4.5}
                  fill="none"
                  stroke="var(--accent)"
                  strokeOpacity={0.28}
                  strokeWidth={1.5}
                />
              )}

              <circle
                r={radius}
                fill={fill}
                stroke={stroke}
                strokeWidth={isSelected ? 2 : 1.25}
              />

              <text
                textAnchor="middle"
                dy={radius + 16}
                fontSize="12"
                fontWeight={isSelected ? '600' : '500'}
                fill={isSelected ? 'var(--label)' : 'var(--label-2)'}
                style={{
                  pointerEvents: 'none',
                  fontFamily: 'var(--font-ui)',
                }}
              >
                {n.label}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Top-right floating list of weak traces to nudge next */}
      {weakNodes.length > 0 && (
        <div
          className="floating-inspector"
          style={{
            position: 'absolute',
            top: 20,
            right: 20,
            width: 248,
            zIndex: 10,
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontSize: '0.78rem',
              fontWeight: 600,
              color: 'var(--label-2)',
            }}
          >
            <Sparkle size={13} weight="light" />
            <span>Traces to nudge</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {weakNodes.slice(0, 3).map((n) => {
              const active = n.id === selectedId;
              return (
                <button
                  key={n.id}
                  type="button"
                  className={`nav-item${active ? ' active' : ''}`}
                  style={{ padding: '5px 8px', minHeight: 28 }}
                  onClick={() => setSelectedId(n.id)}
                >
                  <span className="status-dot amber" />
                  <span
                    style={{
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      fontSize: '0.8rem',
                    }}
                  >
                    {n.label}
                  </span>
                  <span className="nav-meta">{Math.round((n.confidence ?? 0.4) * 100)}%</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Bottom-left floating translucent inspector */}
      <AnimatePresence mode="wait">
        {selectedNode && (
          <motion.div
            key={selectedNode.id}
            className="floating-inspector"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={SPRING_POPOVER}
            style={{
              position: 'absolute',
              bottom: 20,
              left: 20,
              width: 280,
              zIndex: 10,
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <div className="t-heading" style={{ color: 'var(--label)' }}>
                {selectedNode.label}
              </div>
              <span
                className="t-caption"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  flexShrink: 0,
                  fontVariantNumeric: 'tabular-nums',
                  color:
                    (selectedNode.confidence ?? 0.5) >= 0.65
                      ? 'var(--status-green)'
                      : 'var(--status-amber)',
                  fontWeight: 500,
                }}
              >
                <span
                  className={`status-dot ${(selectedNode.confidence ?? 0.5) >= 0.65 ? 'green' : 'amber'}`}
                />
                {Math.round((selectedNode.confidence ?? 0.5) * 100)}%
              </span>
            </div>

            <p className="t-body" style={{ color: 'var(--label-2)', fontSize: '0.82rem', lineHeight: 1.5 }}>
              {selectedNode.summary || 'Captured from your reasoning traces.'}
            </p>

            <div className="t-caption" style={{ color: 'var(--label-3)', marginTop: 2 }}>
              {formatKind(selectedNode.kind)}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
