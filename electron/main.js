const { app, BrowserWindow, ipcMain, Menu, nativeTheme, shell } = require('electron');
const path = require('path');
const { VaultService } = require('./services/vault');
const { AntigravityService } = require('./services/antigravity');
const { WhisperService } = require('./services/whisper');

let mainWindow = null;
let vault = null;
let antigravity = null;
let whisper = null;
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
            label: app.name,
            submenu: [
              { role: 'about' },
              { type: 'separator' },
              { label: 'Settings…', accelerator: 'CmdOrCtrl+,', click: () => sendMenuAction('open-settings') },
              { type: 'separator' },
              { role: 'services' },
              { type: 'separator' },
              { role: 'hide' },
              { role: 'hideOthers' },
              { role: 'unhide' },
              { type: 'separator' },
              { role: 'quit' },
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
    title: 'Socrates',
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
      steps: res.steps,
      briefMarkdown: res.briefMarkdown,
      practicePrompt: res.practicePrompt,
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

    return { topic, topics: vault.listTopics(), graph, vectors: vault.vectorStore.list(30) };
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
      steps: res.steps,
      briefMarkdown: res.briefMarkdown,
      practicePrompt: res.practicePrompt,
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

    return { topic, topics: vault.listTopics(), graph, vectors: vault.vectorStore.list(30) };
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
    const res = await antigravity.evaluateCheckpoint({
      ...payload,
      diagramElements: payload.diagramElements || [],
      model: profile.sdk?.model,
      effort: profile.sdk?.effort,
      agentInstructions: rum.agentInstructions,
    });

    // Strengthen or keep thin trace in graph based on verdict
    const topic = vault.getTopic(payload.topicId);
    let insertedCount = 0;
    let insertedFirstIndex = null;
    if (topic) {
      if (
        res.remediationMode === 'insert_chunks' &&
        Array.isArray(res.insertedChunks) &&
        res.insertedChunks.length > 0
      ) {
        topic.steps = Array.isArray(topic.steps) ? topic.steps : [];
        const currentIdx = topic.steps.findIndex((s) => s.id === payload.stepId);
        const insertIdx = currentIdx >= 0 ? currentIdx + 1 : topic.steps.length;
        const stamp = Date.now().toString(36);
        const newSteps = res.insertedChunks.slice(0, 2).map((chunk, i) => {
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
            parentStepId: payload.stepId,
          };
        });
        topic.steps.splice(insertIdx, 0, ...newSteps);
        insertedCount = newSteps.length;
        insertedFirstIndex = insertIdx;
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

    return {
      ...res,
      ...(insertedCount > 0 ? { insertedCount, insertedFirstIndex } : {}),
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
      if (step && checkpoints[step.id]?.verdict !== 'strong') {
        skipSteps.push(step);
      }
    }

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

  ipcMain.handle('socratez:whisper-status', () => whisper.getStatus());

  ipcMain.handle('socratez:whisper-transcribe', (_e, payload) => {
    return whisper.transcribeAudioBuffer(payload.base64Audio, payload.mimeType);
  });

  ipcMain.handle('socratez:open-vault', () => {
    return shell.openPath(vault.vaultDir);
  });
}

app.whenReady().then(() => {
  vault = new VaultService(path.join(app.getPath('userData'), 'vault'));
  antigravity = new AntigravityService();
  whisper = new WhisperService();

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
