import { useState, useEffect, useRef } from 'react';
import { Compass, Plus, Sparkle } from '@phosphor-icons/react';
import { projectMomentum, rubberband } from '../lib/springs';

const WIDTH = 880;
const HEIGHT = 430;
const PAD = 58;

function layoutInitialPositions(nodes) {
  const map = {};
  const count = nodes.length;
  nodes.forEach((n, idx) => {
    const angle = (idx / Math.max(1, count)) * Math.PI * 2 - Math.PI / 2;
    const rx = Math.min(290, 120 + count * 18);
    const ry = Math.min(145, 70 + count * 10);
    map[n.id] = {
      x: WIDTH / 2 + Math.cos(angle) * rx,
      y: HEIGHT / 2 + Math.sin(angle) * ry,
    };
  });
  return map;
}

export default function KnowledgeGraphView({ graph, onNewTopic }) {
  const nodes = graph?.nodes || [];
  const edges = graph?.edges || [];
  const [positions, setPositions] = useState(() => layoutInitialPositions(nodes));
  const [selectedId, setSelectedId] = useState(nodes[0]?.id || null);

  const svgRef = useRef(null);
  const dragRef = useRef(null);
  const animRef = useRef(null);

  useEffect(() => {
    setPositions((prev) => {
      const defaults = layoutInitialPositions(nodes);
      const next = {};
      for (const n of nodes) {
        next[n.id] = prev[n.id] || defaults[n.id];
      }
      return next;
    });
    if (!selectedId && nodes[0]) setSelectedId(nodes[0].id);
  }, [nodes.length]);

  useEffect(() => {
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, []);

  function toSvgPoint(clientX, clientY) {
    const svg = svgRef.current;
    if (!svg) return { x: WIDTH / 2, y: HEIGHT / 2 };
    const rect = svg.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * WIDTH,
      y: ((clientY - rect.top) / rect.height) * HEIGHT,
    };
  }

  function handlePointerDown(e, nodeId) {
    e.stopPropagation();
    if (animRef.current) cancelAnimationFrame(animRef.current); // Interruptible at any instant!
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = toSvgPoint(e.clientX, e.clientY);
    const current = positions[nodeId] || { x: WIDTH / 2, y: HEIGHT / 2 };
    setSelectedId(nodeId);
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

    // Rubber-band resistance past canvas boundaries
    if (nx < PAD) nx = PAD - rubberband(PAD - nx, 160);
    if (nx > WIDTH - PAD) nx = WIDTH - PAD + rubberband(nx - (WIDTH - PAD), 160);
    if (ny < PAD) ny = PAD - rubberband(PAD - ny, 140);
    if (ny > HEIGHT - PAD) ny = HEIGHT - PAD + rubberband(ny - (HEIGHT - PAD), 140);

    const now = performance.now();
    drag.history.push({ x: nx, y: ny, t: now });
    if (drag.history.length > 5) drag.history.shift();

    setPositions((prev) => ({ ...prev, [drag.nodeId]: { x: nx, y: ny } }));
  }

  function handlePointerUp() {
    const drag = dragRef.current;
    if (!drag) return;
    dragRef.current = null;

    const h = drag.history;
    const last = h[h.length - 1];
    const first = h[0];
    const dt = Math.max(0.016, (last.t - first.t) / 1000);
    const vx = (last.x - first.x) / dt;
    const vy = (last.y - first.y) / dt;

    // Project momentum endpoint & clamp softly inside bounds
    const targetX = Math.max(PAD, Math.min(WIDTH - PAD, last.x + projectMomentum(vx, 0.985)));
    const targetY = Math.max(PAD, Math.min(HEIGHT - PAD, last.y + projectMomentum(vy, 0.985)));

    let curX = last.x;
    let curY = last.y;
    let velX = vx * 0.016;
    let velY = vy * 0.016;
    const nodeId = drag.nodeId;

    // Independent X & Y critically damped spring settle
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

  const selectedNode = nodes.find((n) => n.id === selectedId);
  const weakNodes = nodes.filter((n) => (n.confidence ?? 0.5) < 0.55);

  if (nodes.length < 2) {
    return (
      <div className="classroom-container">
        <div className="card" style={{ textAlign: 'center', padding: 48, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
          <div className="research-orb" style={{ animation: 'none' }}>
            <Compass size={24} weight="light" />
          </div>
          <h2 className="t-title">Your Knowledge Graph is taking shape</h2>
          <p className="t-body" style={{ color: 'var(--label-2)', maxWidth: 440 }}>
            The graph surfaces once you have enough reasoning traces to show real interconnections. Thin traces reveal
            weak links; thick traces show durable mastery.
          </p>
          <button type="button" className="btn btn-primary" onClick={onNewTopic} style={{ marginTop: 6 }}>
            <Plus size={15} weight="light" />
            <span>Start a Topic</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="classroom-container">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div className="t-eyebrow">Interconnection Map</div>
          <h1 className="t-title" style={{ marginTop: 3 }}>
            Knowledge Graph
          </h1>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span className="t-caption">Drag any node — thin traces = weak link · thick traces = strong link</span>
        </div>
      </div>

      <div className="board-frame">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          style={{ width: '100%', height: 430, display: 'block', touchAction: 'none', userSelect: 'none' }}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        >
          {/* Edges: thin dashed = weak interconnection, thick solid = strong interconnection */}
          {edges.map((e, i) => {
            const p1 = positions[e.source];
            const p2 = positions[e.target];
            if (!p1 || !p2) return null;
            const strong = (e.weight ?? 0.35) >= 0.48;
            const strokeWidth = strong ? 3 + (e.weight || 0.5) * 2.5 : 1.4;
            return (
              <line
                key={`${e.source}-${e.target}-${i}`}
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke={strong ? 'var(--accent-text)' : 'var(--label-3)'}
                strokeOpacity={strong ? 0.85 : 0.45}
                strokeWidth={strokeWidth}
                strokeDasharray={strong ? undefined : '5 5'}
              />
            );
          })}

          {/* Draggable Nodes */}
          {nodes.map((n) => {
            const pos = positions[n.id];
            if (!pos) return null;
            const isSelected = n.id === selectedId;
            const conf = n.confidence ?? 0.5;
            const radius = 26 + conf * 12;
            const fill = isSelected
              ? 'var(--accent-fill)'
              : n.kind === 'misconception'
                ? 'var(--hl-pink-bg)'
                : n.kind === 'reasoning_trace'
                  ? 'var(--hl-cyan-bg)'
                  : 'var(--bg-grouped)';

            return (
              <g
                key={n.id}
                transform={`translate(${pos.x}, ${pos.y})`}
                style={{ cursor: 'grab' }}
                onPointerDown={(e) => handlePointerDown(e, n.id)}
              >
                <circle
                  r={radius}
                  fill={fill}
                  stroke={isSelected ? 'var(--accent)' : 'var(--separator-strong)'}
                  strokeWidth={isSelected ? 2.5 : 1.3}
                />
                <text
                  textAnchor="middle"
                  dy="4"
                  fontSize="11.5"
                  fontWeight="600"
                  fill={isSelected ? 'var(--accent-on-fill)' : 'var(--label)'}
                  style={{ pointerEvents: 'none', fontFamily: 'var(--font-serif)' }}
                >
                  {n.label.length > 18 ? `${n.label.slice(0, 17)}…` : n.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <div className="card-compact" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div className="t-eyebrow">Selected Node</div>
          {selectedNode ? (
            <>
              <div className="t-heading">{selectedNode.label}</div>
              <p className="t-body" style={{ color: 'var(--label-2)' }}>
                {selectedNode.summary || 'Captured from your reasoning traces.'}
              </p>
              <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                <span className="pill">{selectedNode.kind}</span>
                <span className={`pill ${(selectedNode.confidence ?? 0.5) >= 0.65 ? 'green' : 'amber'}`}>
                  Confidence {Math.round((selectedNode.confidence ?? 0.5) * 100)}%
                </span>
              </div>
            </>
          ) : (
            <p className="t-caption">Click any node to inspect its reasoning trace strength.</p>
          )}
        </div>

        <div className="card-compact" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="t-eyebrow" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <Sparkle size={13} weight="light" /> Traces to Nudge Next
          </div>
          {weakNodes.length > 0 ? (
            weakNodes.slice(0, 3).map((n) => (
              <div key={n.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <span className="t-body" style={{ fontWeight: 500 }}>
                  {n.label}
                </span>
                <span className="pill amber">Thin trace ({Math.round((n.confidence ?? 0.4) * 100)}%)</span>
              </div>
            ))
          ) : (
            <p className="t-caption">All current traces are solid. Start a new topic to expand your map.</p>
          )}
        </div>
      </div>
    </div>
  );
}
