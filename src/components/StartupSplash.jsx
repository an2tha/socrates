import { motion } from 'motion/react';

export default function StartupSplash() {
  return (
    <motion.div
      key="startup-splash"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.04, filter: 'blur(10px)' }}
      transition={{ duration: 0.42, ease: [0.32, 0.72, 0, 1] }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        display: 'grid',
        placeItems: 'center',
        background: 'var(--bg-canvas)',
        backgroundImage: 'var(--ambient-top)',
        perspective: 1000,
      }}
    >
      <div style={{ position: 'relative', display: 'grid', placeItems: 'center' }}>
        {/* Expanding ambient ring */}
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: [0.65, 1.35], opacity: [0.5, 0] }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          style={{
            position: 'absolute',
            width: 112,
            height: 112,
            borderRadius: '50%',
            border: '1.5px solid var(--accent)',
          }}
        />

        {/* 3D spring-animated Socratez geometric emblem */}
        <motion.div
          initial={{ opacity: 0, scale: 0.72, rotateX: 28, rotateY: -22, filter: 'blur(8px)' }}
          animate={{ opacity: 1, scale: 1, rotateX: 0, rotateY: 0, filter: 'blur(0px)' }}
          transition={{ type: 'spring', bounce: 0.12, duration: 0.72 }}
          style={{
            width: 76,
            height: 76,
            borderRadius: 22,
            background: 'linear-gradient(145deg, var(--bg-elevated), var(--bg-surface))',
            boxShadow: 'var(--shadow-popover)',
            display: 'grid',
            placeItems: 'center',
          }}
        >
          <svg width="38" height="38" viewBox="0 0 38 38" fill="none" aria-label="Socratez">
            <motion.circle
              cx="11"
              cy="26"
              r="4.2"
              stroke="var(--accent-text)"
              strokeWidth="2.4"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.12, type: 'spring', bounce: 0.2, duration: 0.45 }}
            />
            <motion.circle
              cx="19"
              cy="12"
              r="4.6"
              fill="var(--accent)"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: 'spring', bounce: 0.2, duration: 0.45 }}
            />
            <motion.circle
              cx="27.5"
              cy="25.5"
              r="4.2"
              stroke="var(--label)"
              strokeWidth="2.4"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.28, type: 'spring', bounce: 0.2, duration: 0.45 }}
            />
            <motion.path
              d="M13.3 22.3L16.8 15.8M21.2 15.8L25.1 22"
              stroke="var(--label-2)"
              strokeWidth="2.2"
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 0.85 }}
              transition={{ delay: 0.24, duration: 0.42, ease: [0.32, 0.72, 0, 1] }}
            />
          </svg>
        </motion.div>
      </div>
    </motion.div>
  );
}
