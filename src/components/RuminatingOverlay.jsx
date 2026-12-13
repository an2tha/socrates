import { motion } from 'motion/react';

export default function RuminatingOverlay({ label = 'Ruminating…', subtitle = '' }) {
  const chars = Array.from(label);
  const ariaLabel = label.replace(/…$/, '').trim() || 'Loading';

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
      </div>
    </motion.div>
  );
}
