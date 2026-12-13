import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  BookOpen,
  Compass,
  Brain,
  Plus,
  GearSix,
  SidebarSimple,
  Sparkle,
  CheckCircle,
} from '@phosphor-icons/react';
import StartupSplash from './components/StartupSplash';
import OnboardingFlow from './components/OnboardingFlow';
import TopicClassroom from './components/TopicClassroom';
import KnowledgeGraphView from './components/KnowledgeGraphView';
import RuminationView from './components/RuminationView';
import NewTopicModal from './components/NewTopicModal';
import SettingsModal from './components/SettingsModal';
import FileDropOverlay from './components/FileDropOverlay';

const VIEW_SPRING = {
  type: 'spring',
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
  const [sdkStatus, setSdkStatus] = useState(null);
  const [whisperStatus, setWhisperStatus] = useState(null);
  const [isDark, setIsDark] = useState(false);

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [view, setView] = useState('classroom');
  const [activeTopicId, setActiveTopicId] = useState(null);
  const [newTopicOpen, setNewTopicOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Global drag-and-drop file attachments available anywhere in the conversation
  const [attachments, setAttachments] = useState([]);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const dragDepthRef = useRef(0);

  useEffect(() => {
    const splashTimer = setTimeout(() => setSplashDone(true), 820);

    async function init() {
      const data = await window.socratez.bootstrap();
      setProfile(data.profile);
      setTopics(data.topics || []);
      setGraph(data.graph || { nodes: [], edges: [] });
      setRumination(data.rumination);
      setSdkStatus(data.sdkStatus);
      setWhisperStatus(data.whisperStatus);
      setIsDark(Boolean(data.shouldUseDarkColors));
      if (data.topics?.[0]) {
        setActiveTopicId(data.topics[0].id);
        if (data.profile?.onboarded) setSidebarOpen(false);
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
      if (action === 'view-classroom') setView('classroom');
      if (action === 'view-graph') setView('graph');
      if (action === 'view-rumination') setView('rumination');
      if (action === 'run-rumination') {
        setView('rumination');
        handleRunRumination();
      }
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

      const dropped = Array.from(e.dataTransfer.files);
      const payload = await Promise.all(
        dropped.map(async (file) => {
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

    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);

    return () => {
      clearTimeout(splashTimer);
      offTheme();
      offMenu();
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
    };
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
  }, [isDark]);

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

  async function handleCreateTopic(payload) {
    const res = await window.socratez.researchTopic(payload);
    setTopics(res.topics);
    setGraph(res.graph);
    setActiveTopicId(res.topic.id);
    setView('classroom');
    setSidebarOpen(false);
    if (res.vectors) setRumination((prev) => ({ ...(prev || {}), vectors: res.vectors }));
  }

  async function handleSaveTopic(topic) {
    const res = await window.socratez.saveTopic(topic);
    setTopics(res.topics);
  }

  async function handleEvaluateCheckpoint(payload) {
    const res = await window.socratez.evaluateCheckpoint(payload);
    setGraph(res.graph);
    setTopics(res.topics);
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

  const showSplash = !bootReady || !splashDone;
  const activeTopic = topics.find((t) => t.id === activeTopicId) || topics[0] || null;
  const anySheetOpen = newTopicOpen || settingsOpen;

  const activeSteps = activeTopic?.steps || [];
  const activeAllMastered =
    activeSteps.length > 0 &&
    activeSteps.every((s) => activeTopic?.checkpoints?.[s.id]?.verdict === 'strong');

  return (
    <>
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
                      className={`nav-item ${view === 'classroom' ? 'active' : ''}`}
                      onClick={() => setView('classroom')}
                    >
                      <BookOpen size={16} weight={view === 'classroom' ? 'regular' : 'light'} />
                      <span>Classroom</span>
                    </button>
                    <button
                      type="button"
                      className={`nav-item ${view === 'graph' ? 'active' : ''}`}
                      onClick={() => setView('graph')}
                    >
                      <Compass size={16} weight={view === 'graph' ? 'regular' : 'light'} />
                      <span>Graph</span>
                      <span className="nav-meta">{graph.nodes?.length || 0}</span>
                    </button>
                    <button
                      type="button"
                      className={`nav-item ${view === 'rumination' ? 'active' : ''}`}
                      onClick={() => setView('rumination')}
                    >
                      <Brain size={16} weight={view === 'rumination' ? 'regular' : 'light'} />
                      <span>Memory</span>
                    </button>
                  </div>

                  <div className="sidebar-topics" style={{ marginTop: 8 }}>
                    {topics.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        className={`nav-item ${view === 'classroom' && activeTopic?.id === t.id ? 'active' : ''}`}
                        onClick={() => {
                          setActiveTopicId(t.id);
                          setView('classroom');
                          setSidebarOpen(false);
                        }}
                      >
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {t.title}
                        </span>
                      </button>
                    ))}
                  </div>

                  <div className="sidebar-footer">
                    <button type="button" className="nav-item" onClick={() => setSettingsOpen(true)}>
                      <GearSix size={16} weight="light" />
                      <span>Settings</span>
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
                  <button
                    type="button"
                    className="btn btn-ghost btn-icon"
                    onClick={() => setSidebarOpen((v) => !v)}
                    title="Toggle Sidebar (⌘\)"
                    aria-label="Toggle Sidebar"
                  >
                    <SidebarSimple size={17} weight="light" />
                  </button>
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
                  title={sdkStatus?.connected ? 'Antigravity connected' : 'Antigravity offline'}
                />
                {profile?.onboarded && (
                  <button
                    type="button"
                    className="btn btn-primary btn-icon"
                    onClick={() => setNewTopicOpen(true)}
                    title="New Topic (⌘N)"
                    aria-label="New Topic"
                  >
                    <Plus size={16} weight="light" />
                  </button>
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
                          <Sparkle size={26} weight="light" style={{ color: 'var(--label-3)' }} />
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
            onRemoveAttachment={handleRemoveAttachment}
            onClose={() => setNewTopicOpen(false)}
            onCreate={handleCreateTopic}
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
          />
        )}
      </AnimatePresence>
    </>
  );
}
