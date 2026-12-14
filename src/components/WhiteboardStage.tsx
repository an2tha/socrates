import { useState, useEffect, useId, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowCounterClockwise, CheckCircle, Minus, Plus } from '@phosphor-icons/react';
import { SPRING_UI } from '../lib/springs';
import RichText from './RichText';
import DiagramFrame from './DiagramFrame';

const CAMERA_TRANSITION = {
  type: 'spring' as const,
  bounce: 0,
  duration: 0.62,
};

const STAGE_VARIANTS = {
  enter: (dir) => ({
    opacity: 0,
    x: dir >= 0 ? 260 : -260,
    y: dir >= 0 ? 40 : -40,
    rotateY: dir >= 0 ? 16 : -16,
    scale: 0.88,
  }),
  center: {
    opacity: 1,
    x: 0,
    y: 0,
    rotateY: 0,
    scale: 1,
  },
  exit: (dir) => ({
    opacity: 0,
    x: dir >= 0 ? -260 : 260,
    y: dir >= 0 ? -40 : 40,
    rotateY: dir >= 0 ? -16 : 16,
    scale: 0.88,
  }),
};

const SKETCH_EASE = [0.22, 1, 0.36, 1] as const;

function toTimestamp(val) {
  if (typeof val === 'number') return val;
  if (!val) return 0;
  const parsed = Date.parse(val);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function parseViewBox(viewBoxStr) {
  const parts = String(viewBoxStr || '0 0 840 280')
    .trim()
    .split(/[\s,]+/)
    .map(Number);
  if (parts.length === 4 && parts.every((n) => Number.isFinite(n))) {
    return { x: parts[0], y: parts[1], width: parts[2], height: parts[3] };
  }
  return { x: 0, y: 0, width: 840, height: 280 };
}

function sanitizeSvgMarkup(markup) {
  if (typeof markup !== 'string' || !markup.trim()) return '';
  let clean = markup.trim();
  const outerSvgMatch = clean.match(/^<svg\b[^>]*>([\s\S]*?)<\/svg>$/i);
  if (outerSvgMatch) {
    clean = outerSvgMatch[1];
  }
  clean = clean
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<script\b[^>]*\/?>/gi, '')
    .replace(/<iframe\b[^>]*>[\s\S]*?<\/iframe>/gi, '')
    .replace(/<iframe\b[^>]*\/?>/gi, '')
    .replace(/<object\b[^>]*>[\s\S]*?<\/object>/gi, '')
    .replace(/<object\b[^>]*\/?>/gi, '')
    .replace(/<embed\b[^>]*>[\s\S]*?<\/embed>/gi, '')
    .replace(/<embed\b[^>]*\/?>/gi, '')
    .replace(/\s+on\w+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript\s*:/gi, '');
  return clean.trim();
}

function estimatePathMidpoint(d) {
  const nums = String(d || '').match(/-?\d*\.?\d+/g)?.map(Number) || [];
  if (nums.length >= 4) {
    const x1 = nums[0];
    const y1 = nums[1];
    const x2 = nums[nums.length - 2];
    const y2 = nums[nums.length - 1];
    if ([x1, y1, x2, y2].every(Number.isFinite)) {
      return { cx: (x1 + x2) / 2, cy: (y1 + y2) / 2 };
    }
  }
  return { cx: 420, cy: 140 };
}

function getElementDiff(boardDiff, id) {
  if (!boardDiff || !id) return { status: 'unchanged', label: '' };
  const raw =
    boardDiff.elementUpdates?.[id] ||
    boardDiff.elements?.[id] ||
    boardDiff.nodeUpdates?.[id] ||
    boardDiff.nodes?.[id] ||
    boardDiff[id] ||
    null;
  if (!raw || typeof raw !== 'object') return { status: 'unchanged', label: '' };
  return {
    status: raw.status || 'unchanged',
    label: (raw.label || raw.newLabel || raw.text || '').trim(),
  };
}

function resolveDiffTone(explicitTone, fallbackStatus, verdict) {
  if (explicitTone === 'reinforcement' || explicitTone === 'green' || explicitTone === 'reinforced') {
    return 'green';
  }
  if (
    explicitTone === 'correction' ||
    explicitTone === 'orange' ||
    explicitTone === 'corrected' ||
    explicitTone === 'removed'
  ) {
    return 'orange';
  }
  if (fallbackStatus === 'reinforced') return 'green';
  if (fallbackStatus === 'corrected' || fallbackStatus === 'removed') return 'orange';
  return verdict === 'strong' ? 'green' : 'orange';
}

function synthesizeFallbackDiagram(step, liveUpdate, isMastered) {
  const conceptA = liveUpdate?.conceptA || step?.visualConceptA || step?.conceptA || 'Core Driver';
  const bridgeLabel = liveUpdate?.bridgeLabel || step?.bridgeLabel || 'Mechanism';
  const conceptB = liveUpdate?.conceptB || step?.visualConceptB || step?.conceptB || 'Key Outcome';

  return {
    viewBox: '0 0 840 190',
    elements: [
      {
        id: 'start',
        type: 'box',
        x: 24,
        y: 44,
        width: 210,
        height: 100,
        rx: 14,
        label: conceptA,
        sublabel: 'Start',
      },
      {
        id: 'arrow-1',
        type: 'path',
        d: 'M 240 94 Q 274 74, 308 90',
        arrow: true,
      },
      {
        id: 'mechanism',
        type: 'box',
        x: 315,
        y: 38,
        width: 210,
        height: 110,
        rx: 14,
        label: bridgeLabel,
        sublabel: 'Mechanism',
        accent: true,
      },
      {
        id: 'arrow-2',
        type: 'path',
        d: 'M 532 90 Q 566 74, 600 94',
        arrow: true,
      },
      {
        id: 'outcome',
        type: 'box',
        x: 606,
        y: 44,
        width: 210,
        height: 100,
        rx: 14,
        label: conceptB,
        sublabel: 'Outcome',
        tone: isMastered ? 'green' : undefined,
      },
    ],
  };
}

function getElementGeometry(el) {
  if (!el || typeof el !== 'object') return null;
  if (el.type === 'box') {
    const x = Number(el.x) || 0;
    const y = Number(el.y) || 0;
    const width = Number(el.width ?? el.w) || 180;
    const height = Number(el.height ?? el.h) || 84;
    return {
      cx: x + width / 2,
      cy: y + height / 2,
      topY: y,
      leftX: x,
      rightX: x + width,
      bottomY: y + height,
    };
  }
  if (el.type === 'circle') {
    const cx = Number(el.cx) || 0;
    const cy = Number(el.cy) || 0;
    const r = Number(el.r) || 48;
    return {
      cx,
      cy,
      topY: cy - r,
      leftX: cx - r,
      rightX: cx + r,
      bottomY: cy + r,
    };
  }
  if (el.type === 'text') {
    const x = Number(el.x) || 0;
    const y = Number(el.y) || 0;
    return {
      cx: x,
      cy: y - 6,
      topY: y - 18,
      leftX: x - 56,
      rightX: x + 56,
      bottomY: y + 4,
    };
  }
  if (el.type === 'path') {
    const hasLabelCoords = Number.isFinite(Number(el.labelX)) && Number.isFinite(Number(el.labelY));
    const mid = hasLabelCoords
      ? { cx: Number(el.labelX), cy: Number(el.labelY) }
      : estimatePathMidpoint(el.d);
    return {
      cx: mid.cx,
      cy: mid.cy,
      topY: mid.cy - 10,
      leftX: mid.cx - 30,
      rightX: mid.cx + 30,
      bottomY: mid.cy + 10,
    };
  }
  return null;
}

export default function WhiteboardStage({
  step,
  stepIndex = 0,
  totalSteps = 1,
  liveUpdate = null,
  checkpoint = null,
  isMastered = false,
  isRemedial = false,
  onReplay = undefined,
}) {
  const stageRef = useRef(null);
  const prevStepIndexRef = useRef(stepIndex);
  const navDirectionRef = useRef(1);
  if (stepIndex !== prevStepIndexRef.current) {
    navDirectionRef.current = stepIndex > prevStepIndexRef.current ? 1 : -1;
    prevStepIndexRef.current = stepIndex;
  }
  const navDirection = navDirectionRef.current;
  useEffect(() => { if (stageRef.current) stageRef.current.scrollTop = 0; }, [step?.id]);
  const rawUid = useId();
  const uid = rawUid.replace(/[^a-zA-Z0-9_-]/g, '');

  const [replayKey, setReplayKey] = useState(0);
  const [bubbleExpanded, setBubbleExpanded] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const panStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);

  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, [step?.id]);

  function clampZoom(z: number) {
    return Math.min(2.2, Math.max(0.55, Math.round(z * 100) / 100));
  }

  function handleCanvasWheel(e: React.WheelEvent<HTMLDivElement>) {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = -e.deltaY * 0.0045;
      setZoom((prev) => clampZoom(prev + delta));
    }
  }

  function handleCanvasPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, input, textarea, select, a, summary, details, [role="button"]')) {
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    panStartRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
    setIsPanning(true);
  }

  function handleCanvasPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!panStartRef.current) return;
    const dx = e.clientX - panStartRef.current.x;
    const dy = e.clientY - panStartRef.current.y;
    setPan({ x: panStartRef.current.panX + dx, y: panStartRef.current.panY + dy });
  }

  function handleCanvasPointerUp() {
    panStartRef.current = null;
    setIsPanning(false);
  }

  function handleResetCamera() {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }
  const [isDark, setIsDark] = useState(() =>
    typeof document !== 'undefined'
      ? document.documentElement.getAttribute('data-theme') === 'dark'
      : false
  );

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const root = document.documentElement;
    const syncTheme = () => setIsDark(root.getAttribute('data-theme') === 'dark');
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, []);

  const diffColors = {
    orange: isDark ? '#67e8f9' : '#0e7490',
    orangeTint: 'rgba(6, 182, 212, 0.12)',
    green: isDark ? '#4ade80' : '#16a34a',
    greenTint: 'rgba(22, 163, 74, 0.12)',
  };

  const bgX = -stepIndex * 360;
  const bgY = -(stepIndex % 2) * 140;

  function handleReplay() {
    setReplayKey((k) => k + 1);
    onReplay?.();
  }

  const checkpointTs = toTimestamp(checkpoint?.updatedAt);
  const liveUpdateTs = toTimestamp(liveUpdate?.updatedAt);
  const hasNewerLiveUpdate =
    Boolean(liveUpdate?.version > 0) &&
    (!checkpoint?.feedback || liveUpdateTs > checkpointTs);

  const activeBoardDiff = !hasNewerLiveUpdate ? checkpoint?.boardDiff || null : null;
  const diffVersion = checkpoint?.updatedAt || 'none';

  // Resolve custom agent-generated diagram (or synthesize clean fallback for older topics)
  const hasDiagramContent = (d) =>
    Boolean(
      d &&
        ((Array.isArray(d.elements) && d.elements.length > 0) ||
          sanitizeSvgMarkup(d.svgMarkup).length > 0)
    );

  const rawDiagram = step?.kind === 'wall_question'
    ? (hasNewerLiveUpdate ? liveUpdate?.diagram : null) || step.diagram || { elements: [] }
    :
    (hasDiagramContent(liveUpdate?.diagram) ? liveUpdate.diagram : null) ||
    (hasDiagramContent(step?.diagram) ? step.diagram : null) ||
    (step ? synthesizeFallbackDiagram(step, liveUpdate, isMastered) : null);

  const viewBoxStr = rawDiagram?.viewBox || '0 0 840 280';
  const vb = parseViewBox(viewBoxStr);
  const elements = Array.isArray(rawDiagram?.elements) ? rawDiagram.elements : [];
  const safeSvgMarkup = sanitizeSvgMarkup(rawDiagram?.svgMarkup);

  // Map element IDs to their geometry for pointer targeting
  const geometryById = new Map();
  const shapeElements = [];
  for (const el of elements) {
    const geo = getElementGeometry(el);
    if (el?.id && geo) {
      geometryById.set(el.id, geo);
    }
    if ((el?.type === 'box' || el?.type === 'circle') && geo) {
      shapeElements.push({ el, geo });
    }
  }

  // Resolve pointer callout target
  const pointerTargetKey =
    activeBoardDiff?.pointer?.target ||
    activeBoardDiff?.pointer?.elementId ||
    activeBoardDiff?.pointer?.node ||
    '';
  const pointerNote = (
    activeBoardDiff?.pointer?.note ||
    activeBoardDiff?.pointer?.text ||
    activeBoardDiff?.pointer?.label ||
    ''
  ).trim();

  let pointerGeo = pointerTargetKey ? geometryById.get(pointerTargetKey) || null : null;
  let resolvedPointerTargetId = pointerGeo ? pointerTargetKey : '';
  if (!pointerGeo && pointerTargetKey && shapeElements.length > 0) {
    if (pointerTargetKey === 'start') {
      pointerGeo = shapeElements[0].geo;
      resolvedPointerTargetId = shapeElements[0].el.id;
    } else if (pointerTargetKey === 'mechanism') {
      const mid = shapeElements[Math.floor(shapeElements.length / 2)];
      pointerGeo = mid.geo;
      resolvedPointerTargetId = mid.el.id;
    } else if (pointerTargetKey === 'outcome') {
      const last = shapeElements[shapeElements.length - 1];
      pointerGeo = last.geo;
      resolvedPointerTargetId = last.el.id;
    }
  }
  if (!pointerGeo && (pointerTargetKey || pointerNote) && safeSvgMarkup) {
    pointerGeo = {
      cx: vb.x + vb.width / 2,
      cy: vb.y + vb.height / 2,
      topY: vb.y + 36,
    };
  }

  const hasPointer = Boolean(pointerGeo && pointerNote);
  const pointerTargetDiff = getElementDiff(activeBoardDiff, resolvedPointerTargetId || pointerTargetKey);
  const pointerTone = resolveDiffTone(
    activeBoardDiff?.pointer?.tone || activeBoardDiff?.pointer?.kind || activeBoardDiff?.pointer?.type,
    pointerTargetDiff.status,
    checkpoint?.verdict
  );
  const pointerColor = pointerTone === 'green' ? diffColors.green : diffColors.orange;
  const pointerTint = pointerTone === 'green' ? diffColors.greenTint : diffColors.orangeTint;

  // Compute pointer pill & curved arrow path coordinates
  const pointerPillWidth = Math.min(
    Math.max(200, vb.width - 12),
    Math.min(320, Math.max(200, Math.ceil(pointerNote.length * 7.8 + 36)))
  );
  const pointerNoteX = pointerGeo
    ? Math.max(
        vb.x + 6,
        Math.min(pointerGeo.cx - pointerPillWidth / 2, vb.x + vb.width - pointerPillWidth - 6)
      )
    : vb.x;
  const pointerNoteY = vb.y - 58;
  const pointerAnchorX = pointerNoteX + pointerPillWidth / 2;
  const pointerTipX = pointerGeo ? pointerGeo.cx : 0;
  const pointerTipY = pointerGeo ? Math.max(vb.y + 4, pointerGeo.topY - 6) : 0;
  const pointerCtrlX = (pointerAnchorX + pointerTipX) / 2 - 14;
  const pointerCtrlY = (pointerNoteY + 44 + pointerTipY) / 2;

  const additionLabel = (activeBoardDiff?.addition?.label || '').trim();
  const additionTone = resolveDiffTone(
    activeBoardDiff?.addition?.tone ||
      activeBoardDiff?.addition?.kind ||
      activeBoardDiff?.addition?.status,
    null,
    checkpoint?.verdict
  );
  const additionColor = additionTone === 'green' ? diffColors.green : diffColors.orange;
  const additionTint = additionTone === 'green' ? diffColors.greenTint : diffColors.orangeTint;

  const userTrace = (checkpoint?.userTrace || '').trim();
  const hasUserTrace = Boolean(step && userTrace);

  const liveCallout = hasNewerLiveUpdate ? liveUpdate?.callout || '' : '';
  const spokenText = (step?.kind === 'wall_question' ? (hasNewerLiveUpdate ? liveUpdate.spokenNote : step.checkpointPrompt) :
    hasNewerLiveUpdate
      ? liveUpdate?.spokenNote
      : checkpoint?.feedback || liveUpdate?.spokenNote || step?.explanation || ''
  ).trim();
  const words = spokenText ? spokenText.split(/\s+/) : [];

  const drawKey = step
    ? `${step.id}-${liveUpdate?.version || 0}-${diffVersion}-${replayKey}`
    : `empty-${replayKey}`;

  const narrationKey = step
    ? `${step.id}-${hasNewerLiveUpdate ? `live-${liveUpdate?.version || 0}` : `cp-${diffVersion}`}-${replayKey}`
    : `empty-narration-${replayKey}`;

  function getShapeVisuals(el, diffStatus) {
    if (diffStatus === 'reinforced') {
      return {
        fill: diffColors.greenTint,
        fillOpacity: 1,
        stroke: diffColors.green,
        sublabelColor: diffColors.green,
        groupAnimate: { scale: [1, 1.045, 1], opacity: 1 },
        groupTransition: { duration: 0.48, ease: SKETCH_EASE },
      };
    }
    if (diffStatus === 'corrected') {
      return {
        fill: diffColors.orangeTint,
        fillOpacity: 1,
        stroke: diffColors.orange,
        sublabelColor: diffColors.orange,
        groupAnimate: { scale: 1, opacity: 1 },
        groupTransition: { duration: 0.32, ease: SKETCH_EASE },
      };
    }
    if (diffStatus === 'removed') {
      return {
        fill: diffColors.orangeTint,
        fillOpacity: 0.7,
        stroke: diffColors.orange,
        sublabelColor: diffColors.orange,
        groupAnimate: { scale: 0.94, opacity: 0.38 },
        groupTransition: { duration: 0.36, ease: SKETCH_EASE },
      };
    }

    const isAccent = el.accent === true || el.emphasis === true || el.tone === 'accent';
    const isGreen = el.tone === 'green' || el.tone === 'success';
    const isOrange = el.tone === 'orange' || el.tone === 'warning';

    if (isGreen) {
      return {
        fill: 'var(--status-green-bg)',
        fillOpacity: 1,
        stroke: 'var(--status-green)',
        sublabelColor: 'var(--status-green)',
        groupAnimate: { scale: 1, opacity: 1 },
        groupTransition: { duration: 0.3, ease: SKETCH_EASE },
      };
    }
    if (isOrange) {
      return {
        fill: diffColors.orangeTint,
        fillOpacity: 1,
        stroke: diffColors.orange,
        sublabelColor: diffColors.orange,
        groupAnimate: { scale: 1, opacity: 1 },
        groupTransition: { duration: 0.3, ease: SKETCH_EASE },
      };
    }
    if (isAccent) {
      return {
        fill: 'var(--accent-tint)',
        fillOpacity: 1,
        stroke: 'var(--accent)',
        sublabelColor: 'var(--accent-text)',
        groupAnimate: { scale: 1, opacity: 1 },
        groupTransition: { duration: 0.3, ease: SKETCH_EASE },
      };
    }

    return {
      fill: 'var(--bg-surface)',
      fillOpacity: 0.86,
      stroke: 'var(--label)',
      sublabelColor: 'var(--label-3)',
      groupAnimate: { scale: 1, opacity: 1 },
      groupTransition: { duration: 0.3, ease: SKETCH_EASE },
    };
  }

  function getPathStrokeAndMarker(el, diffStatus) {
    if (diffStatus === 'reinforced') {
      return { stroke: diffColors.green, marker: `url(#${uid}-arrow-green)` };
    }
    if (diffStatus === 'corrected' || diffStatus === 'removed') {
      return { stroke: diffColors.orange, marker: `url(#${uid}-arrow-orange)` };
    }
    if (el.accent === true || el.tone === 'accent') {
      return { stroke: 'var(--accent)', marker: `url(#${uid}-arrow-accent)` };
    }
    if (el.tone === 'green') {
      return { stroke: diffColors.green, marker: `url(#${uid}-arrow-green)` };
    }
    if (el.tone === 'orange') {
      return { stroke: diffColors.orange, marker: `url(#${uid}-arrow-orange)` };
    }
    return { stroke: 'var(--label-2)', marker: `url(#${uid}-arrow-neutral)` };
  }

  function renderDiagramElement(el, idx) {
    if (!el || typeof el !== 'object') return null;
    const key = el.id || `${el.type || 'el'}-${idx}`;
    const delay = 0.1 + idx * 0.14;
    const diff = getElementDiff(activeBoardDiff, el.id);

    if (el.type === 'box') {
      const x = Number(el.x) || 0;
      const y = Number(el.y) || 0;
      const width = Number(el.width ?? el.w) || 180;
      const height = Number(el.height ?? el.h) || 84;
      const rx = Number.isFinite(Number(el.rx)) ? Number(el.rx) : 14;
      const cx = x + width / 2;
      const cy = y + height / 2;
      const visuals = getShapeVisuals(el, diff.status);
      const displayLabel = diff.status === 'corrected' && diff.label ? diff.label : el.label || '';
      const sublabel = el.sublabel || '';

      return (
        <g key={key}>
          <motion.g
            animate={visuals.groupAnimate}
            transition={visuals.groupTransition}
            style={{ transformOrigin: `${cx}px ${cy}px` }}
          >
            <motion.rect
              x={x}
              y={y}
              width={width}
              height={height}
              rx={rx}
              ry={rx}
              fill={visuals.fill}
              initial={{ opacity: 0 }}
              animate={{ opacity: visuals.fillOpacity }}
              transition={{ delay: delay + 0.16, duration: 0.28 }}
            />
            <motion.rect
              x={x}
              y={y}
              width={width}
              height={height}
              rx={rx}
              ry={rx}
              fill="none"
              stroke={visuals.stroke}
              strokeWidth={el.accent ? 2.3 : 2.0}
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 0.94 }}
              transition={{ delay, duration: 0.48, ease: SKETCH_EASE }}
            />
            {(displayLabel || sublabel) && (
              <foreignObject
                x={x + 8}
                y={y + 6}
                width={Math.max(24, width - 16)}
                height={Math.max(24, height - 12)}
              >
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: delay + 0.14, duration: 0.26 }}
                  style={{
                    width: '100%',
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                    padding: '0 4px',
                    gap: 3,
                    fontFamily: 'var(--font-ui)',
                  }}
                >
                  {sublabel && (
                    <span
                      style={{
                        fontSize: '10px',
                        fontWeight: 600,
                        letterSpacing: '0.055em',
                        textTransform: 'uppercase',
                        color: visuals.sublabelColor,
                        lineHeight: 1.2,
                      }}
                    >
                      {sublabel}
                    </span>
                  )}
                  {displayLabel && (
                    <AnimatePresence mode="wait">
                      <motion.span
                        key={`${key}-${displayLabel}-${diff.status === 'corrected' ? diffVersion : 'base'}`}
                        initial={{ opacity: 0, y: 8, scale: 0.92 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -8, scale: 0.92 }}
                        transition={{ duration: 0.28, ease: SKETCH_EASE }}
                        style={{
                          fontSize: width < 140 ? '12.5px' : '14px',
                          fontWeight: 600,
                          lineHeight: 1.24,
                          letterSpacing: '-0.014em',
                          color: 'var(--label)',
                          display: 'inline-block',
                          wordBreak: 'break-word',
                        }}
                      >
                        {displayLabel}
                      </motion.span>
                    </AnimatePresence>
                  )}
                </motion.div>
              </foreignObject>
            )}
          </motion.g>
          {diff.status === 'removed' && (
            <motion.path
              key={`${key}-strike-${diffVersion}`}
              d={`M ${x + 6} ${y + height * 0.66} Q ${cx} ${cy - 4}, ${x + width - 6} ${y + height * 0.34}`}
              fill="none"
              stroke={diffColors.orange}
              strokeWidth="2.8"
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 0.95 }}
              transition={{ delay: 0.12, duration: 0.38, ease: SKETCH_EASE }}
            />
          )}
        </g>
      );
    }

    if (el.type === 'circle') {
      const cx = Number(el.cx) || 0;
      const cy = Number(el.cy) || 0;
      const visuals = getShapeVisuals(el, diff.status);
      const displayLabel = diff.status === 'corrected' && diff.label ? diff.label : el.label || '';
      const sublabel = el.sublabel || '';
      const longestWord = String(displayLabel)
        .split(/\s+/)
        .reduce((max, w) => Math.max(max, w.length), 0);
      const baseR = Number(el.r) || 52;
      const r = Math.max(baseR, Math.min(68, 34 + longestWord * 2.4));
      const boxSize = Math.max(36, r * 1.76);

      return (
        <g key={key}>
          <motion.g
            animate={visuals.groupAnimate}
            transition={visuals.groupTransition}
            style={{ transformOrigin: `${cx}px ${cy}px` }}
          >
            <motion.circle
              cx={cx}
              cy={cy}
              r={r}
              fill={visuals.fill}
              initial={{ opacity: 0 }}
              animate={{ opacity: visuals.fillOpacity }}
              transition={{ delay: delay + 0.16, duration: 0.28 }}
            />
            <motion.circle
              cx={cx}
              cy={cy}
              r={r}
              fill="none"
              stroke={visuals.stroke}
              strokeWidth={el.accent ? 2.3 : 2.0}
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 0.94 }}
              transition={{ delay, duration: 0.48, ease: SKETCH_EASE }}
            />
            {(displayLabel || sublabel) && (
              <foreignObject
                x={cx - boxSize / 2}
                y={cy - boxSize / 2}
                width={boxSize}
                height={boxSize}
              >
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: delay + 0.14, duration: 0.26 }}
                  style={{
                    width: '100%',
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                    padding: '0 6px',
                    gap: 3,
                    fontFamily: 'var(--font-ui)',
                  }}
                >
                  {sublabel && (
                    <span
                      style={{
                        fontSize: '9px',
                        fontWeight: 600,
                        letterSpacing: '0.04em',
                        textTransform: 'uppercase',
                        color: visuals.sublabelColor,
                        lineHeight: 1.15,
                      }}
                    >
                      {sublabel}
                    </span>
                  )}
                  {displayLabel && (
                    <AnimatePresence mode="wait">
                      <motion.span
                        key={`${key}-${displayLabel}-${diff.status === 'corrected' ? diffVersion : 'base'}`}
                        initial={{ opacity: 0, y: 6, scale: 0.92 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -6, scale: 0.92 }}
                        transition={{ duration: 0.28, ease: SKETCH_EASE }}
                        style={{
                          fontSize: longestWord > 11 ? '11.5px' : '13px',
                          fontWeight: 600,
                          lineHeight: 1.2,
                          letterSpacing: '-0.014em',
                          color: 'var(--label)',
                          display: 'inline-block',
                          overflowWrap: 'normal',
                        }}
                      >
                        {displayLabel}
                      </motion.span>
                    </AnimatePresence>
                  )}
                </motion.div>
              </foreignObject>
            )}
          </motion.g>
          {diff.status === 'removed' && (
            <motion.path
              key={`${key}-strike-${diffVersion}`}
              d={`M ${cx - r * 0.78} ${cy + r * 0.36} Q ${cx} ${cy - 4}, ${cx + r * 0.78} ${cy - r * 0.36}`}
              fill="none"
              stroke={diffColors.orange}
              strokeWidth="2.8"
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 0.95 }}
              transition={{ delay: 0.12, duration: 0.38, ease: SKETCH_EASE }}
            />
          )}
        </g>
      );
    }

    if (el.type === 'path') {
      if (!el.d) return null;
      const { stroke, marker } = getPathStrokeAndMarker(el, diff.status);
      const pathLabel = diff.status === 'corrected' && diff.label ? diff.label : el.label || '';
      const hasExplicitLabelCoords =
        Number.isFinite(Number(el.labelX)) && Number.isFinite(Number(el.labelY));
      const labelPos = hasExplicitLabelCoords
        ? { cx: Number(el.labelX), cy: Number(el.labelY) }
        : pathLabel
          ? estimatePathMidpoint(el.d)
          : null;

      return (
        <g key={key}>
          <motion.path
            d={el.d}
            fill="none"
            stroke={stroke}
            strokeWidth={Number(el.strokeWidth) || 2.1}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={el.dashed ? '6 5' : undefined}
            markerEnd={el.arrow ? marker : undefined}
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{
              pathLength: 1,
              opacity: diff.status === 'removed' ? 0.32 : 0.9,
            }}
            transition={{ delay, duration: 0.42, ease: SKETCH_EASE }}
          />
          {pathLabel && labelPos && (
            <motion.text
              x={labelPos.cx}
              y={labelPos.cy}
              textAnchor="middle"
              dominantBaseline="central"
              initial={{ opacity: 0, y: 3 }}
              animate={{ opacity: diff.status === 'removed' ? 0.38 : 0.95, y: 0 }}
              transition={{ delay: delay + 0.18, duration: 0.24 }}
              style={{
                fontFamily: 'var(--font-ui)',
                fontSize: '11.5px',
                fontWeight: 600,
                fill:
                  diff.status === 'reinforced'
                    ? diffColors.green
                    : diff.status === 'corrected' || diff.status === 'removed'
                      ? diffColors.orange
                      : 'var(--label-2)',
                paintOrder: 'stroke',
                stroke: 'var(--bg-canvas)',
                strokeWidth: 4,
                strokeLinejoin: 'round',
              }}
            >
              {pathLabel}
            </motion.text>
          )}
        </g>
      );
    }

    if (el.type === 'text') {
      const x = Number(el.x) || 0;
      const y = Number(el.y) || 0;
      const content =
        diff.status === 'corrected' && diff.label ? diff.label : el.text || el.label || '';
      if (!content) return null;

      const fill =
        diff.status === 'reinforced'
          ? diffColors.green
          : diff.status === 'corrected' || diff.status === 'removed'
            ? diffColors.orange
            : el.accent || el.tone === 'accent'
              ? 'var(--accent-text)'
              : el.muted || el.tone === 'muted'
                ? 'var(--label-3)'
                : 'var(--label)';

      return (
        <g key={key}>
          <motion.text
            x={x}
            y={y}
            textAnchor={el.anchor || el.textAnchor || 'middle'}
            initial={{ opacity: 0, y: 4 }}
            animate={{
              opacity: diff.status === 'removed' ? 0.38 : 1,
              y: 0,
              scale: diff.status === 'reinforced' ? [1, 1.05, 1] : 1,
            }}
            transition={{ delay, duration: 0.28, ease: SKETCH_EASE }}
            style={{
              fontFamily: 'var(--font-ui)',
              fontSize: `${Number(el.fontSize) || 13}px`,
              fontWeight: Number(el.fontWeight) || 500,
              fill,
              letterSpacing: '-0.01em',
              transformOrigin: `${x}px ${y}px`,
            }}
          >
            {content}
          </motion.text>
          {diff.status === 'removed' && (
            <motion.path
              key={`${key}-strike-${diffVersion}`}
              d={`M ${x - 42} ${y - 4} L ${x + 42} ${y - 4}`}
              fill="none"
              stroke={diffColors.orange}
              strokeWidth="2.2"
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 0.95 }}
              transition={{ delay: 0.12, duration: 0.34, ease: SKETCH_EASE }}
            />
          )}
        </g>
      );
    }

    return null;
  }

  return (
    <div
      className="whiteboard-grid stage-3d"
      onWheel={handleCanvasWheel}
      onPointerDown={handleCanvasPointerDown}
      onPointerMove={handleCanvasPointerMove}
      onPointerUp={handleCanvasPointerUp}
      onPointerCancel={handleCanvasPointerUp}
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        overflow: 'hidden',
        cursor: isPanning ? 'grabbing' : 'grab',
        backgroundSize: `${Math.round(28 * zoom)}px ${Math.round(28 * zoom)}px`,
        backgroundPosition: `${bgX + pan.x}px ${bgY + pan.y}px`,
        transition: isPanning
          ? 'none'
          : 'background-position 620ms cubic-bezier(0.22, 1, 0.36, 1), background-size 160ms ease-out',
      }}
    >
      {/* Quiet Replay Button (top-right) */}
      {step && (
        <button
          type="button"
          className="btn btn-ghost btn-icon"
          onClick={handleReplay}
          title="Replay whiteboard drawing"
          aria-label="Replay whiteboard drawing"
          style={{
            position: 'absolute',
            top: 16,
            right: 20,
            zIndex: 15,
            background: 'var(--glass-popover)',
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
            border: '1px solid var(--hairline)',
            borderRadius: 999,
            width: 30,
            height: 30,
          }}
        >
          <ArrowCounterClockwise size={14} weight="light" />
        </button>
      )}

      {/* Cartoon Thought Bubble for User's Reasoning Trace (bottom-left) */}
      <AnimatePresence>
        {hasUserTrace && (
          <motion.div
            key={`thought-bubble-${step.id}`}
            layout
            tabIndex={0}
            role="note"
            aria-label={`Your reasoning trace: ${userTrace}`}
            onMouseEnter={() => setBubbleExpanded(true)}
            onMouseLeave={() => setBubbleExpanded(false)}
            onFocus={() => setBubbleExpanded(true)}
            onBlur={() => setBubbleExpanded(false)}
            initial={{ opacity: 0, scale: 0.86, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.88, y: 6 }}
            transition={SPRING_UI}
            style={{
              position: 'absolute',
              bottom: 24,
              left: 24,
              zIndex: 15,
              maxWidth: bubbleExpanded ? 340 : 210,
              minWidth: 136,
              cursor: 'default',
              outline: 'none',
              overflow: 'visible',
            }}
          >
            <motion.div
              layout
              transition={SPRING_UI}
              style={{
                position: 'relative',
                padding: '10px 14px',
                borderRadius: 22,
                background: 'var(--glass-popover)',
                backdropFilter: 'blur(16px)',
                WebkitBackdropFilter: 'blur(16px)',
                border: '1.5px solid var(--hairline-strong)',
                boxShadow: 'var(--shadow-popover)',
              }}
            >
              <div
                style={{
                  fontSize: '10px',
                  fontWeight: 600,
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                  color: 'var(--label-3)',
                  marginBottom: 4,
                }}
              >
                Your trace
              </div>
              <div
                style={
                  bubbleExpanded
                    ? {
                        fontSize: '12.5px',
                        lineHeight: 1.48,
                        color: 'var(--label)',
                        whiteSpace: 'pre-wrap',
                        wordBreak: 'break-word',
                      }
                    : {
                        fontSize: '12.5px',
                        lineHeight: 1.44,
                        color: 'var(--label)',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }
                }
              >
                {userTrace}
              </div>
            </motion.div>

            {/* 3 progressively smaller trailing thought-bubble circles curving up-right */}
            <span
              aria-hidden="true"
              style={{
                position: 'absolute',
                top: -10,
                right: 26,
                width: 12,
                height: 12,
                borderRadius: '50%',
                background: 'var(--glass-popover)',
                border: '1.5px solid var(--hairline-strong)',
                pointerEvents: 'none',
              }}
            />
            <span
              aria-hidden="true"
              style={{
                position: 'absolute',
                top: -20,
                right: 14,
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: 'var(--glass-popover)',
                border: '1.5px solid var(--hairline-strong)',
                pointerEvents: 'none',
              }}
            />
            <span
              aria-hidden="true"
              style={{
                position: 'absolute',
                top: -27,
                right: 5,
                width: 5,
                height: 5,
                borderRadius: '50%',
                background: 'var(--glass-popover)',
                border: '1.5px solid var(--hairline-strong)',
                pointerEvents: 'none',
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* 3D Panning Camera Stage */}
      <div ref={stageRef}
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'flex-start',
          overflowY: 'auto',
          justifyContent: 'center',
          padding: '74px 32px 220px',
          perspective: 1200,
          transformStyle: 'preserve-3d',
        }}
      >
        <AnimatePresence mode="wait" custom={navDirection}>
          {step ? (
            <motion.div
              key={step.id}
              custom={navDirection}
              variants={STAGE_VARIANTS}
              initial="enter"
              animate="center"
              exit="exit"
              transition={CAMERA_TRANSITION}
              style={{
                width: '100%',
                maxWidth: 860,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 18,
                transformStyle: 'preserve-3d',
              }}
            >
              {/* Re-keyed inner sequence so live Ask updates & Replay redraw in real time */}
              <div
                key={drawKey}
                style={{
                  width: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 16,
                  transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
                  transformOrigin: 'center top',
                  transition: isPanning ? 'none' : 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                {/* 1. Title + animated hand-drawn underline */}
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 6,
                    textAlign: 'center',
                    maxWidth: 720,
                  }}
                >
                  {(step.kind === 'wall_question' || step.kind === 'inter_topic_wall' || step.kind === 'composite_block' || step.moduleTitle || isMastered) && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.28, ease: SKETCH_EASE }}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 8,
                        flexWrap: 'wrap',
                        justifyContent: 'center',
                      }}
                    >
                      {step.moduleTitle && (
                        <span className="t-caption" style={{ color: 'var(--label-3)' }}>
                          {step.moduleTitle}
                        </span>
                      )}
                      {step.kind === 'wall_question' && <span className="t-caption">{isMastered ? 'Problem solved' : 'Reason through this problem'}</span>}
                      {step.kind === 'inter_topic_wall' && (
                        <span className="t-caption" style={{ color: 'var(--feedback-cyan, #0e7490)', fontWeight: 520 }}>
                          {isMastered ? 'Inter-topic transfer mastered' : 'Inter-topic reasoning wall'}
                        </span>
                      )}
                      {step.kind === 'composite_block' && (
                        <span className="t-caption" style={{ color: 'var(--accent-text)', fontWeight: 520 }}>
                          Composite synthesis
                        </span>
                      )}
                      {isMastered && (
                        <span
                          className="t-caption"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            color: 'var(--status-green)',
                            fontWeight: 500,
                          }}
                        >
                          <CheckCircle size={12} weight="light" />
                          Mastered
                        </span>
                      )}
                    </motion.div>
                  )}

                  <motion.h1
                    className="t-display"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.36, ease: SKETCH_EASE }}
                    style={{
                      fontSize: 'clamp(1.35rem, 2.2vw, 1.72rem)',
                      color: 'var(--label)',
                      margin: 0,
                    }}
                  >
                    {step.title}
                  </motion.h1>

                  {/* Organic hand-drawn whiteboard marker underline */}
                  <svg
                    viewBox="0 0 280 14"
                    width="220"
                    height="12"
                    aria-hidden="true"
                    style={{ overflow: 'visible', marginTop: -2 }}
                  >
                    <motion.path
                      d="M 8 8.5 Q 84 3.5, 144 7.5 T 272 6.5"
                      fill="none"
                      stroke={isMastered ? 'var(--status-green)' : 'var(--accent)'}
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      initial={{ pathLength: 0, opacity: 0 }}
                      animate={{ pathLength: 1, opacity: 0.85 }}
                      transition={{ duration: 0.48, delay: 0.08, ease: 'easeOut' }}
                    />
                  </svg>
                </div>

                {/* 2. Real-time stroke-animated custom SVG diagram + live boardDiffs */}
                <div
                  style={{
                    width: '100%',
                    maxWidth: 920,
                    paddingTop: hasPointer ? 56 : 8,
                    transition: 'padding-top 280ms cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                >
                  <DiagramFrame revision={drawKey}>
                  <svg
                    viewBox={viewBoxStr}
                    width="100%"
                    role="img"
                    aria-label={rawDiagram?.caption || step.title || 'Whiteboard diagram'}
                    style={{ display: 'block', overflow: 'visible', maxHeight: 360 }}
                  >
                    <defs>
                      {[
                        { id: 'neutral', color: 'var(--label-2)' },
                        { id: 'accent', color: 'var(--accent)' },
                        { id: 'green', color: diffColors.green },
                        { id: 'orange', color: diffColors.orange },
                      ].map((m) => (
                        <marker
                          key={m.id}
                          id={`${uid}-arrow-${m.id}`}
                          viewBox="0 0 10 10"
                          refX="8.2"
                          refY="5"
                          markerWidth="6.5"
                          markerHeight="6.5"
                          orient="auto-start-reverse"
                          markerUnits="strokeWidth"
                        >
                          <path
                            d="M 1.5 1.8 L 8.5 5 L 1.5 8.2"
                            fill="none"
                            stroke={m.color}
                            strokeWidth="1.7"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </marker>
                      ))}
                    </defs>

                    {/* Custom agent-generated SVG markup */}
                    {safeSvgMarkup && (
                      <motion.g
                        key={`${drawKey}-svg`}
                        initial={{ opacity: 0, scale: 0.96 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.52, ease: SKETCH_EASE }}
                        style={{ color: 'var(--label)', transformOrigin: 'center' }}
                        dangerouslySetInnerHTML={{ __html: safeSvgMarkup }}
                      />
                    )}

                    {/* Agent-generated custom diagram elements */}
                    {elements.map((el, idx) => renderDiagramElement(el, idx))}

                    {/* Animated Pointer Arrow + Callout Pill targeting an element */}
                    <AnimatePresence>
                      {hasPointer && pointerGeo && (
                        <motion.g
                          key={`pointer-${pointerTargetKey}-${pointerNote}-${diffVersion}`}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.2 }}
                        >
                          <foreignObject
                            x={pointerNoteX}
                            y={pointerNoteY}
                            width={pointerPillWidth}
                            height="42"
                            style={{ overflow: 'visible' }}
                          >
                            <motion.div
                              initial={{ opacity: 0, y: -6, scale: 0.94 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              exit={{ opacity: 0, y: -4, scale: 0.94 }}
                              transition={SPRING_UI}
                              style={{
                                width: '100%',
                                height: '100%',
                                display: 'flex',
                                alignItems: 'flex-end',
                                justifyContent: 'center',
                                textAlign: 'center',
                                fontFamily: 'var(--font-ui)',
                              }}
                            >
                              <span
                                style={{
                                  display: 'inline-block',
                                  padding: '4px 11px',
                                  borderRadius: 999,
                                  fontSize: '11.5px',
                                  fontWeight: 600,
                                  lineHeight: 1.3,
                                  color: pointerColor,
                                  background: pointerTint,
                                  border: `1.5px solid ${pointerColor}`,
                                  maxWidth: pointerPillWidth - 6,
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                }}
                              >
                                {pointerNote}
                              </span>
                            </motion.div>
                          </foreignObject>
                          {/* Curved pointer arrow aimed at target element */}
                          <motion.path
                            d={`M ${pointerAnchorX} ${pointerNoteY + 44} Q ${pointerCtrlX} ${pointerCtrlY}, ${pointerTipX} ${pointerTipY}`}
                            fill="none"
                            stroke={pointerColor}
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            markerEnd={`url(#${uid}-arrow-${pointerTone === 'green' ? 'green' : 'orange'})`}
                            initial={{ pathLength: 0, opacity: 0 }}
                            animate={{ pathLength: 1, opacity: 0.95 }}
                            transition={{ delay: 0.08, duration: 0.42, ease: SKETCH_EASE }}
                          />
                        </motion.g>
                      )}
                    </AnimatePresence>
                  </svg>
                  </DiagramFrame>
                </div>

                {/* 3. Word-for-word animated teacher narration directly below the diagram */}
                {words.length > 0 && (
                  <p
                    key={narrationKey}
                    style={{
                      maxWidth: 680,
                      margin: '4px auto 0',
                      textAlign: 'center',
                      fontSize: '1.05rem',
                      lineHeight: 1.68,
                      letterSpacing: '-0.008em',
                      color: 'var(--label)',
                      fontWeight: 400,
                    }}
                  >
                    <RichText text={spokenText} animateWords baseDelay={0.2} wordStep={0.04} />
                  </p>
                )}

                {/* 4. Subtle Ask-canvas callout beneath the explainer (never between diagram & explainer) */}
                {liveCallout && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.45, duration: 0.32, ease: SKETCH_EASE }}
                    style={{
                      display: 'flex',
                      justifyContent: 'center',
                      textAlign: 'center',
                      maxWidth: 640,
                    }}
                  >
                    <span
                      style={{
                        display: 'inline-block',
                        fontSize: '12.5px',
                        fontWeight: 500,
                        lineHeight: 1.4,
                        color: 'var(--label-2)',
                        padding: '4px 12px',
                        borderRadius: 999,
                        border: '1px dashed var(--hairline-strong)',
                        background: 'var(--bg-surface)',
                      }}
                    >
                      <RichText text={liveCallout} />
                    </span>
                  </motion.div>
                )}
                {checkpoint?.history?.length > 0 && <section aria-label="Reasoning on the board" style={{ width: '100%', maxWidth: 720, textAlign: 'left', paddingTop: 32 }}>
                  {checkpoint.history.map((turn, index) => <article key={index} style={{ padding: '24px 0', borderTop: '1px solid var(--hairline)' }}>
                    <p className="t-caption">Reasoning step {index + 1}</p>
                    <RichText text={turn.userTrace} />
                    {turn.diagram && <DiagramFrame revision={turn.diagram}><svg viewBox={turn.diagram.viewBox || '0 0 840 280'} role="img"
                      aria-label={`Drawing for reasoning step ${index + 1}`}
                      style={{ width: '100%', display: 'block', marginTop: 16, overflow: 'visible', color: 'var(--label)' }}>
                      {turn.diagram.svgMarkup && <g dangerouslySetInnerHTML={{ __html: sanitizeSvgMarkup(turn.diagram.svgMarkup) }} />}
                      {(turn.diagram.elements || []).map((el, i) => renderDiagramElement(el, i))}
                    </svg></DiagramFrame>}
                    {!turn.diagram && <p className="t-caption">This earlier step was saved before drawing history was available.</p>}
                    <div style={{ marginTop: 14 }}><RichText text={turn.feedback} /></div>
                    {turn.followUpNudge && <p><RichText text={turn.followUpNudge} /></p>}
                  </article>)}
                </section>}
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="empty-board"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              style={{ textAlign: 'center' }}
            >
              <p className="t-caption">No learning chunks available for this topic yet.</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      {/* Quiet Floating Canvas Zoom Controls (bottom-right) */}
      <div
        style={{
          position: 'absolute',
          right: 20,
          bottom: 20,
          zIndex: 18,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 2,
          padding: 3,
          borderRadius: 999,
          background: 'var(--glass-popover)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          border: '1px solid var(--hairline)',
          boxShadow: '0 2px 10px rgba(0, 0, 0, 0.05)',
        }}
      >
        <button
          type="button"
          className="btn btn-ghost btn-icon"
          onClick={() => setZoom((z) => clampZoom(z - 0.15))}
          title="Zoom out"
          aria-label="Zoom out"
          style={{ width: 26, height: 26, minWidth: 26, minHeight: 26, padding: 0, borderRadius: 999 }}
        >
          <Minus size={13} weight="light" />
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={handleResetCamera}
          title="Reset zoom & pan"
          style={{
            minHeight: 26,
            padding: '0 8px',
            borderRadius: 999,
            fontSize: '0.73rem',
            fontVariantNumeric: 'tabular-nums',
            color: 'var(--label-2)',
          }}
        >
          {Math.round(zoom * 100)}%
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-icon"
          onClick={() => setZoom((z) => clampZoom(z + 0.15))}
          title="Zoom in"
          aria-label="Zoom in"
          style={{ width: 26, height: 26, minWidth: 26, minHeight: 26, padding: 0, borderRadius: 999 }}
        >
          <Plus size={13} weight="light" />
        </button>
      </div>
    </div>
  );
}
