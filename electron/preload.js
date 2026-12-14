const { contextBridge, ipcRenderer, webUtils } = require('electron');

contextBridge.exposeInMainWorld('socratez', {
  platform: process.platform,
  getPathForFile: (file) => {
    try {
      return webUtils.getPathForFile(file);
    } catch {
      return '';
    }
  },
  ingestFiles: (files) => ipcRenderer.invoke('socratez:ingest-files', files),
  bootstrap: () => ipcRenderer.invoke('socratez:bootstrap'),
  setAppearance: (appearance) => ipcRenderer.invoke('socratez:set-appearance', appearance),
  updateProfile: (patch) => ipcRenderer.invoke('socratez:update-profile', patch),
  checkSdk: () => ipcRenderer.invoke('socratez:check-sdk'),
  analyzeOnboarding: (payload) => ipcRenderer.invoke('socratez:onboarding-analyze', payload),
  completeOnboarding: () => ipcRenderer.invoke('socratez:complete-onboarding'),
  probeTopic: (payload) => ipcRenderer.invoke('socratez:probe-topic', payload),
  evaluateProbe: (payload) => ipcRenderer.invoke('socratez:evaluate-probe', payload),
  researchTopic: (payload) => ipcRenderer.invoke('socratez:research-topic', payload),
  reResearchTopic: (id) => ipcRenderer.invoke('socratez:re-research-topic', id),
  saveTopic: (topic) => ipcRenderer.invoke('socratez:save-topic', topic),
  deleteTopic: (id) => ipcRenderer.invoke('socratez:delete-topic', id),
  updateTopicMeta: (id, patch) => ipcRenderer.invoke('socratez:update-topic-meta', { id, patch }),
  evaluateCheckpoint: (payload) => ipcRenderer.invoke('socratez:evaluate-checkpoint', payload),
  generateFastForward: (payload) => ipcRenderer.invoke('socratez:generate-fast-forward', payload),
  evaluateFastForward: (payload) => ipcRenderer.invoke('socratez:evaluate-fast-forward', payload),
  generatePracticeQuestion: (payload) => ipcRenderer.invoke('socratez:generate-practice-question', payload),
  shapeOutput: (payload) => ipcRenderer.invoke('socratez:shape-output', payload),
  judgeEssay: (payload) => ipcRenderer.invoke('socratez:judge-essay', payload),
  clarifyAnnotation: (payload) => ipcRenderer.invoke('socratez:clarify-annotation', payload),
  askCanvas: (payload) => ipcRenderer.invoke('socratez:ask-canvas', payload),
  searchVectors: (query) => ipcRenderer.invoke('socratez:search-vectors', query),
  saveRuminationMarkdown: (payload) => ipcRenderer.invoke('socratez:save-rumination-md', payload),
  runRumination: () => ipcRenderer.invoke('socratez:run-rumination'),
  quickRuminate: (preferenceText) => ipcRenderer.invoke('socratez:quick-ruminate', { preferenceText }),
  resetVault: () => ipcRenderer.invoke('socratez:reset-vault'),
  whisperStatus: () => ipcRenderer.invoke('socratez:whisper-status'),
  whisperTranscribe: (payload) => ipcRenderer.invoke('socratez:whisper-transcribe', payload),
  getPrompts: () => ipcRenderer.invoke('socratez:get-prompts'),
  savePrompts: (overrides) => ipcRenderer.invoke('socratez:save-prompts', overrides),
  resetPrompts: () => ipcRenderer.invoke('socratez:reset-prompts'),
  getAuditLog: (opts) => ipcRenderer.invoke('socratez:get-audit-log', opts),
  clearAuditLog: () => ipcRenderer.invoke('socratez:clear-audit-log'),
  getDuePropositions: () => ipcRenderer.invoke('socratez:get-due-propositions'),
  openVault: () => ipcRenderer.invoke('socratez:open-vault'),

  onThemeUpdated: (cb) => {
    const handler = (_e, data) => cb(data);
    ipcRenderer.on('socratez:theme-updated', handler);
    return () => ipcRenderer.removeListener('socratez:theme-updated', handler);
  },
  onMenuAction: (cb) => {
    const handler = (_e, action) => cb(action);
    ipcRenderer.on('socratez:menu-action', handler);
    return () => ipcRenderer.removeListener('socratez:menu-action', handler);
  },
  onResearchActivity: (cb) => {
    const handler = (_e, data) => cb(data);
    ipcRenderer.on('socratez:research-activity', handler);
    return () => ipcRenderer.removeListener('socratez:research-activity', handler);
  },
});
