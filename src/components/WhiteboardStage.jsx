import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowCounterClockwise, CheckCircle } from '@phosphor-icons/react';
import { SPRING_UI } from '../lib/springs';

const CAMERA_TRANSITION = {
  type: 'spring',
  bounce: 0,
  duration: 0.62,
};

const SKETCH_EASE = [0.22, 1, 0.36, 1];

function toTimestamp(val) {
  if (typeof val === 'number') return val;
  if (!val) return 0;
  const parsed = Date.parse(val);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function getNodeDiff(boardDiff, key) {
  if (!boardDiff) return { status: 'unchanged', label: '' };
  const raw = boardDiff.nodes?.[key] || boardDiff[key] || null;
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
  if (explicitTone === 'correction' || explicitTone === 'orange' || explicitTone === 'corrected' || explicitTone === 'removed') {
    return 'orange';
  }
  if (fallbackStatus === 'reinforced') return 'green';
  if (fallbackStatus === 'corrected' || fallbackStatus === 'removed') return 'orange';
  return verdict === 'strong' ? 'green' : 'orange';
}

const POINTER_GEOMETRY = {
  start: { cx: 126, tipY: 38, noteX: 11 },
  mechanism: { cx: 422, tipY: 30, noteX: 307 },
  outcome: { cx: 714, tipY: 38, noteX: 599 },
};

export default function WhiteboardStage({
  step,
  stepIndex = 0,
  totalSteps = 1,
  liveUpdate = null,
  checkpoint = null,
  isMastered = false,
  onReplay,
}) {
  const [replayKey, setReplayKey] = useState(0);
  const [bubbleExpanded, setBubbleExpanded] = useState(false);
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
    orange: isDark ? '#fb923c' : '#ea580c',
    orangeTint: 'rgba(234, 88, 12, 0.12)',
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

  const baseConceptA =
    liveUpdate?.conceptA || step?.visualConceptA || step?.conceptA || 'Core Driver';
  const baseBridgeLabel =
    liveUpdate?.bridgeLabel || step?.bridgeLabel || 'Mechanism';
  const baseConceptB =
    liveUpdate?.conceptB || step?.visualConceptB || step?.conceptB || 'Key Outcome';

  const startDiff = getNodeDiff(activeBoardDiff, 'start');
  const mechanismDiff = getNodeDiff(activeBoardDiff, 'mechanism');
  const outcomeDiff = getNodeDiff(activeBoardDiff, 'outcome');

  const conceptA =
    startDiff.status === 'corrected' && startDiff.label ? startDiff.label : baseConceptA;
  const bridgeLabel =
    mechanismDiff.status === 'corrected' && mechanismDiff.label
      ? mechanismDiff.label
      : baseBridgeLabel;
  const conceptB =
    outcomeDiff.status === 'corrected' && outcomeDiff.label ? outcomeDiff.label : baseConceptB;

  const pointerTargetKey = activeBoardDiff?.pointer?.target || activeBoardDiff?.pointer?.node || '';
  const pointerNote = (
    activeBoardDiff?.pointer?.note ||
    activeBoardDiff?.pointer?.text ||
    activeBoardDiff?.pointer?.label ||
    ''
  ).trim();
  const pointerGeo = POINTER_GEOMETRY[pointerTargetKey] || null;
  const hasPointer = Boolean(pointerGeo && pointerNote);
  const pointerNodeStatus =
    pointerTargetKey === 'start'
      ? startDiff.status
      : pointerTargetKey === 'mechanism'
        ? mechanismDiff.status
        : pointerTargetKey === 'outcome'
          ? outcomeDiff.status
          : 'unchanged';
  const pointerTone = resolveDiffTone(
    activeBoardDiff?.pointer?.tone || activeBoardDiff?.pointer?.kind || activeBoardDiff?.pointer?.type,
    pointerNodeStatus,
    checkpoint?.verdict
  );
  const pointerColor = pointerTone === 'green' ? diffColors.green : diffColors.orange;
  const pointerTint = pointerTone === 'green' ? diffColors.greenTint : diffColors.orangeTint;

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
  const spokenText = (
    hasNewerLiveUpdate
      ? liveUpdate?.spokenNote
      : checkpoint?.feedback || liveUpdate?.spokenNote || step?.explanation || ''
  ).trim();
  const words = spokenText ? spokenText.split(/\s+/) : [];

  const drawKey = step
    ? `${step.id}-${liveUpdate?.version || 0}-${replayKey}`
    : `empty-${replayKey}`;

  const narrationKey = step
    ? `${step.id}-${hasNewerLiveUpdate ? `live-${liveUpdate?.version || 0}` : `cp-${diffVersion}`}-${replayKey}`
    : `empty-narration-${replayKey}`;

  function getNodeVisuals(status, defaults) {
    if (status === 'reinforced') {
      return {
        fill: diffColors.greenTint,
        fillOpacity: 1,
        stroke: diffColors.green,
        eyebrowColor: diffColors.green,
        groupAnimate: { scale: [1, 1.04, 1], opacity: 1 },
        groupTransition: { duration: 0.48, ease: SKETCH_EASE },
      };
    }
    if (status === 'corrected') {
      return {
        fill: diffColors.orangeTint,
        fillOpacity: 1,
        stroke: diffColors.orange,
        eyebrowColor: diffColors.orange,
        groupAnimate: { scale: 1, opacity: 1 },
        groupTransition: { duration: 0.32, ease: SKETCH_EASE },
      };
    }
    if (status === 'removed') {
      return {
        fill: diffColors.orangeTint,
        fillOpacity: 0.7,
        stroke: diffColors.orange,
        eyebrowColor: diffColors.orange,
        groupAnimate: { scale: 0.94, opacity: 0.38 },
        groupTransition: { duration: 0.36, ease: SKETCH_EASE },
      };
    }
    return {
      ...defaults,
      groupAnimate: { scale: 1, opacity: 1 },
      groupTransition: { duration: 0.3, ease: SKETCH_EASE },
    };
  }

  const startVisuals = getNodeVisuals(startDiff.status, {
    fill: 'var(--bg-surface)',
    fillOpacity: 0.84,
    stroke: 'var(--label)',
    eyebrowColor: 'var(--label-3)',
  });

  const mechanismVisuals = getNodeVisuals(mechanismDiff.status, {
    fill: 'var(--accent-tint)',
    fillOpacity: 1,
    stroke: 'var(--accent)',
    eyebrowColor: 'var(--accent-text)',
  });

  const outcomeVisuals = getNodeVisuals(outcomeDiff.status, {
    fill: isMastered ? 'var(--status-green-bg)' : 'var(--bg-surface)',
    fillOpacity: isMastered ? 1 : 0.84,
    stroke: isMastered ? 'var(--status-green)' : 'var(--label)',
    eyebrowColor: isMastered ? 'var(--status-green)' : 'var(--label-3)',
  });

  return (
    <div
      className="whiteboard-grid stage-3d"
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        overflow: 'hidden',
        backgroundPosition: `${bgX}px ${bgY}px`,
        transition: 'background-position 620ms cubic-bezier(0.22, 1, 0.36, 1)',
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

      {/* Cartoon Thought Bubble for User's Reasoning Trace (upper-right) */}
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
            initial={{ opacity: 0, scale: 0.86, y: -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.88, y: -6 }}
            transition={SPRING_UI}
            style={{
              position: 'absolute',
              top: 64,
              right: 28,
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

            {/* 3 progressively smaller trailing thought-bubble circles curving down-left */}
            <span
              aria-hidden="true"
              style={{
                position: 'absolute',
                bottom: -10,
                left: 26,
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
                bottom: -20,
                left: 14,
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
                bottom: -27,
                left: 5,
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
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '54px 32px 104px',
          perspective: 1200,
          transformStyle: 'preserve-3d',
        }}
      >
        <AnimatePresence mode="wait">
          {step ? (
            <motion.div
              key={step.id}
              initial={{ opacity: 0, x: 260, y: 40, rotateY: 16, scale: 0.88 }}
              animate={{ opacity: 1, x: 0, y: 0, rotateY: 0, scale: 1 }}
              exit={{ opacity: 0, x: -260, y: -40, rotateY: -16, scale: 0.88 }}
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
                  {(isMastered || hasNewerLiveUpdate) && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.28, ease: SKETCH_EASE }}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 8,
                      }}
                    >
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
                      {hasNewerLiveUpdate && (
                        <span
                          className="t-caption"
                          style={{
                            color: 'var(--accent-text)',
                            fontWeight: 500,
                          }}
                        >
                          {isMastered ? '· Live answer' : 'Live answer'}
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

                {/* 2. Real-time SVG whiteboard diagram: 3 organic sketch nodes + curved arrows + live diffs */}
                <div
                  style={{
                    width: '100%',
                    maxWidth: 840,
                    paddingTop: hasPointer ? 60 : 0,
                    transition: 'padding-top 280ms cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                >
                  <svg
                    viewBox="0 0 840 166"
                    width="100%"
                    role="img"
                    aria-label={`${conceptA} through ${bridgeLabel} to ${conceptB}`}
                    style={{ display: 'block', overflow: 'visible' }}
                  >
                    {/* Animated Hand-Drawn Pointer Arrow + Callout Note above targeted node */}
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
                            x={pointerGeo.noteX}
                            y={-60}
                            width="230"
                            height="44"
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
                                  maxWidth: 224,
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                }}
                              >
                                {pointerNote}
                              </span>
                            </motion.div>
                          </foreignObject>
                          {/* Hand-drawn curved pointer shaft */}
                          <motion.path
                            d={`M ${pointerGeo.cx + 12} -12 Q ${pointerGeo.cx - 8} 10, ${pointerGeo.cx} ${pointerGeo.tipY}`}
                            fill="none"
                            stroke={pointerColor}
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            initial={{ pathLength: 0, opacity: 0 }}
                            animate={{ pathLength: 1, opacity: 0.95 }}
                            transition={{ delay: 0.08, duration: 0.4, ease: SKETCH_EASE }}
                          />
                          {/* Hand-drawn arrowhead */}
                          <motion.path
                            d={`M ${pointerGeo.cx - 6.5} ${pointerGeo.tipY - 7} L ${pointerGeo.cx} ${pointerGeo.tipY + 1} L ${pointerGeo.cx + 6.5} ${pointerGeo.tipY - 6.5}`}
                            fill="none"
                            stroke={pointerColor}
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            initial={{ pathLength: 0, opacity: 0 }}
                            animate={{ pathLength: 1, opacity: 0.95 }}
                            transition={{ delay: 0.36, duration: 0.18, ease: 'easeOut' }}
                          />
                        </motion.g>
                      )}
                    </AnimatePresence>

                    {/* Node 1: Concept A / Start (left) */}
                    <g>
                      <motion.g
                        animate={startVisuals.groupAnimate}
                        transition={startVisuals.groupTransition}
                        style={{ transformOrigin: '126px 96px' }}
                      >
                        <motion.path
                          d="M 28 48 C 72 44, 178 45, 220 49 C 231 50, 234 57, 233 74 C 232 96, 234 116, 231 132 C 229 142, 222 145, 206 146 C 154 148, 86 147, 36 145 C 23 144, 19 138, 20 122 C 21 98, 18 74, 21 58 C 22 51, 24 48, 28 48 Z"
                          fill={startVisuals.fill}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: startVisuals.fillOpacity }}
                          transition={{ delay: 0.34, duration: 0.28 }}
                        />
                        <motion.path
                          d="M 28 48 C 72 44, 178 45, 220 49 C 231 50, 234 57, 233 74 C 232 96, 234 116, 231 132 C 229 142, 222 145, 206 146 C 154 148, 86 147, 36 145 C 23 144, 19 138, 20 122 C 21 98, 18 74, 21 58 C 22 51, 24 48, 28 48 Z"
                          fill="none"
                          stroke={startVisuals.stroke}
                          strokeWidth="2.1"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          initial={{ pathLength: 0, opacity: 0 }}
                          animate={{ pathLength: 1, opacity: 0.92 }}
                          transition={{ delay: 0.15, duration: 0.52, ease: SKETCH_EASE }}
                        />
                        <foreignObject x="30" y="54" width="192" height="84">
                          <motion.div
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.3, duration: 0.26 }}
                            style={{
                              width: '100%',
                              height: '100%',
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              justifyContent: 'center',
                              textAlign: 'center',
                              padding: '0 8px',
                              fontFamily: 'var(--font-ui)',
                            }}
                          >
                            <span
                              style={{
                                fontSize: '10px',
                                fontWeight: 600,
                                letterSpacing: '0.06em',
                                textTransform: 'uppercase',
                                color: startVisuals.eyebrowColor,
                                marginBottom: 4,
                              }}
                            >
                              Start
                            </span>
                            <AnimatePresence mode="wait">
                              <motion.span
                                key={`start-${conceptA}-${startDiff.status === 'corrected' ? diffVersion : 'base'}`}
                                initial={{ opacity: 0, y: 8, scale: 0.92 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: -8, scale: 0.92 }}
                                transition={{ duration: 0.28, ease: SKETCH_EASE }}
                                style={{
                                  fontSize: '14.5px',
                                  fontWeight: 600,
                                  lineHeight: 1.25,
                                  letterSpacing: '-0.014em',
                                  color: 'var(--label)',
                                  display: 'inline-block',
                                }}
                              >
                                {conceptA}
                              </motion.span>
                            </AnimatePresence>
                          </motion.div>
                        </foreignObject>
                      </motion.g>
                      {startDiff.status === 'removed' && (
                        <motion.path
                          key={`start-strike-${diffVersion}`}
                          d="M 26 112 Q 124 88, 228 84"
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

                    {/* Curved Marker Arrow 1: Node A -> Bridge */}
                    <g>
                      <motion.path
                        d="M 240 94 Q 274 74, 308 88"
                        fill="none"
                        stroke="var(--label-2)"
                        strokeWidth="2"
                        strokeLinecap="round"
                        initial={{ pathLength: 0, opacity: 0 }}
                        animate={{ pathLength: 1, opacity: 0.85 }}
                        transition={{ delay: 0.45, duration: 0.32, ease: 'easeOut' }}
                      />
                      <motion.path
                        d="M 299 80 L 310 88.5 L 298 94.5"
                        fill="none"
                        stroke="var(--label-2)"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        initial={{ pathLength: 0, opacity: 0 }}
                        animate={{ pathLength: 1, opacity: 0.85 }}
                        transition={{ delay: 0.68, duration: 0.16, ease: 'easeOut' }}
                      />
                    </g>

                    {/* Node 2: Bridge / Mechanism (center, accented) */}
                    <g>
                      <motion.g
                        animate={mechanismVisuals.groupAnimate}
                        transition={mechanismVisuals.groupTransition}
                        style={{ transformOrigin: '422px 93px' }}
                      >
                        <motion.path
                          d="M 326 42 C 378 36, 466 37, 514 43 C 526 45, 530 56, 529 76 C 528 96, 529 116, 525 130 C 521 141, 512 145, 492 146 C 440 149, 386 148, 342 145 C 324 144, 317 137, 316 120 C 315 98, 314 72, 317 56 C 319 46, 321 43, 326 42 Z"
                          fill={mechanismVisuals.fill}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: mechanismVisuals.fillOpacity }}
                          transition={{ delay: 0.72, duration: 0.28 }}
                        />
                        <motion.path
                          d="M 326 42 C 378 36, 466 37, 514 43 C 526 45, 530 56, 529 76 C 528 96, 529 116, 525 130 C 521 141, 512 145, 492 146 C 440 149, 386 148, 342 145 C 324 144, 317 137, 316 120 C 315 98, 314 72, 317 56 C 319 46, 321 43, 326 42 Z"
                          fill="none"
                          stroke={mechanismVisuals.stroke}
                          strokeWidth="2.3"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          initial={{ pathLength: 0, opacity: 0 }}
                          animate={{ pathLength: 1, opacity: 0.95 }}
                          transition={{ delay: 0.55, duration: 0.52, ease: SKETCH_EASE }}
                        />
                        <foreignObject x="326" y="49" width="192" height="88">
                          <motion.div
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.7, duration: 0.26 }}
                            style={{
                              width: '100%',
                              height: '100%',
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              justifyContent: 'center',
                              textAlign: 'center',
                              padding: '0 8px',
                              fontFamily: 'var(--font-ui)',
                            }}
                          >
                            <span
                              style={{
                                fontSize: '10px',
                                fontWeight: 600,
                                letterSpacing: '0.06em',
                                textTransform: 'uppercase',
                                color: mechanismVisuals.eyebrowColor,
                                marginBottom: 4,
                              }}
                            >
                              Mechanism
                            </span>
                            <AnimatePresence mode="wait">
                              <motion.span
                                key={`mechanism-${bridgeLabel}-${mechanismDiff.status === 'corrected' ? diffVersion : 'base'}`}
                                initial={{ opacity: 0, y: 8, scale: 0.92 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: -8, scale: 0.92 }}
                                transition={{ duration: 0.28, ease: SKETCH_EASE }}
                                style={{
                                  fontSize: '15px',
                                  fontWeight: 600,
                                  lineHeight: 1.25,
                                  letterSpacing: '-0.015em',
                                  color: 'var(--label)',
                                  display: 'inline-block',
                                }}
                              >
                                {bridgeLabel}
                              </motion.span>
                            </AnimatePresence>
                          </motion.div>
                        </foreignObject>
                      </motion.g>
                      {mechanismDiff.status === 'removed' && (
                        <motion.path
                          key={`mechanism-strike-${diffVersion}`}
                          d="M 322 110 Q 422 86, 524 82"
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

                    {/* Curved Marker Arrow 2: Bridge -> Node B */}
                    <g>
                      <motion.path
                        d="M 536 90 Q 568 72, 600 92"
                        fill="none"
                        stroke="var(--label-2)"
                        strokeWidth="2"
                        strokeLinecap="round"
                        initial={{ pathLength: 0, opacity: 0 }}
                        animate={{ pathLength: 1, opacity: 0.85 }}
                        transition={{ delay: 0.85, duration: 0.32, ease: 'easeOut' }}
                      />
                      <motion.path
                        d="M 591 83 L 602 92.5 L 589 97.5"
                        fill="none"
                        stroke="var(--label-2)"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        initial={{ pathLength: 0, opacity: 0 }}
                        animate={{ pathLength: 1, opacity: 0.85 }}
                        transition={{ delay: 1.08, duration: 0.16, ease: 'easeOut' }}
                      />
                    </g>

                    {/* Node 3: Concept B / Outcome (right) */}
                    <g>
                      <motion.g
                        animate={outcomeVisuals.groupAnimate}
                        transition={outcomeVisuals.groupTransition}
                        style={{ transformOrigin: '714px 96px' }}
                      >
                        <motion.path
                          d="M 616 49 C 668 45, 762 46, 808 50 C 819 51, 822 58, 821 76 C 820 98, 822 118, 819 133 C 817 143, 810 146, 792 147 C 742 149, 672 148, 624 145 C 611 144, 607 137, 608 121 C 609 98, 606 74, 609 58 C 610 52, 612 49, 616 49 Z"
                          fill={outcomeVisuals.fill}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: outcomeVisuals.fillOpacity }}
                          transition={{ delay: 1.12, duration: 0.28 }}
                        />
                        <motion.path
                          d="M 616 49 C 668 45, 762 46, 808 50 C 819 51, 822 58, 821 76 C 820 98, 822 118, 819 133 C 817 143, 810 146, 792 147 C 742 149, 672 148, 624 145 C 611 144, 607 137, 608 121 C 609 98, 606 74, 609 58 C 610 52, 612 49, 616 49 Z"
                          fill="none"
                          stroke={outcomeVisuals.stroke}
                          strokeWidth="2.1"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          initial={{ pathLength: 0, opacity: 0 }}
                          animate={{ pathLength: 1, opacity: 0.92 }}
                          transition={{ delay: 0.95, duration: 0.52, ease: SKETCH_EASE }}
                        />
                        <foreignObject x="618" y="54" width="192" height="84">
                          <motion.div
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 1.1, duration: 0.26 }}
                            style={{
                              width: '100%',
                              height: '100%',
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              justifyContent: 'center',
                              textAlign: 'center',
                              padding: '0 8px',
                              fontFamily: 'var(--font-ui)',
                            }}
                          >
                            <span
                              style={{
                                fontSize: '10px',
                                fontWeight: 600,
                                letterSpacing: '0.06em',
                                textTransform: 'uppercase',
                                color: outcomeVisuals.eyebrowColor,
                                marginBottom: 4,
                              }}
                            >
                              Outcome
                            </span>
                            <AnimatePresence mode="wait">
                              <motion.span
                                key={`outcome-${conceptB}-${outcomeDiff.status === 'corrected' ? diffVersion : 'base'}`}
                                initial={{ opacity: 0, y: 8, scale: 0.92 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: -8, scale: 0.92 }}
                                transition={{ duration: 0.28, ease: SKETCH_EASE }}
                                style={{
                                  fontSize: '14.5px',
                                  fontWeight: 600,
                                  lineHeight: 1.25,
                                  letterSpacing: '-0.014em',
                                  color: 'var(--label)',
                                  display: 'inline-block',
                                }}
                              >
                                {conceptB}
                              </motion.span>
                            </AnimatePresence>
                          </motion.div>
                        </foreignObject>
                      </motion.g>
                      {outcomeDiff.status === 'removed' && (
                        <motion.path
                          key={`outcome-strike-${diffVersion}`}
                          d="M 614 112 Q 714 88, 816 84"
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

                  </svg>
                </div>

                {/* 2b. Animated Addition Chip directly beneath the diagram */}
                <AnimatePresence>
                  {additionLabel && (
                    <motion.div
                      key={`addition-${additionLabel}-${diffVersion}`}
                      initial={{ opacity: 0, y: 12, scale: 0.9 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.92 }}
                      transition={SPRING_UI}
                      style={{
                        display: 'flex',
                        justifyContent: 'center',
                        maxWidth: 660,
                        marginTop: -4,
                      }}
                    >
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 7,
                          fontSize: '12.5px',
                          fontWeight: 600,
                          lineHeight: 1.35,
                          color: additionColor,
                          padding: '5px 14px',
                          borderRadius: 999,
                          border: `1.5px dashed ${additionColor}`,
                          background: additionTint,
                        }}
                      >
                        <span
                          aria-hidden="true"
                          style={{
                            fontSize: '14px',
                            fontWeight: 700,
                            lineHeight: 1,
                          }}
                        >
                          +
                        </span>
                        <span>{additionLabel}</span>
                      </span>
                    </motion.div>
                  )}
                </AnimatePresence>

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
                    {words.map((word, i) => (
                      <motion.span
                        key={`${i}-${word}`}
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          delay: 0.2 + i * 0.045,
                          duration: 0.22,
                          ease: 'easeOut',
                        }}
                        style={{ display: 'inline-block', marginRight: '0.28em' }}
                      >
                        {word}
                      </motion.span>
                    ))}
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
                      {liveCallout}
                    </span>
                  </motion.div>
                )}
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
    </div>
  );
}
