import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  MagnifyingGlass,
  Globe,
  FileText,
  Terminal,
  Compass,
  Check,
  PenNib,
  Brain,
} from '@phosphor-icons/react';

const ACTIVITY_SPRING = {
  type: 'spring' as const,
  bounce: 0,
  duration: 0.28,
};

function renderKindIcon(kind) {
  const iconStyle = { flexShrink: 0, color: 'var(--label-3)' };
  switch (kind) {
    case 'search':
      return <MagnifyingGlass size={14} weight="light" style={iconStyle} />;
    case 'url':
      return <Globe size={14} weight="light" style={iconStyle} />;
    case 'file':
      return <FileText size={14} weight="light" style={iconStyle} />;
    case 'command':
      return <Terminal size={14} weight="light" style={iconStyle} />;
    case 'sketch':
      return <PenNib size={14} weight="light" style={{ flexShrink: 0, color: 'var(--accent)' }} />;
    case 'think':
      return <Brain size={14} weight="light" style={iconStyle} />;
    default:
      return <Compass size={14} weight="light" style={iconStyle} />;
  }
}

export default function RuminatingOverlay({
  label = 'Ruminating…',
  subtitle = '',
  activities = [],
}) {
  const [failedFavicons, setFailedFavicons] = useState(() => new Set());
  const [elapsedSec, setElapsedSec] = useState(0);
  const chars = Array.from(label);
  const ariaLabel = label.replace(/…$/, '').trim() || 'Loading';
  const recentActivities = Array.isArray(activities) ? activities.slice(-5) : [];
  const draftedChunks = (Array.isArray(activities) ? activities : []).reduce(
    (max, a) => (typeof a.chunkCount === 'number' ? Math.max(max, a.chunkCount) : max),
    0
  );
  const isResearchMode = ariaLabel.toLowerCase().includes('research');
  const hasActiveActivity = recentActivities.some((a) => a.state === 'ACTIVE');

  const synthesisStages = [
    subtitle ? `Synthesizing curriculum for ${subtitle}…` : 'Synthesizing curriculum…',
    'Designing custom SVG diagrams & schematics…',
    'Breaking concepts into 20+ atomic micro-chunks…',
    'Crafting surgical mastery checkpoints…',
    'Mapping interconnections to your Knowledge Graph…',
  ];
  const stageIndex = Math.floor(elapsedSec / 9) % synthesisStages.length;
  const showFallbackActivePill = isResearchMode && !hasActiveActivity && elapsedSec >= 2;

  useEffect(() => {
    const start = Date.now();
    const id = setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - start) / 1000));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  function markFaviconFailed(url) {
    setFailedFavicons((prev) => {
      if (prev.has(url)) return prev;
      const next = new Set(prev);
      next.add(url);
      return next;
    });
  }

  return (
    <motion.div
      role="status"
      aria-live="polite"
      aria-label={subtitle ? `${ariaLabel}: ${subtitle}` : ariaLabel}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.24 }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 110,
        background: 'var(--glass-toolbar)',
        backdropFilter: 'blur(22px) saturate(140%)',
        WebkitBackdropFilter: 'blur(22px) saturate(140%)',
        display: 'grid',
        placeItems: 'center',
        userSelect: 'none',
        padding: 24,
        overflow: 'hidden',
      }}
    >
      {/* Slowly drifting architectural whiteboard grid */}
      <motion.div
        aria-hidden="true"
        className="whiteboard-grid"
        animate={{ backgroundPosition: ['0px 0px', '48px 48px'] }}
        transition={{ repeat: Infinity, duration: 9, ease: 'linear' }}
        style={{
          position: 'absolute',
          inset: -48,
          opacity: 0.55,
          pointerEvents: 'none',
        }}
      />

      {/* Soft drifting daylight washes */}
      <motion.div
        aria-hidden="true"
        animate={{
          x: ['-6%', '8%', '-4%', '-6%'],
          y: ['-4%', '6%', '3%', '-4%'],
          scale: [1, 1.12, 0.96, 1],
        }}
        transition={{ repeat: Infinity, duration: 14, ease: 'easeInOut' }}
        style={{
          position: 'absolute',
          width: 520,
          height: 520,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(0, 122, 255, 0.11) 0%, transparent 68%)',
          filter: 'blur(36px)',
          top: '12%',
          left: '18%',
          pointerEvents: 'none',
        }}
      />
      <motion.div
        aria-hidden="true"
        animate={{
          x: ['6%', '-7%', '5%', '6%'],
          y: ['5%', '-5%', '-2%', '5%'],
          scale: [1, 0.94, 1.1, 1],
        }}
        transition={{ repeat: Infinity, duration: 16, ease: 'easeInOut' }}
        style={{
          position: 'absolute',
          width: 480,
          height: 480,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(245, 158, 11, 0.09) 0%, transparent 68%)',
          filter: 'blur(40px)',
          bottom: '10%',
          right: '16%',
          pointerEvents: 'none',
        }}
      />

      {/* Faint ambient whiteboard sketch shapes drawing in the background */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 720"
        preserveAspectRatio="xMidYMid slice"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
          opacity: 0.24,
        }}
      >
        {/* Flowing dashed connector */}
        <motion.path
          d="M 110 530 Q 340 240 600 360 T 1090 210"
          fill="none"
          stroke="var(--label-3)"
          strokeWidth="1.4"
          strokeDasharray="6 7"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: [0, 1, 1, 0], opacity: [0, 0.85, 0.85, 0] }}
          transition={{ repeat: Infinity, duration: 9, ease: 'easeInOut' }}
        />
        {/* Circle node (top-left) */}
        <motion.circle
          cx="230"
          cy="190"
          r="50"
          fill="none"
          stroke="var(--accent)"
          strokeWidth="1.2"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: [0, 1, 1, 0], opacity: [0, 0.55, 0.55, 0] }}
          transition={{ repeat: Infinity, duration: 7.8, delay: 0.8, ease: 'easeInOut' }}
        />
        {/* Hexagon (molecular/concept ring, top-right) */}
        <motion.polygon
          points="940,118 986,144 986,196 940,222 894,196 894,144"
          fill="none"
          stroke="var(--label-3)"
          strokeWidth="1.25"
          strokeLinejoin="round"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: [0, 1, 1, 0], opacity: [0, 0.65, 0.65, 0] }}
          transition={{ repeat: Infinity, duration: 8.8, delay: 1.4, ease: 'easeInOut' }}
        />
        {/* Triangle (bottom-left) */}
        <motion.polygon
          points="190,460 250,564 130,564"
          fill="none"
          stroke="var(--label-3)"
          strokeWidth="1.2"
          strokeLinejoin="round"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: [0, 1, 1, 0], opacity: [0, 0.6, 0.6, 0] }}
          transition={{ repeat: Infinity, duration: 8.2, delay: 2.2, ease: 'easeInOut' }}
        />
        {/* Rounded rectangle (bottom-right) */}
        <motion.rect
          x="875"
          y="455"
          width="156"
          height="76"
          rx="16"
          fill="none"
          stroke="var(--label-3)"
          strokeWidth="1.2"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: [0, 1, 1, 0], opacity: [0, 0.6, 0.6, 0] }}
          transition={{ repeat: Infinity, duration: 9.2, delay: 1.9, ease: 'easeInOut' }}
        />
        {/* Diamond decision node (mid-left) */}
        <motion.polygon
          points="365,335 405,375 365,415 325,375"
          fill="none"
          stroke="var(--accent)"
          strokeWidth="1.15"
          strokeLinejoin="round"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: [0, 1, 1, 0], opacity: [0, 0.5, 0.5, 0] }}
          transition={{ repeat: Infinity, duration: 7.4, delay: 2.8, ease: 'easeInOut' }}
        />
        {/* Mini coordinate axis + curve (bottom-center-right) */}
        <motion.path
          d="M 670 595 L 670 505 M 670 595 L 785 595 M 678 585 Q 715 518 776 526"
          fill="none"
          stroke="var(--label-3)"
          strokeWidth="1.2"
          strokeLinecap="round"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: [0, 1, 1, 0], opacity: [0, 0.6, 0.6, 0] }}
          transition={{ repeat: Infinity, duration: 9.6, delay: 0.4, ease: 'easeInOut' }}
        />
        {/* Double-wave helix / sine sketch (top-center) */}
        <motion.path
          d="M 480 110 C 520 75, 560 145, 600 110 C 640 75, 680 145, 720 110"
          fill="none"
          stroke="var(--accent)"
          strokeWidth="1.15"
          strokeLinecap="round"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: [0, 1, 1, 0], opacity: [0, 0.5, 0.5, 0] }}
          transition={{ repeat: Infinity, duration: 8.4, delay: 3.1, ease: 'easeInOut' }}
        />
      </svg>

      {/* Foreground wave + subtitle + live activity feed */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 10,
          textAlign: 'center',
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'baseline',
            fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'SF Pro Text', sans-serif",
            fontSize: '1.65rem',
            fontWeight: 600,
            letterSpacing: '-0.025em',
            color: 'var(--label)',
          }}
        >
          {chars.map((char, i) => (
            <motion.span
              key={`${char}-${i}`}
              style={{ display: 'inline-block' }}
              animate={{ y: [0, -10, 0] }}
              transition={{
                repeat: Infinity,
                repeatDelay: 1.45,
                duration: 0.68,
                delay: i * 0.06,
                ease: [0.32, 0.72, 0, 1],
              }}
            >
              {char === ' ' ? '\u00A0' : char}
            </motion.span>
          ))}
        </div>

        {subtitle && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, delay: 0.08 }}
            style={{
              fontSize: '0.9rem',
              fontWeight: 500,
              letterSpacing: '-0.008em',
              color: 'var(--label-2)',
              maxWidth: 480,
              lineHeight: 1.4,
            }}
          >
            {subtitle}
          </motion.div>
        )}

        <div
          style={{
            fontSize: '0.75rem',
            color: 'var(--label-3)',
            fontVariantNumeric: 'tabular-nums',
            letterSpacing: '0.01em',
          }}
        >
          {draftedChunks > 0
            ? `${draftedChunks} chunk${draftedChunks === 1 ? '' : 's'} drafted · ${elapsedSec}s`
            : `${elapsedSec}s elapsed`}
        </div>

        {(recentActivities.length > 0 || showFallbackActivePill) && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 6,
              marginTop: 10,
              width: '100%',
              maxWidth: 540,
            }}
          >
            <AnimatePresence mode="popLayout">
              {recentActivities.map((a) => {
                const showFavicon = Boolean(a.faviconUrl) && !failedFavicons.has(a.faviconUrl);
                return (
                  <motion.div
                    key={a.id}
                    layout
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.96 }}
                    transition={ACTIVITY_SPRING}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '6px 13px',
                      borderRadius: 999,
                      background: 'var(--glass-popover)',
                      backdropFilter: 'blur(12px)',
                      WebkitBackdropFilter: 'blur(12px)',
                      border: '1px solid var(--hairline)',
                      boxShadow: '0 2px 10px rgba(0, 0, 0, 0.04)',
                      fontSize: '0.78rem',
                      color: 'var(--label-2)',
                      maxWidth: 520,
                      minWidth: 0,
                    }}
                  >
                    {showFavicon ? (
                      <img
                        src={a.faviconUrl}
                        alt=""
                        width={14}
                        height={14}
                        style={{ borderRadius: 3, flexShrink: 0 }}
                        onError={() => markFaviconFailed(a.faviconUrl)}
                      />
                    ) : (
                      renderKindIcon(a.kind)
                    )}
                    <span
                      style={{
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        minWidth: 0,
                      }}
                    >
                      {a.text}
                    </span>
                    {a.state === 'DONE' && (
                      <Check
                        size={12}
                        weight="light"
                        style={{ flexShrink: 0, color: 'var(--status-green)' }}
                      />
                    )}
                    {a.state === 'ACTIVE' && (
                      <motion.span
                        aria-hidden="true"
                        animate={{ opacity: [0.35, 1, 0.35], scale: [0.85, 1.15, 0.85] }}
                        transition={{ repeat: Infinity, duration: 1.2, ease: 'easeInOut' }}
                        style={{
                          width: 6,
                          height: 6,
                          borderRadius: '50%',
                          background: 'var(--accent)',
                          flexShrink: 0,
                        }}
                      />
                    )}
                  </motion.div>
                );
              })}

              {showFallbackActivePill && (
                <motion.div
                  key={`synth-stage-${stageIndex}`}
                  layout
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.96 }}
                  transition={ACTIVITY_SPRING}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '6px 13px',
                    borderRadius: 999,
                    background: 'var(--glass-popover)',
                    backdropFilter: 'blur(12px)',
                    WebkitBackdropFilter: 'blur(12px)',
                    border: '1px solid var(--hairline-strong)',
                    boxShadow: '0 2px 10px rgba(0, 0, 0, 0.05)',
                    fontSize: '0.78rem',
                    color: 'var(--label)',
                    maxWidth: 520,
                    minWidth: 0,
                  }}
                >
                  <PenNib size={14} weight="light" style={{ flexShrink: 0, color: 'var(--accent)' }} />
                  <span
                    style={{
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      minWidth: 0,
                    }}
                  >
                    {synthesisStages[stageIndex]}
                  </span>
                  <motion.span
                    aria-hidden="true"
                    animate={{ opacity: [0.35, 1, 0.35], scale: [0.85, 1.15, 0.85] }}
                    transition={{ repeat: Infinity, duration: 1.2, ease: 'easeInOut' }}
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: '50%',
                      background: 'var(--accent)',
                      flexShrink: 0,
                    }}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </motion.div>
  );
}
