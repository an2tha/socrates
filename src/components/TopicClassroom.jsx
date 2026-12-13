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
} from '@phosphor-icons/react';
import { SPRING_UI } from '../lib/springs';
import SandboxedCanvas from './SandboxedCanvas';
import VoiceMicButton from './VoiceMicButton';
import JudgementView from './JudgementView';
import AttachmentStrip from './AttachmentStrip';

export default function TopicClassroom({
  topic,
  tab = 'board',
  onTabChange,
  whisperStatus,
  attachments,
  onRemoveAttachment,
  onSaveTopic,
  onEvaluateCheckpoint,
  onShapeOutput,
  onJudgeEssay,
  onClarifyAnnotation,
}) {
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
  }, [topic?.id]);

  const steps = topic?.steps || [];
  const currentStep = steps[stepIdx] || steps[0];
  const savedCheckpoint = currentStep ? topic?.checkpoints?.[currentStep.id] : null;

  useEffect(() => {
    setTraceInput(savedCheckpoint?.userTrace || '');
  }, [currentStep?.id, topic?.id]);

  if (!topic) return null;

  const activeTab = tab || 'board';
  const isBoard = activeTab === 'board';
  const isBrief = activeTab === 'brief';
  const isShape = activeTab === 'practice' || activeTab === 'shape';
  const isJudge = activeTab === 'judgement' || activeTab === 'judge';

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
      onTabChange?.(activeTab === 'shape' ? 'judge' : 'judgement');
    } finally {
      setJudging(false);
    }
  }

  return (
    <div
      className="stage-3d"
      style={{
        height: '100%',
        width: '100%',
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      <AnimatePresence mode="wait">
        {isBoard && currentStep && (
          <motion.div
            key={`board-${currentStep.id}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={SPRING_UI}
            style={{
              height: '100%',
              minHeight: 0,
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
          >
            {/* Top (~52%): Full-bleed interactive canvas */}
            <div
              style={{
                flex: '0 0 52%',
                minHeight: 0,
                borderBottom: '1px solid var(--hairline)',
                overflow: 'hidden',
              }}
            >
              <SandboxedCanvas title={currentStep.title} html={currentStep.canvasHtml} />
            </div>

            {/* Bottom (~48%): Clean two-column hairline split */}
            <div
              style={{
                flex: '1 1 48%',
                minHeight: 0,
                display: 'flex',
                overflow: 'hidden',
              }}
            >
              {/* Left (~44%): Step dots + carets + step title & explanation */}
              <div
                style={{
                  flex: '0 0 44%',
                  minWidth: 0,
                  minHeight: 0,
                  borderRight: '1px solid var(--hairline)',
                  padding: '16px 22px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  overflowY: 'auto',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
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
                  <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon"
                      disabled={stepIdx === 0}
                      onClick={() => goToStep(stepIdx - 1)}
                      aria-label="Previous step"
                    >
                      <CaretLeft size={15} weight="light" />
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon"
                      disabled={stepIdx >= steps.length - 1}
                      onClick={() => goToStep(stepIdx + 1)}
                      aria-label="Next step"
                    >
                      <CaretRight size={15} weight="light" />
                    </button>
                  </div>
                </div>

                <h2 className="t-heading" style={{ fontSize: '0.98rem' }}>
                  {currentStep.title}
                </h2>

                <p className="t-body" style={{ color: 'var(--label-2)' }}>
                  {currentStep.explanation}
                </p>
              </div>

              {/* Right (~56%): Checkpoint prompt + reasoning trace + Check + feedback */}
              <form
                onSubmit={handleCheckReasoning}
                style={{
                  flex: '1 1 56%',
                  minWidth: 0,
                  minHeight: 0,
                  padding: '16px 22px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  overflowY: 'auto',
                }}
              >
                <p className="t-heading" style={{ fontSize: '0.88rem', flexShrink: 0 }}>
                  {currentStep.checkpointPrompt}
                </p>

                <div style={{ position: 'relative', flex: '1 1 auto', minHeight: 76, display: 'flex' }}>
                  <textarea
                    className="textarea"
                    style={{
                      flex: 1,
                      height: '100%',
                      minHeight: 76,
                      paddingRight: 48,
                    }}
                    placeholder="Write your reasoning trace…"
                    value={traceInput}
                    onChange={(e) => setTraceInput(e.target.value)}
                  />
                  <div style={{ position: 'absolute', right: 10, bottom: 10 }}>
                    <VoiceMicButton
                      whisperStatus={whisperStatus}
                      disabled={checking}
                      onTranscript={(text) => setTraceInput((prev) => (prev ? `${prev} ${text}` : text))}
                    />
                  </div>
                </div>

                {attachments?.length > 0 && (
                  <div style={{ flexShrink: 0 }}>
                    <AttachmentStrip attachments={attachments} onRemove={onRemoveAttachment} />
                  </div>
                )}

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', flexShrink: 0 }}>
                  <button type="submit" className="btn btn-primary" disabled={checking || !traceInput.trim()}>
                    <Sparkle size={14} weight="light" />
                    <span>{checking ? 'Checking…' : 'Check'}</span>
                  </button>
                </div>

                {savedCheckpoint && (
                  <motion.div
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={SPRING_UI}
                    style={{
                      flexShrink: 0,
                      padding: '10px 12px',
                      borderRadius: 'var(--r-md)',
                      background:
                        savedCheckpoint.verdict === 'strong'
                          ? 'var(--status-green-bg)'
                          : savedCheckpoint.verdict === 'partial'
                            ? 'var(--status-amber-bg)'
                            : 'var(--status-red-bg)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 600, fontSize: '0.82rem' }}>
                      {savedCheckpoint.verdict === 'strong' ? (
                        <CheckCircle size={15} weight="light" />
                      ) : (
                        <Warning size={15} weight="light" />
                      )}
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
            </div>
          </motion.div>
        )}

        {isBrief && (
          <motion.div
            key="brief"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={SPRING_UI}
            style={{
              height: '100%',
              minHeight: 0,
              overflowY: 'auto',
            }}
          >
            <article
              style={{
                maxWidth: 680,
                margin: '0 auto',
                padding: '36px 28px',
              }}
            >
              <pre
                className="t-prose"
                style={{
                  whiteSpace: 'pre-wrap',
                  fontFamily: 'var(--font-ui)',
                  margin: 0,
                }}
              >
                {topic.briefMarkdown}
              </pre>
            </article>
          </motion.div>
        )}

        {isShape && (
          <motion.div
            key="practice"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={SPRING_UI}
            style={{
              height: '100%',
              minHeight: 0,
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
          >
            {/* Prompt strip separated by 1px hairline */}
            {topic.practicePrompt && (
              <div
                style={{
                  flexShrink: 0,
                  padding: '14px 24px',
                  borderBottom: '1px solid var(--hairline)',
                }}
              >
                <p className="t-body" style={{ color: 'var(--label)' }}>
                  {topic.practicePrompt}
                </p>
              </div>
            )}

            {/* 50/50 vertical hairline split */}
            <div
              style={{
                flex: 1,
                minHeight: 0,
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                overflow: 'hidden',
              }}
            >
              {/* Left: Raw Trace */}
              <div
                style={{
                  borderRight: '1px solid var(--hairline)',
                  padding: '18px 24px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  minHeight: 0,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
                  <span className="t-heading">Raw Trace</span>
                  <span className="t-caption">Unfiltered thinking</span>
                </div>

                <div style={{ position: 'relative', flex: 1, minHeight: 0, display: 'flex' }}>
                  <textarea
                    className="textarea"
                    style={{
                      flex: 1,
                      height: '100%',
                      paddingRight: 48,
                    }}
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

                {attachments?.length > 0 && (
                  <div style={{ flexShrink: 0 }}>
                    <AttachmentStrip attachments={attachments} onRemove={onRemoveAttachment} />
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end', flexShrink: 0 }}>
                  <button type="button" className="btn" onClick={handleShape} disabled={shaping || !rawPractice.trim()}>
                    <Feather size={14} weight="light" />
                    <span>{shaping ? 'Shaping…' : topic.examFormat ? `Shape for ${topic.examFormat}` : 'Shape'}</span>
                  </button>
                </div>
              </div>

              {/* Right: Shaped Draft */}
              <div
                style={{
                  padding: '18px 24px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  minHeight: 0,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
                  <span className="t-heading">{topic.examFormat || 'Shaped Draft'}</span>
                  <span className="t-caption">Ready for Socrates</span>
                </div>

                <textarea
                  className="textarea"
                  style={{
                    flex: 1,
                    height: '100%',
                    fontFamily: 'var(--font-ui)',
                    fontSize: '0.94rem',
                    lineHeight: 1.65,
                  }}
                  placeholder="Shaped output…"
                  value={shapedDraft}
                  onChange={(e) => setShapedDraft(e.target.value)}
                />

                <div style={{ display: 'flex', justifyContent: 'flex-end', flexShrink: 0 }}>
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
            </div>
          </motion.div>
        )}

        {isJudge && (
          <motion.div
            key="judgement"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={SPRING_UI}
            style={{
              height: '100%',
              minHeight: 0,
              overflow: 'hidden',
            }}
          >
            {topic.judgement ? (
              <JudgementView
                topicTitle={topic.title}
                examFormat={topic.examFormat}
                judgement={topic.judgement}
                onClarify={onClarifyAnnotation}
              />
            ) : (
              <div
                style={{
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 12,
                  padding: 32,
                }}
              >
                <Scales size={28} weight="light" style={{ color: 'var(--label-3)' }} />
                <p className="t-caption">No judgement yet for this topic.</p>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => onTabChange?.(activeTab === 'judge' ? 'shape' : 'practice')}
                >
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
