import { motion } from 'motion/react';

const TEXT = 'Ruminating…';
const CHARS = Array.from(TEXT);

export default function RuminatingOverlay() {
  return (
    <motion.div
      role="status"
      aria-live="polite"
      aria-label="Ruminating"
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
        {CHARS.map((char, i) => (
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
    </motion.div>
  );
}
