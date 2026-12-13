import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  House,
  BookOpen,
  Compass,
  Brain,
  Plus,
  GearSix,
  SidebarSimple,
  Chalkboard,
  CheckCircle,
  PencilSimple,
  SlidersHorizontal,
  Archive,
  Trash,
  CaretRight,
  CaretDown,
  X,
  ArrowsClockwise,
} from '@phosphor-icons/react';
import StartupSplash from './components/StartupSplash';
import OnboardingFlow from './components/OnboardingFlow';
import DashboardView from './components/DashboardView';
import TopicClassroom from './components/TopicClassroom';
import KnowledgeGraphView from './components/KnowledgeGraphView';
import RuminationView from './components/RuminationView';
import NewTopicModal from './components/NewTopicModal';
import TopicProbeModal from './components/TopicProbeModal';
import SettingsModal from './components/SettingsModal';
import MetaLearningModal from './components/MetaLearningModal';
import RuminatingOverlay from './components/RuminatingOverlay';
import FileDropOverlay from './components/FileDropOverlay';
import { SPRING_POPOVER, SPRING_SHEET } from './lib/springs';
import { I18nProvider, createTranslator } from './lib/i18n';

const VALID_VIEWS = ['dashboard', 'classroom', 'graph', 'rumination'];

const VIEW_SPRING = {
  type: 'spring' as const,
  bounce: 0,
  duration: 0.42,
};

function readFileAsBase64(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      resolve(result.includes(',') ? result.split(',')[1] : '');
    };
    reader.onerror = () => resolve('');
    reader.readAsDataURL(file);
  });
}

export default function App() {
  const [splashDone, setSplashDone] = useState(false);
  const [bootReady, setBootReady] = useState(false);
  const [profile, setProfile] = useState(null);
  const [topics, setTopics] = useState([]);
  const [graph, setGraph] = useState({ nodes: [], edges: [] });
  const [rumination, setRumination] = useState(null);
  const [duePropositions, setDuePropositions] = useState([]);
  const [prompts, setPrompts] = useState(null);
  const [auditEvents, setAuditEvents] = useState([]);
  const [probeSession, setProbeSession] = useState(null);
  const [sdkStatus, setSdkStatus] = useState(null);
  const [whisperStatus, setWhisperStatus] = useState(null);
  const [isDark, setIsDark] = useState(false);

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [view, setView] = useState('classroom');
  const [activeTopicId, setActiveTopicId] = useState(null);
  const [newTopicOpen, setNewTopicOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [metaLearningOpen, setMetaLearningOpen] = useState(false);
  const [isQuickRuminating, setIsQuickRuminating] = useState(false);
  const [researchingTopic, setResearchingTopic] = useState(null);
  const [researchActivities, setResearchActivities] = useState([]);

  // Topic context menu, inline rename, edit sheet, and archived disclosure
  const [contextMenu, setContextMenu] = useState(null);
  const [renamingId, setRenamingId] = useState(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [editingTopic, setEditingTopic] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editRubric, setEditRubric] = useState('');
  const [editSaving, setEditSaving] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [confirmReResearchTopic, setConfirmReResearchTopic] = useState(null);
  const contextMenuRef = useRef(null);
  const renameCancelRef = useRef(false);

  // Global drag-and-drop file attachments available anywhere in the conversation
  const [attachments, setAttachments] = useState([]);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const dragDepthRef = useRef(0);

  useEffect(() => {
    const splashTimer = setTimeout(() => setSplashDone(true), 1150);

    async function init() {
      const data = await window.socratez.bootstrap();
      const loadedTopics = data.topics || [];
      setProfile(data.profile);
      setTopics(loadedTopics);
      setGraph(data.graph || { nodes: [], edges: [] });
      setRumination(data.rumination);
      setDuePropositions(data.duePropositions || []);
      setPrompts(data.prompts || null);
      setAuditEvents(data.auditEvents || []);
      setSdkStatus(data.sdkStatus);
      setWhisperStatus(data.whisperStatus);
      setIsDark(Boolean(data.shouldUseDarkColors));
      const firstActive = loadedTopics.find((t) => !t.archived) || loadedTopics[0];
      if (data.profile?.onboarded) {
        const lastSession = data.profile?.lastSession;
        const restoredTopic =
          lastSession?.activeTopicId &&
          loadedTopics.find((t) => t.id === lastSession.activeTopicId);
        const targetTopic = restoredTopic || firstActive;
        if (targetTopic) {
          setActiveTopicId(targetTopic.id);
        }
        const restoredView = VALID_VIEWS.includes(lastSession?.view)
          ? lastSession.view
          : 'classroom';
        if (VALID_VIEWS.includes(lastSession?.view)) {
          setView(lastSession.view);
        }
        if (restoredView === 'classroom' && targetTopic) {
          setSidebarOpen(false);
        }
      } else if (firstActive) {
        setActiveTopicId(firstActive.id);
      }
      setBootReady(true);
    }
    init();

    const offTheme = window.socratez.onThemeUpdated(({ shouldUseDarkColors }) => {
      setIsDark(Boolean(shouldUseDarkColors));
    });

    const offMenu = window.socratez.onMenuAction((action) => {
      if (action === 'new-topic') setNewTopicOpen(true);
      if (action === 'open-settings') setSettingsOpen(true);
      if (action === 'toggle-sidebar') setSidebarOpen((v) => !v);
      if (action === 'view-dashboard') setView('dashboard');
      if (action === 'view-classroom') setView('classroom');
      if (action === 'view-graph') setView('graph');
      if (action === 'view-rumination') setView('rumination');
      if (action === 'run-rumination') {
        setView('rumination');
        handleRunRumination();
      }
    });

    const offResearchActivity = window.socratez.onResearchActivity?.((activity) => {
      if (!activity || !activity.id) return;
      setResearchActivities((prev) => {
        const idx = prev.findIndex((item) => item.id === activity.id);
        if (idx === -1) return [...prev, activity];
        const next = prev.slice();
        next[idx] = { ...prev[idx], ...activity };
        return next;
      });
    });

    // Global drag-and-drop listeners for ANY file at ANY point
    function onDragEnter(e) {
      if (!e.dataTransfer?.types?.includes('Files')) return;
      e.preventDefault();
      dragDepthRef.current += 1;
      setIsDraggingFile(true);
    }

    function onDragOver(e) {
      if (!e.dataTransfer?.types?.includes('Files')) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
    }

    function onDragLeave(e) {
      if (!e.dataTransfer?.types?.includes('Files')) return;
      e.preventDefault();
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
      if (dragDepthRef.current === 0) setIsDraggingFile(false);
    }

    async function onDrop(e) {
      if (!e.dataTransfer?.files?.length) return;
      e.preventDefault();
      dragDepthRef.current = 0;
      setIsDraggingFile(false);
      await handleIngestFileList(e.dataTransfer.files);
    }

    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);

    return () => {
      clearTimeout(splashTimer);
      offTheme();
      offMenu();
      offResearchActivity?.();
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
    };
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  useEffect(() => {
    if (!bootReady || !profile?.onboarded) return;
    window.socratez
      .updateProfile({ lastSession: { view, activeTopicId } })
      .catch(() => {});
  }, [bootReady, profile?.onboarded, view, activeTopicId]);

  useEffect(() => {
    if (!contextMenu) return;
    function handleMouseDown(e) {
      if (contextMenuRef.current && contextMenuRef.current.contains(e.target)) return;
      setContextMenu(null);
    }
    function handleKeyDown(e) {
      if (e.key === 'Escape') setContextMenu(null);
    }
    function handleResize() {
      setContextMenu(null);
    }
    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleResize);
    };
  }, [contextMenu]);

  useEffect(() => {
    if (!editingTopic) return;
    function handleKeyDown(e) {
      if (e.key === 'Escape' && !editSaving) setEditingTopic(null);
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [editingTopic, editSaving]);

  async function handleIngestFileList(fileList) {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList) as File[];
    const payload = await Promise.all(
      files.map(async (file) => {
        const sourcePath = window.socratez.getPathForFile(file);
        const base64 = sourcePath ? '' : await readFileAsBase64(file);
        return {
          name: file.name,
          sourcePath,
          base64,
          mimeType: file.type || '',
        };
      })
    );

    const ingested = await window.socratez.ingestFiles(payload);
    if (Array.isArray(ingested) && ingested.length > 0) {
      setAttachments((prev) => [...prev, ...ingested]);
    }
  }

  function handleRemoveAttachment(id) {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  }

  async function handleAppearanceChange(appearance) {
    const res = await window.socratez.setAppearance(appearance);
    setProfile(res.profile);
    setIsDark(Boolean(res.shouldUseDarkColors));
  }

  async function handleProfileUpdate(patch) {
    const res = await window.socratez.updateProfile(patch);
    setProfile(res.profile);
    setIsDark(Boolean(res.shouldUseDarkColors));
    if (patch.sdk?.provider) {
      setSdkStatus(null);
      setSdkStatus(await window.socratez.checkSdk());
    }
    if (patch.language || patch.whisper?.language) {
      setWhisperStatus(await window.socratez.whisperStatus());
    }
  }

  async function handleRecheckSdk() {
    const status = await window.socratez.checkSdk();
    setSdkStatus(status);
  }

  async function handleOnboardingAnalyze(payload) {
    const res = await window.socratez.analyzeOnboarding(payload);
    setGraph(res.graph);
    setProfile(res.profile);
    if (res.vectors) setRumination((prev) => ({ ...(prev || {}), vectors: res.vectors }));
    return res;
  }

  async function handleFinishOnboarding() {
    const updated = await window.socratez.completeOnboarding();
    setProfile(updated);
  }

  async function runTopicResearch(payload) {
    setNewTopicOpen(false);
    setProbeSession(null);
    setResearchActivities([]);
    setResearchingTopic({ title: payload.title });
    try {
      const res = await window.socratez.researchTopic(payload);
      setTopics(res.topics);
      setGraph(res.graph);
      setActiveTopicId(res.topic.id);
      setView('classroom');
      setSidebarOpen(false);
      if (res.vectors) setRumination((prev) => ({ ...(prev || {}), vectors: res.vectors }));
      if (res.auditEvents) setAuditEvents(res.auditEvents);
    } catch (err) {
      console.error('Research topic failed:', err);
    } finally {
      setResearchingTopic(null);
      setResearchActivities([]);
    }
  }

  async function handleCreateTopic(payload) {
    setNewTopicOpen(false);
    setProbeSession({ payload, questions: [], loading: true, evaluating: false });
    try {
      const res = await window.socratez.probeTopic(payload);
      const questions = Array.isArray(res?.questions) ? res.questions : [];
      if (questions.length === 0) {
        await runTopicResearch(payload);
        return;
      }
      setProbeSession({ payload, questions, loading: false, evaluating: false });
    } catch {
      await runTopicResearch(payload);
    }
  }

  async function handleSubmitProbeAnswers(answersMap) {
    if (!probeSession) return;
    setProbeSession((prev) => (prev ? { ...prev, evaluating: true } : null));
    try {
      const probeResult = await window.socratez.evaluateProbe({
        title: probeSession.payload.title,
        questions: probeSession.questions,
        answers: answersMap,
      });
      await runTopicResearch({ ...probeSession.payload, probeResult });
    } catch {
      await runTopicResearch(probeSession.payload);
    }
  }

  async function handleSavePrompts(overrides) {
    const next = await window.socratez.savePrompts(overrides);
    setPrompts(next);
    setAuditEvents(await window.socratez.getAuditLog({ limit: 100 }));
  }

  async function handleResetPrompts() {
    const next = await window.socratez.resetPrompts();
    setPrompts(next);
    setAuditEvents(await window.socratez.getAuditLog({ limit: 100 }));
  }

  async function handleRefreshAudit() {
    setAuditEvents(await window.socratez.getAuditLog({ limit: 100 }));
  }

  function handleReviewProposition(prop) {
    if (prop?.topicId) {
      handleOpenTopic(prop.topicId);
    }
  }

  async function handleSaveTopic(topic) {
    const res = await window.socratez.saveTopic(topic);
    setTopics(res.topics);
  }

  async function handleEvaluateCheckpoint(payload) {
    const res = await window.socratez.evaluateCheckpoint(payload);
    setGraph(res.graph);
    setTopics(res.topics);
    if (res.duePropositions) setDuePropositions(res.duePropositions);
    if (res.auditEvents) setAuditEvents(res.auditEvents);
    return res;
  }

  async function handleJudgeEssay(payload) {
    const res = await window.socratez.judgeEssay(payload);
    setProfile(res.profile);
    setTopics(res.topics);
    if (res.vectors) setRumination((prev) => ({ ...(prev || {}), vectors: res.vectors }));
    return res;
  }

  async function handleSaveRuminationMarkdown(payload) {
    const updated = await window.socratez.saveRuminationMarkdown(payload);
    setRumination(updated);
  }

  async function handleRunRumination() {
    const res = await window.socratez.runRumination();
    if (res.rumination) setRumination(res.rumination);
    return res;
  }

  async function handleQuickRuminate(preferenceText) {
    setMetaLearningOpen(false);
    setIsQuickRuminating(true);
    const minDelay = new Promise((resolve) => setTimeout(resolve, 900));
    try {
      const [res] = await Promise.all([
        window.socratez.quickRuminate(preferenceText),
        minDelay,
      ]);
      if (res?.rumination) {
        setRumination(res.rumination);
      } else if (
        res &&
        (res.userMd !== undefined || res.soulMd !== undefined || res.vectors !== undefined)
      ) {
        setRumination(res);
      }
    } catch (err) {
      await minDelay;
      console.error('Quick rumination failed:', err);
    } finally {
      setIsQuickRuminating(false);
    }
  }

  async function handleResetVault() {
    const res = await window.socratez.resetVault();
    setProfile(res?.profile ?? null);
    setTopics(res?.topics ?? []);
    setGraph(res?.graph ?? { nodes: [], edges: [] });
    setRumination(res?.rumination ?? null);
    setActiveTopicId(null);
    setAttachments([]);
    setView('classroom');
    setContextMenu(null);
    setRenamingId(null);
    setEditingTopic(null);
    setShowArchived(false);
    if (res && typeof res.shouldUseDarkColors === 'boolean') {
      setIsDark(res.shouldUseDarkColors);
    }
    setSettingsOpen(false);
  }

  function handleOpenTopic(id) {
    setActiveTopicId(id);
    setView('classroom');
    setSidebarOpen(false);
  }

  function handleTopicContextMenu(e, topic) {
    e.preventDefault();
    e.stopPropagation();
    const menuWidth = 188;
    const menuHeight = 168;
    const x = Math.max(8, Math.min(e.clientX, window.innerWidth - menuWidth - 8));
    const y = Math.max(8, Math.min(e.clientY, window.innerHeight - menuHeight - 8));
    setContextMenu({ x, y, topic });
  }

  function handleStartRename(topic) {
    setContextMenu(null);
    renameCancelRef.current = false;
    setSidebarOpen(true);
    if (topic.archived) setShowArchived(true);
    setRenamingId(topic.id);
    setRenameDraft(topic.title || '');
  }

  async function handleCommitRename(id) {
    if (renameCancelRef.current) {
      renameCancelRef.current = false;
      return;
    }
    const trimmed = renameDraft.trim();
    const existing = topics.find((t) => t.id === id);
    setRenamingId(null);
    if (!trimmed || !existing || trimmed === existing.title) return;
    const res = await window.socratez.updateTopicMeta(id, { title: trimmed });
    if (res?.topics) {
      setTopics(res.topics);
    } else if (Array.isArray(res)) {
      setTopics(res);
    } else {
      setTopics((prev) => prev.map((t) => (t.id === id ? { ...t, title: trimmed } : t)));
    }
  }

  function handleOpenEditTopic(topic) {
    setContextMenu(null);
    setEditingTopic(topic);
    setEditTitle(topic.title || '');
    setEditRubric(topic.rubric || topic.examFormat || '');
  }

  async function handleSubmitEditTopic(e) {
    e.preventDefault();
    if (!editingTopic || !editTitle.trim() || editSaving) return;
    setEditSaving(true);
    try {
      const patch = {
        title: editTitle.trim(),
        rubric: editRubric.trim(),
      };
      const res = await window.socratez.updateTopicMeta(editingTopic.id, patch);
      if (res?.topics) {
        setTopics(res.topics);
      } else if (Array.isArray(res)) {
        setTopics(res);
      } else {
        setTopics((prev) =>
          prev.map((t) => (t.id === editingTopic.id ? { ...t, ...patch } : t))
        );
      }
      setEditingTopic(null);
    } finally {
      setEditSaving(false);
    }
  }

  async function handleToggleArchiveTopic(topic) {
    setContextMenu(null);
    const nextArchived = !topic.archived;
    const res = await window.socratez.updateTopicMeta(topic.id, { archived: nextArchived });
    if (res?.topics) {
      setTopics(res.topics);
    } else if (Array.isArray(res)) {
      setTopics(res);
    } else {
      setTopics((prev) =>
        prev.map((t) => (t.id === topic.id ? { ...t, archived: nextArchived } : t))
      );
    }
  }

  async function handleConfirmReResearch() {
    const topic = confirmReResearchTopic;
    if (!topic) return;
    setConfirmReResearchTopic(null);
    setContextMenu(null);
    setResearchActivities([]);
    setResearchingTopic({ title: topic.title });
    try {
      const res = await window.socratez.reResearchTopic(topic.id);
      setTopics(res.topics);
      setGraph(res.graph);
      setActiveTopicId(res.topic.id);
      setView('classroom');
      setSidebarOpen(false);
      if (res.vectors) setRumination((prev) => ({ ...(prev || {}), vectors: res.vectors }));
    } catch (err) {
      console.error('Re-research topic failed:', err);
    } finally {
      setResearchingTopic(null);
      setResearchActivities([]);
    }
  }

  async function handleDeleteTopic(topic) {
    setContextMenu(null);
    if (renamingId === topic.id) setRenamingId(null);
    if (editingTopic?.id === topic.id) setEditingTopic(null);
    try {
      const res = await window.socratez.deleteTopic(topic.id);
      const nextTopics =
        res?.topics || (Array.isArray(res) ? res : topics.filter((t) => t.id !== topic.id));
      setTopics(nextTopics);
      if (res?.graph) setGraph(res.graph);
      if (res?.vectors) setRumination((prev) => ({ ...(prev || {}), vectors: res.vectors }));
      if (activeTopicId === topic.id) {
        const nextActive = nextTopics.find((t) => !t.archived) || nextTopics[0] || null;
        setActiveTopicId(nextActive ? nextActive.id : null);
      }
    } catch (err) {
      console.error('Delete topic failed:', err);
    }
  }

  const showSplash = !bootReady || !splashDone;
  const activeTopics = topics.filter((t) => !t.archived);
  const archivedTopics = topics.filter((t) => t.archived);
  const activeTopic =
    topics.find((t) => t.id === activeTopicId) || activeTopics[0] || topics[0] || null;
  const anySheetOpen =
    newTopicOpen ||
    settingsOpen ||
    metaLearningOpen ||
    Boolean(editingTopic) ||
    Boolean(confirmReResearchTopic);

  function renderSidebarTopic(t) {
    if (renamingId === t.id) {
      return (
        <div key={t.id} style={{ padding: '2px 4px' }}>
          <input
            className="input"
            autoFocus
            value={renameDraft}
            onFocus={(e) => e.target.select()}
            onChange={(e) => setRenameDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleCommitRename(t.id);
              } else if (e.key === 'Escape') {
                e.preventDefault();
                renameCancelRef.current = true;
                setRenamingId(null);
              }
            }}
            onBlur={() => handleCommitRename(t.id)}
            style={{
              padding: '4px 8px',
              fontSize: '0.82rem',
              borderRadius: 'var(--r-sm)',
              minHeight: 28,
            }}
          />
        </div>
      );
    }

    return (
      <button
        key={t.id}
        type="button"
        className={`nav-item ${view === 'classroom' && activeTopic?.id === t.id ? 'active' : ''}`}
        onClick={() => handleOpenTopic(t.id)}
        onContextMenu={(e) => handleTopicContextMenu(e, t)}
        style={t.archived ? { opacity: 0.68 } : undefined}
      >
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {t.title}
        </span>
      </button>
    );
  }

  const activeSteps = activeTopic?.steps || [];
  const activeAllMastered =
    activeSteps.length > 0 &&
    activeSteps.every((s) => activeTopic?.checkpoints?.[s.id]?.verdict === 'strong');

  const appLanguage = profile?.language || profile?.whisper?.language || 'en';
  const t = createTranslator(appLanguage);

  return (
    <I18nProvider language={appLanguage}>
      <AnimatePresence>{showSplash && <StartupSplash />}</AnimatePresence>
      <AnimatePresence>{isDraggingFile && <FileDropOverlay />}</AnimatePresence>

      {bootReady && (
        <div className={`app-shell ${anySheetOpen ? 'sheet-open' : ''}`}>
          <AnimatePresence initial={false}>
            {profile?.onboarded && sidebarOpen && (
              <motion.aside
                className="sidebar"
                aria-label="Workspace"
                initial={{ width: 0, opacity: 0, x: -16 }}
                animate={{ width: 224, opacity: 1, x: 0 }}
                exit={{ width: 0, opacity: 0, x: -16 }}
                transition={{ type: 'spring', bounce: 0, duration: 0.32 }}
                style={{ overflow: 'hidden' }}
              >
                <div className="sidebar-top-drag" />

                <div
                  style={{
                    minWidth: 224,
                    display: 'flex',
                    flexDirection: 'column',
                    flex: 1,
                    minHeight: 0,
                  }}
                >
                  <div className="sidebar-section">
                    <button
                      type="button"
                      className={`nav-item ${view === 'dashboard' ? 'active' : ''}`}
                      onClick={() => setView('dashboard')}
                    >
                      <House size={16} weight={view === 'dashboard' ? 'regular' : 'light'} />
                      <span>{t('common.dashboard')}</span>
                    </button>
                    <button
                      type="button"
                      className={`nav-item ${view === 'classroom' ? 'active' : ''}`}
                      onClick={() => setView('classroom')}
                    >
                      <BookOpen size={16} weight={view === 'classroom' ? 'regular' : 'light'} />
                      <span>{t('classroom.stage.explainer')}</span>
                    </button>
                    <button
                      type="button"
                      className={`nav-item ${view === 'graph' ? 'active' : ''}`}
                      onClick={() => setView('graph')}
                    >
                      <Compass size={16} weight={view === 'graph' ? 'regular' : 'light'} />
                      <span>{t('common.knowledgeGraph')}</span>
                      <span className="nav-meta">{graph.nodes?.length || 0}</span>
                    </button>
                    <button
                      type="button"
                      className={`nav-item ${view === 'rumination' ? 'active' : ''}`}
                      onClick={() => setView('rumination')}
                    >
                      <Brain size={16} weight={view === 'rumination' ? 'regular' : 'light'} />
                      <span>{t('common.rumination')}</span>
                    </button>
                  </div>

                  <div className="sidebar-topics" style={{ marginTop: 8 }}>
                    {activeTopics.map(renderSidebarTopic)}

                    {archivedTopics.length > 0 && (
                      <div style={{ marginTop: activeTopics.length > 0 ? 10 : 0 }}>
                        <button
                          type="button"
                          className="nav-item"
                          onClick={() => setShowArchived((v) => !v)}
                          style={{
                            fontSize: '0.75rem',
                            color: 'var(--label-3)',
                            gap: 6,
                            minHeight: 26,
                          }}
                        >
                          {showArchived ? (
                            <CaretDown size={12} weight="light" />
                          ) : (
                            <CaretRight size={12} weight="light" />
                          )}
                          <span>{t('sidebar.archived')} ({archivedTopics.length})</span>
                        </button>
                        {showArchived && (
                          <div style={{ marginTop: 2 }}>
                            {archivedTopics.map(renderSidebarTopic)}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="sidebar-footer">
                    <button type="button" className="nav-item" onClick={() => setSettingsOpen(true)}>
                      <GearSix size={16} weight="light" />
                      <span>{t('common.settings')}</span>
                    </button>
                  </div>
                </div>
              </motion.aside>
            )}
          </AnimatePresence>

          <main className="main-pane">
            <header className="toolbar">
              <div className="toolbar-left" style={{ paddingLeft: !profile?.onboarded || !sidebarOpen ? 68 : 0, minWidth: 0 }}>
                {profile?.onboarded && (
                  <>
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon"
                      onClick={() => setSidebarOpen((v) => !v)}
                      title="Toggle Sidebar (⌘\)"
                      aria-label="Toggle Sidebar"
                    >
                      <SidebarSimple size={17} weight="light" />
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon"
                      onClick={() => setView('dashboard')}
                      title="Return to Dashboard"
                      aria-label="Return to Dashboard"
                      style={
                        view === 'dashboard'
                          ? { color: 'var(--label)', background: 'var(--bg-subtle)' }
                          : undefined
                      }
                    >
                      <House size={17} weight="light" />
                    </button>
                  </>
                )}
                <span
                  style={{
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    letterSpacing: '-0.01em',
                    color: 'var(--label)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    maxWidth: 260,
                  }}
                >
                  {!profile?.onboarded
                    ? 'Socrates'
                    : view === 'dashboard'
                      ? 'Dashboard'
                      : view === 'classroom'
                        ? activeTopic?.title || 'Classroom'
                        : view === 'graph'
                          ? 'Knowledge Graph'
                          : 'Memory'}
                </span>
              </div>

              {profile?.onboarded && view === 'classroom' && activeTopic && activeAllMastered && (
                <div className="toolbar-center">
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      fontSize: '0.76rem',
                      fontWeight: 500,
                      color: 'var(--status-green)',
                      letterSpacing: '-0.005em',
                    }}
                  >
                    <CheckCircle size={13} weight="light" />
                    <span>Mastered</span>
                  </span>
                </div>
              )}

              <div className="toolbar-right">
                <span
                  className={`status-dot ${sdkStatus?.connected ? 'green' : 'amber'}`}
                  title={`${profile?.sdk?.provider === 'codex' ? 'Codex' : 'Antigravity'} ${sdkStatus?.connected ? 'connected' : 'offline'}`}
                />
                {profile?.onboarded && (
                  <>
                    {view === 'classroom' && activeTopic && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon"
                        onClick={() => setConfirmReResearchTopic(activeTopic)}
                        title="Re-research topic (replaces chunks & progress)"
                        aria-label="Re-research topic"
                      >
                        <ArrowsClockwise size={15} weight="light" />
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => setMetaLearningOpen(true)}
                      title="Meta-learning"
                      aria-label="Meta-learning"
                    >
                      <SlidersHorizontal size={15} weight="light" />
                      <span>Meta</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-icon"
                      onClick={() => setNewTopicOpen(true)}
                      title="New Topic (⌘N)"
                      aria-label="New Topic"
                    >
                      <Plus size={16} weight="light" />
                    </button>
                  </>
                )}
              </div>
            </header>

            {!profile?.onboarded ? (
              <OnboardingFlow
                profile={profile}
                sdkStatus={sdkStatus}
                whisperStatus={whisperStatus}
                attachments={attachments}
                onRemoveAttachment={handleRemoveAttachment}
                onAppearanceChange={handleAppearanceChange}
                onProfileUpdate={handleProfileUpdate}
                onRecheckSdk={handleRecheckSdk}
                onAnalyze={handleOnboardingAnalyze}
                onFinish={handleFinishOnboarding}
              />
            ) : (
              <div className="workspace-body stage-3d">
                <AnimatePresence mode="wait">
                  {view === 'dashboard' && (
                    <motion.div
                      key="view-dashboard"
                      initial={{ opacity: 0, rotateX: 5, scale: 0.985 }}
                      animate={{ opacity: 1, rotateX: 0, scale: 1 }}
                      exit={{ opacity: 0, rotateX: -4, scale: 0.985 }}
                      transition={VIEW_SPRING}
                      style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
                    >
                      <DashboardView
                        topics={topics}
                        graph={graph}
                        duePropositions={duePropositions}
                        onReviewProposition={handleReviewProposition}
                        onOpenTopic={handleOpenTopic}
                        onNewTopic={() => setNewTopicOpen(true)}
                        onContextMenuTopic={handleTopicContextMenu}
                      />
                    </motion.div>
                  )}

                  {view === 'classroom' && (
                    <motion.div
                      key={`view-classroom-${activeTopic?.id || 'empty'}`}
                      initial={{ opacity: 0, rotateX: 5, scale: 0.985 }}
                      animate={{ opacity: 1, rotateX: 0, scale: 1 }}
                      exit={{ opacity: 0, rotateX: -4, scale: 0.985 }}
                      transition={VIEW_SPRING}
                      style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
                    >
                      {activeTopic ? (
                        <TopicClassroom
                          topic={activeTopic}
                          whisperStatus={whisperStatus}
                          attachments={attachments}
                          onRemoveAttachment={handleRemoveAttachment}
                          onSaveTopic={handleSaveTopic}
                          onEvaluateCheckpoint={handleEvaluateCheckpoint}
                          onFastForwardComplete={({ topics: nextTopics, graph: nextGraph }) => {
                            if (nextTopics) setTopics(nextTopics);
                            if (nextGraph) setGraph(nextGraph);
                          }}
                          onShapeOutput={(payload) => window.socratez.shapeOutput(payload)}
                          onJudgeEssay={handleJudgeEssay}
                          onClarifyAnnotation={(payload) => window.socratez.clarifyAnnotation(payload)}
                        />
                      ) : (
                        <div
                          style={{
                            flex: 1,
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 16,
                            padding: 32,
                          }}
                        >
                          <Chalkboard size={26} weight="light" style={{ color: 'var(--label-3)' }} />
                          <p className="t-caption">Start a topic to begin a Socratic session.</p>
                          <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() => setNewTopicOpen(true)}
                          >
                            <Plus size={15} weight="light" />
                            <span>New Topic</span>
                          </button>
                        </div>
                      )}
                    </motion.div>
                  )}

                  {view === 'graph' && (
                    <motion.div
                      key="view-graph"
                      initial={{ opacity: 0, rotateX: 5, scale: 0.985 }}
                      animate={{ opacity: 1, rotateX: 0, scale: 1 }}
                      exit={{ opacity: 0, rotateX: -4, scale: 0.985 }}
                      transition={VIEW_SPRING}
                      style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
                    >
                      <KnowledgeGraphView graph={graph} onNewTopic={() => setNewTopicOpen(true)} />
                    </motion.div>
                  )}

                  {view === 'rumination' && (
                    <motion.div
                      key="view-rumination"
                      initial={{ opacity: 0, rotateX: 5, scale: 0.985 }}
                      animate={{ opacity: 1, rotateX: 0, scale: 1 }}
                      exit={{ opacity: 0, rotateX: -4, scale: 0.985 }}
                      transition={VIEW_SPRING}
                      style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
                    >
                      <RuminationView
                        profile={profile}
                        rumination={rumination}
                        prompts={prompts}
                        onSavePrompts={handleSavePrompts}
                        onResetPrompts={handleResetPrompts}
                        auditEvents={auditEvents}
                        onRefreshAudit={handleRefreshAudit}
                        onSaveMarkdown={handleSaveRuminationMarkdown}
                        onRunRumination={handleRunRumination}
                        onSearchVectors={(q) => window.socratez.searchVectors(q)}
                        onOpenVault={() => window.socratez.openVault()}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </main>
        </div>
      )}

      <AnimatePresence>
        {newTopicOpen && (
          <NewTopicModal
            defaultExamFormat={profile?.defaultExamFormat}
            attachments={attachments}
            onAddFiles={handleIngestFileList}
            onRemoveAttachment={handleRemoveAttachment}
            onClose={() => setNewTopicOpen(false)}
            onCreate={handleCreateTopic}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {probeSession && (
          <TopicProbeModal
            topicTitle={probeSession.payload?.title}
            scope={probeSession.payload?.scope}
            questions={probeSession.questions}
            loading={probeSession.loading}
            evaluating={probeSession.evaluating}
            onSubmitAnswers={handleSubmitProbeAnswers}
            onSkip={() => runTopicResearch(probeSession.payload)}
            onClose={() => setProbeSession(null)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {settingsOpen && (
          <SettingsModal
            profile={profile}
            sdkStatus={sdkStatus}
            whisperStatus={whisperStatus}
            onClose={() => setSettingsOpen(false)}
            onAppearanceChange={handleAppearanceChange}
            onProfileUpdate={handleProfileUpdate}
            onRecheckSdk={handleRecheckSdk}
            onOpenVault={() => window.socratez.openVault()}
            onResetVault={handleResetVault}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {metaLearningOpen && (
          <MetaLearningModal
            onClose={() => setMetaLearningOpen(false)}
            onSubmit={handleQuickRuminate}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>{isQuickRuminating && <RuminatingOverlay />}</AnimatePresence>
      <AnimatePresence>
        {researchingTopic && (
          <RuminatingOverlay
            label="Researching…"
            subtitle={researchingTopic.title}
            activities={researchActivities}
          />
        )}
      </AnimatePresence>

      {/* Topic Right-Click Context Menu */}
      <AnimatePresence>
        {contextMenu && (
          <motion.div
            ref={contextMenuRef}
            className="floating-inspector"
            role="menu"
            onMouseDown={(e) => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={SPRING_POPOVER}
            style={{
              position: 'fixed',
              left: contextMenu.x,
              top: contextMenu.y,
              zIndex: 80,
              width: 184,
              padding: 5,
              borderRadius: 'var(--r-md)',
              display: 'flex',
              flexDirection: 'column',
              gap: 1,
            }}
          >
            <button
              type="button"
              role="menuitem"
              className="nav-item"
              onClick={() => handleStartRename(contextMenu.topic)}
              style={{ color: 'var(--label)' }}
            >
              <PencilSimple size={15} weight="light" />
              <span>Rename</span>
            </button>
            <button
              type="button"
              role="menuitem"
              className="nav-item"
              onClick={() => handleOpenEditTopic(contextMenu.topic)}
              style={{ color: 'var(--label)' }}
            >
              <SlidersHorizontal size={15} weight="light" />
              <span>Edit…</span>
            </button>
            <button
              type="button"
              role="menuitem"
              className="nav-item"
              onClick={() => handleToggleArchiveTopic(contextMenu.topic)}
              style={{ color: 'var(--label)' }}
            >
              <Archive size={15} weight="light" />
              <span>{contextMenu.topic.archived ? 'Unarchive' : 'Archive'}</span>
            </button>
            <button
              type="button"
              role="menuitem"
              className="nav-item"
              onClick={() => {
                const t = contextMenu.topic;
                setContextMenu(null);
                setConfirmReResearchTopic(t);
              }}
              style={{ color: 'var(--status-red)' }}
            >
              <ArrowsClockwise size={15} weight="light" />
              <span>Re-research…</span>
            </button>
            <div style={{ height: 1, background: 'var(--hairline)', margin: '4px 6px' }} />
            <button
              type="button"
              role="menuitem"
              className="nav-item"
              onClick={() => handleDeleteTopic(contextMenu.topic)}
              style={{ color: 'var(--status-red)' }}
            >
              <Trash size={15} weight="light" />
              <span>Delete</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Destructive Re-Research Confirmation Sheet */}
      <AnimatePresence>
        {confirmReResearchTopic && (
          <motion.div
            className="sheet-scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setConfirmReResearchTopic(null)}
          >
            <motion.div
              className="sheet-panel"
              initial={{ opacity: 0, y: 18, rotateX: 6, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.97 }}
              transition={SPRING_SHEET}
              onClick={(e) => e.stopPropagation()}
              style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 420 }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                <span className="t-title">Re-research “{confirmReResearchTopic.title}”?</span>
                <button
                  type="button"
                  className="btn btn-ghost btn-icon"
                  onClick={() => setConfirmReResearchTopic(null)}
                  aria-label="Close"
                >
                  <X size={16} weight="light" />
                </button>
              </div>
              <p className="t-body" style={{ color: 'var(--label-2)' }}>
                This will discard all current chunks and mastery progress for this topic and run a fresh research pass using the original scope, rubric, and attached materials.
              </p>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setConfirmReResearchTopic(null)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={handleConfirmReResearch}
                  style={{
                    background: 'var(--status-red)',
                    color: '#ffffff',
                    borderColor: 'transparent',
                    fontWeight: 500,
                  }}
                >
                  <ArrowsClockwise size={14} weight="light" />
                  <span>Re-research</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edit Topic Sheet */}
      <AnimatePresence>
        {editingTopic && (
          <motion.div
            className="sheet-scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !editSaving && setEditingTopic(null)}
          >
            <motion.div
              className="sheet-panel"
              initial={{ opacity: 0, y: 18, rotateX: 6, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.97 }}
              transition={SPRING_SHEET}
              onClick={(e) => e.stopPropagation()}
            >
              <form
                onSubmit={handleSubmitEditTopic}
                style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                  <span className="t-title">Edit Topic</span>
                  <button
                    type="button"
                    className="btn btn-ghost btn-icon"
                    onClick={() => !editSaving && setEditingTopic(null)}
                    aria-label="Close"
                  >
                    <X size={16} weight="light" />
                  </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <label className="t-caption" htmlFor="edit-topic-title">
                    Title
                  </label>
                  <input
                    id="edit-topic-title"
                    className="input"
                    autoFocus
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    placeholder="Topic title"
                    required
                  />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <label className="t-caption" htmlFor="edit-topic-rubric">
                    Rubric or format
                  </label>
                  <textarea
                    id="edit-topic-rubric"
                    className="textarea"
                    style={{ minHeight: 96 }}
                    value={editRubric}
                    onChange={(e) => setEditRubric(e.target.value)}
                    placeholder="Format, rubric, or constraints…"
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => setEditingTopic(null)}
                    disabled={editSaving}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={!editTitle.trim() || editSaving}
                  >
                    <span>{editSaving ? 'Saving…' : 'Save'}</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </I18nProvider>
  );
}
