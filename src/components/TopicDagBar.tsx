import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowBendUpLeft,
  ArrowRight,
  CheckCircle,
  GitBranch,
  LockSimple,
  X,
} from '@phosphor-icons/react';
import { SPRING_POPOVER } from '../lib/springs';

function isStepMastered(step, checkpoints) {
  if (!step) return false;
  if (step.mastered === true) return true;
  const cp = checkpoints?.[step.id];
  if (!cp) return false;
  if (cp === true) return true;
  return Boolean(
    cp.passed ||
      cp.mastered ||
      cp.status === 'mastered' ||
      cp.status === 'passed'
  );
}

function getPrereqIds(step) {
  if (!step) return [];
  const raw = step.prerequisites ?? step.prereqs ?? step.requires ?? [];
  return Array.isArray(raw) ? raw : [];
}

function getStepState(step, stepById, checkpoints, activeStepId) {
  if (isStepMastered(step, checkpoints)) return 'mastered';
  if (step.id === activeStepId) return 'current';
  const prereqs = getPrereqIds(step).filter((pid) => stepById.has(pid));
  const hasUnmasteredPrereq = prereqs.some(
    (pid) => !isStepMastered(stepById.get(pid), checkpoints)
  );
  return hasUnmasteredPrereq ? 'locked' : 'available';
}

export default function TopicDagBar({
  steps = [],
  checkpoints = {},
  activeStepId,
  routedFromStepId = null,
  onSelectStep,
}) {
  const [popoverOpen, setPopoverOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!popoverOpen) return;
    function handleOutsideClick(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setPopoverOpen(false);
      }
    }
    function handleKeyDown(e) {
      if (e.key === 'Escape') setPopoverOpen(false);
    }
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [popoverOpen]);

  if (!steps.length) return null;

  const stepById = new Map(steps.map((s) => [s.id, s]));
  const routedFromStep = routedFromStepId ? stepById.get(routedFromStepId) : null;
  const masteredCount = steps.filter((s) => isStepMastered(s, checkpoints)).length;

  return (
    <div
      ref={containerRef}
      style={{
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        gap: 8,
      }}
    >
      {/* Compact floating DAG map button */}
      <button
        type="button"
        onClick={() => setPopoverOpen((v) => !v)}
        aria-expanded={popoverOpen}
        aria-label="Toggle prerequisite map"
        title="Concept dependency map"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          height: 32,
          padding: '0 11px',
          borderRadius: 999,
          border: popoverOpen ? '1px solid var(--accent)' : '1px solid var(--hairline)',
          background: popoverOpen ? 'var(--accent-tint)' : 'var(--glass-popover)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          color: popoverOpen ? 'var(--accent-text)' : 'var(--label-2)',
          fontFamily: 'var(--font-ui)',
          fontSize: '0.76rem',
          fontWeight: 500,
          cursor: 'pointer',
          boxShadow: '0 1px 4px rgba(0, 0, 0, 0.04)',
          transition: 'border-color 140ms ease, color 140ms ease, background 140ms ease',
        }}
      >
        <GitBranch size={14} weight="light" />
        <span>
          {masteredCount}/{steps.length}
        </span>
      </button>

      {/* Calm cyan prerequisite-refresher pill when routed back */}
      {routedFromStepId ? (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            padding: '6px 10px',
            borderRadius: 'var(--r-sm)',
            background: 'var(--feedback-cyan-bg, rgba(6, 182, 212, 0.12))',
            color: 'var(--status-cyan, var(--feedback-cyan, #0e7490))',
            fontSize: '0.77rem',
            lineHeight: 1.35,
          }}
        >
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
            <ArrowBendUpLeft size={14} weight="light" style={{ flexShrink: 0 }} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              Prerequisite refresher · Returning to{' '}
              <strong style={{ fontWeight: 580 }}>
                {routedFromStep?.title || 'previous step'}
              </strong>{' '}
              after this
            </span>
          </div>

          <button
            type="button"
            onClick={() => onSelectStep?.(routedFromStepId)}
            style={{
              flexShrink: 0,
              border: '1px solid currentColor',
              background: 'transparent',
              color: 'inherit',
              borderRadius: 999,
              padding: '2px 9px',
              fontSize: '0.72rem',
              fontWeight: 540,
              fontFamily: 'var(--font-ui)',
              cursor: 'pointer',
              opacity: 0.9,
            }}
          >
            Jump back
          </button>
        </div>
      ) : null}

      {/* Dependency popover */}
      <AnimatePresence>
        {popoverOpen ? (
          <motion.div
            className="floating-inspector"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={SPRING_POPOVER}
            style={{
              position: 'absolute',
              top: 'calc(100% + 6px)',
              right: 14,
              width: 340,
              maxWidth: 'calc(100vw - 28px)',
              maxHeight: 340,
              overflowY: 'auto',
              zIndex: 40,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <GitBranch size={14} weight="light" style={{ color: 'var(--label-2)' }} />
                <span className="t-heading" style={{ fontSize: '0.82rem' }}>
                  Prerequisite Map
                </span>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                onClick={() => setPopoverOpen(false)}
                aria-label="Close prerequisite map"
                style={{ width: 24, height: 24 }}
              >
                <X size={13} weight="light" />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {steps.map((step, idx) => {
                const state = getStepState(step, stepById, checkpoints, activeStepId);
                const isCurrent = step.id === activeStepId;
                const prereqs = getPrereqIds(step).filter((pid) => stepById.has(pid));

                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => {
                      onSelectStep?.(step.id);
                      setPopoverOpen(false);
                    }}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'flex-start',
                      gap: 3,
                      width: '100%',
                      textAlign: 'left',
                      padding: '8px 10px',
                      borderRadius: 'var(--r-sm)',
                      border: isCurrent
                        ? '1px solid var(--accent)'
                        : '1px solid var(--hairline)',
                      background: isCurrent ? 'var(--accent-tint)' : 'var(--bg-surface)',
                      color: state === 'locked' ? 'var(--label-3)' : 'var(--label)',
                      cursor: 'pointer',
                      fontFamily: 'var(--font-ui)',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        width: '100%',
                        gap: 8,
                      }}
                    >
                      <span
                        style={{
                          fontSize: '0.8rem',
                          fontWeight: isCurrent ? 580 : 500,
                          color: isCurrent ? 'var(--accent-text)' : 'inherit',
                        }}
                      >
                        {idx + 1}. {step.title || `Step ${idx + 1}`}
                      </span>
                      {state === 'mastered' ? (
                        <CheckCircle
                          size={14}
                          weight="light"
                          style={{ color: 'var(--status-green)', flexShrink: 0 }}
                        />
                      ) : state === 'locked' ? (
                        <LockSimple
                          size={13}
                          weight="light"
                          style={{ color: 'var(--label-3)', flexShrink: 0 }}
                        />
                      ) : null}
                    </div>

                    {prereqs.length > 0 ? (
                      <div className="t-caption" style={{ fontSize: '0.72rem', color: 'var(--label-2)' }}>
                        Requires:{' '}
                        {prereqs
                          .map((pid) => {
                            const p = stepById.get(pid);
                            const done = isStepMastered(p, checkpoints);
                            return `${p?.title || pid}${done ? ' ✓' : ''}`;
                          })
                          .join(', ')}
                      </div>
                    ) : (
                      <div className="t-caption" style={{ fontSize: '0.72rem', color: 'var(--label-3)' }}>
                        Foundational step
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
