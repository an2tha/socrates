export type AppearanceMode = 'system' | 'light' | 'dark';
export type AgentProvider = 'antigravity' | 'codex';
export type EffortLevel = 'low' | 'medium' | 'high';
export type LanguageCode = 'en' | 'de' | 'es' | 'fr';
export type PromptState = 'probe' | 'plan' | 'teach' | 'evaluate';
export type Verdict = 'strong' | 'partial' | 'gap';

export interface UserProfile {
  onboarded: boolean;
  appearance: AppearanceMode;
  language?: LanguageCode;
  sdk?: {
    provider?: AgentProvider;
    model?: string;
    effort?: EffortLevel;
  };
  whisper?: {
    enabled?: boolean;
    model?: string;
    language?: LanguageCode;
  };
  ruminationOnQuit?: boolean;
  focusArea?: string;
  defaultExamFormat?: string;
  lastSession?: {
    view?: string;
    activeTopicId?: string | null;
  };
  metrics?: {
    sessionsCompleted?: number;
    averageRubricScore?: number | null;
    rubricHistory?: Array<{ score: number; at: string; topicId?: string }>;
    delayedRecallRate?: number | null;
  };
}

export interface SdkStatus {
  connected: boolean;
  provider?: AgentProvider;
  models?: Array<{ id: string; label: string }>;
  error?: string;
}

export interface WhisperStatus {
  available: boolean;
  ffmpeg?: boolean;
  engine?: 'whisper-cpp' | 'openai-whisper' | null;
  modelPath?: string | null;
  language?: string;
  languageName?: string;
  installHint?: string;
}

export interface Attachment {
  id: string;
  name: string;
  path?: string;
  mimeType?: string;
  size?: number;
  previewText?: string;
}

export interface DiagramSpec {
  viewBox?: string;
  svgMarkup?: string;
  elements?: Array<Record<string, unknown>>;
}

export interface TopicModule {
  id: string;
  title: string;
  summary?: string;
}

export interface TopicStep {
  id: string;
  title: string;
  moduleId?: string;
  moduleTitle?: string;
  bridgedModules?: string[];
  explanation?: string;
  checkpointPrompt?: string;
  expectedTrace?: string;
  requiresCheck?: boolean;
  kind?: 'lesson' | 'wall_question' | 'core_concept' | 'composite_block' | 'inter_topic_wall';
  isRemedial?: boolean;
  coreConcept?: string;
  parentStepId?: string;
  prereqIds?: string[];
  diagram?: DiagramSpec | null;
}

export interface CheckpointResult {
  userTrace?: string;
  verdict: Verdict;
  feedback?: string;
  missingSteps?: string[];
  remediationMode?: 'none' | 'insert_chunks' | 'core_concept';
  insertedCount?: number;
  insertedFirstIndex?: number;
  routedPrereqStepId?: string | null;
  updatedAt?: string;
}

export interface PracticeQuestion {
  id: string;
  prompt: string;
  material?: {
    caption?: string;
    viewBox?: string;
    svgMarkup?: string;
  } | null;
  rawTrace?: string;
  shapedDraft?: string;
  judgement?: Record<string, unknown> | null;
}

export interface Topic {
  id: string;
  title: string;
  scope?: string;
  examFormat?: string;
  rubric?: string;
  overview?: string;
  archived?: boolean;
  attachments?: Attachment[];
  modules?: TopicModule[];
  steps?: TopicStep[];
  briefMarkdown?: string;
  practicePrompt?: string;
  practiceMaterial?: {
    caption?: string;
    viewBox?: string;
    svgMarkup?: string;
  } | null;
  practiceQuestions?: PracticeQuestion[];
  currentStepIndex?: number;
  checkpoints?: Record<string, CheckpointResult>;
  rawPracticeTrace?: string;
  shapedDraft?: string;
  judgement?: Record<string, unknown> | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface GraphNode {
  id: string;
  label: string;
  topicId?: string;
  kind?: string;
  confidence?: number;
  practiceCount?: number;
  summary?: string;
  updatedAt?: string;
}

export interface GraphEdge {
  source: string;
  target: string;
  weight?: number;
  relation?: string;
}

export interface KnowledgeGraph {
  nodes: GraphNode[];
  edges: GraphEdge[];
  updatedAt?: string;
}

export interface Proposition {
  id: string;
  topicId: string;
  topicTitle: string;
  concept: string;
  stabilityDays: number;
  strength: number;
  reviewCount: number;
  lastReviewedAt: string;
  nextReviewAt: string;
  retrievability: number;
}

export interface PromptConfig {
  defaults: Record<PromptState, string>;
  overrides: Partial<Record<PromptState, string>>;
  effective: Record<PromptState, string>;
}

export interface AuditEvent {
  id: string;
  ts: string;
  type: string;
  topicId?: string;
  topicTitle?: string;
  summary: string;
  payload?: Record<string, unknown>;
}

export interface ProbeQuestion {
  id: string;
  prompt: string;
  concept?: string;
}

export interface ProbeEvaluation {
  summary: string;
  knownConcepts: string[];
  gaps: string[];
  recommendedFocus?: string;
}

export interface RuminationFiles {
  agentInstructions: string;
  learningPlan: string;
  vectors?: Array<Record<string, unknown>>;
}

export interface SocratezBridge {
  platform: string;
  getPathForFile: (file: File) => string;
  ingestFiles: (files: Array<Record<string, unknown>>) => Promise<Attachment[]>;
  bootstrap: () => Promise<{
    profile: UserProfile;
    topics: Topic[];
    graph: KnowledgeGraph;
    rumination: RuminationFiles;
    duePropositions?: Proposition[];
    prompts?: PromptConfig;
    auditEvents?: AuditEvent[];
    sdkStatus: SdkStatus;
    whisperStatus: WhisperStatus;
    shouldUseDarkColors: boolean;
  }>;
  setAppearance: (appearance: AppearanceMode) => Promise<{ profile: UserProfile; shouldUseDarkColors: boolean }>;
  updateProfile: (patch: Partial<UserProfile>) => Promise<{ profile: UserProfile; shouldUseDarkColors: boolean }>;
  checkSdk: () => Promise<SdkStatus>;
  analyzeOnboarding: (payload: Record<string, unknown>) => Promise<any>;
  completeOnboarding: () => Promise<UserProfile>;
  probeTopic: (payload: Record<string, unknown>) => Promise<{ questions: ProbeQuestion[] }>;
  evaluateProbe: (payload: Record<string, unknown>) => Promise<ProbeEvaluation>;
  researchTopic: (payload: Record<string, unknown>) => Promise<any>;
  reResearchTopic: (id: string) => Promise<any>;
  saveTopic: (topic: Topic) => Promise<{ topic: Topic; topics: Topic[] }>;
  deleteTopic: (id: string) => Promise<{ topics: Topic[]; graph?: KnowledgeGraph; vectors?: any[] }>;
  updateTopicMeta: (id: string, patch: Partial<Topic>) => Promise<{ topic: Topic; topics: Topic[] }>;
  evaluateCheckpoint: (payload: Record<string, unknown>) => Promise<any>;
  generateFastForward: (payload: Record<string, unknown>) => Promise<any>;
  evaluateFastForward: (payload: Record<string, unknown>) => Promise<any>;
  generatePracticeQuestion: (payload: { topicId: string; focusHint?: string }) => Promise<any>;
  shapeOutput: (payload: Record<string, unknown>) => Promise<any>;
  judgeEssay: (payload: Record<string, unknown>) => Promise<any>;
  clarifyAnnotation: (payload: Record<string, unknown>) => Promise<any>;
  askCanvas: (payload: Record<string, unknown>) => Promise<any>;
  searchVectors: (query: string) => Promise<any[]>;
  saveRuminationMarkdown: (payload: { agentInstructions?: string; learningPlan?: string }) => Promise<RuminationFiles>;
  runRumination: () => Promise<any>;
  quickRuminate: (preferenceText: string) => Promise<any>;
  resetVault: () => Promise<any>;
  whisperStatus: () => Promise<WhisperStatus>;
  whisperTranscribe: (payload: {
    base64Audio: string;
    mimeType?: string;
    context?: string;
    language?: string;
  }) => Promise<{ ok: boolean; text?: string; language?: string; error?: string }>;
  getPrompts: () => Promise<PromptConfig>;
  savePrompts: (overrides: Partial<Record<PromptState, string>>) => Promise<PromptConfig>;
  resetPrompts: () => Promise<PromptConfig>;
  getAuditLog: (opts?: { limit?: number; type?: string; topicId?: string }) => Promise<AuditEvent[]>;
  clearAuditLog: () => Promise<AuditEvent[]>;
  getDuePropositions: () => Promise<Proposition[]>;
  openVault: () => Promise<string>;
  onThemeUpdated: (cb: (data: { shouldUseDarkColors: boolean }) => void) => () => void;
  onMenuAction: (cb: (action: string) => void) => () => void;
  onResearchActivity: (cb: (activity: Record<string, unknown>) => void) => () => void;
}

declare global {
  interface Window {
    socratez: SocratezBridge;
  }
}
