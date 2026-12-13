import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  CaretLeft,
  CaretRight,
  Sparkle,
  CheckCircle,
  Warning,
  Feather,
  Scales,
  BookOpen,
  Stack,
  PenNib,
} from '@phosphor-icons/react';
import SandboxedCanvas from './SandboxedCanvas';
import VoiceMicButton from './VoiceMicButton';
import JudgementView from './JudgementView';
import AttachmentStrip from './AttachmentStrip';

const BOARD_SPRING = {
  type: 'spring',
  bounce: 0,
  duration: 0.4,
};

export default function TopicClassroom({
  topic,
  whisperStatus,
  attachments,
  onRemoveAttachment,
  onSaveTopic,
  onEvaluateCheckpoint,
  onShapeOutput,
  onJudgeEssay,
  onClarifyAnnotation,
}) {
  const [tab, setTab] = useState('board');
  const [stepIdx, setStepIdx] = useState(topic?.currentStepIndex || 0);
  const [traceInput, setTraceInput] = useState('');
  const [checking, setChecking] = useState(false);

  const [rawPractice, setRawPractice] = useState(topic?.rawPracticeTrace || '');
  const [shapedDraft, setShapedDraft] = useState(topic?.shapedDraft || '');
  const [shaping, setShaping] = useState(false);
  const [judging, setJudging] = useState(false);

  useEffect(() => {
    setStepIdx(topic?.currentStepIndex || 0);
    setRawPractice(topic?.rawPracticeTrace || '');
    setShapedDraft(topic?.shapedDraft || '');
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
        attachments,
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
        attachments,
      });
      setShapedDraft(res.shapedDraft || '');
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
        attachments,
      });
      setTab('judgement');
    } finally {
      setJudging(false);
    }
  }

  return (
    <div className="classroom-container stage-3d">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <h1 className="t-title">{topic.title}</h1>

        <div className="segmented" role="tablist" aria-label="Station">
          {[
            { id: 'board', label: 'Board', Icon: Stack },
            { id: 'brief', label: 'Brief', Icon: BookOpen },
            { id: 'practice', label: 'Shape', Icon: PenNib },
            { id: 'judgement', label: 'Judge', Icon: Scales },
          ].map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              className={tab === id ? 'active' : ''}
              onClick={() => setTab(id)}
            >
              <Icon size={14} weight="light" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {tab === 'board' && currentStep && (
          <motion.div
            key={`board-${currentStep.id}`}
            initial={{ opacity: 0, rotateX: 6, y: 12, scale: 0.985, filter: 'blur(4px)' }}
            animate={{ opacity: 1, rotateX: 0, y: 0, scale: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, rotateX: -5, y: -10, scale: 0.985, filter: 'blur(4px)' }}
            transition={BOARD_SPRING}
            style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
          >
            <SandboxedCanvas title={currentStep.title} html={currentStep.canvasHtml} height={340} />

            {/* Minimal step bar + concise explanation */}
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div className="step-dots">
                  {steps.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      className={`step-dot ${idx === stepIdx ? 'active' : topic.checkpoints?.[s.id] ? 'done' : ''}`}
                      onClick={() => goToStep(idx)}
                      title={s.title}
                      aria-label={s.title}
                    />
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button
                    type="button"
                    className="btn btn-ghost btn-icon"
                    disabled={stepIdx === 0}
                    onClick={() => goToStep(stepIdx - 1)}
                    aria-label="Previous"
                  >
                    <CaretLeft size={16} weight="light" />
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-icon"
                    disabled={stepIdx >= steps.length - 1}
                    onClick={() => goToStep(stepIdx + 1)}
                    aria-label="Next"
                  >
                    <CaretRight size={16} weight="light" />
                  </button>
                </div>
              </div>

              <p className="t-prose">{currentStep.explanation}</p>
            </div>

            {/* Clean desk notepad */}
            <form onSubmit={handleCheckReasoning} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <p className="t-heading">{currentStep.checkpointPrompt}</p>

              <div style={{ position: 'relative' }}>
                <textarea
                  className="textarea"
                  style={{ paddingRight: 54 }}
                  placeholder="Your reasoning trace…"
                  value={traceInput}
                  onChange={(e) => setTraceInput(e.target.value)}
                />
                <div style={{ position: 'absolute', right: 12, bottom: 12 }}>
                  <VoiceMicButton
                    whisperStatus={whisperStatus}
                    disabled={checking}
                    onTranscript={(text) => setTraceInput((prev) => (prev ? `${prev} ${text}` : text))}
                  />
                </div>
              </div>

              <AttachmentStrip attachments={attachments} onRemove={onRemoveAttachment} />

              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="submit" className="btn btn-primary" disabled={checking || !traceInput.trim()}>
                  <Sparkle size={14} weight="light" />
                  <span>{checking ? 'Checking…' : 'Check'}</span>
                </button>
              </div>

              {savedCheckpoint && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={BOARD_SPRING}
                  style={{
                    padding: '13px 15px',
                    borderRadius: 'var(--r-md)',
                    background:
                      savedCheckpoint.verdict === 'strong'
                        ? 'var(--status-green-bg)'
                        : savedCheckpoint.verdict === 'partial'
                          ? 'var(--status-amber-bg)'
                          : 'var(--status-red-bg)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 5,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 600, fontSize: '0.84rem' }}>
                    {savedCheckpoint.verdict === 'strong' ? <CheckCircle size={16} weight="light" /> : <Warning size={16} weight="light" />}
                    <span>{savedCheckpoint.feedback}</span>
                  </div>
                  {savedCheckpoint.followUpNudge && (
                    <p className="t-caption" style={{ color: 'var(--label)' }}>
                      {savedCheckpoint.followUpNudge}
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
            initial={{ opacity: 0, rotateX: 6, y: 10 }}
            animate={{ opacity: 1, rotateX: 0, y: 0 }}
            exit={{ opacity: 0, rotateX: -5, y: -8 }}
            transition={BOARD_SPRING}
            className="card"
          >
            <pre className="t-prose" style={{ whiteSpace: 'pre-wrap', fontFamily: 'var(--font-prose)' }}>
              {topic.briefMarkdown}
            </pre>
          </motion.div>
        )}

        {tab === 'practice' && (
          <motion.div
            key="practice"
            initial={{ opacity: 0, rotateX: 6, y: 10 }}
            animate={{ opacity: 1, rotateX: 0, y: 0 }}
            exit={{ opacity: 0, rotateX: -5, y: -8 }}
            transition={BOARD_SPRING}
            style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
          >
            <div className="card-compact">
              <p className="t-prose">{topic.practicePrompt}</p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <span className="t-heading">Raw Trace</span>
                <div style={{ position: 'relative', flex: 1 }}>
                  <textarea
                    className="textarea"
                    style={{ minHeight: 220, paddingRight: 52 }}
                    placeholder="Unfiltered thoughts…"
                    value={rawPractice}
                    onChange={(e) => setRawPractice(e.target.value)}
                  />
                  <div style={{ position: 'absolute', right: 10, bottom: 10 }}>
                    <VoiceMicButton
                      whisperStatus={whisperStatus}
                      disabled={shaping}
                      onTranscript={(t) => setRawPractice((prev) => (prev ? `${prev} ${t}` : t))}
                    />
                  </div>
                </div>
                <button type="button" className="btn" onClick={handleShape} disabled={shaping || !rawPractice.trim()}>
                  <Feather size={14} weight="light" />
                  <span>{shaping ? 'Shaping…' : topic.examFormat || 'Shape'}</span>
                </button>
              </div>

              <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <span className="t-heading">{topic.examFormat || 'Draft'}</span>
                <textarea
                  className="textarea"
                  style={{ minHeight: 220, fontFamily: 'var(--font-prose)', fontSize: '0.96rem' }}
                  placeholder="Shaped output…"
                  value={shapedDraft}
                  onChange={(e) => setShapedDraft(e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleJudge}
                  disabled={judging || !(shapedDraft || rawPractice).trim()}
                >
                  <Scales size={14} weight="light" />
                  <span>{judging ? 'Judging…' : 'Judge'}</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {tab === 'judgement' && (
          <motion.div
            key="judgement"
            initial={{ opacity: 0, rotateX: 6, y: 10 }}
            animate={{ opacity: 1, rotateX: 0, y: 0 }}
            exit={{ opacity: 0, rotateX: -5, y: -8 }}
            transition={BOARD_SPRING}
          >
            {topic.judgement ? (
              <JudgementView
                topicTitle={topic.title}
                examFormat={topic.examFormat}
                judgement={topic.judgement}
                onClarify={onClarifyAnnotation}
              />
            ) : (
              <div className="card" style={{ textAlign: 'center', padding: 48, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
                <Scales size={28} weight="light" style={{ color: 'var(--label-3)' }} />
                <button type="button" className="btn btn-primary" onClick={() => setTab('practice')}>
                  Shape a Draft First
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
