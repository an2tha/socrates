import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Sun,
  Moon,
  Monitor,
  Cpu,
  RefreshCw,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  Target,
  Wand2,
} from 'lucide-react';
import SandboxedCanvas from './SandboxedCanvas';
import VoiceMicButton from './VoiceMicButton';

const FORMATS = ['Abitur', 'TMS', 'SAT', 'Essay'];

const STAGE_SPRING = {
  type: 'spring',
  bounce: 0,
  duration: 0.44,
};

function getStageVariants(dir) {
  return {
    initial: {
      opacity: 0,
      x: dir > 0 ? 54 : -54,
      rotateY: dir > 0 ? 11 : -11,
      scale: 0.96,
      filter: 'blur(6px)',
    },
    animate: {
      opacity: 1,
      x: 0,
      rotateY: 0,
      scale: 1,
      filter: 'blur(0px)',
    },
    exit: {
      opacity: 0,
      x: dir > 0 ? -54 : 54,
      rotateY: dir > 0 ? -11 : 11,
      scale: 0.96,
      filter: 'blur(6px)',
    },
  };
}

export default function OnboardingFlow({
  profile,
  sdkStatus,
  whisperStatus,
  onAppearanceChange,
  onProfileUpdate,
  onRecheckSdk,
  onAnalyze,
  onFinish,
}) {
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [focusArea, setFocusArea] = useState(profile?.focusArea || '');
  const [examFormat, setExamFormat] = useState(profile?.defaultExamFormat || 'Abitur');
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
        examFormat,
        rawReasoning: rawReasoning.trim(),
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
      <div style={{ width: '100%', maxWidth: step === 2 ? 820 : 620, transition: 'max-width 360ms cubic-bezier(0.32, 0.72, 0, 1)' }}>
        <AnimatePresence mode="wait" custom={dir}>
          {step === 0 && (
            <motion.div
              key="stage-0"
              variants={variants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={STAGE_SPRING}
              className="card"
              style={{ display: 'flex', flexDirection: 'column', gap: 24, padding: '28px 30px' }}
            >
              {/* Visual theme cards instead of dry text */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
                {[
                  { id: 'system', label: 'Auto', Icon: Monitor, preview: 'split' },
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
                            <div style={{ flex: 1, background: '#f7f5f0', padding: 8, display: 'flex', flexDirection: 'column', gap: 4 }}>
                              <div style={{ width: '65%', height: 2, background: '#141413' }} />
                              <div style={{ width: '45%', height: 1, background: 'rgba(20,20,19,0.35)' }} />
                            </div>
                            <div style={{ flex: 1, background: '#161513', padding: 8, display: 'flex', flexDirection: 'column', gap: 4 }}>
                              <div style={{ width: '65%', height: 2, background: '#f2efe9' }} />
                              <div style={{ width: '45%', height: 1, background: 'rgba(242,239,233,0.35)' }} />
                            </div>
                          </>
                        ) : (
                          <div
                            style={{
                              flex: 1,
                              background: preview === 'light' ? '#f7f5f0' : '#161513',
                              padding: 10,
                              display: 'flex',
                              flexDirection: 'column',
                              justifyContent: 'center',
                              gap: 5,
                            }}
                          >
                            <div style={{ width: '48%', height: 2, background: preview === 'light' ? '#141413' : '#f2efe9' }} />
                            <div style={{ width: '76%', height: 1, background: preview === 'light' ? 'rgba(20,20,19,0.28)' : 'rgba(242,239,233,0.28)' }} />
                            <div style={{ width: '62%', height: 1, background: preview === 'light' ? 'rgba(20,20,19,0.28)' : 'rgba(242,239,233,0.28)' }} />
                          </div>
                        )}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.84rem', fontWeight: 500 }}>
                        <Icon size={14} />
                        <span>{label}</span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Single clean Antigravity row */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '12px 14px',
                  borderRadius: 'var(--r-md)',
                  background: 'var(--bg-input)',
                  border: '1px solid var(--hairline)',
                }}
              >
                <Cpu size={17} style={{ color: 'var(--accent-text)', flexShrink: 0 }} />
                <span className={`status-dot ${sdkStatus?.connected ? 'green' : 'amber'}`} />
                <select
                  className="select"
                  style={{ border: 'none', background: 'transparent', padding: '4px 6px', flex: 1 }}
                  value={profile?.sdk?.model || 'gemini-4-neon-medium'}
                  onChange={(e) => onProfileUpdate({ sdk: { model: e.target.value } })}
                  aria-label="Antigravity model"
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
                  aria-label="Check Antigravity connection"
                  title="Check connection"
                >
                  <RefreshCw size={14} />
                </button>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <button type="button" className="btn btn-ghost" onClick={onFinish}>
                  Skip
                </button>
                <button type="button" className="btn btn-primary" onClick={() => go(1)}>
                  <span>Continue</span>
                  <ArrowRight size={15} />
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
              className="card"
              style={{ display: 'flex', flexDirection: 'column', gap: 20, padding: '28px 30px' }}
            >
              <input
                className="spotlight-input"
                autoFocus
                placeholder="What are you studying?"
                value={focusArea}
                onChange={(e) => setFocusArea(e.target.value)}
                required
              />

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                <div className="segmented" role="radiogroup" aria-label="Output format">
                  {FORMATS.map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      className={examFormat === fmt ? 'active' : ''}
                      onClick={() => setExamFormat(fmt)}
                    >
                      {fmt}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ position: 'relative' }}>
                <textarea
                  className="textarea"
                  style={{ minHeight: 148, paddingRight: 54 }}
                  placeholder="How do you think it works right now?"
                  value={rawReasoning}
                  onChange={(e) => setRawReasoning(e.target.value)}
                  required
                />
                <div style={{ position: 'absolute', right: 12, bottom: 12 }}>
                  <VoiceMicButton
                    whisperStatus={whisperStatus}
                    disabled={analyzing}
                    onTranscript={(text) => setRawReasoning((prev) => (prev ? `${prev} ${text}` : text))}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <button type="button" className="btn btn-ghost" onClick={() => go(0)}>
                  <ArrowLeft size={15} />
                  <span>Back</span>
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={analyzing || !focusArea.trim() || !rawReasoning.trim()}
                >
                  <Sparkles size={15} />
                  <span>{analyzing ? 'Mapping…' : 'Map'}</span>
                </button>
              </div>
            </motion.form>
          )}

          {step === 2 && result && (
            <motion.div
              key="stage-2"
              initial={{ opacity: 0, rotateX: 10, scale: 0.94, filter: 'blur(6px)' }}
              animate={{ opacity: 1, rotateX: 0, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, rotateX: -8, scale: 0.96 }}
              transition={STAGE_SPRING}
              style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
            >
              <SandboxedCanvas title={focusArea} html={result.canvasHtml} height={310} />

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <div className="card-compact" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7, color: 'var(--accent-text)' }}>
                    <Target size={15} />
                    <span className="t-heading">Blind Spot</span>
                  </div>
                  <p className="t-body" style={{ color: 'var(--label-2)' }}>
                    {result.blindSpots?.[0] || result.baselineSummary}
                  </p>
                </div>

                <div className="card-compact" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7, color: 'var(--accent-text)' }}>
                    <Wand2 size={15} />
                    <span className="t-heading">{examFormat}</span>
                  </div>
                  <p className="t-prose" style={{ fontSize: '0.92rem' }}>
                    {result.shapedOutput}
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <button type="button" className="btn btn-ghost" onClick={() => go(1)}>
                  <ArrowLeft size={15} />
                  <span>Edit</span>
                </button>
                <button type="button" className="btn btn-primary" onClick={onFinish}>
                  <span>Enter</span>
                  <ArrowRight size={15} />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Minimal dot indicator — zero text pills */}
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
