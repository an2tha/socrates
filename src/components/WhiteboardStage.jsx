import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowCounterClockwise, CheckCircle } from '@phosphor-icons/react';

const CAMERA_TRANSITION = {
  type: 'spring',
  bounce: 0,
  duration: 0.62,
};

const SKETCH_EASE = [0.22, 1, 0.36, 1];

export default function WhiteboardStage({
  step,
  stepIndex = 0,
  totalSteps = 1,
  liveUpdate = null,
  isMastered = false,
  onReplay,
}) {
  const [replayKey, setReplayKey] = useState(0);

  const bgX = -stepIndex * 360;
  const bgY = -(stepIndex % 2) * 140;

  function handleReplay() {
    setReplayKey((k) => k + 1);
    onReplay?.();
  }

  const conceptA =
    liveUpdate?.conceptA || step?.visualConceptA || step?.conceptA || 'Core Driver';
  const bridgeLabel =
    liveUpdate?.bridgeLabel || step?.bridgeLabel || 'Mechanism';
  const conceptB =
    liveUpdate?.conceptB || step?.visualConceptB || step?.conceptB || 'Key Outcome';
  const callout =
    liveUpdate?.callout || step?.visualGap || step?.expectedTrace || '';
  const spokenText = (liveUpdate?.spokenNote || step?.explanation || '').trim();
  const words = spokenText ? spokenText.split(/\s+/) : [];

  const drawKey = step
    ? `${step.id}-${liveUpdate?.version || 0}-${replayKey}`
    : `empty-${replayKey}`;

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
                    <span
                      className="t-caption"
                      style={{
                        fontWeight: 500,
                        letterSpacing: '0.02em',
                        color: 'var(--label-3)',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {stepIndex + 1} / {Math.max(1, totalSteps)}
                    </span>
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
                    {liveUpdate?.version > 0 && (
                      <span
                        className="t-caption"
                        style={{
                          color: 'var(--accent-text)',
                          fontWeight: 500,
                        }}
                      >
                        · Live answer
                      </span>
                    )}
                  </motion.div>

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

                {/* 2 & 3. Real-time SVG whiteboard diagram: 3 organic sketch nodes + curved arrows + callout */}
                <div style={{ width: '100%', maxWidth: 840 }}>
                  <svg
                    viewBox="0 0 840 248"
                    width="100%"
                    role="img"
                    aria-label={`${conceptA} through ${bridgeLabel} to ${conceptB}`}
                    style={{ display: 'block', overflow: 'visible' }}
                  >
                    {/* Node 1: Concept A (left) */}
                    <g>
                      <motion.path
                        d="M 28 48 C 72 44, 178 45, 220 49 C 231 50, 234 57, 233 74 C 232 96, 234 116, 231 132 C 229 142, 222 145, 206 146 C 154 148, 86 147, 36 145 C 23 144, 19 138, 20 122 C 21 98, 18 74, 21 58 C 22 51, 24 48, 28 48 Z"
                        fill="var(--bg-surface)"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 0.84 }}
                        transition={{ delay: 0.34, duration: 0.28 }}
                      />
                      <motion.path
                        d="M 28 48 C 72 44, 178 45, 220 49 C 231 50, 234 57, 233 74 C 232 96, 234 116, 231 132 C 229 142, 222 145, 206 146 C 154 148, 86 147, 36 145 C 23 144, 19 138, 20 122 C 21 98, 18 74, 21 58 C 22 51, 24 48, 28 48 Z"
                        fill="none"
                        stroke="var(--label)"
                        strokeWidth="2.1"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        initial={{ pathLength: 0, opacity: 0 }}
                        animate={{ pathLength: 1, opacity: 0.88 }}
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
                              color: 'var(--label-3)',
                              marginBottom: 4,
                            }}
                          >
                            Start
                          </span>
                          <span
                            style={{
                              fontSize: '14.5px',
                              fontWeight: 600,
                              lineHeight: 1.25,
                              letterSpacing: '-0.014em',
                              color: 'var(--label)',
                            }}
                          >
                            {conceptA}
                          </span>
                        </motion.div>
                      </foreignObject>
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
                      <motion.path
                        d="M 326 42 C 378 36, 466 37, 514 43 C 526 45, 530 56, 529 76 C 528 96, 529 116, 525 130 C 521 141, 512 145, 492 146 C 440 149, 386 148, 342 145 C 324 144, 317 137, 316 120 C 315 98, 314 72, 317 56 C 319 46, 321 43, 326 42 Z"
                        fill="var(--accent-tint)"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.72, duration: 0.28 }}
                      />
                      <motion.path
                        d="M 326 42 C 378 36, 466 37, 514 43 C 526 45, 530 56, 529 76 C 528 96, 529 116, 525 130 C 521 141, 512 145, 492 146 C 440 149, 386 148, 342 145 C 324 144, 317 137, 316 120 C 315 98, 314 72, 317 56 C 319 46, 321 43, 326 42 Z"
                        fill="none"
                        stroke="var(--accent)"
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
                              color: 'var(--accent-text)',
                              marginBottom: 4,
                            }}
                          >
                            Mechanism
                          </span>
                          <span
                            style={{
                              fontSize: '15px',
                              fontWeight: 600,
                              lineHeight: 1.25,
                              letterSpacing: '-0.015em',
                              color: 'var(--label)',
                            }}
                          >
                            {bridgeLabel}
                          </span>
                        </motion.div>
                      </foreignObject>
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

                    {/* Node 3: Concept B (right) */}
                    <g>
                      <motion.path
                        d="M 616 49 C 668 45, 762 46, 808 50 C 819 51, 822 58, 821 76 C 820 98, 822 118, 819 133 C 817 143, 810 146, 792 147 C 742 149, 672 148, 624 145 C 611 144, 607 137, 608 121 C 609 98, 606 74, 609 58 C 610 52, 612 49, 616 49 Z"
                        fill={isMastered ? 'var(--status-green-bg)' : 'var(--bg-surface)'}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: isMastered ? 1 : 0.84 }}
                        transition={{ delay: 1.12, duration: 0.28 }}
                      />
                      <motion.path
                        d="M 616 49 C 668 45, 762 46, 808 50 C 819 51, 822 58, 821 76 C 820 98, 822 118, 819 133 C 817 143, 810 146, 792 147 C 742 149, 672 148, 624 145 C 611 144, 607 137, 608 121 C 609 98, 606 74, 609 58 C 610 52, 612 49, 616 49 Z"
                        fill="none"
                        stroke={isMastered ? 'var(--status-green)' : 'var(--label)'}
                        strokeWidth="2.1"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        initial={{ pathLength: 0, opacity: 0 }}
                        animate={{ pathLength: 1, opacity: 0.9 }}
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
                              color: isMastered ? 'var(--status-green)' : 'var(--label-3)',
                              marginBottom: 4,
                            }}
                          >
                            Outcome
                          </span>
                          <span
                            style={{
                              fontSize: '14.5px',
                              fontWeight: 600,
                              lineHeight: 1.25,
                              letterSpacing: '-0.014em',
                              color: 'var(--label)',
                            }}
                          >
                            {conceptB}
                          </span>
                        </motion.div>
                      </foreignObject>
                    </g>

                    {/* 3. Subtle hand-drawn callout annotation beneath the bridge */}
                    {callout && (
                      <g>
                        <motion.path
                          d="M 422 154 C 420 172, 412 182, 396 188"
                          fill="none"
                          stroke="var(--accent)"
                          strokeWidth="1.6"
                          strokeDasharray="4 4"
                          strokeLinecap="round"
                          initial={{ pathLength: 0, opacity: 0 }}
                          animate={{ pathLength: 1, opacity: 0.72 }}
                          transition={{ delay: 1.25, duration: 0.36, ease: 'easeOut' }}
                        />
                        <motion.circle
                          cx="422"
                          cy="154"
                          r="3"
                          fill="var(--accent)"
                          initial={{ scale: 0, opacity: 0 }}
                          animate={{ scale: 1, opacity: 0.85 }}
                          transition={{ delay: 1.25, duration: 0.2 }}
                        />
                        <foreignObject x="160" y="186" width="520" height="58">
                          <motion.div
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 1.36, duration: 0.32, ease: SKETCH_EASE }}
                            style={{
                              width: '100%',
                              display: 'flex',
                              justifyContent: 'center',
                              textAlign: 'center',
                              fontFamily: 'var(--font-ui)',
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
                              {callout}
                            </span>
                          </motion.div>
                        </foreignObject>
                      </g>
                    )}
                  </svg>
                </div>

                {/* 4. Word-for-word animated teacher narration directly on the whiteboard */}
                {words.length > 0 && (
                  <p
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
