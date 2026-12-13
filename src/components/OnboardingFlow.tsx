import { appendDictation } from '../lib/dictation';
import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Sun,
  Moon,
  Desktop,
  Cpu,
  ArrowsClockwise,
  ArrowRight,
  ArrowLeft,
  Graph,
  Crosshair,
  Feather,
} from '@phosphor-icons/react';
import SandboxedCanvas from './SandboxedCanvas';
import VoiceMicButton from './VoiceMicButton';
import AttachmentStrip from './AttachmentStrip';

const STAGE_SPRING = {
  type: 'spring' as const,
  bounce: 0,
  duration: 0.44,
};

function getStageVariants(dir) {
  return {
    initial: {
      opacity: 0,
      x: dir > 0 ? 48 : -48,
      rotateY: dir > 0 ? 9 : -9,
      scale: 0.97,
    },
    animate: {
      opacity: 1,
      x: 0,
      rotateY: 0,
      scale: 1,
    },
    exit: {
      opacity: 0,
      x: dir > 0 ? -48 : 48,
      rotateY: dir > 0 ? -9 : 9,
      scale: 0.97,
    },
  };
}

export default function OnboardingFlow({
  profile,
  sdkStatus,
  whisperStatus,
  attachments,
  onRemoveAttachment,
  onAppearanceChange,
  onProfileUpdate,
  onRecheckSdk,
  onAnalyze,
  onFinish,
}) {
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [focusArea, setFocusArea] = useState(profile?.focusArea || '');
  const [examFormat, setExamFormat] = useState(profile?.defaultExamFormat || '');
  const [rawReasoning, setRawReasoning] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState(null);

  function go(next) {
    setDir(next >= step ? 1 : -1);
    setStep(next);
  }

  async function handleAnalyze(e) {
    e.preventDefault();
    if (!focusArea.trim() || !rawReasoning.trim() || analyzing) return;
    setAnalyzing(true);
    try {
      const res = await onAnalyze({
        focusArea: focusArea.trim(),
        examFormat: examFormat.trim(),
        rawReasoning: rawReasoning.trim(),
        attachments,
      });
      setResult(res);
      go(2);
    } finally {
      setAnalyzing(false);
    }
  }

  const variants = getStageVariants(dir);

  return (
    <div
      className="stage-3d"
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px 32px 36px',
        overflowY: 'auto',
      }}
    >
      <div style={{ width: '100%', maxWidth: step === 2 ? 840 : 560, transition: 'max-width 360ms cubic-bezier(0.32, 0.72, 0, 1)' }}>
        <AnimatePresence mode="wait" custom={dir}>
          {step === 0 && (
            <motion.div
              key="stage-0"
              variants={variants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={STAGE_SPRING}
              style={{ display: 'flex', flexDirection: 'column', gap: 28, padding: '12px 0' }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4, textAlign: 'center' }}>
                <h1 className="t-display">Socrates</h1>
                <p className="t-caption">Choose your appearance and model.</p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
                {[
                  { id: 'system', label: 'Auto', Icon: Desktop, preview: 'split' },
                  { id: 'light', label: 'Light', Icon: Sun, preview: 'light' },
                  { id: 'dark', label: 'Dark', Icon: Moon, preview: 'dark' },
                ].map(({ id, label, Icon, preview }) => {
                  const active = (profile?.appearance || 'system') === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      className={`theme-tile ${active ? 'active' : ''}`}
                      onClick={() => onAppearanceChange(id)}
                    >
                      <div className="theme-preview">
                        {preview === 'split' ? (
                          <>
                            <div style={{ flex: 1, background: '#ffffff', padding: 8, display: 'flex', flexDirection: 'column', gap: 4 }}>
                              <div style={{ width: '65%', height: 2, background: '#1d1d1f' }} />
                              <div style={{ width: '45%', height: 1, background: 'rgba(29,29,31,0.32)' }} />
                            </div>
                            <div style={{ flex: 1, background: '#1c1c1e', padding: 8, display: 'flex', flexDirection: 'column', gap: 4 }}>
                              <div style={{ width: '65%', height: 2, background: '#f5f5f7' }} />
                              <div style={{ width: '45%', height: 1, background: 'rgba(245,245,247,0.32)' }} />
                            </div>
                          </>
                        ) : (
                          <div
                            style={{
                              flex: 1,
                              background: preview === 'light' ? '#ffffff' : '#1c1c1e',
                              padding: 10,
                              display: 'flex',
                              flexDirection: 'column',
                              justifyContent: 'center',
                              gap: 5,
                            }}
                          >
                            <div style={{ width: '48%', height: 2, background: preview === 'light' ? '#1d1d1f' : '#f5f5f7' }} />
                            <div style={{ width: '76%', height: 1, background: preview === 'light' ? 'rgba(29,29,31,0.28)' : 'rgba(245,245,247,0.28)' }} />
                            <div style={{ width: '62%', height: 1, background: preview === 'light' ? 'rgba(29,29,31,0.28)' : 'rgba(245,245,247,0.28)' }} />
                          </div>
                        )}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.83rem', fontWeight: 500 }}>
                        <Icon size={15} weight="light" />
                        <span>{label}</span>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '8px 12px',
                  borderRadius: 'var(--r-md)',
                  background: 'var(--bg-input)',
                }}
              >
                <Cpu size={16} weight="light" style={{ flexShrink: 0, color: 'var(--label-2)' }} />
                <span className={`status-dot ${sdkStatus?.connected ? 'green' : 'amber'}`} />
                <select className="select" aria-label="Agent provider" value={profile?.sdk?.provider || 'antigravity'}
                  onChange={(e) => onProfileUpdate({ sdk: { provider: e.target.value, model: e.target.value === 'codex' ? '' : 'gemini-4-neon-medium' } })}>
                  <option value="antigravity">Antigravity</option><option value="codex">Codex SDK</option>
                </select>
                <select
                  className="select"
                  style={{ border: 'none', background: 'transparent', padding: '4px 6px', flex: 1 }}
                  value={profile?.sdk?.model ?? (profile?.sdk?.provider === 'codex' ? '' : 'gemini-4-neon-medium')}
                  onChange={(e) => onProfileUpdate({ sdk: { model: e.target.value } })}
                  aria-label="Agent model"
                >
                  {(sdkStatus?.models || [{ id: 'gemini-4-neon-medium', label: 'Gemini 4 Neon (Medium)' }]).map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="btn btn-ghost btn-icon"
                  onClick={onRecheckSdk}
                  aria-label="Check agent connection"
                  title="Check connection"
                >
                  <ArrowsClockwise size={15} weight="light" />
                </button>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingTop: 18,
                  borderTop: '1px solid var(--hairline)',
                }}
              >
                <button type="button" className="btn btn-ghost" onClick={onFinish}>
                  Skip
                </button>
                <button type="button" className="btn btn-primary" onClick={() => go(1)}>
                  <span>Continue</span>
                  <ArrowRight size={15} weight="light" />
                </button>
              </div>
            </motion.div>
          )}

          {step === 1 && (
            <motion.form
              key="stage-1"
              onSubmit={handleAnalyze}
              variants={variants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={STAGE_SPRING}
              style={{ display: 'flex', flexDirection: 'column', gap: 18, padding: '12px 0' }}
            >
              <input
                className="spotlight-input"
                autoFocus
                placeholder="What are you studying?"
                value={focusArea}
                onChange={(e) => setFocusArea(e.target.value)}
                required
              />

              <input
                className="input"
                placeholder="Target format or rubric (e.g., Abitur, TMS, SAT, essay…)"
                value={examFormat}
                onChange={(e) => setExamFormat(e.target.value)}
              />

              <div style={{ position: 'relative' }}>
                <textarea
                  className="textarea"
                  style={{ minHeight: 156, paddingRight: 52 }}
                  placeholder="How do you think it works right now? (Drop any file anywhere to attach)"
                  value={rawReasoning}
                  onChange={(e) => setRawReasoning(e.target.value)}
                  required
                />
                <div style={{ position: 'absolute', right: 12, bottom: 12 }}>
                  <VoiceMicButton
                                  existingText={rawReasoning}
                    whisperStatus={whisperStatus}
                    disabled={analyzing}
                    onTranscript={(text) => setRawReasoning((prev) => appendDictation(prev, text))}
                  />
                </div>
              </div>

              <AttachmentStrip attachments={attachments} onRemove={onRemoveAttachment} />

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingTop: 18,
                  borderTop: '1px solid var(--hairline)',
                }}
              >
                <button type="button" className="btn btn-ghost" onClick={() => go(0)}>
                  <ArrowLeft size={15} weight="light" />
                  <span>Back</span>
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={analyzing || !focusArea.trim() || !rawReasoning.trim()}
                >
                  <Graph size={15} weight="light" />
                  <span>{analyzing ? 'Mapping…' : 'Map'}</span>
                </button>
              </div>
            </motion.form>
          )}

          {step === 2 && result && (
            <motion.div
              key="stage-2"
              initial={{ opacity: 0, rotateX: 8, scale: 0.96 }}
              animate={{ opacity: 1, rotateX: 0, scale: 1 }}
              exit={{ opacity: 0, rotateX: -6, scale: 0.97 }}
              transition={STAGE_SPRING}
              style={{ display: 'flex', flexDirection: 'column', gap: 20 }}
            >
              <div style={{ height: 300, borderBottom: '1px solid var(--hairline)', overflow: 'hidden' }}>
                <SandboxedCanvas title={focusArea} html={result.canvasHtml} height={300} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 28, padding: '4px 0' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <Crosshair size={16} weight="light" style={{ color: 'var(--label-2)' }} />
                    <span className="t-heading">Blind Spot</span>
                  </div>
                  <p className="t-body" style={{ color: 'var(--label-2)' }}>
                    {result.blindSpots?.[0] || result.baselineSummary}
                  </p>
                </div>

                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                    paddingLeft: 28,
                    borderLeft: '1px solid var(--hairline)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <Feather size={16} weight="light" style={{ color: 'var(--label-2)' }} />
                    <span className="t-heading">{examFormat || 'Shaped Output'}</span>
                  </div>
                  <p className="t-prose" style={{ fontSize: '0.92rem' }}>
                    {result.shapedOutput}
                  </p>
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingTop: 18,
                  borderTop: '1px solid var(--hairline)',
                }}
              >
                <button type="button" className="btn btn-ghost" onClick={() => go(1)}>
                  <ArrowLeft size={15} weight="light" />
                  <span>Edit</span>
                </button>
                <button type="button" className="btn btn-primary" onClick={onFinish}>
                  <span>Enter</span>
                  <ArrowRight size={15} weight="light" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 22 }}>
          <div className="step-dots" role="tablist" aria-label="Onboarding progress">
            {[0, 1, 2].map((idx) => (
              <button
                key={idx}
                type="button"
                className={`step-dot ${step === idx ? 'active' : idx < step ? 'done' : ''}`}
                onClick={() => {
                  if (idx <= 1 || result) go(idx);
                }}
                aria-label={`Step ${idx + 1}`}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
