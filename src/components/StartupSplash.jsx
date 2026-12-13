import { motion } from 'motion/react';

export default function StartupSplash() {
  return (
    <motion.div
      key="startup-splash"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.36, ease: [0.32, 0.72, 0, 1] }}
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
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
        <motion.div
          initial={{ opacity: 0, rotateX: 24, y: 10 }}
          animate={{ opacity: 1, rotateX: 0, y: 0 }}
          transition={{ type: 'spring', bounce: 0, duration: 0.56 }}
          style={{
            fontFamily: 'var(--font-serif)',
            fontSize: '2.5rem',
            fontWeight: 500,
            letterSpacing: '-0.03em',
            color: 'var(--label)',
            lineHeight: 1,
          }}
        >
          Socratez.
        </motion.div>

        {/* Crisp broadsheet rule drawing outwards */}
        <motion.div
          initial={{ scaleX: 0, opacity: 0 }}
          animate={{ scaleX: 1, opacity: 1 }}
          transition={{ delay: 0.14, duration: 0.45, ease: [0.32, 0.72, 0, 1] }}
          style={{
            width: 112,
            height: 1,
            background: 'var(--label)',
            transformOrigin: 'center',
          }}
        />
      </div>
    </motion.div>
  );
}
