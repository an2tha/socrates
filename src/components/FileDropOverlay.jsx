import { motion } from 'motion/react';
import { TrayArrowDown } from '@phosphor-icons/react';

export default function FileDropOverlay() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 90,
        background: 'var(--glass-popover)',
        backdropFilter: 'blur(14px)',
        WebkitBackdropFilter: 'blur(14px)',
        display: 'grid',
        placeItems: 'center',
        padding: 28,
        pointerEvents: 'none',
      }}
    >
      <motion.div
        initial={{ scale: 0.96, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.97, opacity: 0 }}
        transition={{ type: 'spring', bounce: 0, duration: 0.28 }}
        style={{
          width: '100%',
          height: '100%',
          border: '1.5px dashed var(--label)',
          borderRadius: 'var(--r-lg)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 12,
        }}
      >
        <TrayArrowDown size={34} weight="light" />
        <div className="t-title">Drop files to attach</div>
      </motion.div>
    </motion.div>
  );
}
