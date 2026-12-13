import { motion } from 'motion/react';

const TITLE = Array.from('Socrates');

export default function StartupSplash() {
  return (
    <motion.div
      key="startup-splash"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.02 }}
      transition={{ duration: 0.38, ease: [0.32, 0.72, 0, 1] }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        display: 'grid',
        placeItems: 'center',
        background: 'var(--bg-canvas)',
        overflow: 'hidden',
        userSelect: 'none',
      }}
    >
      {/* Slowly drifting whiteboard grid */}
      <motion.div
        aria-hidden="true"
        className="whiteboard-grid"
        animate={{ backgroundPosition: ['0px 0px', '36px 36px'] }}
        transition={{ repeat: Infinity, duration: 8, ease: 'linear' }}
        style={{
          position: 'absolute',
          inset: -48,
          opacity: 0.65,
          pointerEvents: 'none',
        }}
      />

      {/* Soft ambient daylight washes */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1.06 }}
        transition={{ duration: 1.1, ease: 'easeOut' }}
        style={{
          position: 'absolute',
          width: 500,
          height: 500,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(0, 122, 255, 0.10) 0%, transparent 68%)',
          filter: 'blur(36px)',
          top: '14%',
          left: '22%',
          pointerEvents: 'none',
        }}
      />
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1.06 }}
        transition={{ duration: 1.1, delay: 0.1, ease: 'easeOut' }}
        style={{
          position: 'absolute',
          width: 440,
          height: 440,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(245, 158, 11, 0.08) 0%, transparent 68%)',
          filter: 'blur(40px)',
          bottom: '12%',
          right: '20%',
          pointerEvents: 'none',
        }}
      />

      {/* Ambient whiteboard geometric strokes sketching in */}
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
        <motion.path
          d="M 150 510 Q 370 250 600 355 T 1050 220"
          fill="none"
          stroke="var(--label-3)"
          strokeWidth="1.4"
          strokeDasharray="6 7"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 0.85 }}
          transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
        />
        <motion.circle
          cx="260"
          cy="210"
          r="48"
          fill="none"
          stroke="var(--accent)"
          strokeWidth="1.2"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 0.55 }}
          transition={{ duration: 0.85, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
        />
        <motion.polygon
          points="930,145 972,170 972,218 930,242 888,218 888,170"
          fill="none"
          stroke="var(--label-3)"
          strokeWidth="1.2"
          strokeLinejoin="round"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 0.6 }}
          transition={{ duration: 0.9, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
        />
        <motion.polygon
          points="890,460 946,556 834,556"
          fill="none"
          stroke="var(--label-3)"
          strokeWidth="1.2"
          strokeLinejoin="round"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 0.55 }}
          transition={{ duration: 0.9, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>

      {/* Foreground letter-by-letter spring wave + hand-drawn underline */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'baseline',
            fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'SF Pro Text', sans-serif",
            fontSize: '2.1rem',
            fontWeight: 600,
            letterSpacing: '-0.03em',
            color: 'var(--label)',
            lineHeight: 1,
          }}
        >
          {TITLE.map((char, i) => (
            <motion.span
              key={`${char}-${i}`}
              style={{ display: 'inline-block' }}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: [14, -7, 0] }}
              transition={{
                duration: 0.58,
                delay: 0.08 + i * 0.045,
                ease: [0.32, 0.72, 0, 1],
              }}
            >
              {char}
            </motion.span>
          ))}
        </div>

        <svg width="118" height="10" viewBox="0 0 118 10" fill="none" aria-hidden="true">
          <motion.path
            d="M 4 6 Q 58 2 114 5.5"
            stroke="var(--accent)"
            strokeWidth="2"
            strokeLinecap="round"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 0.85 }}
            transition={{ delay: 0.36, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          />
        </svg>
      </div>
    </motion.div>
  );
}
