import { motion } from 'motion/react';

export default function StartupSplash() {
  return (
    <motion.div
      key="startup-splash"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.02 }}
      transition={{ duration: 0.34, ease: [0.32, 0.72, 0, 1] }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        display: 'grid',
        placeItems: 'center',
        background: 'var(--bg-canvas)',
        perspective: 1000,
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
        <motion.div
          initial={{ opacity: 0, rotateX: 20, y: 8 }}
          animate={{ opacity: 1, rotateX: 0, y: 0 }}
          transition={{ type: 'spring', bounce: 0, duration: 0.52 }}
          style={{
            fontSize: '1.85rem',
            fontWeight: 600,
            letterSpacing: '-0.03em',
            color: 'var(--label)',
            lineHeight: 1,
          }}
        >
          Socrates
        </motion.div>
        <motion.div
          initial={{ scaleX: 0, opacity: 0 }}
          animate={{ scaleX: 1, opacity: 0.35 }}
          transition={{ delay: 0.12, duration: 0.4, ease: [0.32, 0.72, 0, 1] }}
          style={{
            width: 56,
            height: 1,
            background: 'var(--label)',
            transformOrigin: 'center',
          }}
        />
      </div>
    </motion.div>
  );
}
