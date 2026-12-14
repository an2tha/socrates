const { app, BrowserWindow, ipcMain, Menu, nativeImage, nativeTheme, shell } = require('electron');
const path = require('path');

const APP_NAME = 'Socrates';
const APP_ICON_PATH = path.join(__dirname, '..', 'assets', 'icon.png');

app.setName(APP_NAME);
if (process.platform === 'win32') {
  app.setAppUserModelId('com.socrates.app');
}
const { VaultService } = require('./services/vault');
const { createAgentService } = require('./services/codex');
const { WhisperService } = require('./services/whisper');
const { MemoryDecayService } = require('./services/memoryDecay');
const { AuditLogService } = require('./services/auditLog');
const { PromptStoreService } = require('./services/promptStore');
const { findMissingPrerequisite } = require('./services/dagPlanner');

let mainWindow = null;
let vault = null;
let antigravity = null;
let whisper = null;
let memoryDecay = null;
let auditLog = null;
let promptStore = null;
let isRuminatingBeforeQuit = false;

function sendMenuAction(action) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('socratez:menu-action', action);
  }
}

function buildAppMenu() {
  const isMac = process.platform === 'darwin';
  const template = [
    ...(isMac
      ? [
          {
            label: APP_NAME,
            submenu: [
              { role: 'about', label: `About ${APP_NAME}` },
              { type: 'separator' },
              { label: 'Settings…', accelerator: 'CmdOrCtrl+,', click: () => sendMenuAction('open-settings') },
              { type: 'separator' },
              { role: 'services' },
              { type: 'separator' },
              { role: 'hide', label: `Hide ${APP_NAME}` },
              { role: 'hideOthers' },
              { role: 'unhide' },
              { type: 'separator' },
              { role: 'quit', label: `Quit ${APP_NAME}` },
            ],
          },
        ]
      : []),
    {
      label: 'File',
      submenu: [
        { label: 'New Topic', accelerator: 'CmdOrCtrl+N', click: () => sendMenuAction('new-topic') },
        { label: 'Run Rumination Loop', accelerator: 'CmdOrCtrl+Shift+R', click: () => sendMenuAction('run-rumination') },
        { type: 'separator' },
        {
          label: 'Reveal Vault in Finder',
          click: () => {
            if (vault) shell.openPath(vault.vaultDir);
          },
        },
        { type: 'separator' },
        isMac ? { role: 'close' } : { role: 'quit' },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' },
      ],
    },
    {
      label: 'View',
      submenu: [
        { label: 'Classroom', accelerator: 'CmdOrCtrl+1', click: () => sendMenuAction('view-classroom') },
        { label: 'Knowledge Graph', accelerator: 'CmdOrCtrl+2', click: () => sendMenuAction('view-graph') },
        { label: 'Rumination & Memory', accelerator: 'CmdOrCtrl+3', click: () => sendMenuAction('view-rumination') },
        { type: 'separator' },
        { label: 'Toggle Sidebar', accelerator: 'CmdOrCtrl+\\', click: () => sendMenuAction('toggle-sidebar') },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
        { role: 'toggleDevTools' },
      ],
    },
    {
      label: 'Window',
      submenu: [{ role: 'minimize' }, { role: 'zoom' }, ...(isMac ? [{ role: 'front' }] : [])],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createWindow() {
  const isMac = process.platform === 'darwin';
  mainWindow = new BrowserWindow({
    width: 1240,
    height: 820,
    minWidth: 860,
    minHeight: 600,
    title: APP_NAME,
    icon: APP_ICON_PATH,
    ...(isMac
      ? {
          titleBarStyle: 'hiddenInset',
          trafficLightPosition: { x: 16, y: 16 },
          vibrancy: 'sidebar',
          visualEffectState: 'followWindow',
        }
      : {}),
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#1c1c1e' : '#ffffff',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  mainWindow.on('page-title-updated', (event) => {
    event.preventDefault();
    mainWindow.setTitle(APP_NAME);
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function registerIpc() {
  ipcMain.handle('socratez:bootstrap', async () => {
    const profile = vault.getProfile();
    nativeTheme.themeSource = profile.appearance || 'system';
    const [sdkStatus, whisperStatus] = await Promise.all([
      antigravity.checkStatus(),
      Promise.resolve(whisper.getStatus()),
    ]);
    return {
      profile,
      topics: vault.listTopics(),
      graph: vault.getGraph(),
      rumination: vault.getRuminationFiles(),
      duePropositions: memoryDecay.getDuePropositions({ limit: 8 }),
      prompts: promptStore.getPrompts(),
      auditEvents: auditLog.readEvents({ limit: 100 }),
      sdkStatus,
      whisperStatus,
      shouldUseDarkColors: nativeTheme.shouldUseDarkColors,
    };
  });

  ipcMain.handle('socratez:set-appearance', (_e, appearance) => {
    const valid = ['system', 'light', 'dark'].includes(appearance) ? appearance : 'system';
    nativeTheme.themeSource = valid;
    const profile = vault.updateProfile({ appearance: valid });
    return { profile, shouldUseDarkColors: nativeTheme.shouldUseDarkColors };
  });

  ipcMain.handle('socratez:update-profile', (_e, patch) => {
    const profile = vault.updateProfile(patch);
    if (patch?.appearance) {
      nativeTheme.themeSource = patch.appearance;
    }
    return { profile, shouldUseDarkColors: nativeTheme.shouldUseDarkColors };
  });

  ipcMain.handle('socratez:check-sdk', () => antigravity.checkStatus());

  ipcMain.handle('socratez:ingest-files', (_e, files = []) => {
    return (files || []).map((f) => vault.ingestFile(f));
  });

  ipcMain.handle('socratez:onboarding-analyze', async (_e, payload) => {
    const profile = vault.getProfile();
    const rum = vault.getRuminationFiles();
    const res = await antigravity.analyzeOnboarding({
      focusArea: payload.focusArea,
      examFormat: payload.examFormat || '',
      rawReasoning: payload.rawReasoning,
      attachments: payload.attachments || [],
      model: profile.sdk?.model,
      effort: profile.sdk?.effort,
      agentInstructions: rum.agentInstructions,
    });

    const graph = vault.mergeGraphDelta(res.reasoningModel || {});
    vault.vectorStore.upsert({
      kind: 'onboarding_gist',
      title: `Onboarding: ${payload.focusArea}`,
      gist: res.gist || res.baselineSummary,
      tags: [payload.focusArea, payload.examFormat].filter(Boolean),
    });

    const updatedProfile = vault.updateProfile({
      focusArea: payload.focusArea,
      defaultExamFormat: payload.examFormat,
    });

    return { ...res, graph, profile: updatedProfile, vectors: vault.vectorStore.list(30) };
  });

  ipcMain.handle('socratez:complete-onboarding', () => {
    return vault.updateProfile({ onboarded: true });
  });

  ipcMain.handle('socratez:probe-topic', async (_e, payload) => {
    const profile = vault.getProfile();
    const rum = vault.getRuminationFiles();
    const res = await antigravity.probeTopic({
      topic: payload.title,
      scope: payload.scope || '',
      examFormat: payload.examFormat || '',
      attachments: payload.attachments || [],
      model: profile.sdk?.model,
      effort: profile.sdk?.effort,
      agentInstructions: rum.agentInstructions,
      promptOverride: promptStore.getPrompts().effective.probe,
    });
    auditLog.appendEvent({
      type: 'probe_start',
      topicTitle: payload.title,
      summary: `Generated ${(res.questions || []).length} diagnostic probe questions for ${payload.title}`,
      payload: { questionCount: (res.questions || []).length },
    });
    return res;
  });

  ipcMain.handle('socratez:evaluate-probe', async (_e, payload) => {
    const profile = vault.getProfile();
    const rum = vault.getRuminationFiles();
    const res = await antigravity.evaluateProbe({
      topic: payload.title,
      questions: payload.questions || [],
      answers: payload.answers || {},
      model: profile.sdk?.model,
      effort: profile.sdk?.effort,
      agentInstructions: rum.agentInstructions,
      promptOverride: promptStore.getPrompts().effective.probe,
    });
    auditLog.appendEvent({
      type: 'probe_evaluated',
      topicTitle: payload.title,
      summary: res.summary || `Evaluated baseline probe for ${payload.title}`,
      payload: { knownConcepts: res.knownConcepts, gaps: res.gaps },
    });
    return res;
  });

  ipcMain.handle('socratez:research-topic', async (_e, payload) => {
    const profile = vault.getProfile();
    const rum = vault.getRuminationFiles();
    const related = vault.vectorStore.query(`${payload.title} ${payload.scope || ''} ${payload.rubric || ''}`, 3);
    const memoryContext = related.map((r) => `- ${r.title}: ${r.gist}`).join('\n');

    const res = await antigravity.researchTopic({
      title: payload.title,
      scope: payload.scope || '',
      examFormat: payload.examFormat || '',
      rubric: payload.rubric || '',
      attachments: payload.attachments || [],
      attachmentsDir: vault.attachmentsDir,
      memoryContext,
      probeResult: payload.probeResult || null,
      promptOverride: promptStore.getPrompts().effective.plan,
      model: profile.sdk?.model,
      effort: profile.sdk?.effort,
      agentInstructions: rum.agentInstructions,
      onActivity: (activity) => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('socratez:research-activity', activity);
        }
      },
    });

    const topic = vault.saveTopic({
      title: payload.title,
      scope: payload.scope || '',
      examFormat: payload.examFormat || '',
      rubric: payload.rubric || '',
      attachments: payload.attachments || [],
      overview: res.overview,
      modules: res.modules || [],
      steps: res.steps,
      briefMarkdown: res.briefMarkdown,
      practicePrompt: res.practicePrompt,
      practiceMaterial: res.practiceMaterial || null,
      source: res.source,
      currentStepIndex: 0,
      checkpoints: {},
      rawPracticeTrace: '',
      shapedDraft: '',
      judgement: null,
    });

    const graph = vault.mergeGraphDelta({
      nodes: (res.nodes || []).map((n) => ({ ...n, topicId: topic.id })),
      edges: res.edges || [],
    });

    vault.vectorStore.upsert({
      kind: 'topic_research',
      topicId: topic.id,
      title: topic.title,
      gist: topic.overview,
      tags: [topic.title, topic.examFormat].filter(Boolean),
    });

    auditLog.appendEvent({
      type: 'topic_created',
      topicId: topic.id,
      topicTitle: topic.title,
      summary: `Built ${(topic.steps || []).length}-step DAG curriculum for ${topic.title}`,
      payload: { stepCount: (topic.steps || []).length, usedProbe: Boolean(payload.probeResult) },
    });

    return {
      topic,
      topics: vault.listTopics(),
      graph,
      vectors: vault.vectorStore.list(30),
      auditEvents: auditLog.readEvents({ limit: 100 }),
    };
  });

  ipcMain.handle('socratez:re-research-topic', async (_e, id) => {
    const existing = vault.getTopic(id);
    if (!existing) throw new Error('Topic not found');

    const profile = vault.getProfile();
    const rum = vault.getRuminationFiles();

    // Prune previous graph nodes/edges and vectors for this topic before re-researching
    const prevGraph = vault.getGraph();
    const keptNodes = (prevGraph.nodes || []).filter((n) => n.topicId !== id);
    const keptIds = new Set(keptNodes.map((n) => n.id));
    const keptEdges = (prevGraph.edges || []).filter((e) => keptIds.has(e.source) && keptIds.has(e.target));
    vault.saveGraph({ nodes: keptNodes, edges: keptEdges });
    vault.vectorStore.entries = (vault.vectorStore.entries || []).filter((e) => e.topicId !== id);
    vault.vectorStore.save();

    const related = vault.vectorStore.query(`${existing.title} ${existing.scope || ''} ${existing.rubric || ''}`, 3);
    const memoryContext = related.map((r) => `- ${r.title}: ${r.gist}`).join('\n');

    const res = await antigravity.researchTopic({
      title: existing.title,
      scope: existing.scope || '',
      examFormat: existing.examFormat || '',
      rubric: existing.rubric || '',
      attachments: existing.attachments || [],
      attachmentsDir: vault.attachmentsDir,
      memoryContext,
      model: profile.sdk?.model,
      effort: profile.sdk?.effort,
      agentInstructions: rum.agentInstructions,
      onActivity: (activity) => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('socratez:research-activity', activity);
        }
      },
    });

    const topic = vault.saveTopic({
      id: existing.id,
      createdAt: existing.createdAt,
      archived: Boolean(existing.archived),
      title: existing.title,
      scope: existing.scope || '',
      examFormat: existing.examFormat || '',
      rubric: existing.rubric || '',
      attachments: existing.attachments || [],
      overview: res.overview,
      modules: res.modules || [],
      steps: res.steps,
      briefMarkdown: res.briefMarkdown,
      practicePrompt: res.practicePrompt,
      practiceMaterial: res.practiceMaterial || null,
      source: res.source,
      currentStepIndex: 0,
      checkpoints: {},
      rawPracticeTrace: '',
      shapedDraft: '',
      judgement: null,
    });

    const graph = vault.mergeGraphDelta({
      nodes: (res.nodes || []).map((n) => ({ ...n, topicId: topic.id })),
      edges: res.edges || [],
    });

    vault.vectorStore.upsert({
      kind: 'topic_research',
      topicId: topic.id,
      title: topic.title,
      gist: topic.overview,
      tags: [topic.title, topic.examFormat].filter(Boolean),
    });

    auditLog.appendEvent({
      type: 'topic_reresearched',
      topicId: topic.id,
      topicTitle: topic.title,
      summary: `Rebuilt ${(topic.steps || []).length}-step DAG curriculum for ${topic.title}`,
      payload: { stepCount: (topic.steps || []).length },
    });

    return {
      topic,
      topics: vault.listTopics(),
      graph,
      vectors: vault.vectorStore.list(30),
      auditEvents: auditLog.readEvents({ limit: 100 }),
    };
  });

  ipcMain.handle('socratez:save-topic', (_e, topic) => {
    const saved = vault.saveTopic(topic);
    return { topic: saved, topics: vault.listTopics() };
  });

  ipcMain.handle('socratez:delete-topic', (_e, id) => vault.deleteTopic(id));

  ipcMain.handle('socratez:update-topic-meta', (_e, { id, patch }) => vault.updateTopicMeta(id, patch));

  ipcMain.handle('socratez:evaluate-checkpoint', async (_e, payload) => {
    const profile = vault.getProfile();
    const rum = vault.getRuminationFiles();
    const savedTopic = vault.getTopic(payload.topicId);
    const savedStep = savedTopic?.steps?.find((step) => step.id === payload.stepId);
    if (!savedStep || !payload.userTrace?.trim()) throw new Error('A reasoning step is required.');
    const previous = savedTopic.checkpoints?.[savedStep.id];
    const res = savedStep.kind === 'wall_question'
      ? await antigravity.evaluateWallQuestion({ topicTitle: savedTopic.title, step: savedStep,
          history: previous?.history || [], diagram: previous?.diagram || savedStep.diagram,
          userTrace: payload.userTrace.trim(),
          attachments: payload.attachments || [],
          attachmentsDir: vault.attachmentsDir,
          model: profile.sdk?.model, effort: profile.sdk?.effort,
          agentInstructions: rum.agentInstructions })
      : await antigravity.evaluateCheckpoint({
      ...payload,
      diagramElements: payload.diagramElements || [],
      attachmentsDir: vault.attachmentsDir,
      model: profile.sdk?.model,
      effort: profile.sdk?.effort,
      agentInstructions: rum.agentInstructions,
    });

    if (res.verdict !== 'strong' && res.coreConcept?.title) {
      res.insertedChunks = await antigravity.teachCoreConcept({ concept: res.coreConcept,
        topicTitle: savedTopic.title, problem: savedStep.checkpointPrompt,
        model: profile.sdk?.model, effort: profile.sdk?.effort, agentInstructions: rum.agentInstructions });
      res.remediationMode = 'core_concept';
    }

    // Strengthen or keep thin trace in graph based on verdict
    const topic = vault.getTopic(payload.topicId);
    let insertedCount = 0;
    let insertedFirstIndex = null;
    if (topic) {
      if (
        ['insert_chunks', 'core_concept'].includes(res.remediationMode) &&
        Array.isArray(res.insertedChunks) &&
        res.insertedChunks.length > 0
      ) {
        topic.steps = Array.isArray(topic.steps) ? topic.steps : [];
        const currentIdx = topic.steps.findIndex((s) => s.id === payload.stepId);
        const coreRefresher = res.remediationMode === 'core_concept';
        const insertIdx = currentIdx >= 0 ? currentIdx + (coreRefresher ? 0 : 1) : topic.steps.length;
        const stamp = Date.now().toString(36);
        const newSteps = res.insertedChunks.slice(0, coreRefresher ? 5 : 2).map((chunk, i) => {
          const rawDiagram = chunk && chunk.diagram;
          const diagram =
            rawDiagram &&
            (Array.isArray(rawDiagram.elements) ||
              (typeof rawDiagram.svgMarkup === 'string' && rawDiagram.svgMarkup.trim()))
              ? {
                  viewBox: rawDiagram.viewBox || '0 0 840 280',
                  ...(typeof rawDiagram.svgMarkup === 'string' && rawDiagram.svgMarkup.trim()
                    ? { svgMarkup: rawDiagram.svgMarkup }
                    : {}),
                  elements: Array.isArray(rawDiagram.elements) ? rawDiagram.elements : [],
                }
              : null;
          return {
            id: `remedial-${stamp}-${i}`,
            title: chunk?.title || `Remedial Step ${i + 1}`,
            explanation: chunk?.explanation || '',
            checkpointPrompt: chunk?.checkpointPrompt || '',
            expectedTrace: chunk?.expectedTrace || '',
            diagram,
            isRemedial: true,
            kind: coreRefresher ? 'core_concept' : 'lesson',
            ...(coreRefresher ? { requiresCheck: false, checkpointPrompt: '', coreConcept: res.coreConcept.title } : {}),
            parentStepId: payload.stepId,
          };
        });
        topic.steps.splice(insertIdx, 0, ...newSteps);
        insertedCount = newSteps.length;
        insertedFirstIndex = insertIdx;
        if (coreRefresher) topic.currentStepIndex = insertIdx;
      }

      topic.checkpoints = {
        ...(topic.checkpoints || {}),
        [payload.stepId]: {
          userTrace: payload.userTrace,
          ...res,
          ...(insertedCount > 0 ? { insertedCount, insertedFirstIndex } : {}),
          updatedAt: new Date().toISOString(),
        },
      };
      vault.saveTopic(topic);
    }

    const graph = vault.mergeGraphDelta({
      nodes: [
        {
          label: payload.stepTitle,
          topicId: payload.topicId,
          kind: res.verdict === 'gap' ? 'misconception' : 'reasoning_trace',
          confidence: res.verdict === 'strong' ? 0.8 : res.verdict === 'partial' ? 0.52 : 0.28,
          summary: res.feedback,
        },
      ],
      edges: [
        {
          source: payload.topicTitle,
          target: payload.stepTitle,
          weightDelta: res.verdict === 'strong' ? 0.25 : 0.06,
          relation: 'practiced',
        },
      ],
    });

    memoryDecay.recordReview({
      id: `${payload.topicId}:${payload.stepId}`,
      topicId: payload.topicId,
      topicTitle: payload.topicTitle,
      concept: payload.stepTitle,
      verdict: res.verdict,
    });

    const missingPrereq =
      res.verdict !== 'strong' && insertedCount === 0 && topic
        ? findMissingPrerequisite(topic.steps, topic.checkpoints, payload.stepId)
        : null;

    auditLog.appendEvent({
      type: 'checkpoint_evaluated',
      topicId: payload.topicId,
      topicTitle: payload.topicTitle,
      summary: `${payload.stepTitle}: verdict=${res.verdict}${missingPrereq ? ` -> routed to prereq ${missingPrereq.title}` : ''}`,
      payload: {
        stepId: payload.stepId,
        verdict: res.verdict,
        routedPrereqStepId: missingPrereq?.id || null,
      },
    });

    return {
      ...res,
      ...(insertedCount > 0 ? { insertedCount, insertedFirstIndex } : {}),
      routedPrereqStepId: missingPrereq?.id || null,
      duePropositions: memoryDecay.getDuePropositions({ limit: 8 }),
      auditEvents: auditLog.readEvents({ limit: 100 }),
      graph,
      topics: vault.listTopics(),
    };
  });

  ipcMain.handle('socratez:generate-fast-forward', async (_e, payload) => {
    const profile = vault.getProfile();
    const rum = vault.getRuminationFiles();
    const topic = vault.getTopic(payload.topicId);
    if (!topic) throw new Error('Topic not found');

    const steps = Array.isArray(topic.steps) ? topic.steps : [];
    const checkpoints = topic.checkpoints || {};
    const startIdx = Math.max(0, Number(payload.currentIndex) || 0);
    const skipSteps = [];
    for (let i = startIdx; i < steps.length && skipSteps.length < 4; i += 1) {
      const step = steps[i];
      if (step?.kind === 'wall_question') break;
      if (step && checkpoints[step.id]?.verdict !== 'strong') {
        skipSteps.push(step);
      }
    }

    if (!skipSteps.length) throw new Error('Complete this wall question before skipping ahead.');
    const res = await antigravity.generateFastForward({
      topicTitle: topic.title || payload.topicTitle || '',
      upcomingSteps: skipSteps.map((s) => ({
        id: s.id,
        title: s.title,
        explanation: s.explanation || '',
      })),
      model: profile.sdk?.model,
      effort: profile.sdk?.effort,
      agentInstructions: rum.agentInstructions,
    });

    return {
      ...res,
      skipStepIds: skipSteps.map((s) => s.id),
      skipTitles: skipSteps.map((s) => s.title),
    };
  });

  ipcMain.handle('socratez:evaluate-fast-forward', async (_e, payload) => {
    const profile = vault.getProfile();
    const rum = vault.getRuminationFiles();
    const topic = vault.getTopic(payload.topicId);

    const res = await antigravity.evaluateFastForward({
      topicTitle: topic?.title || payload.topicTitle || '',
      challenge: payload.challenge,
      expectedTrace: payload.expectedTrace,
      userTrace: payload.userTrace,
      model: profile.sdk?.model,
      effort: profile.sdk?.effort,
      agentInstructions: rum.agentInstructions,
    });

    if (res.passed && topic) {
      const skipIds = Array.isArray(payload.skipStepIds) ? payload.skipStepIds : [];
      const now = new Date().toISOString();
      const nextCheckpoints = { ...(topic.checkpoints || {}) };
      for (const id of skipIds) {
        if (!id) continue;
        nextCheckpoints[id] = {
          verdict: 'strong',
          fastForwarded: true,
          userTrace: payload.userTrace,
          feedback: res.feedback,
          updatedAt: now,
        };
      }
      topic.checkpoints = nextCheckpoints;

      const steps = Array.isArray(topic.steps) ? topic.steps : [];
      const firstUnmasteredIdx = steps.findIndex((s) => topic.checkpoints[s.id]?.verdict !== 'strong');
      const allMastered = firstUnmasteredIdx === -1;
      const targetIndex = allMastered ? Math.max(0, steps.length - 1) : firstUnmasteredIdx;
      topic.currentStepIndex = targetIndex;
      vault.saveTopic(topic);

      const skippedSteps = steps.filter((s) => skipIds.includes(s.id));
      const graph = vault.mergeGraphDelta({
        nodes: skippedSteps.map((s) => ({
          label: s.title,
          topicId: payload.topicId,
          kind: 'reasoning_trace',
          confidence: 0.85,
          summary: res.feedback,
        })),
        edges: skippedSteps.map((s) => ({
          source: topic.title,
          target: s.title,
          weightDelta: 0.28,
          relation: 'fast_forwarded',
        })),
      });

      return {
        ...res,
        targetIndex,
        allMastered,
        topics: vault.listTopics(),
        graph,
      };
    }

    return {
      ...res,
      topics: vault.listTopics(),
      graph: vault.getGraph(),
    };
  });

  ipcMain.handle('socratez:generate-practice-question', async (_e, payload) => {
    const profile = vault.getProfile();
    const rum = vault.getRuminationFiles();
    const topic = vault.getTopic(payload.topicId);
    if (!topic) throw new Error('Topic not found');
    const existingList = Array.isArray(topic.practiceQuestions) && topic.practiceQuestions.length > 0
      ? topic.practiceQuestions
      : topic.practicePrompt
        ? [{ id: 'pq-initial', prompt: topic.practicePrompt, material: topic.practiceMaterial || null, rawTrace: topic.rawPracticeTrace || '', shapedDraft: topic.shapedDraft || '', judgement: topic.judgement || null }]
        : [];
    const newQ = await antigravity.generatePracticeQuestion({
      topicTitle: topic.title,
      scope: topic.scope || '',
      examFormat: topic.examFormat || '',
      rubric: topic.rubric || '',
      existingPrompts: existingList.map((q) => q.prompt),
      focusHint: payload.focusHint || '',
      model: profile.sdk?.model,
      effort: profile.sdk?.effort,
      agentInstructions: rum.agentInstructions,
    });
    topic.practiceQuestions = [...existingList, newQ];
    vault.saveTopic(topic);
    return { question: newQ, topic, topics: vault.listTopics() };
  });

  ipcMain.handle('socratez:shape-output', async (_e, payload) => {
    const profile = vault.getProfile();
    const rum = vault.getRuminationFiles();
    const res = await antigravity.shapeOutput({
      ...payload,
      model: profile.sdk?.model,
      effort: profile.sdk?.effort,
      agentInstructions: rum.agentInstructions,
    });
    return res;
  });

  ipcMain.handle('socratez:judge-essay', async (_e, payload) => {
    const profile = vault.getProfile();
    const rum = vault.getRuminationFiles();
    const res = await antigravity.judgeEssay({
      ...payload,
      model: profile.sdk?.model,
      effort: profile.sdk?.effort,
      agentInstructions: rum.agentInstructions,
    });

    const topic = vault.getTopic(payload.topicId);
    if (topic) {
      topic.shapedDraft = payload.essayText;
      topic.judgement = {
        ...res,
        essayText: payload.essayText,
        judgedAt: new Date().toISOString(),
      };
      vault.saveTopic(topic);
    }

    const updatedProfile = vault.recordRubricScore(payload.topicId, res.rubricScore || 75);
    vault.vectorStore.upsert({
      kind: 'judgement_gist',
      topicId: payload.topicId,
      title: `Judgement: ${payload.topicTitle}`,
      gist: res.gist || res.overallSummary,
      tags: [payload.topicTitle, payload.examFormat].filter(Boolean),
      metadata: { rubricScore: res.rubricScore },
    });

    return {
      ...res,
      profile: updatedProfile,
      topics: vault.listTopics(),
      vectors: vault.vectorStore.list(30),
    };
  });

  ipcMain.handle('socratez:clarify-annotation', async (_e, payload) => {
    const profile = vault.getProfile();
    const rum = vault.getRuminationFiles();
    return antigravity.clarifyAnnotation({
      ...payload,
      model: profile.sdk?.model,
      effort: profile.sdk?.effort,
      agentInstructions: rum.agentInstructions,
    });
  });

  ipcMain.handle('socratez:ask-canvas', async (_e, payload) => {
    const profile = vault.getProfile();
    const rum = vault.getRuminationFiles();
    return antigravity.askCanvas({
      ...payload,
      model: profile.sdk?.model,
      effort: profile.sdk?.effort,
      agentInstructions: rum.agentInstructions,
    });
  });

  ipcMain.handle('socratez:search-vectors', (_e, query) => {
    return vault.vectorStore.query(query, 8);
  });

  ipcMain.handle('socratez:save-rumination-md', (_e, payload) => {
    return vault.saveRuminationMarkdown(payload);
  });

  ipcMain.handle('socratez:run-rumination', async () => {
    const profile = vault.getProfile();
    const graph = vault.getGraph();
    const rum = vault.getRuminationFiles();
    const res = await antigravity.runRumination({
      profile,
      graph,
      recentGists: rum.vectors,
      currentInstructions: rum.agentInstructions,
      currentPlan: rum.learningPlan,
      model: profile.sdk?.model,
      effort: profile.sdk?.effort,
    });

    const updated = vault.saveRuminationMarkdown({
      agentInstructions: res.agentInstructions,
      learningPlan: res.learningPlan,
      sessionLog: {
        title: 'rumination-pass',
        content: res.sessionLogMarkdown || `# Rumination Pass\n\n${res.summary}`,
      },
    });

    return { ...res, rumination: updated };
  });

  ipcMain.handle('socratez:quick-ruminate', async (_e, { preferenceText } = {}) => {
    const profile = vault.getProfile();
    const rum = vault.getRuminationFiles();
    const res = await antigravity.quickRuminate({
      preferenceText,
      currentInstructions: rum.agentInstructions,
      currentPlan: rum.learningPlan,
      model: profile.sdk?.model,
      effort: profile.sdk?.effort,
    });

    const rumination = vault.saveRuminationMarkdown({
      agentInstructions: res.agentInstructions,
      learningPlan: res.learningPlan,
    });

    return { ...res, rumination };
  });

  ipcMain.handle('socratez:reset-vault', () => {
    const res = vault.resetVault();
    nativeTheme.themeSource = 'system';
    return { ...res, shouldUseDarkColors: nativeTheme.shouldUseDarkColors };
  });

  ipcMain.handle('socratez:whisper-status', () => {
    const profile = vault.getProfile();
    const lang = profile.language || profile.whisper?.language || 'en';
    return whisper.getStatus(lang);
  });

  ipcMain.handle('socratez:whisper-transcribe', (_e, payload) => {
    const profile = vault.getProfile();
    const lang = payload.language || profile.language || profile.whisper?.language || 'en';
    return whisper.transcribeAudioBuffer(payload.base64Audio, payload.mimeType, payload.context, lang);
  });

  ipcMain.handle('socratez:get-prompts', () => promptStore.getPrompts());
  ipcMain.handle('socratez:save-prompts', (_e, overrides) => {
    const next = promptStore.savePrompts(overrides);
    auditLog.appendEvent({
      type: 'prompts_updated',
      summary: 'Updated editable system prompt overrides',
      payload: { keys: Object.keys(overrides || {}) },
    });
    return next;
  });
  ipcMain.handle('socratez:reset-prompts', () => {
    const next = promptStore.resetPrompts();
    auditLog.appendEvent({
      type: 'prompts_reset',
      summary: 'Reset system prompt overrides to defaults',
    });
    return next;
  });

  ipcMain.handle('socratez:get-audit-log', (_e, opts) => auditLog.readEvents(opts || { limit: 100 }));
  ipcMain.handle('socratez:clear-audit-log', () => {
    auditLog.clear();
    return [];
  });
  ipcMain.handle('socratez:get-due-propositions', () => memoryDecay.getDuePropositions({ limit: 8 }));

  ipcMain.handle('socratez:open-vault', () => {
    return shell.openPath(vault.vaultDir);
  });
}

app.whenReady().then(() => {
  if (process.platform === 'darwin') {
    const dockIcon = nativeImage.createFromPath(APP_ICON_PATH);
    if (!dockIcon.isEmpty() && app.dock) {
      app.dock.setIcon(dockIcon);
    }
    app.setAboutPanelOptions({
      applicationName: APP_NAME,
      applicationVersion: app.getVersion(),
      iconPath: APP_ICON_PATH,
    });
  }

  vault = new VaultService(path.join(app.getPath('userData'), 'vault'));
  antigravity = createAgentService(() => vault.getProfile(), { workingDirectory: app.getPath('userData') });
  whisper = new WhisperService();
  memoryDecay = new MemoryDecayService(vault.vaultDir);
  auditLog = new AuditLogService(vault.vaultDir);
  promptStore = new PromptStoreService(vault.vaultDir);

  buildAppMenu();
  registerIpc();
  createWindow();

  nativeTheme.on('updated', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('socratez:theme-updated', {
        shouldUseDarkColors: nativeTheme.shouldUseDarkColors,
      });
    }
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('before-quit', async (event) => {
  if (isRuminatingBeforeQuit || !vault || !antigravity) return;
  const profile = vault.getProfile();
  if (!profile.ruminationOnQuit || !profile.onboarded) return;
  const gists = vault.vectorStore.list(5);
  if (gists.length === 0) return;

  event.preventDefault();
  isRuminatingBeforeQuit = true;
  try {
    const rum = vault.getRuminationFiles();
    const res = await Promise.race([
      antigravity.runRumination({
        profile,
        graph: vault.getGraph(),
        recentGists: gists,
        currentInstructions: rum.agentInstructions,
        currentPlan: rum.learningPlan,
        model: profile.sdk?.model,
        effort: profile.sdk?.effort,
      }),
      new Promise((_, reject) => setTimeout(() => reject(new Error('quit rumination budget')), 5000)),
    ]);
    vault.saveRuminationMarkdown({
      agentInstructions: res.agentInstructions,
      learningPlan: res.learningPlan,
      sessionLog: { title: 'shutdown-rumination', content: res.sessionLogMarkdown || res.summary },
    });
  } catch {
    // Non-blocking shutdown
  } finally {
    app.quit();
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
