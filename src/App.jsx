import { useState, useEffect } from 'react';
import { AnimatePresence } from 'motion/react';
import {
  BookOpen,
  Compass,
  Brain,
  Plus,
  Settings,
  PanelLeft,
  Sparkles,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import OnboardingFlow from './components/OnboardingFlow';
import TopicClassroom from './components/TopicClassroom';
import KnowledgeGraphView from './components/KnowledgeGraphView';
import RuminationView from './components/RuminationView';
import NewTopicModal from './components/NewTopicModal';
import SettingsModal from './components/SettingsModal';

export default function App() {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [topics, setTopics] = useState([]);
  const [graph, setGraph] = useState({ nodes: [], edges: [] });
  const [rumination, setRumination] = useState(null);
  const [sdkStatus, setSdkStatus] = useState(null);
  const [whisperStatus, setWhisperStatus] = useState(null);
  const [isDark, setIsDark] = useState(false);

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [view, setView] = useState('classroom'); // 'classroom' | 'graph' | 'rumination'
  const [activeTopicId, setActiveTopicId] = useState(null);
  const [newTopicOpen, setNewTopicOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    async function init() {
      const data = await window.socratez.bootstrap();
      setProfile(data.profile);
      setTopics(data.topics || []);
      setGraph(data.graph || { nodes: [], edges: [] });
      setRumination(data.rumination);
      setSdkStatus(data.sdkStatus);
      setWhisperStatus(data.whisperStatus);
      setIsDark(Boolean(data.shouldUseDarkColors));
      if (data.topics?.[0]) setActiveTopicId(data.topics[0].id);
      setLoading(false);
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

    return () => {
      offTheme();
      offMenu();
    };
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
  }, [isDark]);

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

  if (loading) {
    return (
      <div style={{ height: '100vh', display: 'grid', placeItems: 'center' }}>
        <span className="t-caption">Opening classroom…</span>
      </div>
    );
  }

  const activeTopic = topics.find((t) => t.id === activeTopicId) || topics[0] || null;
  const anySheetOpen = newTopicOpen || settingsOpen;

  return (
    <>
      <div className={`app-shell ${anySheetOpen ? 'sheet-open' : ''}`}>
        {profile?.onboarded && sidebarOpen && (
          <aside className="sidebar" aria-label="Workspace navigation">
            <div className="sidebar-top-drag" />

            <div className="sidebar-section">
              <div className="sidebar-label t-eyebrow">Studio</div>
              <button
                type="button"
                className={`nav-item ${view === 'classroom' ? 'active' : ''}`}
                onClick={() => setView('classroom')}
              >
                <BookOpen size={15} />
                <span>Classroom</span>
              </button>
              <button
                type="button"
                className={`nav-item ${view === 'graph' ? 'active' : ''}`}
                onClick={() => setView('graph')}
              >
                <Compass size={15} />
                <span>Knowledge Graph</span>
                <span className="nav-meta">{graph.nodes?.length || 0}</span>
              </button>
              <button
                type="button"
                className={`nav-item ${view === 'rumination' ? 'active' : ''}`}
                onClick={() => setView('rumination')}
              >
                <Brain size={15} />
                <span>Rumination</span>
              </button>
            </div>

            <div className="sidebar-section" style={{ paddingBottom: 0 }}>
              <div
                className="sidebar-label"
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
              >
                <span className="t-eyebrow">Topics</span>
                <button
                  type="button"
                  className="btn btn-ghost btn-icon"
                  style={{ minHeight: 22, minWidth: 22, padding: 2 }}
                  onClick={() => setNewTopicOpen(true)}
                  title="New Topic (⌘N)"
                  aria-label="New Topic"
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>

            <div className="sidebar-topics">
              {topics.length === 0 ? (
                <div className="t-caption" style={{ padding: '6px 10px' }}>
                  No topics yet
                </div>
              ) : (
                topics.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className={`nav-item ${view === 'classroom' && activeTopic?.id === t.id ? 'active' : ''}`}
                    onClick={() => {
                      setActiveTopicId(t.id);
                      setView('classroom');
                    }}
                  >
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {t.title}
                    </span>
                  </button>
                ))
              )}
            </div>

            <div className="sidebar-footer">
              <button type="button" className="nav-item" onClick={() => setSettingsOpen(true)}>
                <Settings size={15} />
                <span>Settings</span>
              </button>
            </div>
          </aside>
        )}

        <main className="main-pane">
          <header className="toolbar">
            <div className="toolbar-left" style={{ paddingLeft: !profile?.onboarded || !sidebarOpen ? 68 : 0 }}>
              {profile?.onboarded && (
                <button
                  type="button"
                  className="btn btn-ghost btn-icon"
                  onClick={() => setSidebarOpen((v) => !v)}
                  title="Toggle Sidebar (⌘\)"
                  aria-label="Toggle Sidebar"
                >
                  <PanelLeft size={16} />
                </button>
              )}
              <span className="t-heading" style={{ fontSize: '0.9rem' }}>
                Socratez
              </span>
            </div>

            <div className="toolbar-right">
              <span className={`pill ${sdkStatus?.connected ? 'green' : 'amber'}`}>
                {sdkStatus?.connected ? <CheckCircle2 size={12} /> : <AlertCircle size={12} />}
                {sdkStatus?.connected ? 'Antigravity' : 'Offline Mode'}
              </span>
              {profile?.onboarded && (
                <button type="button" className="btn btn-primary" onClick={() => setNewTopicOpen(true)}>
                  <Plus size={14} />
                  <span>New Topic</span>
                </button>
              )}
            </div>
          </header>

          {!profile?.onboarded ? (
            <OnboardingFlow
              profile={profile}
              sdkStatus={sdkStatus}
              whisperStatus={whisperStatus}
              onAppearanceChange={handleAppearanceChange}
              onProfileUpdate={handleProfileUpdate}
              onRecheckSdk={handleRecheckSdk}
              onAnalyze={handleOnboardingAnalyze}
              onFinish={handleFinishOnboarding}
            />
          ) : (
            <div className="content-scroll">
              {view === 'classroom' &&
                (activeTopic ? (
                  <TopicClassroom
                    topic={activeTopic}
                    whisperStatus={whisperStatus}
                    onSaveTopic={handleSaveTopic}
                    onEvaluateCheckpoint={handleEvaluateCheckpoint}
                    onShapeOutput={(payload) => window.socratez.shapeOutput(payload)}
                    onJudgeEssay={handleJudgeEssay}
                    onClarifyAnnotation={(payload) => window.socratez.clarifyAnnotation(payload)}
                  />
                ) : (
                  <div className="classroom-container">
                    <div
                      className="card"
                      style={{
                        textAlign: 'center',
                        padding: '56px 28px',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 12,
                      }}
                    >
                      <div className="research-orb" style={{ animation: 'none' }}>
                        <Sparkles size={24} />
                      </div>
                      <h1 className="t-display">Your board is clear.</h1>
                      <p className="t-body" style={{ color: 'var(--label-2)', maxWidth: 440 }}>
                        Pick a topic and optional exam rubric. Socratez will research it, sketch an interactive 2D
                        whiteboard, and challenge your reasoning step by step.
                      </p>
                      <button
                        type="button"
                        className="btn btn-primary"
                        style={{ marginTop: 8 }}
                        onClick={() => setNewTopicOpen(true)}
                      >
                        <Plus size={15} />
                        <span>Start Your First Topic</span>
                      </button>
                    </div>
                  </div>
                ))}

              {view === 'graph' && (
                <KnowledgeGraphView graph={graph} onNewTopic={() => setNewTopicOpen(true)} />
              )}

              {view === 'rumination' && (
                <RuminationView
                  profile={profile}
                  rumination={rumination}
                  onSaveMarkdown={handleSaveRuminationMarkdown}
                  onRunRumination={handleRunRumination}
                  onSearchVectors={(q) => window.socratez.searchVectors(q)}
                  onOpenVault={() => window.socratez.openVault()}
                />
              )}
            </div>
          )}
        </main>
      </div>

      <AnimatePresence>
        {newTopicOpen && (
          <NewTopicModal
            defaultExamFormat={profile?.defaultExamFormat}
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
