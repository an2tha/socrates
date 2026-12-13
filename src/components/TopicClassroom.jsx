import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CaretLeft,
  CheckCircle,
  Feather,
  LockSimple,
  PenNib,
  Scales,
  Sparkle,
  Warning,
} from '@phosphor-icons/react';
import { SPRING_UI } from '../lib/springs';
import SandboxedCanvas from './SandboxedCanvas';
import VoiceMicButton from './VoiceMicButton';
import JudgementView from './JudgementView';
import AttachmentStrip from './AttachmentStrip';

const SLIDE_VARIANTS = {
  enter: (direction) => ({
    opacity: 0,
    x: direction >= 0 ? 28 : -28,
  }),
  center: {
    opacity: 1,
    x: 0,
  },
  exit: (direction) => ({
    opacity: 0,
    x: direction >= 0 ? -28 : 28,
  }),
};

function computeMastery(topic) {
  const steps = topic?.steps || [];
  const isStepMastered = (stepId) => topic?.checkpoints?.[stepId]?.verdict === 'strong';
  const firstUnmasteredIdx = steps.findIndex((s) => !isStepMastered(s.id));
  const allMastered = steps.length > 0 && firstUnmasteredIdx === -1;
  const highestUnlockedIndex =
    steps.length === 0 ? 0 : allMastered ? steps.length - 1 : firstUnmasteredIdx;
  return { steps, isStepMastered, allMastered, highestUnlockedIndex };
}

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
  const initialMastery = computeMastery(topic);

  const [stepIdx, setStepIdx] = useState(() =>
    Math.min(topic?.currentStepIndex || 0, initialMastery.highestUnlockedIndex)
  );
  const [direction, setDirection] = useState(1);
  const [phase, setPhase] = useState(() => (initialMastery.allMastered ? 'post' : 'learn'));
  const [postTab, setPostTab] = useState(() => (topic?.judgement ? 'judge' : 'brief'));

  const [traceInput, setTraceInput] = useState('');
  const [checking, setChecking] = useState(false);

  const [rawPractice, setRawPractice] = useState(topic?.rawPracticeTrace || '');
  const [shapedDraft, setShapedDraft] = useState(topic?.shapedDraft || '');
  const [shaping, setShaping] = useState(false);
  const [judging, setJudging] = useState(false);

  useEffect(() => {
    const next = computeMastery(topic);
    const clampedIdx = Math.min(topic?.currentStepIndex || 0, next.highestUnlockedIndex);
    setStepIdx(clampedIdx);
    setDirection(1);
    setPhase(next.allMastered ? 'post' : 'learn');
    setPostTab(topic?.judgement ? 'judge' : 'brief');
    setRawPractice(topic?.rawPracticeTrace || '');
    setShapedDraft(topic?.shapedDraft || '');
  }, [topic?.id]);

  const { steps, isStepMastered, allMastered, highestUnlockedIndex } = computeMastery(topic);

  const safeStepIdx = Math.max(0, Math.min(stepIdx, highestUnlockedIndex));
  const currentStep = steps[safeStepIdx] || steps[0];
  const savedCheckpoint = currentStep ? topic?.checkpoints?.[currentStep.id] : null;
  const currentMastered = currentStep ? isStepMastered(currentStep.id) : false;
  const isLastStep = steps.length > 0 && safeStepIdx === steps.length - 1;

  useEffect(() => {
    setTraceInput(savedCheckpoint?.userTrace || '');
  }, [currentStep?.id, topic?.id]);

  if (!topic) return null;

  // Enforce mastery gate: Post-Mastery is only reachable when all chunks are mastered
  const effectivePhase = allMastered ? phase : 'learn';

  function goToStep(nextIdx) {
    if (nextIdx < 0 || nextIdx > highestUnlockedIndex || nextIdx === safeStepIdx) return;
    setDirection(nextIdx > safeStepIdx ? 1 : -1);
    setStepIdx(nextIdx);
    onSaveTopic({ ...topic, currentStepIndex: nextIdx });
  }

  function handleAdvance() {
    if (!currentMastered) return;
    if (isLastStep) {
      if (allMastered) {
        setDirection(1);
        setPhase('post');
      }
      return;
    }
    goToStep(safeStepIdx + 1);
  }

  function handleReviewBoard() {
    setDirection(-1);
    setPhase('learn');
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
      setPostTab('judge');
    } finally {
      setJudging(false);
    }
  }

  return (
    <div
      style={{
        height: '100%',
        width: '100%',
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      <AnimatePresence mode="wait" custom={direction}>
        {effectivePhase === 'learn' ? (
          <motion.div
            key="phase-learn"
            custom={direction}
            variants={SLIDE_VARIANTS}
            initial="enter"
            animate="center"
            exit="exit"
            transition={SPRING_UI}
            className="whiteboard-grid"
            style={{
              height: '100%',
              width: '100%',
              minHeight: 0,
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
          >
            {currentStep ? (
              <AnimatePresence mode="wait" custom={direction}>
                <motion.div
                  key={`chunk-${currentStep.id}`}
                  custom={direction}
                  variants={SLIDE_VARIANTS}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={SPRING_UI}
                  style={{
                    height: '100%',
                    width: '100%',
                    minHeight: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden',
                  }}
                >
                  {/* Top (~54%): Full-bleed interactive canvas directly on .whiteboard-grid */}
                  <div
                    style={{
                      flex: '0 0 54%',
                      minHeight: 0,
                      overflow: 'hidden',
                      background: 'transparent',
                    }}
                  >
                    <SandboxedCanvas title={currentStep.title} html={currentStep.canvasHtml} />
                  </div>

                  {/* Bottom (~46%): Clean whiteboard dock with centered presentation layout */}
                  <div
                    style={{
                      flex: '1 1 46%',
                      minHeight: 0,
                      background: 'var(--bg-canvas)',
                      borderTop: '1px solid var(--hairline)',
                      display: 'flex',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: '100%',
                        maxWidth: 880,
                        margin: '0 auto',
                        height: '100%',
                        minHeight: 0,
                        padding: '20px 28px',
                        display: 'flex',
                        gap: 32,
                        overflow: 'hidden',
                      }}
                    >
                      {/* Left (~46%): Progress indicator + chunk title + explanation */}
                      <div
                        style={{
                          flex: '0 0 46%',
                          minWidth: 0,
                          minHeight: 0,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 12,
                          overflowY: 'auto',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 10,
                            flexShrink: 0,
                          }}
                        >
                          <div
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 8,
                            }}
                            role="navigation"
                            aria-label="Chunk progress"
                          >
                            {steps.map((s, idx) => {
                              const mastered = isStepMastered(s.id);
                              const active = idx === safeStepIdx;
                              const locked = idx > highestUnlockedIndex;

                              if (locked) {
                                return (
                                  <button
                                    key={s.id}
                                    type="button"
                                    disabled
                                    title="Master the current chunk to unlock"
                                    aria-label={`${s.title} (locked)`}
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      width: 18,
                                      height: 18,
                                      border: 'none',
                                      borderRadius: 999,
                                      background: 'transparent',
                                      color: 'var(--label-3)',
                                      opacity: 0.45,
                                      cursor: 'not-allowed',
                                      padding: 0,
                                    }}
                                  >
                                    <LockSimple size={11} weight="light" />
                                  </button>
                                );
                              }

                              if (mastered && !active) {
                                return (
                                  <button
                                    key={s.id}
                                    type="button"
                                    onClick={() => goToStep(idx)}
                                    title={`Review: ${s.title}`}
                                    aria-label={`Review ${s.title}`}
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      width: 18,
                                      height: 18,
                                      border: 'none',
                                      borderRadius: 999,
                                      background: 'transparent',
                                      color: 'var(--status-green)',
                                      cursor: 'pointer',
                                      padding: 0,
                                    }}
                                  >
                                    <CheckCircle size={15} weight="light" />
                                  </button>
                                );
                              }

                              return (
                                <button
                                  key={s.id}
                                  type="button"
                                  onClick={() => goToStep(idx)}
                                  title={s.title}
                                  aria-label={s.title}
                                  aria-current={active ? 'step' : undefined}
                                  className={`step-dot ${active ? 'active' : ''}`}
                                  style={
                                    active && mastered
                                      ? { background: 'var(--status-green)' }
                                      : undefined
                                  }
                                />
                              );
                            })}
                          </div>

                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            {safeStepIdx > 0 && (
                              <button
                                type="button"
                                className="btn btn-ghost btn-icon"
                                onClick={() => goToStep(safeStepIdx - 1)}
                                title="Previous chunk"
                                aria-label="Previous chunk"
                              >
                                <CaretLeft size={14} weight="light" />
                              </button>
                            )}
                            {allMastered && (
                              <button
                                type="button"
                                className="btn btn-ghost"
                                onClick={() => {
                                  setDirection(1);
                                  setPhase('post');
                                }}
                                style={{ fontSize: '0.75rem', padding: '3px 8px', minHeight: 24 }}
                              >
                                <span>Post-Mastery</span>
                                <ArrowRight size={12} weight="light" />
                              </button>
                            )}
                          </div>
                        </div>

                        <h2
                          className="t-title"
                          style={{
                            fontSize: '1.06rem',
                            color: 'var(--label)',
                            margin: 0,
                          }}
                        >
                          {currentStep.title}
                        </h2>

                        <p
                          className="t-body"
                          style={{
                            color: 'var(--label-2)',
                            margin: 0,
                            lineHeight: 1.6,
                          }}
                        >
                          {currentStep.explanation}
                        </p>
                      </div>

                      {/* Right (~54%): Single human question + trace textarea + Check / Next + feedback */}
                      <form
                        onSubmit={handleCheckReasoning}
                        style={{
                          flex: '1 1 54%',
                          minWidth: 0,
                          minHeight: 0,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 10,
                          overflowY: 'auto',
                        }}
                      >
                        <p
                          className="t-heading"
                          style={{
                            fontSize: '0.9rem',
                            color: 'var(--label)',
                            flexShrink: 0,
                            margin: 0,
                          }}
                        >
                          {currentStep.checkpointPrompt}
                        </p>

                        <div
                          style={{
                            position: 'relative',
                            flex: '1 1 auto',
                            minHeight: 74,
                            display: 'flex',
                          }}
                        >
                          <textarea
                            className="textarea"
                            style={{
                              flex: 1,
                              height: '100%',
                              minHeight: 74,
                              paddingRight: 48,
                            }}
                            placeholder="Explain your thinking in your own words…"
                            value={traceInput}
                            onChange={(e) => setTraceInput(e.target.value)}
                          />
                          <div style={{ position: 'absolute', right: 10, bottom: 10 }}>
                            <VoiceMicButton
                              whisperStatus={whisperStatus}
                              disabled={checking}
                              onTranscript={(text) =>
                                setTraceInput((prev) => (prev ? `${prev} ${text}` : text))
                              }
                            />
                          </div>
                        </div>

                        {attachments?.length > 0 && (
                          <div style={{ flexShrink: 0 }}>
                            <AttachmentStrip
                              attachments={attachments}
                              onRemove={onRemoveAttachment}
                            />
                          </div>
                        )}

                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'flex-end',
                            gap: 8,
                            flexShrink: 0,
                          }}
                        >
                          <button
                            type="submit"
                            className={currentMastered ? 'btn btn-ghost' : 'btn btn-primary'}
                            disabled={checking || !traceInput.trim()}
                          >
                            <Sparkle size={14} weight="light" />
                            <span>{checking ? 'Checking…' : 'Check'}</span>
                          </button>

                          <AnimatePresence>
                            {currentMastered && (
                              <motion.button
                                key="advance-btn"
                                type="button"
                                className="btn btn-primary"
                                onClick={handleAdvance}
                                initial={{ opacity: 0, x: 10, scale: 0.96 }}
                                animate={{ opacity: 1, x: 0, scale: 1 }}
                                exit={{ opacity: 0, x: 8, scale: 0.96 }}
                                transition={SPRING_UI}
                              >
                                <span>{isLastStep ? 'Complete Topic' : 'Next'}</span>
                                <ArrowRight size={14} weight="light" />
                              </motion.button>
                            )}
                          </AnimatePresence>
                        </div>

                        {savedCheckpoint && (
                          <motion.div
                            key={`${currentStep.id}-${savedCheckpoint.verdict}-${savedCheckpoint.feedback}`}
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
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 7,
                                fontWeight: 600,
                                fontSize: '0.82rem',
                                color: 'var(--label)',
                              }}
                            >
                              {savedCheckpoint.verdict === 'strong' ? (
                                <CheckCircle
                                  size={15}
                                  weight="light"
                                  style={{ color: 'var(--status-green)', flexShrink: 0 }}
                                />
                              ) : (
                                <Warning
                                  size={15}
                                  weight="light"
                                  style={{
                                    color:
                                      savedCheckpoint.verdict === 'partial'
                                        ? 'var(--status-amber)'
                                        : 'var(--status-red)',
                                    flexShrink: 0,
                                  }}
                                />
                              )}
                              <span>{savedCheckpoint.feedback}</span>
                            </div>
                            {savedCheckpoint.followUpNudge && (
                              <p className="t-caption" style={{ color: 'var(--label)', margin: 0 }}>
                                {savedCheckpoint.followUpNudge}
                              </p>
                            )}
                          </motion.div>
                        )}
                      </form>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            ) : (
              <div
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: 32,
                }}
              >
                <p className="t-caption">No learning chunks available for this topic yet.</p>
              </div>
            )}
          </motion.div>
        ) : (
          /* Post-Mastery Phase: unlocked ONLY when allMastered === true */
          <motion.div
            key="phase-post"
            custom={direction}
            variants={SLIDE_VARIANTS}
            initial="enter"
            animate="center"
            exit="exit"
            transition={SPRING_UI}
            style={{
              height: '100%',
              width: '100%',
              minHeight: 0,
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              background: 'var(--bg-canvas)',
            }}
          >
            {/* Minimal Post-Mastery Header Bar */}
            <div
              style={{
                flexShrink: 0,
                height: 44,
                padding: '0 20px',
                borderBottom: '1px solid var(--hairline)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <button
                type="button"
                className="btn btn-ghost"
                onClick={handleReviewBoard}
                style={{ padding: '4px 10px' }}
              >
                <ArrowLeft size={14} weight="light" />
                <span>Review Board</span>
              </button>

              <div className="segmented" role="tablist" aria-label="Post-mastery stations">
                {[
                  { id: 'brief', label: 'Brief', Icon: BookOpen },
                  { id: 'shape', label: 'Shape', Icon: PenNib },
                  { id: 'judge', label: 'Judge', Icon: Scales },
                ].map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={postTab === id}
                    className={postTab === id ? 'active' : ''}
                    onClick={() => setPostTab(id)}
                  >
                    <Icon size={14} weight="light" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>

              <div style={{ width: 108 }} />
            </div>

            {/* Post-Mastery Content */}
            <div style={{ flex: 1, minHeight: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
              <AnimatePresence mode="wait">
                {postTab === 'brief' && (
                  <motion.div
                    key="post-brief"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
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
                        padding: '36px 28px 48px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 28,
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

                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'flex-end',
                          paddingTop: 16,
                          borderTop: '1px solid var(--hairline)',
                        }}
                      >
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() => setPostTab('shape')}
                        >
                          <span>Shape Your Output</span>
                          <ArrowRight size={14} weight="light" />
                        </button>
                      </div>
                    </article>
                  </motion.div>
                )}

                {postTab === 'shape' && (
                  <motion.div
                    key="post-shape"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={SPRING_UI}
                    style={{
                      height: '100%',
                      minHeight: 0,
                      display: 'flex',
                      flexDirection: 'column',
                      overflow: 'hidden',
                    }}
                  >
                    {topic.practicePrompt && (
                      <div
                        style={{
                          flexShrink: 0,
                          padding: '14px 24px',
                          borderBottom: '1px solid var(--hairline)',
                        }}
                      >
                        <p className="t-body" style={{ color: 'var(--label)', margin: 0 }}>
                          {topic.practicePrompt}
                        </p>
                      </div>
                    )}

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
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            flexShrink: 0,
                          }}
                        >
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
                              onTranscript={(t) =>
                                setRawPractice((prev) => (prev ? `${prev} ${t}` : t))
                              }
                            />
                          </div>
                        </div>

                        {attachments?.length > 0 && (
                          <div style={{ flexShrink: 0 }}>
                            <AttachmentStrip
                              attachments={attachments}
                              onRemove={onRemoveAttachment}
                            />
                          </div>
                        )}

                        <div style={{ display: 'flex', justifyContent: 'flex-end', flexShrink: 0 }}>
                          <button
                            type="button"
                            className="btn"
                            onClick={handleShape}
                            disabled={shaping || !rawPractice.trim()}
                          >
                            <Feather size={14} weight="light" />
                            <span>
                              {shaping
                                ? 'Shaping…'
                                : topic.examFormat
                                  ? `Shape for ${topic.examFormat}`
                                  : 'Shape'}
                            </span>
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
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            flexShrink: 0,
                          }}
                        >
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

                {postTab === 'judge' && (
                  <motion.div
                    key="post-judge"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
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
                          onClick={() => setPostTab('shape')}
                        >
                          Shape a Draft First
                        </button>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
