import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  MagnifyingGlass,
  Globe,
  FileText,
  Terminal,
  Compass,
  Check,
} from '@phosphor-icons/react';

const ACTIVITY_SPRING = {
  type: 'spring',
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
  const chars = Array.from(label);
  const ariaLabel = label.replace(/…$/, '').trim() || 'Loading';
  const recentActivities = Array.isArray(activities) ? activities.slice(-4) : [];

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
      transition={{ duration: 0.2 }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 110,
        background: 'var(--glass-toolbar)',
        backdropFilter: 'blur(18px)',
        WebkitBackdropFilter: 'blur(18px)',
        display: 'grid',
        placeItems: 'center',
        userSelect: 'none',
        padding: 24,
      }}
    >
      <div
        style={{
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
            fontSize: '1.5rem',
            fontWeight: 600,
            letterSpacing: '-0.02em',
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
                duration: 0.9,
                delay: i * 0.055,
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
              fontSize: '0.88rem',
              fontWeight: 450,
              letterSpacing: '-0.008em',
              color: 'var(--label-2)',
              maxWidth: 420,
              lineHeight: 1.4,
            }}
          >
            {subtitle}
          </motion.div>
        )}
        {recentActivities.length > 0 && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 6,
              marginTop: 10,
              width: '100%',
              maxWidth: 440,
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
                      padding: '5px 12px',
                      borderRadius: 999,
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--hairline)',
                      fontSize: '0.78rem',
                      color: 'var(--label-2)',
                      maxWidth: 420,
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
                        style={{ flexShrink: 0, color: 'var(--label-3)' }}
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
            </AnimatePresence>
          </div>
        )}
      </div>
    </motion.div>
  );
}
