import { appendDictation } from '../lib/dictation';
import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CaretLeft,
  CaretRight,
  ChatCircleText,
  CheckCircle,
  FastForward,
  Rewind,
  Feather,
  LockSimple,
  PaperPlaneRight,
  PenNib,
  Scales,
  Check,
  Warning,
  X,
} from '@phosphor-icons/react';
import { SPRING_UI, SPRING_SHEET } from '../lib/springs';
import WhiteboardStage from './WhiteboardStage';
import TopicDagBar from './TopicDagBar';
import VoiceMicButton from './VoiceMicButton';
import JudgementView from './JudgementView';
import AttachmentStrip from './AttachmentStrip';
import RichText from './RichText';
import DiagramFrame from './DiagramFrame';
import SketchPadModal, { type CompressedSketch } from './SketchPadModal';

const MORPH_SPRING = {
  type: 'spring' as const,
  bounce: 0,
  duration: 0.34,
};

const PHASE_VARIANTS = {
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

function isInfoChunk(step) {
  return Boolean(step && step.kind !== 'wall_question' && (step.requiresCheck === false || !step.checkpointPrompt?.trim()));
}

function computeMastery(topic) {
  const steps = topic?.steps || [];
  const isStepMastered = (stepId) => topic?.checkpoints?.[stepId]?.verdict === 'strong';
  const hasRemedialChildren = (stepId) => topic?.checkpoints?.[stepId]?.remediationMode !== 'core_concept' && (topic?.checkpoints?.[stepId]?.insertedCount || 0) > 0;
  const isStepCleared = (stepId) => isStepMastered(stepId) || hasRemedialChildren(stepId);
  const firstUnclearedIdx = steps.findIndex((s) => !isStepCleared(s.id));
  const allMastered =
    steps.length > 0 &&
    steps.every((s) => hasRemedialChildren(s.id) || isStepMastered(s.id));
  const highestUnlockedIndex =
    steps.length === 0 ? 0 : firstUnclearedIdx === -1 ? steps.length - 1 : firstUnclearedIdx;
  return { steps, isStepMastered, isStepCleared, hasRemedialChildren, allMastered, highestUnlockedIndex };
}

export default function TopicClassroom({
  topic,
  whisperStatus,
  attachments,
  onRemoveAttachment,
  onSaveTopic,
  onEvaluateCheckpoint,
  onFastForwardComplete,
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
  const [postTab, setPostTab] = useState(() => (topic?.judgement ? 'shape' : 'brief'));

  // Floating morphing "Explain it back" pill state
  const [pillHovered, setPillHovered] = useState(false);
  const [pillPinned, setPillPinned] = useState(false);
  const [pillFocused, setPillFocused] = useState(false);
  const [panelMode, setPanelMode] = useState('prove'); // 'prove' | 'ask'
  const hoverTimerRef = useRef(null);

  // Prove it state
  const [traceInput, setTraceInput] = useState('');
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState('');
  const [remedialTargets, setRemedialTargets] = useState({});
  const [routedFromStepId, setRoutedFromStepId] = useState(null);
  const [sketchPadOpen, setSketchPadOpen] = useState(false);
  const [pendingSketch, setPendingSketch] = useState<CompressedSketch | null>(null);
  const [activeQuestionIdx, setActiveQuestionIdx] = useState(0);
  const [generatingQuestion, setGeneratingQuestion] = useState(false);

  const practiceQuestions =
    Array.isArray(topic?.practiceQuestions) && topic.practiceQuestions.length > 0
      ? topic.practiceQuestions
      : topic?.practicePrompt
        ? [
            {
              id: 'pq-initial',
              prompt: topic.practicePrompt,
              material: topic.practiceMaterial || null,
              rawTrace: topic.rawPracticeTrace || '',
              shapedDraft: topic.shapedDraft || '',
              judgement: topic.judgement || null,
            },
          ]
        : [];
  const safeQuestionIdx = Math.min(activeQuestionIdx, Math.max(0, practiceQuestions.length - 1));
  const activeQuestion = practiceQuestions[safeQuestionIdx] || null;
  const displayedPracticePrompt = activeQuestion?.prompt || topic?.practicePrompt || '';
  const displayedPracticeMaterial = activeQuestion?.material || (safeQuestionIdx === 0 ? topic?.practiceMaterial : null);

  // Ask whiteboard state
  const [askInput, setAskInput] = useState('');
  const [asking, setAsking] = useState(false);
  const [askError, setAskError] = useState('');
  const [liveUpdates, setLiveUpdates] = useState({});

  // Post-mastery state
  const [rawPractice, setRawPractice] = useState(topic?.rawPracticeTrace || '');
  const [shapedDraft, setShapedDraft] = useState(topic?.shapedDraft || '');
  const [practiceError, setPracticeError] = useState('');
  const [shaping, setShaping] = useState(false);
  const [judging, setJudging] = useState(false);

  // Fast-forward edge-case check state
  const [ffOpen, setFfOpen] = useState(false);
  const [ffLoading, setFfLoading] = useState(false);
  const [ffData, setFfData] = useState(null);
  const [ffTrace, setFfTrace] = useState('');
  const [ffSubmitting, setFfSubmitting] = useState(false);
  const [ffFeedback, setFfFeedback] = useState('');
  const [ffError, setFfError] = useState('');
  const [ffBtnHovered, setFfBtnHovered] = useState(false);
  const ffReqIdRef = useRef(0);

  useEffect(() => {
    const next = computeMastery(topic);
    const clampedIdx = Math.min(topic?.currentStepIndex || 0, next.highestUnlockedIndex);
    setStepIdx(clampedIdx);
    setDirection(1);
    setPhase(next.allMastered ? 'post' : 'learn');
    setPostTab(topic?.judgement ? 'shape' : 'brief');
    setRawPractice(topic?.rawPracticeTrace || '');
    setShapedDraft(topic?.shapedDraft || '');
    setLiveUpdates({});
    setRemedialTargets({});
    setAskInput('');
    setAskError('');
    setPanelMode('prove');
    setPillPinned(false);
    setPillHovered(false);
    setPillFocused(false);
    ffReqIdRef.current += 1;
    setFfOpen(false);
    setFfLoading(false);
    setFfData(null);
    setFfTrace('');
    setFfSubmitting(false);
    setFfFeedback('');
    setFfError('');
  }, [topic?.id]);

  useEffect(() => {
    if (!ffOpen) return;
    function handleKeyDown(e) {
      if (e.key === 'Escape' && !ffSubmitting) {
        ffReqIdRef.current += 1;
        setFfOpen(false);
        setFfLoading(false);
        setFfError('');
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [ffOpen, ffSubmitting]);

  useEffect(() => {
    return () => {
      if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    };
  }, []);

  const { steps, isStepMastered, isStepCleared, allMastered, highestUnlockedIndex } =
    computeMastery(topic);
  const masteredCount = steps.reduce((acc, s) => acc + (isStepCleared(s.id) ? 1 : 0), 0);

  const safeStepIdx = Math.max(0, Math.min(stepIdx, highestUnlockedIndex));
  const currentStep = steps[safeStepIdx] || steps[0];
  const savedCheckpoint = currentStep ? topic?.checkpoints?.[currentStep.id] : null;
  const currentIsWall = currentStep?.kind === 'wall_question';
  const currentIsInfo = isInfoChunk(currentStep);
  const currentMastered = currentStep ? isStepMastered(currentStep.id) : false;
  const currentRemedialInfo = currentStep ? remedialTargets[currentStep.id] : null;
  const currentRemedialCount =
    currentRemedialInfo?.insertedCount || savedCheckpoint?.insertedCount || 0;
  const currentRemedialFirstIndex =
    typeof currentRemedialInfo?.insertedFirstIndex === 'number'
      ? currentRemedialInfo.insertedFirstIndex
      : typeof savedCheckpoint?.insertedFirstIndex === 'number'
        ? savedCheckpoint.insertedFirstIndex
        : safeStepIdx + 1;
  const hasRemedialDive = !currentMastered && savedCheckpoint?.remediationMode !== 'core_concept' && currentRemedialCount > 0;
  const isLastStep = steps.length > 0 && safeStepIdx === steps.length - 1;
  const currentLiveUpdate = currentStep ? liveUpdates[currentStep.id] || null : null;

  useEffect(() => {
    setTraceInput(currentIsWall ? '' : savedCheckpoint?.userTrace || '');
    setCheckError('');
    setAskInput('');
    setAskError('');
  }, [currentStep?.id, topic?.id]);

  if (!topic) return null;

  // Enforce mastery gate: Post-Mastery is only reachable when all chunks are mastered
  const effectivePhase = allMastered ? phase : 'learn';

  const hasUnsavedInput = Boolean(
    (panelMode === 'ask' && askInput.trim()) ||
      (panelMode === 'prove' &&
        traceInput.trim() &&
        traceInput.trim() !== (savedCheckpoint?.userTrace || '').trim())
  );

  const isExpanded = pillPinned || pillHovered || pillFocused || checking || asking;

  function collapsePill() {
    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    setPillPinned(false);
    setPillHovered(false);
    setPillFocused(false);
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }

  function handlePillMouseEnter() {
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    if (currentIsInfo && !isExpanded) return;
    if ((currentMastered || hasRemedialDive) && !isExpanded) {
      // Short intent delay when mastered or diving deeper so a quick click pans cleanly
      hoverTimerRef.current = setTimeout(() => {
        setPillHovered(true);
      }, 360);
      return;
    }
    setPillHovered(true);
  }

  function handlePillMouseLeave() {
    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    setPillHovered(false);
  }

  function handlePanelBlur(e) {
    if (e.currentTarget.contains(e.relatedTarget)) return;
    setPillFocused(false);
    if (!hasUnsavedInput && !checking && !asking) {
      setPillPinned(false);
    }
  }

  function goToStep(nextIdx) {
    if (checking || asking) return;
    if (nextIdx < 0 || nextIdx > highestUnlockedIndex || nextIdx === safeStepIdx) return;
    collapsePill();
    setPanelMode('prove');
    setDirection(nextIdx > safeStepIdx ? 1 : -1);
    setStepIdx(nextIdx);
    onSaveTopic({ ...topic, currentStepIndex: nextIdx });
  }

  function handleAdvance() {
    if (!currentMastered) return;
    collapsePill();
    if (isLastStep) {
      if (allMastered) {
        setDirection(1);
        setPhase('post');
      }
      return;
    }
    goToStep(safeStepIdx + 1);
  }

  function handleContinueInfoChunk() {
    if (!currentStep) return;
    collapsePill();
    const nextCheckpoints = currentMastered
      ? topic.checkpoints || {}
      : {
          ...(topic.checkpoints || {}),
          [currentStep.id]: {
            verdict: 'strong',
            autoCleared: true,
            updatedAt: new Date().toISOString(),
          },
        };
    if (isLastStep) {
      onSaveTopic({
        ...topic,
        currentStepIndex: safeStepIdx,
        checkpoints: nextCheckpoints,
      });
      setDirection(1);
      setPhase('post');
      return;
    }
    const nextIdx = Math.min(safeStepIdx + 1, steps.length - 1);
    setPanelMode('prove');
    setDirection(1);
    setStepIdx(nextIdx);
    onSaveTopic({
      ...topic,
      currentStepIndex: nextIdx,
      checkpoints: nextCheckpoints,
    });
  }

  function handleReviewBoard() {
    setDirection(-1);
    setPhase('learn');
  }

  async function handleCheckReasoning(e) {
    e?.preventDefault();
    if ((!traceInput.trim() && !pendingSketch) || !currentStep || checking) return;
    setChecking(true);
    setCheckError('');
    setPillPinned(true);
    const rawElements = currentLiveUpdate?.diagram?.elements || currentStep?.diagram?.elements || [];
    const diagramElements = rawElements
      .filter((el) => el && el.id)
      .map((el) => ({
        id: el.id,
        label: (el.label || el.text || el.sublabel || '').trim(),
      }));
    try {
      let combinedAttachments = attachments || [];
      if (pendingSketch) {
        const ingested = await window.socratez.ingestFiles([
          {
            name: pendingSketch.name,
            base64: pendingSketch.base64,
            mimeType: pendingSketch.mimeType,
          },
        ]);
        if (Array.isArray(ingested) && ingested.length > 0) {
          combinedAttachments = [...combinedAttachments, ...ingested];
        }
      }
      const res = await onEvaluateCheckpoint({
        topicId: topic.id,
        topicTitle: topic.title,
        stepId: currentStep.id,
        stepTitle: currentStep.title,
        checkpointPrompt: currentStep.checkpointPrompt,
        expectedTrace: currentStep.expectedTrace,
        userTrace: traceInput.trim() || '[Drawn sketch response attached]',
        diagramElements,
        attachments: combinedAttachments,
      });
      setPendingSketch(null);
      if (res?.remediationMode === 'core_concept') {
        setDirection(-1);
        setStepIdx(res.insertedFirstIndex);
        setTraceInput('');
        collapsePill();
      } else if (res?.routedPrereqStepId) {
        const prereqIdx = steps.findIndex((s) => s.id === res.routedPrereqStepId);
        if (prereqIdx >= 0) {
          setRoutedFromStepId(currentStep.id);
          setDirection(-1);
          setStepIdx(prereqIdx);
          setTraceInput('');
          collapsePill();
        }
      } else if (res?.insertedCount > 0) {
        setRemedialTargets((prev) => ({
          ...prev,
          [currentStep.id]: {
            insertedCount: res.insertedCount,
            insertedFirstIndex:
              typeof res.insertedFirstIndex === 'number'
                ? res.insertedFirstIndex
                : safeStepIdx + 1,
          },
        }));
      }
      if (res?.remediationMode === 'core_concept') {
        collapsePill();
      } else if (currentIsWall) {
        setTraceInput('');
        setPillPinned(res?.verdict !== 'strong');
      } else collapsePill();
    } catch (err) {
      setCheckError(err.message || 'Could not check your reasoning. Please retry.');
    } finally {
      setChecking(false);
    }
  }

  async function handleAskCanvas(e) {
    e?.preventDefault();
    const question = askInput.trim();
    if (!question || !currentStep || asking) return;
    setAsking(true);
    setAskError('');
    try {
      const api = window.socratez?.askCanvas;
      if (typeof api !== 'function') {
        throw new Error('Live whiteboard Q&A is not connected yet.');
      }
      const res = await api({
        topicTitle: topic.title,
        stepTitle: currentStep.title,
        explanation: [currentLiveUpdate?.spokenNote || currentStep.explanation, currentStep.checkpointPrompt, JSON.stringify({ diagram: currentLiveUpdate?.diagram || savedCheckpoint?.diagram || currentStep.diagram, reasoningHistory: savedCheckpoint?.history || [] })].filter(Boolean).join('\n'),
        question,
        attachments,
      });
      setLiveUpdates((prev) => ({
        ...prev,
        [currentStep.id]: {
          ...res,
          question,
          version: (prev[currentStep.id]?.version || 0) + 1,
          updatedAt: Date.now(),
        },
      }));
      setAskInput('');
      // Collapse panel so the learner watches the board redraw & narrate word-for-word
      collapsePill();
    } catch (err) {
      setAskError(err?.message || 'Could not update the whiteboard right now.');
    } finally {
      setAsking(false);
    }
  }

  async function handleShape() {
    if (!rawPractice.trim() || shaping) return;
    setPracticeError('');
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
    } catch (error) {
      setPracticeError(error.message || 'Could not shape your answer. Please retry.');
    } finally {
      setShaping(false);
    }
  }

  async function handleJudge() {
    const text = (shapedDraft || rawPractice).trim();
    if (!text || judging) return;
    setPracticeError('');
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
      setPostTab('shape');
    } catch (error) {
      setPracticeError(error.message || 'Could not review your answer. Please retry.');
    } finally {
      setJudging(false);
    }
  }

  async function handleGenerateNewQuestion() {
    if (generatingQuestion || !topic?.id) return;
    setGeneratingQuestion(true);
    setPracticeError('');
    try {
      const res = await window.socratez.generatePracticeQuestion({ topicId: topic.id });
      if (res?.topic) {
        onSaveTopic(res.topic);
        const nextLen = (res.topic.practiceQuestions || []).length;
        if (nextLen > 0) {
          setActiveQuestionIdx(nextLen - 1);
          setRawPractice('');
          setShapedDraft('');
        }
      }
    } catch (err: any) {
      setPracticeError(err?.message || 'Could not generate a new question. Please retry.');
    } finally {
      setGeneratingQuestion(false);
    }
  }

  function handleSelectPracticeQuestion(idx: number) {
    setActiveQuestionIdx(idx);
    const q = practiceQuestions[idx];
    if (q) {
      setRawPractice(q.rawTrace || '');
      setShapedDraft(q.shapedDraft || '');
    }
  }

  function closeFastForward() {
    if (ffSubmitting) return;
    ffReqIdRef.current += 1;
    setFfOpen(false);
    setFfLoading(false);
    setFfError('');
  }

  async function handleSkipEdgeCaseCheck() {
    if (ffSubmitting || !currentStep) return;
    setFfSubmitting(true);
    try {
      const skipIds: string[] =
        Array.isArray(ffData?.skipStepIds) && ffData.skipStepIds.length > 0
          ? ffData.skipStepIds
          : [currentStep.id];
      const now = new Date().toISOString();
      const nextCheckpoints = { ...(topic.checkpoints || {}) };
      let maxSkippedIdx = safeStepIdx;
      for (const sid of skipIds) {
        const idx = steps.findIndex((s) => s.id === sid);
        if (idx > maxSkippedIdx) maxSkippedIdx = idx;
        nextCheckpoints[sid] = {
          ...(nextCheckpoints[sid] || {}),
          userTrace: '[Skipped edge-case check]',
          verdict: 'strong',
          feedback: 'Skipped edge-case check.',
          skipped: true,
          updatedAt: now,
        };
      }
      const nextIdx = Math.min(steps.length - 1, maxSkippedIdx + 1);
      await onSaveTopic({
        ...topic,
        checkpoints: nextCheckpoints,
        currentStepIndex: nextIdx,
      });
      ffReqIdRef.current += 1;
      setFfOpen(false);
      setFfLoading(false);
      setFfData(null);
      setFfTrace('');
      setFfFeedback('');
      setFfError('');
      setPanelMode('prove');
      setDirection(1);
      if (maxSkippedIdx >= steps.length - 1) {
        setPhase('post');
      } else {
        setStepIdx(nextIdx);
      }
    } finally {
      setFfSubmitting(false);
    }
  }

  async function handleOpenFastForward() {
    if (!currentStep) return;
    collapsePill();
    const reqId = ++ffReqIdRef.current;
    setFfOpen(true);
    setFfLoading(true);
    setFfData(null);
    setFfTrace('');
    setFfFeedback('');
    setFfError('');
    try {
      const api = window.socratez?.generateFastForward;
      if (typeof api !== 'function') {
        throw new Error('Fast-forward check is not available yet.');
      }
      const res = await api({
        topicId: topic.id,
        currentIndex: safeStepIdx,
      });
      if (reqId !== ffReqIdRef.current) return;
      setFfData(res);
    } catch (err) {
      if (reqId !== ffReqIdRef.current) return;
      setFfError(err?.message || 'Could not craft an edge-case check right now.');
    } finally {
      if (reqId === ffReqIdRef.current) {
        setFfLoading(false);
      }
    }
  }

  async function handleSubmitFastForward(e) {
    e?.preventDefault();
    if (!ffTrace.trim() || !ffData || ffSubmitting) return;
    setFfSubmitting(true);
    setFfError('');
    setFfFeedback('');
    try {
      const api = window.socratez?.evaluateFastForward;
      if (typeof api !== 'function') {
        throw new Error('Fast-forward evaluation is not available yet.');
      }
      const res = await api({
        topicId: topic.id,
        topicTitle: topic.title,
        challenge: ffData.challenge,
        expectedTrace: ffData.expectedTrace,
        userTrace: ffTrace.trim(),
        skipStepIds: ffData.skipStepIds,
      });
      if (res?.passed) {
        onFastForwardComplete?.(res);
        ffReqIdRef.current += 1;
        setFfOpen(false);
        setFfData(null);
        setFfTrace('');
        setFfFeedback('');
        setPanelMode('prove');
        setDirection(1);
        if (typeof res.targetIndex === 'number') {
          setStepIdx(res.targetIndex);
        }
        if (res.allMastered) {
          setPhase('post');
        }
      } else {
        setFfFeedback(
          res?.feedback || 'Your explanation missed a key edge case. Try again or stay with this chunk.'
        );
      }
    } catch (err) {
      setFfError(err?.message || 'Could not evaluate your response right now.');
    } finally {
      setFfSubmitting(false);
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
            variants={PHASE_VARIANTS}
            initial="enter"
            animate="center"
            exit="exit"
            transition={SPRING_UI}
            style={{
              position: 'relative',
              height: '100%',
              width: '100%',
              minHeight: 0,
              overflow: 'hidden',
            }}
          >
            {/* 100% Full-Bleed Animated 3D Whiteboard */}
            <WhiteboardStage
              step={currentStep}
              stepIndex={safeStepIdx}
              totalSteps={steps.length}
              liveUpdate={currentLiveUpdate}
              checkpoint={savedCheckpoint}
              isMastered={currentMastered}
              isRemedial={Boolean(currentStep?.isRemedial)}
            />

            {/* Compact DAG Map Trigger (top-right, next to Replay) */}
            {steps.length > 1 && (
              <div
                style={{
                  position: 'absolute',
                  top: 16,
                  right: 60,
                  zIndex: 18,
                }}
              >
                <TopicDagBar
                  steps={steps}
                  checkpoints={topic?.checkpoints || {}}
                  activeStepId={currentStep?.id}
                  routedFromStepId={routedFromStepId}
                  onSelectStep={(targetId) => {
                    const idx = steps.findIndex((s) => s.id === targetId);
                    if (idx >= 0) {
                      setDirection(idx >= safeStepIdx ? 1 : -1);
                      setStepIdx(idx);
                      if (targetId === routedFromStepId) setRoutedFromStepId(null);
                    }
                  }}
                />
              </div>
            )}

            {/* Minimal Floating Progress Dots (top-left) */}
            {steps.length > 0 && (
              <div
                style={{
                  position: 'absolute',
                  top: 16,
                  left: 20,
                  zIndex: 20,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '5px 10px',
                  borderRadius: 999,
                  background: 'var(--glass-popover)',
                  backdropFilter: 'blur(18px)',
                  WebkitBackdropFilter: 'blur(18px)',
                  border: '1px solid var(--hairline)',
                }}
                role="navigation"
                aria-label="Chunk progress"
              >
                {safeStepIdx > 0 && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-icon"
                    onClick={() => goToStep(safeStepIdx - 1)}
                    title="Previous chunk"
                    aria-label="Previous chunk"
                    style={{ width: 20, height: 20, minWidth: 20, minHeight: 20, padding: 0 }}
                  >
                    <CaretLeft size={12} weight="light" />
                  </button>
                )}

                {steps.length > 7 ? (
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <div
                      style={{
                        width: 72,
                        height: 4,
                        borderRadius: 999,
                        background: 'var(--hairline-strong)',
                        overflow: 'hidden',
                        flexShrink: 0,
                      }}
                      aria-hidden="true"
                    >
                      <motion.div
                        initial={false}
                        animate={{ width: `${(masteredCount / steps.length) * 100}%` }}
                        transition={SPRING_UI}
                        style={{
                          height: '100%',
                          borderRadius: 999,
                          background:
                            masteredCount > 0 ? 'var(--status-green)' : 'var(--label)',
                        }}
                      />
                    </div>

                    <span
                      style={{
                        fontSize: '0.73rem',
                        fontWeight: 500,
                        fontVariantNumeric: 'tabular-nums',
                        color: 'var(--label-2)',
                        lineHeight: 1,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {safeStepIdx + 1} / {steps.length}
                    </span>

                    {safeStepIdx < highestUnlockedIndex ? (
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon"
                        onClick={() => goToStep(safeStepIdx + 1)}
                        title="Next unlocked chunk"
                        aria-label="Next unlocked chunk"
                        style={{ width: 20, height: 20, minWidth: 20, minHeight: 20, padding: 0 }}
                      >
                        <CaretRight size={12} weight="light" />
                      </button>
                    ) : (
                      !currentMastered && (
                        <span
                          title="Master the current chunk to unlock"
                          aria-label="Next chunk locked"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            width: 16,
                            height: 16,
                            color: 'var(--label-3)',
                            opacity: 0.55,
                          }}
                        >
                          <LockSimple size={11} weight="light" />
                        </span>
                      )
                    )}
                  </div>
                ) : (
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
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
                              width: 16,
                              height: 16,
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
                              width: 16,
                              height: 16,
                              border: 'none',
                              borderRadius: 999,
                              background: 'transparent',
                              color: 'var(--status-green)',
                              cursor: 'pointer',
                              padding: 0,
                            }}
                          >
                            <CheckCircle size={14} weight="light" />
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
                )}

                {allMastered && (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => {
                      collapsePill();
                      setDirection(1);
                      setPhase('post');
                    }}
                    style={{
                      fontSize: '0.73rem',
                      padding: '2px 7px',
                      minHeight: 20,
                      marginLeft: 2,
                      borderRadius: 999,
                    }}
                  >
                    <span>Post-Mastery</span>
                    <ArrowRight size={11} weight="light" />
                  </button>
                )}
              </div>
            )}

            {/* Floating Morphing "Explain it back" Pill / Panel (bottom-center) */}
            {currentStep && (
              <div
                style={{
                  position: 'absolute',
                  bottom: 24,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  zIndex: 25,
                  maxWidth: 'calc(100% - 32px)',
                  display: 'flex',
                  justifyContent: 'center',
                }}
              >
                <motion.div
                  layout
                  transition={MORPH_SPRING}
                  onMouseEnter={handlePillMouseEnter}
                  onMouseLeave={handlePillMouseLeave}
                  onFocus={() => {
                    if (!currentIsInfo || pillPinned) {
                      setPillFocused(true);
                    }
                  }}
                  onBlur={handlePanelBlur}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      e.stopPropagation();
                      collapsePill();
                    }
                  }}
                  className="floating-inspector"
                  style={{
                    width: isExpanded ? 520 : 'auto',
                    maxWidth: '100%',
                    borderRadius: isExpanded ? 16 : 999,
                    padding: isExpanded ? '12px 14px 14px' : '4px',
                    overflow: 'hidden',
                  }}
                >
                  {!isExpanded ? (
                    <motion.div
                      key="pill-collapsed"
                      layout="position"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.16 }}
                    >
                      {currentIsInfo ? (
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <button
                            type="button"
                            className="btn btn-primary"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleContinueInfoChunk();
                            }}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 7,
                              fontSize: '0.84rem',
                              fontWeight: 600,
                              padding: '6px 14px',
                              borderRadius: 999,
                              minHeight: 32,
                              whiteSpace: 'nowrap',
                            }}
                          >
                            <span>{isLastStep ? 'Finish' : 'Continue'}</span>
                            <ArrowRight size={14} weight="light" />
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon"
                            onClick={() => {
                              setPanelMode('ask');
                              setPillPinned(true);
                            }}
                            title="Ask about this board"
                            aria-label="Ask about this board"
                            style={{
                              width: 32,
                              height: 32,
                              minWidth: 32,
                              minHeight: 32,
                              padding: 0,
                              borderRadius: 999,
                            }}
                          >
                            <ChatCircleText size={15} weight="light" />
                          </button>
                        </div>
                      ) : currentMastered ? (
                        <button
                          type="button"
                          onClick={handleAdvance}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 8,
                            border: 'none',
                            background: 'var(--status-green-bg)',
                            color: 'var(--status-green)',
                            font: 'inherit',
                            fontSize: '0.84rem',
                            fontWeight: 600,
                            padding: '6px 14px',
                            borderRadius: 999,
                            cursor: 'pointer',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          <CheckCircle
                            size={15}
                            weight="light"
                            style={{ color: 'var(--status-green)' }}
                          />
                          <span>
                            {isLastStep ? 'Mastered · Complete' : 'Mastered · Next'}
                          </span>
                          <ArrowRight size={14} weight="light" />
                        </button>
                      ) : hasRemedialDive ? (
                        <button
                          type="button"
                          onClick={() => goToStep(currentRemedialFirstIndex)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 8,
                            border: '1px solid rgba(6, 182, 212, 0.35)',
                            background: 'rgba(6, 182, 212, 0.14)',
                            color: 'var(--feedback-cyan)',
                            font: 'inherit',
                            fontSize: '0.84rem',
                            fontWeight: 600,
                            padding: '6px 14px',
                            borderRadius: 999,
                            cursor: 'pointer',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          <span>Dive deeper ({currentRemedialCount} new)</span>
                          <ArrowRight size={14} weight="light" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setPillPinned(true)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 7,
                            border: 'none',
                            background: 'transparent',
                            color: 'var(--label)',
                            font: 'inherit',
                            fontSize: '0.84rem',
                            fontWeight: 600,
                            padding: '6px 16px',
                            borderRadius: 999,
                            cursor: 'pointer',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          <PenNib
                            size={14}
                            weight="light"
                            style={{ color: 'var(--accent)' }}
                          />
                          <span>{currentIsWall ? 'Reason it through' : 'Explain it back'}</span>
                        </button>
                      )}
                    </motion.div>
                  ) : (
                    <motion.div
                      key="pill-expanded"
                      layout="position"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.18 }}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 10,
                      }}
                    >
                      {/* Compact header row: Prove it | Ask + Close */}
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                        }}
                      >
                        {currentIsInfo ? (
                          <div
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              fontSize: '0.8rem',
                              fontWeight: 600,
                              color: 'var(--label)',
                              paddingLeft: 2,
                            }}
                          >
                            <ChatCircleText size={14} weight="light" />
                            <span>Ask</span>
                          </div>
                        ) : (
                          <div className="segmented segmented-sliding" role="tablist" aria-label="Whiteboard actions">
                            <button
                              type="button"
                              role="tab"
                              aria-selected={panelMode === 'prove'}
                              className={panelMode === 'prove' ? 'active' : ''}
                              onClick={() => {
                                setPanelMode('prove');
                                setPillPinned(true);
                              }}
                            >
                              {panelMode === 'prove' && (
                                <motion.span
                                  layoutId="whiteboard-action-thumb"
                                  className="segmented-thumb"
                                  transition={{ type: 'spring', bounce: 0, duration: 0.26 }}
                                />
                              )}
                              <PenNib size={13} weight={panelMode === 'prove' ? 'regular' : 'light'} />
                              <span>Prove it</span>
                            </button>
                            <button
                              type="button"
                              role="tab"
                              aria-selected={panelMode === 'ask'}
                              className={panelMode === 'ask' ? 'active' : ''}
                              onClick={() => {
                                setPanelMode('ask');
                                setPillPinned(true);
                              }}
                            >
                              {panelMode === 'ask' && (
                                <motion.span
                                  layoutId="whiteboard-action-thumb"
                                  className="segmented-thumb"
                                  transition={{ type: 'spring', bounce: 0, duration: 0.26 }}
                                />
                              )}
                              <ChatCircleText size={13} weight={panelMode === 'ask' ? 'regular' : 'light'} />
                              <span>Ask</span>
                            </button>
                          </div>
                        )}

                        <button
                          type="button"
                          className="btn btn-ghost btn-icon"
                          onClick={collapsePill}
                          title="Close"
                          aria-label="Close panel"
                          style={{
                            width: 24,
                            height: 24,
                            minWidth: 24,
                            minHeight: 24,
                            padding: 0,
                            borderRadius: 999,
                          }}
                        >
                          <X size={13} weight="light" />
                        </button>
                      </div>

                      {panelMode === 'prove' && !currentIsInfo ? (
                        <form
                          onSubmit={handleCheckReasoning}
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 9,
                          }}
                        >
                          <p
                            className="t-heading"
                            style={{
                              fontSize: '0.86rem',
                              color: 'var(--label)',
                              margin: 0,
                              lineHeight: 1.4,
                            }}
                          >
                            <RichText text={currentStep.checkpointPrompt} />
                          </p>

                          <div style={{ position: 'relative', display: 'flex' }}>
                            <textarea
                              className="textarea"
                              rows={3}
                              style={{
                                minHeight: 72,
                                maxHeight: 140,
                                paddingRight: 44,
                                fontSize: '0.84rem',
                              }}
                              aria-label={currentIsWall ? "Your next reasoning step" : "Your reasoning"}
                              placeholder={currentIsWall ? "What follows next, and why?" : "Explain your thinking in your own words…"}
                              value={traceInput}
                              onChange={(e) => {
                                setTraceInput(e.target.value);
                                if (!pillPinned) setPillPinned(true);
                              }}
                              onKeyDown={(e) => {
                                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                                  handleCheckReasoning(e);
                                }
                              }}
                            />
                            <div style={{ position: 'absolute', right: 8, bottom: 8, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                              <button
                                type="button"
                                className="btn btn-ghost btn-icon"
                                disabled={checking}
                                onClick={() => {
                                  setPillPinned(true);
                                  setSketchPadOpen(true);
                                }}
                                title="Draw response on blank canvas"
                                aria-label="Draw response"
                                style={{
                                  width: 28,
                                  height: 28,
                                  minWidth: 28,
                                  minHeight: 28,
                                  padding: 0,
                                  borderRadius: 999,
                                  background: pendingSketch ? 'var(--accent-tint)' : undefined,
                                  color: pendingSketch ? 'var(--accent-text)' : 'var(--label-2)',
                                }}
                              >
                                <PenNib size={14} weight="light" />
                              </button>
                              <VoiceMicButton
                                existingText={traceInput}
                                whisperStatus={whisperStatus}
                                disabled={checking}
                                onTranscript={(text) => {
                                  setPillPinned(true);
                                  setTraceInput((prev) => appendDictation(prev, text));
                                }}
                              />
                            </div>
                          </div>

                          {pendingSketch && (
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: 10,
                                padding: '6px 8px',
                                borderRadius: 'var(--r-sm)',
                                background: 'var(--bg-subtle)',
                                border: '1px solid var(--hairline)',
                              }}
                            >
                              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                                <img
                                  src={pendingSketch.dataUrl}
                                  alt="Drawn response"
                                  style={{
                                    width: 56,
                                    height: 36,
                                    objectFit: 'cover',
                                    borderRadius: 4,
                                    border: '1px solid var(--hairline)',
                                    background: '#fff',
                                    cursor: 'pointer',
                                  }}
                                  onClick={() => setSketchPadOpen(true)}
                                />
                                <span className="t-caption" style={{ color: 'var(--label)' }}>
                                  Sketch attached (compressed JPEG)
                                </span>
                              </div>
                              <button
                                type="button"
                                className="btn btn-ghost btn-icon"
                                aria-label="Remove sketch"
                                onClick={() => setPendingSketch(null)}
                                style={{ width: 22, height: 22, minWidth: 22, minHeight: 22, padding: 0 }}
                              >
                                <X size={12} weight="light" />
                              </button>
                            </div>
                          )}

                          {practiceError && <p role="alert">{practiceError}</p>}
                        {attachments?.length > 0 && (
                            <AttachmentStrip
                              attachments={attachments}
                              onRemove={onRemoveAttachment}
                            />
                          )}

                          {checkError && <p role="alert" className="t-caption">{checkError}</p>}
                          {currentIsWall && savedCheckpoint?.history?.length > 0 && (
                            <details style={{ maxHeight: 160, overflowY: 'auto' }}>
                              <summary className="t-caption">{savedCheckpoint.history.length} reasoning steps so far</summary>
                              <ol>{savedCheckpoint.history.map((turn, i) => <li key={i} className="t-caption" style={{ marginTop: 8 }}><RichText text={turn.userTrace} /><p><RichText text={turn.feedback} /></p></li>)}</ol>
                            </details>
                          )}
                          {savedCheckpoint && (
                            <motion.div
                              key={`${currentStep.id}-${savedCheckpoint.verdict}-${savedCheckpoint.feedback}`}
                              initial={{ opacity: 0, y: 4 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={SPRING_UI}
                              style={{
                                padding: '8px 10px',
                                borderRadius: 'var(--r-md)',
                                background:
                                  savedCheckpoint.verdict === 'strong'
                                    ? 'var(--status-green-bg)'
                                    : savedCheckpoint.verdict === 'partial'
                                      ? 'var(--feedback-cyan-bg)'
                                      : 'var(--feedback-cyan-bg)',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: 3,
                              }}
                            >
                              <div
                                style={{
                                  display: 'flex',
                                  alignItems: 'flex-start',
                                  gap: 7,
                                  fontWeight: 600,
                                  fontSize: '0.8rem',
                                  lineHeight: 1.4,
                                  color: 'var(--label)',
                                }}
                              >
                                {savedCheckpoint.verdict === 'strong' ? (
                                  <CheckCircle
                                    size={14}
                                    weight="light"
                                    style={{
                                      color: 'var(--status-green)',
                                      flexShrink: 0,
                                      marginTop: 2,
                                    }}
                                  />
                                ) : (
                                  <Warning
                                    size={14}
                                    weight="light"
                                    style={{
                                      color:
                                        savedCheckpoint.verdict === 'partial'
                                          ? 'var(--feedback-cyan)'
                                          : 'var(--feedback-cyan)',
                                      flexShrink: 0,
                                      marginTop: 2,
                                    }}
                                  />
                                )}
                                <span>{savedCheckpoint.feedback}</span>
                              </div>
                              {savedCheckpoint.followUpNudge && (
                                <p
                                  className="t-caption"
                                  style={{
                                    color: 'var(--label)',
                                    margin: 0,
                                    paddingLeft: 21,
                                  }}
                                >
                                  {savedCheckpoint.followUpNudge}
                                </p>
                              )}
                            </motion.div>
                          )}

                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'flex-end',
                              gap: 8,
                            }}
                          >
                            <button
                              type="submit"
                              className={currentMastered ? 'btn btn-ghost' : 'btn btn-primary'}
                              disabled={checking || !traceInput.trim()}
                            >
                              <Check size={13} weight="light" />
                              <span>{checking ? 'Checking…' : currentIsWall ? 'Add reasoning step' : 'Check'}</span>
                            </button>

                            <AnimatePresence>
                              {currentMastered && (
                                <motion.button
                                  key="advance-btn"
                                  type="button"
                                  className="btn btn-primary"
                                  onClick={handleAdvance}
                                  initial={{ opacity: 0, x: 8, scale: 0.96 }}
                                  animate={{ opacity: 1, x: 0, scale: 1 }}
                                  exit={{ opacity: 0, x: 6, scale: 0.96 }}
                                  transition={SPRING_UI}
                                >
                                  <span>{isLastStep ? 'Complete Topic' : 'Next'}</span>
                                  <ArrowRight size={13} weight="light" />
                                </motion.button>
                              )}
                              {hasRemedialDive && (
                                <motion.button
                                  key="dive-deeper-btn"
                                  type="button"
                                  className="btn"
                                  onClick={() => goToStep(currentRemedialFirstIndex)}
                                  initial={{ opacity: 0, x: 8, scale: 0.96 }}
                                  animate={{ opacity: 1, x: 0, scale: 1 }}
                                  exit={{ opacity: 0, x: 6, scale: 0.96 }}
                                  transition={SPRING_UI}
                                  style={{
                                    borderColor: 'rgba(6, 182, 212, 0.38)',
                                    background: 'rgba(6, 182, 212, 0.14)',
                                    color: 'var(--feedback-cyan)',
                                  }}
                                >
                                  <span>Dive deeper ({currentRemedialCount} new)</span>
                                  <ArrowRight size={13} weight="light" />
                                </motion.button>
                              )}
                            </AnimatePresence>
                          </div>
                        </form>
                      ) : (
                        <form
                          onSubmit={handleAskCanvas}
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 9,
                          }}
                        >
                          <div style={{ position: 'relative', display: 'flex' }}>
                            <textarea
                              className="textarea"
                              rows={3}
                              style={{
                                minHeight: 72,
                                maxHeight: 140,
                                paddingRight: 44,
                                fontSize: '0.84rem',
                              }}
                              placeholder="Ask anything about this sketch…"
                              value={askInput}
                              onChange={(e) => {
                                setAskInput(e.target.value);
                                if (!pillPinned) setPillPinned(true);
                              }}
                              onKeyDown={(e) => {
                                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                                  handleAskCanvas(e);
                                }
                              }}
                            />
                            <div style={{ position: 'absolute', right: 8, bottom: 8 }}>
                              <VoiceMicButton
                                  existingText={askInput}
                                whisperStatus={whisperStatus}
                                disabled={asking}
                                onTranscript={(text) => {
                                  setPillPinned(true);
                                  setAskInput((prev) => appendDictation(prev, text));
                                }}
                              />
                            </div>
                          </div>

                          {practiceError && <p role="alert">{practiceError}</p>}
                        {attachments?.length > 0 && (
                            <AttachmentStrip
                              attachments={attachments}
                              onRemove={onRemoveAttachment}
                            />
                          )}

                          {askError && (
                            <p
                              className="t-caption"
                              style={{ color: 'var(--status-red)', margin: 0 }}
                            >
                              {askError}
                            </p>
                          )}

                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 8,
                            }}
                          >
                            <span className="t-caption">
                              Redraws the whiteboard live with your answer
                            </span>
                            <button
                              type="submit"
                              className="btn btn-primary"
                              disabled={asking || !askInput.trim()}
                            >
                              <PaperPlaneRight size={13} weight="light" />
                              <span>{asking ? 'Sketching…' : 'Ask Board'}</span>
                            </button>
                          </div>
                        </form>
                      )}
                    </motion.div>
                  )}
                </motion.div>
              </div>
            )}

            {safeStepIdx > 0 && (
              <button type="button" className="btn btn-ghost" disabled={checking || asking}
                onClick={() => goToStep(safeStepIdx - 1)} title="Return to the previous chunk"
                style={{ position: 'absolute', top: 54, left: 20, zIndex: 20, fontSize: '0.78rem' }}>
                <Rewind size={14} weight="light" /> Rewind
              </button>
            )}
            {/* Quiet "I know this" Fast-Forward trigger (bottom-right) */}
            {!allMastered && currentStep && !currentIsWall && (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={handleOpenFastForward}
                onMouseEnter={() => setFfBtnHovered(true)}
                onMouseLeave={() => setFfBtnHovered(false)}
                style={{
                  position: 'absolute',
                  bottom: 24,
                  right: 24,
                  zIndex: 20,
                  fontSize: '0.78rem',
                  color: ffBtnHovered ? 'var(--label)' : 'var(--label-3)',
                  transition: 'color 140ms ease, background-color 100ms ease, transform 90ms ease-out',
                }}
              >
                <FastForward size={14} weight="light" />
                <span>I know this</span>
              </button>
            )}
          </motion.div>
        ) : (
          /* Post-Mastery Phase: unlocked ONLY when allMastered === true */
          <motion.div
            key="phase-post"
            custom={direction}
            variants={PHASE_VARIANTS}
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
            <div
              style={{
                flex: 1,
                minHeight: 0,
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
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
                      <RichText text={topic.briefMarkdown} block />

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
                      overflowY: 'auto',
                    }}
                  >
                    {(displayedPracticePrompt || practiceQuestions.length > 0) && (
                      <div
                        style={{
                          flexShrink: 0,
                          padding: '16px 24px',
                          borderBottom: '1px solid var(--hairline)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 14,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            {practiceQuestions.map((q, idx) => (
                              <button
                                key={q.id || idx}
                                type="button"
                                className={idx === safeQuestionIdx ? 'btn btn-primary' : 'btn btn-ghost'}
                                onClick={() => handleSelectPracticeQuestion(idx)}
                                style={{
                                  padding: '3px 10px',
                                  minHeight: 26,
                                  fontSize: '0.75rem',
                                  borderRadius: 999,
                                }}
                              >
                                Question {idx + 1}
                              </button>
                            ))}
                          </div>
                          <button
                            type="button"
                            className="btn btn-ghost"
                            onClick={handleGenerateNewQuestion}
                            disabled={generatingQuestion}
                            style={{
                              padding: '3px 10px',
                              minHeight: 26,
                              fontSize: '0.75rem',
                              borderRadius: 999,
                            }}
                          >
                            <span>{generatingQuestion ? 'Generating…' : '+ New Question'}</span>
                          </button>
                        </div>

                        {displayedPracticePrompt && (
                          <div className="t-body" style={{ color: 'var(--label)' }}>
                            <RichText text={displayedPracticePrompt} block />
                          </div>
                        )}
                        {displayedPracticeMaterial?.svgMarkup && (
                          <div
                            style={{
                              maxWidth: 760,
                              width: '100%',
                              margin: '0 auto',
                              padding: '12px 14px',
                              borderRadius: 'var(--r-md)',
                              background: 'var(--bg-subtle)',
                              border: '1px solid var(--hairline)',
                            }}
                          >
                            {displayedPracticeMaterial.caption && (
                              <div className="t-caption" style={{ marginBottom: 8, fontWeight: 540 }}>
                                {displayedPracticeMaterial.caption}
                              </div>
                            )}
                            <DiagramFrame revision={`${topic.id}-${safeQuestionIdx}`}>
                              <svg
                                viewBox={displayedPracticeMaterial.viewBox || '0 0 840 260'}
                                style={{ width: '100%', height: 'auto', display: 'block' }}
                              >
                                <g dangerouslySetInnerHTML={{ __html: displayedPracticeMaterial.svgMarkup }} />
                              </svg>
                            </DiagramFrame>
                          </div>
                        )}
                      </div>
                    )}

                    <div
                      style={{
                        flex: '0 0 auto',
                        minHeight: 320,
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
                                  existingText={rawPractice}
                              whisperStatus={whisperStatus}
                              disabled={shaping}
                              onTranscript={(t) =>
                                setRawPractice((prev) => appendDictation(prev, t))
                              }
                            />
                          </div>
                        </div>

                        {practiceError && <p role="alert">{practiceError}</p>}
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
                            <span>{judging ? 'Judging…' : topic.judgement ? 'Re-judge' : 'Judge'}</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {topic.judgement && (
                      <div
                        style={{
                          borderTop: '1px solid var(--hairline)',
                          flexShrink: 0,
                        }}
                      >
                        <JudgementView
                          topicTitle={topic.title}
                          examFormat={topic.examFormat}
                          judgement={topic.judgement}
                          onClarify={onClarifyAnnotation}
                        />
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Fast-Forward Edge-Case Challenge Sheet */}
      <AnimatePresence>
        {ffOpen && (
          <motion.div
            className="sheet-scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeFastForward}
          >
            <motion.div
              className="sheet-panel"
              initial={{ opacity: 0, y: 18, rotateX: 6, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.97 }}
              transition={SPRING_SHEET}
              onClick={(e) => e.stopPropagation()}
              style={{
                maxWidth: 500,
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
              }}
            >
              {ffLoading ? (
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 10,
                    padding: '28px 12px',
                    textAlign: 'center',
                  }}
                >
                  <FastForward
                    size={22}
                    weight="light"
                    style={{ color: 'var(--label-3)' }}
                  />
                  <span className="t-body" style={{ color: 'var(--label-2)' }}>
                    Crafting an edge-case check…
                  </span>
                </div>
              ) : ffError && !ffData ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                    }}
                  >
                    <span className="t-title">Fast-forward check</span>
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon"
                      onClick={closeFastForward}
                      aria-label="Close"
                    >
                      <X size={16} weight="light" />
                    </button>
                  </div>
                  <p className="t-body" style={{ color: 'var(--status-red)', margin: 0 }}>
                    {ffError}
                  </p>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={closeFastForward}
                    >
                      Back to whiteboard
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={handleOpenFastForward}
                    >
                      Try again
                    </button>
                  </div>
                </div>
              ) : ffData ? (
                <form
                  onSubmit={handleSubmitFastForward}
                  style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      justifyContent: 'space-between',
                      gap: 12,
                    }}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <span className="t-title">Fast-forward check</span>
                      <span className="t-caption" style={{ color: 'var(--label-3)' }}>
                        Pass this to skip {ffData.skipStepIds?.length || 0}{' '}
                        {(ffData.skipStepIds?.length || 0) === 1 ? 'chunk' : 'chunks'}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon"
                      onClick={closeFastForward}
                      disabled={ffSubmitting}
                      aria-label="Close"
                    >
                      <X size={16} weight="light" />
                    </button>
                  </div>

                  <div
                    className="t-body"
                    style={{
                      color: 'var(--label)',
                      lineHeight: 1.55,
                      padding: '12px 14px',
                      borderRadius: 'var(--r-md)',
                      background: 'var(--bg-subtle)',
                      border: '1px solid var(--hairline)',
                    }}
                  >
                    <RichText text={ffData.challenge} />
                  </div>

                  <div style={{ position: 'relative', display: 'flex' }}>
                    <textarea
                      className="textarea"
                      rows={4}
                      autoFocus
                      style={{
                        minHeight: 96,
                        maxHeight: 200,
                        paddingRight: 44,
                        fontSize: '0.86rem',
                      }}
                      placeholder="Walk through your reasoning clearly…"
                      value={ffTrace}
                      disabled={ffSubmitting}
                      onChange={(e) => setFfTrace(e.target.value)}
                      onKeyDown={(e) => {
                        if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                          handleSubmitFastForward(e);
                        }
                      }}
                    />
                    <div style={{ position: 'absolute', right: 8, bottom: 8 }}>
                      <VoiceMicButton
                                  existingText={ffTrace}
                        whisperStatus={whisperStatus}
                        disabled={ffSubmitting}
                        onTranscript={(text) =>
                          setFfTrace((prev) => appendDictation(prev, text))
                        }
                      />
                    </div>
                  </div>

                  {ffError && (
                    <p
                      className="t-caption"
                      style={{ color: 'var(--status-red)', margin: 0 }}
                    >
                      {ffError}
                    </p>
                  )}

                  {ffFeedback && (
                    <motion.div
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={SPRING_UI}
                      style={{
                        padding: '10px 12px',
                        borderRadius: 'var(--r-md)',
                        background: 'var(--feedback-cyan-bg)',
                        border: '1px solid rgba(6, 182, 212, 0.28)',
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
                          fontSize: '0.8rem',
                          fontWeight: 600,
                          color: 'var(--feedback-cyan)',
                        }}
                      >
                        <Warning size={14} weight="light" style={{ flexShrink: 0 }} />
                        <span>Not quite — stay with this chunk</span>
                      </div>
                      <p
                        className="t-caption"
                        style={{
                          color: 'var(--label)',
                          margin: 0,
                          paddingLeft: 21,
                          lineHeight: 1.45,
                        }}
                      >
                        {ffFeedback}
                      </p>
                    </motion.div>
                  )}

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      marginTop: 2,
                    }}
                  >
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={handleSkipEdgeCaseCheck}
                      disabled={ffSubmitting}
                      style={{ color: 'var(--label-3)', fontSize: '0.78rem' }}
                    >
                      Skip check
                    </button>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <button
                        type="button"
                        className="btn btn-ghost"
                        onClick={closeFastForward}
                        disabled={ffSubmitting}
                      >
                        {ffFeedback ? 'Back to whiteboard' : 'Cancel'}
                      </button>
                      <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={ffSubmitting || !ffTrace.trim()}
                      >
                        <FastForward size={14} weight="light" />
                        <span>{ffSubmitting ? 'Checking…' : 'Prove & Skip'}</span>
                      </button>
                    </div>
                  </div>
                </form>
              ) : null}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {sketchPadOpen && (
          <SketchPadModal
            prompt={currentStep?.checkpointPrompt || currentStep?.title}
            onClose={() => setSketchPadOpen(false)}
            onAttach={(sketch) => {
              setPendingSketch(sketch);
              setSketchPadOpen(false);
              setPillPinned(true);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
