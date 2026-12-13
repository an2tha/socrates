import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Wand2,
  Scale,
  BookOpen,
} from 'lucide-react';
import { SPRING_UI } from '../lib/springs';
import SandboxedCanvas from './SandboxedCanvas';
import VoiceMicButton from './VoiceMicButton';
import JudgementView from './JudgementView';

export default function TopicClassroom({
  topic,
  whisperStatus,
  onSaveTopic,
  onEvaluateCheckpoint,
  onShapeOutput,
  onJudgeEssay,
  onClarifyAnnotation,
}) {
  const [tab, setTab] = useState('board'); // 'board' | 'brief' | 'practice' | 'judgement'
  const [stepIdx, setStepIdx] = useState(topic?.currentStepIndex || 0);
  const [traceInput, setTraceInput] = useState('');
  const [checking, setChecking] = useState(false);

  const [rawPractice, setRawPractice] = useState(topic?.rawPracticeTrace || '');
  const [shapedDraft, setShapedDraft] = useState(topic?.shapedDraft || '');
  const [shaping, setShaping] = useState(false);
  const [shapeNotes, setShapeNotes] = useState([]);
  const [judging, setJudging] = useState(false);

  useEffect(() => {
    setStepIdx(topic?.currentStepIndex || 0);
    setRawPractice(topic?.rawPracticeTrace || '');
    setShapedDraft(topic?.shapedDraft || '');
    setShapeNotes([]);
    setTab('board');
  }, [topic?.id]);

  const steps = topic?.steps || [];
  const currentStep = steps[stepIdx] || steps[0];
  const savedCheckpoint = currentStep ? topic?.checkpoints?.[currentStep.id] : null;

  useEffect(() => {
    setTraceInput(savedCheckpoint?.userTrace || '');
  }, [currentStep?.id, topic?.id]);

  if (!topic) return null;

  function goToStep(nextIdx) {
    const clamped = Math.max(0, Math.min(steps.length - 1, nextIdx));
    setStepIdx(clamped);
    onSaveTopic({ ...topic, currentStepIndex: clamped });
  }

  async function handleCheckReasoning(e) {
    e.preventDefault();
    if (!traceInput.trim() || !currentStep || checking) return;
    setChecking(true);
    try {
      await onEvaluateCheckpoint({
        topicId: topic.id,
        topicTitle: topic.title,
        stepId: currentStep.id,
        stepTitle: currentStep.title,
        checkpointPrompt: currentStep.checkpointPrompt,
        expectedTrace: currentStep.expectedTrace,
        userTrace: traceInput.trim(),
      });
    } finally {
      setChecking(false);
    }
  }

  async function handleShape() {
    if (!rawPractice.trim() || shaping) return;
    setShaping(true);
    try {
      const res = await onShapeOutput({
        topicTitle: topic.title,
        examFormat: topic.examFormat,
        rubric: topic.rubric,
        rawTrace: rawPractice.trim(),
      });
      setShapedDraft(res.shapedDraft || '');
      setShapeNotes(res.structuralNotes || []);
      onSaveTopic({ ...topic, rawPracticeTrace: rawPractice, shapedDraft: res.shapedDraft || '' });
    } finally {
      setShaping(false);
    }
  }

  async function handleJudge() {
    const text = (shapedDraft || rawPractice).trim();
    if (!text || judging) return;
    setJudging(true);
    try {
      await onJudgeEssay({
        topicId: topic.id,
        topicTitle: topic.title,
        examFormat: topic.examFormat,
        rubric: topic.rubric,
        essayText: text,
      });
      setTab('judgement');
    } finally {
      setJudging(false);
    }
  }

  return (
    <div className="classroom-container">
      {/* Classroom top wayfinding bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="pill accent">{topic.examFormat}</span>
            {topic.source === 'offline-fallback' && <span className="pill amber">Offline Draft</span>}
          </div>
          <h1 className="t-title" style={{ marginTop: 6 }}>
            {topic.title}
          </h1>
        </div>

        <div className="segmented" role="tablist" aria-label="Classroom station">
          {[
            { id: 'board', label: 'Board' },
            { id: 'brief', label: 'Brief' },
            { id: 'practice', label: 'Output Shaping' },
            { id: 'judgement', label: 'Judgement' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              className={tab === item.id ? 'active' : ''}
              onClick={() => setTab(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {tab === 'board' && currentStep && (
          <motion.div
            key={`board-${currentStep.id}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={SPRING_UI}
            style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
          >
            {/* Centerpiece interactive 2D classroom board */}
            <SandboxedCanvas
              title={currentStep.title}
              subtitle={`Concept ${stepIdx + 1} of ${steps.length} · Interact with the diagram before writing your trace`}
              html={currentStep.canvasHtml}
              height={320}
            />

            {/* Quiet teacher note + step navigation (no chat log) */}
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  {steps.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      className={`pill ${idx === stepIdx ? 'accent' : topic.checkpoints?.[s.id] ? 'green' : ''}`}
                      style={{ border: 'none', cursor: 'pointer' }}
                      onClick={() => goToStep(idx)}
                    >
                      {idx + 1}. {s.title.slice(0, 22)}
                    </button>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="btn btn-icon"
                    disabled={stepIdx === 0}
                    onClick={() => goToStep(stepIdx - 1)}
                    aria-label="Previous concept"
                  >
                    <ChevronLeft size={15} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-icon"
                    disabled={stepIdx >= steps.length - 1}
                    onClick={() => goToStep(stepIdx + 1)}
                    aria-label="Next concept"
                  >
                    <ChevronRight size={15} />
                  </button>
                </div>
              </div>

              <p className="t-prose">{currentStep.explanation}</p>
            </div>

            {/* Desk notepad for reasoning trace checkpoint */}
            <form onSubmit={handleCheckReasoning} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                <div>
                  <div className="t-eyebrow">Your Reasoning Trace</div>
                  <p className="t-heading" style={{ marginTop: 3 }}>
                    {currentStep.checkpointPrompt}
                  </p>
                </div>
                <VoiceMicButton
                  whisperStatus={whisperStatus}
                  disabled={checking}
                  onTranscript={(text) => setTraceInput((prev) => (prev ? `${prev} ${text}` : text))}
                />
              </div>

              <textarea
                className="textarea"
                placeholder="Think it through in your own words — skip polish, show the causal link…"
                value={traceInput}
                onChange={(e) => setTraceInput(e.target.value)}
              />

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span className="t-caption">Struggle is required — Socratez nudges missing links instead of handing answers.</span>
                <button type="submit" className="btn btn-primary" disabled={checking || !traceInput.trim()}>
                  <Sparkles size={14} />
                  <span>{checking ? 'Checking trace…' : 'Check Reasoning'}</span>
                </button>
              </div>

              {/* In-place teacher margin note (never a scrolling chat thread) */}
              {savedCheckpoint && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={SPRING_UI}
                  style={{
                    marginTop: 4,
                    padding: '14px 16px',
                    borderRadius: 'var(--r-md)',
                    background:
                      savedCheckpoint.verdict === 'strong'
                        ? 'var(--status-green-bg)'
                        : savedCheckpoint.verdict === 'partial'
                          ? 'var(--status-amber-bg)'
                          : 'var(--status-red-bg)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 600, fontSize: '0.84rem' }}>
                    {savedCheckpoint.verdict === 'strong' ? <CheckCircle2 size={15} /> : <AlertTriangle size={15} />}
                    <span>
                      {savedCheckpoint.verdict === 'strong'
                        ? 'Strong Reasoning Trace'
                        : savedCheckpoint.verdict === 'partial'
                          ? 'Partial Link — Keep Digging'
                          : 'Gap Detected'}
                    </span>
                  </div>
                  <p className="t-body">{savedCheckpoint.feedback}</p>
                  {savedCheckpoint.followUpNudge && (
                    <p className="t-caption" style={{ color: 'var(--label)', fontWeight: 500 }}>
                      Nudge: {savedCheckpoint.followUpNudge}
                    </p>
                  )}
                </motion.div>
              )}
            </form>
          </motion.div>
        )}

        {tab === 'brief' && (
          <motion.div
            key="brief"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={SPRING_UI}
            className="card"
            style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <BookOpen size={16} style={{ color: 'var(--accent-text)' }} />
                <span className="t-heading">Topic Recall Brief</span>
              </div>
              <span className="t-caption">Saved as Markdown in your local vault</span>
            </div>
            <pre
              className="t-prose"
              style={{
                whiteSpace: 'pre-wrap',
                fontFamily: 'var(--font-prose)',
                fontSize: '0.98rem',
              }}
            >
              {topic.briefMarkdown}
            </pre>
          </motion.div>
        )}

        {tab === 'practice' && (
          <motion.div
            key="practice"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={SPRING_UI}
            style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
          >
            <div className="card-compact">
              <div className="t-eyebrow">Practice Prompt · {topic.examFormat}</div>
              <p className="t-prose" style={{ marginTop: 6 }}>
                {topic.practicePrompt}
              </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span className="t-heading">1. Raw Reasoning Trace</span>
                  <VoiceMicButton
                    whisperStatus={whisperStatus}
                    disabled={shaping}
                    onTranscript={(t) => setRawPractice((prev) => (prev ? `${prev} ${t}` : t))}
                  />
                </div>
                <textarea
                  className="textarea"
                  style={{ minHeight: 220 }}
                  placeholder="Write your unfiltered reasoning steps first…"
                  value={rawPractice}
                  onChange={(e) => setRawPractice(e.target.value)}
                />
                <button type="button" className="btn" onClick={handleShape} disabled={shaping || !rawPractice.trim()}>
                  <Wand2 size={14} />
                  <span>{shaping ? 'Shaping output…' : `Shape for ${topic.examFormat}`}</span>
                </button>
              </div>

              <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <span className="t-heading">2. {topic.examFormat} Draft</span>
                <textarea
                  className="textarea"
                  style={{ minHeight: 220, fontFamily: 'var(--font-prose)', fontSize: '0.96rem' }}
                  placeholder="Your shaped response appears here — refine it before Final Judgement…"
                  value={shapedDraft}
                  onChange={(e) => setShapedDraft(e.target.value)}
                />
                {shapeNotes.length > 0 && (
                  <ul style={{ paddingLeft: 18 }}>
                    {shapeNotes.map((n, i) => (
                      <li key={i} className="t-caption">
                        {n}
                      </li>
                    ))}
                  </ul>
                )}
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleJudge}
                  disabled={judging || !(shapedDraft || rawPractice).trim()}
                >
                  <Scale size={14} />
                  <span>{judging ? 'Judging against rubric…' : 'Run Final Judgement'}</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {tab === 'judgement' && (
          <motion.div
            key="judgement"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={SPRING_UI}
          >
            {topic.judgement ? (
              <JudgementView
                topicTitle={topic.title}
                examFormat={topic.examFormat}
                judgement={topic.judgement}
                onClarify={onClarifyAnnotation}
              />
            ) : (
              <div className="card" style={{ textAlign: 'center', padding: 40 }}>
                <p className="t-body" style={{ color: 'var(--label-2)', marginBottom: 14 }}>
                  Complete a draft in Output Shaping first to inspect inline cyan, yellow, and light-pink judgement
                  annotations.
                </p>
                <button type="button" className="btn btn-primary" onClick={() => setTab('practice')}>
                  Go to Output Shaping
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
