import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, CheckCircle2, AlertCircle, ArrowRight, RefreshCw, Compass } from 'lucide-react';
import { SPRING_UI } from '../lib/springs';
import SandboxedCanvas from './SandboxedCanvas';
import VoiceMicButton from './VoiceMicButton';

const EXAM_FORMATS = ['Abitur', 'TMS Aufgaben', 'SAT', 'University Essay', 'Custom Rubric'];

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
  const [step, setStep] = useState(0); // 0: Meta, 1: Focus + Reasoning Trace, 2: Visual Model & Output Shaping
  const [focusArea, setFocusArea] = useState(profile?.focusArea || '');
  const [examFormat, setExamFormat] = useState(profile?.defaultExamFormat || 'Abitur');
  const [rawReasoning, setRawReasoning] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  async function handleAnalyze(e) {
    e.preventDefault();
    if (!focusArea.trim() || !rawReasoning.trim()) return;
    setAnalyzing(true);
    setError('');
    try {
      const res = await onAnalyze({
        focusArea: focusArea.trim(),
        examFormat,
        rawReasoning: rawReasoning.trim(),
      });
      setResult(res);
      setStep(2);
    } catch (err) {
      setError(err.message || 'Could not map reasoning model.');
    } finally {
      setAnalyzing(false);
    }
  }

  return (
    <div className="content-scroll">
      <div className="classroom-container" style={{ maxWidth: 780, paddingTop: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div className="t-eyebrow">Welcome to Socratez</div>
            <h1 className="t-display" style={{ marginTop: 4 }}>
              Maximum learning, honest struggle.
            </h1>
          </div>
          <button type="button" className="btn btn-ghost" onClick={onFinish}>
            Skip to Classroom
          </button>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          {['1. Studio Setup', '2. Quick-Win Baseline', '3. Your Reasoning Model'].map((label, idx) => (
            <button
              key={label}
              type="button"
              className={`pill ${step === idx ? 'accent' : ''}`}
              style={{ border: 'none', cursor: idx <= (result ? 2 : 1) ? 'pointer' : 'default' }}
              onClick={() => {
                if (idx <= 1 || result) setStep(idx);
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {step === 0 && (
            <motion.div
              key="onboard-0"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={SPRING_UI}
              className="card"
              style={{ display: 'flex', flexDirection: 'column', gap: 22 }}
            >
              <div>
                <div className="t-heading">Appearance</div>
                <p className="t-caption" style={{ marginTop: 2, marginBottom: 10 }}>
                  Follows macOS by default, or pick your preferred classroom lighting.
                </p>
                <div className="segmented">
                  {['system', 'light', 'dark'].map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      className={(profile?.appearance || 'system') === mode ? 'active' : ''}
                      onClick={() => onAppearanceChange(mode)}
                    >
                      {mode.charAt(0).toUpperCase() + mode.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ borderTop: '1px solid var(--separator)', paddingTop: 18 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                  <div>
                    <div className="t-heading">Antigravity SDK</div>
                    <p className="t-caption" style={{ marginTop: 2 }}>
                      Connects directly to your local Antigravity runtime for research, reasoning checks, and rumination.
                    </p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className={`pill ${sdkStatus?.connected ? 'green' : 'amber'}`}>
                      {sdkStatus?.connected ? <CheckCircle2 size={13} /> : <AlertCircle size={13} />}
                      {sdkStatus?.connected ? 'Connected' : 'Offline Fallback'}
                    </span>
                    <button type="button" className="btn btn-icon" onClick={onRecheckSdk} aria-label="Recheck Antigravity SDK">
                      <RefreshCw size={14} />
                    </button>
                  </div>
                </div>

                <div style={{ marginTop: 12, display: 'grid', gridTemplateColumns: '1fr 160px', gap: 10 }}>
                  <label style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                    <span className="t-caption">Model</span>
                    <select
                      className="select"
                      value={profile?.sdk?.model || 'gemini-4-neon-medium'}
                      onChange={(e) => onProfileUpdate({ sdk: { model: e.target.value } })}
                    >
                      {(sdkStatus?.models || [{ id: 'gemini-4-neon-medium', label: 'Gemini 4 Neon (Medium)' }]).map(
                        (m) => (
                          <option key={m.id} value={m.id}>
                            {m.label}
                          </option>
                        )
                      )}
                    </select>
                  </label>
                  <label style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                    <span className="t-caption">Reasoning Effort</span>
                    <select
                      className="select"
                      value={profile?.sdk?.effort || 'medium'}
                      onChange={(e) => onProfileUpdate({ sdk: { effort: e.target.value } })}
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                  </label>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-primary" onClick={() => setStep(1)}>
                  <span>Continue to Quick Win</span>
                  <ArrowRight size={15} />
                </button>
              </div>
            </motion.div>
          )}

          {step === 1 && (
            <motion.form
              key="onboard-1"
              onSubmit={handleAnalyze}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={SPRING_UI}
              className="card"
              style={{ display: 'flex', flexDirection: 'column', gap: 18 }}
            >
              <div>
                <div className="t-heading">Quick Win: Map your baseline</div>
                <p className="t-caption" style={{ marginTop: 3 }}>
                  Pick one concept you are studying right now and write a rough, unfiltered reasoning trace. No polish
                  needed.
                </p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 210px', gap: 12 }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <span className="t-caption">Current Focus Area</span>
                  <input
                    className="input"
                    placeholder="e.g., Action potentials in neurons, Kant's categorical imperative…"
                    value={focusArea}
                    onChange={(e) => setFocusArea(e.target.value)}
                    required
                  />
                </label>

                <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <span className="t-caption">Target Output Format</span>
                  <select className="select" value={examFormat} onChange={(e) => setExamFormat(e.target.value)}>
                    {EXAM_FORMATS.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span className="t-caption">Your Raw Reasoning Trace (how you currently think it works)</span>
                  <VoiceMicButton
                    whisperStatus={whisperStatus}
                    disabled={analyzing}
                    onTranscript={(text) => setRawReasoning((prev) => (prev ? `${prev} ${text}` : text))}
                  />
                </div>
                <textarea
                  className="textarea"
                  style={{ minHeight: 120 }}
                  placeholder="Dump your raw intuition here — e.g. 'Sodium rushes in once threshold is crossed, which flips the voltage, then potassium resets it, though I am fuzzy on why it can't fire backwards…'"
                  value={rawReasoning}
                  onChange={(e) => setRawReasoning(e.target.value)}
                  required
                />
              </label>

              {error && <div className="pill red">{error}</div>}

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <button type="button" className="btn btn-ghost" onClick={() => setStep(0)}>
                  Back
                </button>
                <button type="submit" className="btn btn-primary" disabled={analyzing || !focusArea.trim() || !rawReasoning.trim()}>
                  <Sparkles size={15} />
                  <span>{analyzing ? 'Mapping your reasoning model…' : 'Map Reasoning Model'}</span>
                </button>
              </div>
            </motion.form>
          )}

          {step === 2 && result && (
            <motion.div
              key="onboard-2"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={SPRING_UI}
              style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
            >
              <SandboxedCanvas
                title={`${focusArea} — Your Reasoning Model`}
                subtitle="Interactive 2D diagram built from your raw trace · Click nodes or toggle Gap view"
                html={result.canvasHtml}
                height={300}
              />

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <div className="card-compact" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div className="t-eyebrow">Baseline Assessment</div>
                  <p className="t-body">{result.baselineSummary}</p>
                  {result.blindSpots?.length > 0 && (
                    <div>
                      <div className="t-caption" style={{ fontWeight: 600, marginBottom: 4 }}>
                        Missing Traces to Practice
                      </div>
                      <ul style={{ paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 4 }}>
                        {result.blindSpots.map((b, i) => (
                          <li key={i} className="t-body" style={{ color: 'var(--label-2)' }}>
                            {b}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                <div className="card-compact" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div className="t-eyebrow">Output Shaping ({examFormat})</div>
                  <p className="t-prose" style={{ fontSize: '0.94rem' }}>
                    {result.shapedOutput}
                  </p>
                  <div
                    style={{
                      marginTop: 'auto',
                      padding: '10px 12px',
                      borderRadius: 'var(--r-sm)',
                      background: 'var(--accent-tint)',
                      color: 'var(--accent-text)',
                      fontSize: '0.84rem',
                    }}
                  >
                    <strong>Struggle prompt:</strong> {result.socraticNudge}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span className="pill green">
                  <Compass size={13} /> Added initial traces to your Knowledge Graph
                </span>
                <button type="button" className="btn btn-primary" onClick={onFinish}>
                  <span>Enter Classroom</span>
                  <ArrowRight size={15} />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
