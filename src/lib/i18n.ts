import { createContext, createElement, useContext, useMemo } from 'react';

export const SUPPORTED_LANGUAGES = [
  { code: 'en', label: 'English', nativeLabel: 'English', whisperCode: 'en', speechLocale: 'en-US' },
  { code: 'de', label: 'German', nativeLabel: 'Deutsch', whisperCode: 'de', speechLocale: 'de-DE' },
  { code: 'es', label: 'Spanish', nativeLabel: 'Español', whisperCode: 'es', speechLocale: 'es-ES' },
  { code: 'fr', label: 'French', nativeLabel: 'Français', whisperCode: 'fr', speechLocale: 'fr-FR' },
];

export function normalizeLanguage(code) {
  const lower = String(code || '').toLowerCase().slice(0, 2);
  return SUPPORTED_LANGUAGES.some((l) => l.code === lower) ? lower : 'en';
}

export function getLanguageMeta(code) {
  const norm = normalizeLanguage(code);
  return SUPPORTED_LANGUAGES.find((l) => l.code === norm) || SUPPORTED_LANGUAGES[0];
}

const MESSAGES = {
  en: {
    // Common
    'common.cancel': 'Cancel',
    'common.close': 'Close',
    'common.save': 'Save',
    'common.delete': 'Delete',
    'common.rename': 'Rename',
    'common.archive': 'Archive',
    'common.unarchive': 'Unarchive',
    'common.edit': 'Edit',
    'common.continue': 'Continue',
    'common.back': 'Back',
    'common.settings': 'Settings',
    'common.dashboard': 'Dashboard',
    'common.newTopic': 'New topic',
    'common.knowledgeGraph': 'Knowledge Graph',
    'common.rumination': 'Rumination',
    'common.metaLearning': 'Meta-learning',
    'common.connected': 'Connected',
    'common.notConnected': 'Not connected',
    'common.loading': 'Loading…',

    // Settings
    'settings.title': 'Settings',
    'settings.closeAria': 'Close settings',
    'settings.language': 'Language',
    'settings.languageHint': 'Sets the interface and voice dictation language.',
    'settings.appearance': 'Appearance',
    'settings.appearanceHint': 'System matches macOS automatically.',
    'settings.appearance.system': 'System',
    'settings.appearance.light': 'Light',
    'settings.appearance.dark': 'Dark',
    'settings.agentProvider': 'Agent provider',
    'settings.provider': 'Provider',
    'settings.model': 'Model',
    'settings.effort': 'Effort',
    'settings.effort.low': 'Low',
    'settings.effort.medium': 'Medium',
    'settings.effort.high': 'High',
    'settings.codexHint': 'Uses your local Codex login. Run codex login in Terminal to connect.',
    'settings.codexModelPlaceholder': 'Codex configured default',
    'settings.whisperTitle': 'Local Whisper Voice-to-Text',
    'settings.whisperReady': 'Ready ({engine} · {lang})',
    'settings.whisperNotInstalled': 'Not Installed',
    'settings.ruminationOnQuit': 'Run Rumination Loop before quitting',
    'settings.openVault': 'Open Vault',
    'settings.resetTitle': 'Reset All Knowledge & Projects',
    'settings.resetHint': 'Clear all projects, knowledge graph, and memory.',
    'settings.resetButton': 'Reset Everything',
    'settings.resetConfirmBody': 'Purge all projects, knowledge graph, and memory back to base settings?',
    'settings.resetConfirmButton': 'Confirm Reset',
    'settings.resetting': 'Resetting…',

    // Sidebar / App
    'sidebar.topics': 'Topics',
    'sidebar.archived': 'Archived',
    'sidebar.noTopics': 'No topics yet',
    'sidebar.openDashboard': 'Return to dashboard',
    'sidebar.ruminate': 'Ruminate',
    'sidebar.meta': 'Meta-learning',

    // Dashboard
    'dashboard.greeting': 'What do you want to struggle through today?',
    'dashboard.startTopic': 'Start a new topic',
    'dashboard.placeholder': 'Type a topic, exam, or concept…',
    'dashboard.recentTopics': 'Recent topics',
    'dashboard.emptyHint': 'Drop any PDF, image, or notes anywhere to attach study material.',
    'dashboard.resume': 'Resume',

    // New Topic Modal
    'newTopic.title': 'New Topic',
    'newTopic.topicLabel': 'Topic',
    'newTopic.topicPlaceholder': 'e.g. Molecular Genetics, Organic Chemistry, Macro…',
    'newTopic.scopeLabel': 'Scope & focus (optional)',
    'newTopic.scopePlaceholder': 'What should Socrates focus on or prioritize?',
    'newTopic.formatLabel': 'Output format / rubric (optional)',
    'newTopic.formatPlaceholder': 'e.g. Abitur AFB I–III, TMS, SAT essay, oral exam…',
    'newTopic.materialsLabel': 'Materials (optional)',
    'newTopic.addFiles': 'Add files',
    'newTopic.start': 'Start researching',

    // Classroom & Whiteboard
    'classroom.stage.explainer': 'Whiteboard',
    'classroom.stage.brief': 'Brief',
    'classroom.stage.practice': 'Practice',
    'classroom.stage.judgement': 'Judgement',
    'whiteboard.continue': 'Continue',
    'whiteboard.explainItBack': 'Explain it back',
    'whiteboard.proveIt': 'Prove it',
    'whiteboard.ask': 'Ask',
    'whiteboard.check': 'Check',
    'whiteboard.askBoard': 'Ask Board',
    'whiteboard.iKnowThis': 'I know this',
    'whiteboard.rewind': 'Rewind',
    'whiteboard.yourTrace': 'YOUR TRACE',
    'whiteboard.tracePlaceholder': 'Explain your thinking in your own words…',
    'whiteboard.askPlaceholder': 'Ask anything about this sketch…',
    'whiteboard.askHint': 'Redraws the whiteboard live with your answer',

    // Voice Mic
    'voice.start': 'Start voice dictation ({lang})',
    'voice.stop': 'Stop recording',
    'voice.transcribing': 'Transcribing…',

    // Meta-Learning Modal
    'meta.title': 'Meta-Learning',
    'meta.subtitle': 'Tell Socrates how you want to be taught. Triggers a quick rumination loop immediately.',
    'meta.placeholder': 'e.g. Push me harder on causal mechanisms, skip trivial definitions, use German exam terminology…',
    'meta.apply': 'Ruminate & Apply',

    // Overlays
    'overlay.researching': 'Researching…',
    'overlay.ruminating': 'Ruminating…',
    'overlay.dropFiles': 'Drop files to attach',
  },

  de: {
    // Common
    'common.cancel': 'Abbrechen',
    'common.close': 'Schließen',
    'common.save': 'Speichern',
    'common.delete': 'Löschen',
    'common.rename': 'Umbenennen',
    'common.archive': 'Archivieren',
    'common.unarchive': 'Wiederherstellen',
    'common.edit': 'Bearbeiten',
    'common.continue': 'Weiter',
    'common.back': 'Zurück',
    'common.settings': 'Einstellungen',
    'common.dashboard': 'Übersicht',
    'common.newTopic': 'Neues Thema',
    'common.knowledgeGraph': 'Wissensgraph',
    'common.rumination': 'Rumination',
    'common.metaLearning': 'Meta-Lernen',
    'common.connected': 'Verbunden',
    'common.notConnected': 'Nicht verbunden',
    'common.loading': 'Lädt…',

    // Settings
    'settings.title': 'Einstellungen',
    'settings.closeAria': 'Einstellungen schließen',
    'settings.language': 'Sprache',
    'settings.languageHint': 'Steuert die Oberfläche und die Sprache der Spracheingabe (Whisper).',
    'settings.appearance': 'Erscheinungsbild',
    'settings.appearanceHint': 'System passt sich automatisch an macOS an.',
    'settings.appearance.system': 'System',
    'settings.appearance.light': 'Hell',
    'settings.appearance.dark': 'Dunkel',
    'settings.agentProvider': 'Agenten-Anbieter',
    'settings.provider': 'Anbieter',
    'settings.model': 'Modell',
    'settings.effort': 'Aufwand',
    'settings.effort.low': 'Niedrig',
    'settings.effort.medium': 'Mittel',
    'settings.effort.high': 'Hoch',
    'settings.codexHint': 'Nutzt deinen lokalen Codex-Login. Führe codex login im Terminal aus.',
    'settings.codexModelPlaceholder': 'Codex-Standardmodell',
    'settings.whisperTitle': 'Lokales Whisper Sprache-zu-Text',
    'settings.whisperReady': 'Bereit ({engine} · {lang})',
    'settings.whisperNotInstalled': 'Nicht installiert',
    'settings.ruminationOnQuit': 'Rumination-Schleife vor dem Beenden ausführen',
    'settings.openVault': 'Vault öffnen',
    'settings.resetTitle': 'Gesamtes Wissen & Projekte zurücksetzen',
    'settings.resetHint': 'Löscht alle Projekte, den Wissensgraphen und das Gedächtnis.',
    'settings.resetButton': 'Alles zurücksetzen',
    'settings.resetConfirmBody': 'Alle Projekte, Wissensgraph und Gedächtnis wirklich auf Werkseinstellungen zurücksetzen?',
    'settings.resetConfirmButton': 'Zurücksetzen bestätigen',
    'settings.resetting': 'Wird zurückgesetzt…',

    // Sidebar / App
    'sidebar.topics': 'Themen',
    'sidebar.archived': 'Archiviert',
    'sidebar.noTopics': 'Noch keine Themen',
    'sidebar.openDashboard': 'Zur Übersicht',
    'sidebar.ruminate': 'Ruminieren',
    'sidebar.meta': 'Meta-Lernen',

    // Dashboard
    'dashboard.greeting': 'Woran möchtest du dich heute abarbeiten?',
    'dashboard.startTopic': 'Neues Thema starten',
    'dashboard.placeholder': 'Thema, Prüfung oder Konzept eingeben…',
    'dashboard.recentTopics': 'Letzte Themen',
    'dashboard.emptyHint': 'Ziehe PDFs, Bilder oder Notizen einfach ins Fenster.',
    'dashboard.resume': 'Fortsetzen',

    // New Topic Modal
    'newTopic.title': 'Neues Thema',
    'newTopic.topicLabel': 'Thema',
    'newTopic.topicPlaceholder': 'z. B. Gentechnik, Organische Chemie, Makroökonomie…',
    'newTopic.scopeLabel': 'Umfang & Fokus (optional)',
    'newTopic.scopePlaceholder': 'Worauf soll Socrates den Schwerpunkt legen?',
    'newTopic.formatLabel': 'Ausgabeformat / Bewertungsraster (optional)',
    'newTopic.formatPlaceholder': 'z. B. Abitur AFB I–III, TMS, Essay, mündliche Prüfung…',
    'newTopic.materialsLabel': 'Materialien (optional)',
    'newTopic.addFiles': 'Dateien hinzufügen',
    'newTopic.start': 'Recherche starten',

    // Classroom & Whiteboard
    'classroom.stage.explainer': 'Whiteboard',
    'classroom.stage.brief': 'Kurzfassung',
    'classroom.stage.practice': 'Übung',
    'classroom.stage.judgement': 'Bewertung',
    'whiteboard.continue': 'Weiter',
    'whiteboard.explainItBack': 'Erkläre es zurück',
    'whiteboard.proveIt': 'Beweise es',
    'whiteboard.ask': 'Fragen',
    'whiteboard.check': 'Prüfen',
    'whiteboard.askBoard': 'Board fragen',
    'whiteboard.iKnowThis': 'Kann ich schon',
    'whiteboard.rewind': 'Zurückspulen',
    'whiteboard.yourTrace': 'DEIN GEDANKENGANG',
    'whiteboard.tracePlaceholder': 'Erkläre deinen Gedankengang in eigenen Worten…',
    'whiteboard.askPlaceholder': 'Stelle eine Frage zu dieser Skizze…',
    'whiteboard.askHint': 'Zeichnet das Whiteboard live mit deiner Antwort neu',

    // Voice Mic
    'voice.start': 'Spracheingabe starten ({lang})',
    'voice.stop': 'Aufnahme stoppen',
    'voice.transcribing': 'Transkribiere…',

    // Meta-Learning Modal
    'meta.title': 'Meta-Lernen',
    'meta.subtitle': 'Sag Socrates, wie du unterrichtet werden möchtest. Startet sofort eine kurze Rumination.',
    'meta.placeholder': 'z. B. Frag mich härter nach kausalen Mechanismen, überspringe triviale Definitionen…',
    'meta.apply': 'Ruminieren & anwenden',

    // Overlays
    'overlay.researching': 'Recherchiere…',
    'overlay.ruminating': 'Ruminiere…',
    'overlay.dropFiles': 'Dateien zum Anhängen ablegen',
  },

  es: {
    'common.cancel': 'Cancelar',
    'common.close': 'Cerrar',
    'common.save': 'Guardar',
    'common.delete': 'Eliminar',
    'common.rename': 'Renombrar',
    'common.archive': 'Archivar',
    'common.unarchive': 'Desarchivar',
    'common.edit': 'Editar',
    'common.continue': 'Continuar',
    'common.back': 'Atrás',
    'common.settings': 'Ajustes',
    'common.dashboard': 'Inicio',
    'common.newTopic': 'Nuevo tema',
    'common.knowledgeGraph': 'Grafo de conocimiento',
    'common.rumination': 'Rumiación',
    'common.metaLearning': 'Meta-aprendizaje',
    'common.connected': 'Conectado',
    'common.notConnected': 'Desconectado',
    'common.loading': 'Cargando…',

    'settings.title': 'Ajustes',
    'settings.closeAria': 'Cerrar ajustes',
    'settings.language': 'Idioma',
    'settings.languageHint': 'Define el idioma de la interfaz y del dictado por voz.',
    'settings.appearance': 'Apariencia',
    'settings.appearanceHint': 'Sistema sigue automáticamente a macOS.',
    'settings.appearance.system': 'Sistema',
    'settings.appearance.light': 'Claro',
    'settings.appearance.dark': 'Oscuro',
    'settings.agentProvider': 'Proveedor del agente',
    'settings.provider': 'Proveedor',
    'settings.model': 'Modelo',
    'settings.effort': 'Esfuerzo',
    'settings.effort.low': 'Bajo',
    'settings.effort.medium': 'Medio',
    'settings.effort.high': 'Alto',
    'settings.codexHint': 'Usa tu sesión local de Codex. Ejecuta codex login en la Terminal.',
    'settings.codexModelPlaceholder': 'Predeterminado de Codex',
    'settings.whisperTitle': 'Voz a texto local con Whisper',
    'settings.whisperReady': 'Listo ({engine} · {lang})',
    'settings.whisperNotInstalled': 'No instalado',
    'settings.ruminationOnQuit': 'Ejecutar rumiación antes de salir',
    'settings.openVault': 'Abrir Vault',
    'settings.resetTitle': 'Restablecer todo el conocimiento y proyectos',
    'settings.resetHint': 'Borra todos los proyectos, el grafo de conocimiento y la memoria.',
    'settings.resetButton': 'Restablecer todo',
    'settings.resetConfirmBody': '¿Eliminar todos los proyectos, el grafo y la memoria a los valores iniciales?',
    'settings.resetConfirmButton': 'Confirmar restablecimiento',
    'settings.resetting': 'Restableciendo…',

    'sidebar.topics': 'Temas',
    'sidebar.archived': 'Archivados',
    'sidebar.noTopics': 'Aún no hay temas',
    'sidebar.openDashboard': 'Volver al inicio',
    'sidebar.ruminate': 'Rumiar',
    'sidebar.meta': 'Meta-aprendizaje',

    'dashboard.greeting': '¿Con qué quieres desafiarte hoy?',
    'dashboard.startTopic': 'Empezar un nuevo tema',
    'dashboard.placeholder': 'Escribe un tema, examen o concepto…',
    'dashboard.recentTopics': 'Temas recientes',
    'dashboard.emptyHint': 'Arrastra cualquier PDF, imagen o nota para adjuntar material.',
    'dashboard.resume': 'Continuar',

    'newTopic.title': 'Nuevo tema',
    'newTopic.topicLabel': 'Tema',
    'newTopic.topicPlaceholder': 'p. ej. Genética molecular, Química orgánica…',
    'newTopic.scopeLabel': 'Alcance y enfoque (opcional)',
    'newTopic.scopePlaceholder': '¿En qué debería centrarse Socrates?',
    'newTopic.formatLabel': 'Formato de salida / rúbrica (opcional)',
    'newTopic.formatPlaceholder': 'p. ej. Ensayo SAT, examen oral…',
    'newTopic.materialsLabel': 'Materiales (opcional)',
    'newTopic.addFiles': 'Añadir archivos',
    'newTopic.start': 'Empezar investigación',

    'classroom.stage.explainer': 'Pizarra',
    'classroom.stage.brief': 'Resumen',
    'classroom.stage.practice': 'Práctica',
    'classroom.stage.judgement': 'Evaluación',
    'whiteboard.continue': 'Continuar',
    'whiteboard.explainItBack': 'Explícalo de vuelta',
    'whiteboard.proveIt': 'Demuéstralo',
    'whiteboard.ask': 'Preguntar',
    'whiteboard.check': 'Comprobar',
    'whiteboard.askBoard': 'Preguntar a la pizarra',
    'whiteboard.iKnowThis': 'Ya lo sé',
    'whiteboard.rewind': 'Retroceder',
    'whiteboard.yourTrace': 'TU RAZONAMIENTO',
    'whiteboard.tracePlaceholder': 'Explica tu razonamiento con tus propias palabras…',
    'whiteboard.askPlaceholder': 'Pregunta cualquier cosa sobre este esquema…',
    'whiteboard.askHint': 'Redibuja la pizarra en vivo con tu respuesta',

    'voice.start': 'Iniciar dictado ({lang})',
    'voice.stop': 'Detener grabación',
    'voice.transcribing': 'Transcribiendo…',

    'meta.title': 'Meta-aprendizaje',
    'meta.subtitle': 'Dile a Socrates cómo prefieres aprender. Lanza una rumiación rápida al instante.',
    'meta.placeholder': 'p. ej. Exígeme más en mecanismos causales, omite definiciones básicas…',
    'meta.apply': 'Rumiar y aplicar',

    'overlay.researching': 'Investigando…',
    'overlay.ruminating': 'Rumiando…',
    'overlay.dropFiles': 'Suelta archivos para adjuntar',
  },

  fr: {
    'common.cancel': 'Annuler',
    'common.close': 'Fermer',
    'common.save': 'Enregistrer',
    'common.delete': 'Supprimer',
    'common.rename': 'Renommer',
    'common.archive': 'Archiver',
    'common.unarchive': 'Désarchiver',
    'common.edit': 'Modifier',
    'common.continue': 'Continuer',
    'common.back': 'Retour',
    'common.settings': 'Réglages',
    'common.dashboard': 'Accueil',
    'common.newTopic': 'Nouveau sujet',
    'common.knowledgeGraph': 'Graphe de connaissances',
    'common.rumination': 'Rumination',
    'common.metaLearning': 'Méta-apprentissage',
    'common.connected': 'Connecté',
    'common.notConnected': 'Non connecté',
    'common.loading': 'Chargement…',

    'settings.title': 'Réglages',
    'settings.closeAria': 'Fermer les réglages',
    'settings.language': 'Langue',
    'settings.languageHint': 'Définit la langue de l’interface et de la dictée vocale.',
    'settings.appearance': 'Apparence',
    'settings.appearanceHint': 'Système s’adapte automatiquement à macOS.',
    'settings.appearance.system': 'Système',
    'settings.appearance.light': 'Clair',
    'settings.appearance.dark': 'Sombre',
    'settings.agentProvider': 'Fournisseur d’agent',
    'settings.provider': 'Fournisseur',
    'settings.model': 'Modèle',
    'settings.effort': 'Effort',
    'settings.effort.low': 'Faible',
    'settings.effort.medium': 'Moyen',
    'settings.effort.high': 'Élevé',
    'settings.codexHint': 'Utilise votre connexion locale Codex. Lancez codex login dans le Terminal.',
    'settings.codexModelPlaceholder': 'Modèle par défaut Codex',
    'settings.whisperTitle': 'Dictée vocale locale Whisper',
    'settings.whisperReady': 'Prêt ({engine} · {lang})',
    'settings.whisperNotInstalled': 'Non installé',
    'settings.ruminationOnQuit': 'Lancer la rumination avant de quitter',
    'settings.openVault': 'Ouvrir le Vault',
    'settings.resetTitle': 'Réinitialiser toutes les connaissances et projets',
    'settings.resetHint': 'Efface tous les projets, le graphe de connaissances et la mémoire.',
    'settings.resetButton': 'Tout réinitialiser',
    'settings.resetConfirmBody': 'Effacer tous les projets, le graphe et la mémoire pour revenir aux réglages de base ?',
    'settings.resetConfirmButton': 'Confirmer la réinitialisation',
    'settings.resetting': 'Réinitialisation…',

    'sidebar.topics': 'Sujets',
    'sidebar.archived': 'Archivés',
    'sidebar.noTopics': 'Aucun sujet pour l’instant',
    'sidebar.openDashboard': 'Retour à l’accueil',
    'sidebar.ruminate': 'Ruminer',
    'sidebar.meta': 'Méta-apprentissage',

    'dashboard.greeting': 'Sur quoi veux-tu te creuser la tête aujourd’hui ?',
    'dashboard.startTopic': 'Commencer un nouveau sujet',
    'dashboard.placeholder': 'Saisis un sujet, un examen ou un concept…',
    'dashboard.recentTopics': 'Sujets récents',
    'dashboard.emptyHint': 'Glisse-dépose n’importe quel PDF, image ou note pour l’ajouter.',
    'dashboard.resume': 'Reprendre',

    'newTopic.title': 'Nouveau sujet',
    'newTopic.topicLabel': 'Sujet',
    'newTopic.topicPlaceholder': 'ex. Génétique moléculaire, Chimie organique…',
    'newTopic.scopeLabel': 'Périmètre et focus (optionnel)',
    'newTopic.scopePlaceholder': 'Sur quoi Socrates doit-il se concentrer ?',
    'newTopic.formatLabel': 'Format attendu / grille (optionnel)',
    'newTopic.formatPlaceholder': 'ex. Dissertation, oral, examen…',
    'newTopic.materialsLabel': 'Supports (optionnel)',
    'newTopic.addFiles': 'Ajouter des fichiers',
    'newTopic.start': 'Lancer la recherche',

    'classroom.stage.explainer': 'Tableau',
    'classroom.stage.brief': 'Synthèse',
    'classroom.stage.practice': 'Pratique',
    'classroom.stage.judgement': 'Évaluation',
    'whiteboard.continue': 'Continuer',
    'whiteboard.explainItBack': 'Réexpliquer',
    'whiteboard.proveIt': 'Prouver',
    'whiteboard.ask': 'Demander',
    'whiteboard.check': 'Vérifier',
    'whiteboard.askBoard': 'Demander au tableau',
    'whiteboard.iKnowThis': 'Je connais déjà',
    'whiteboard.rewind': 'Revenir',
    'whiteboard.yourTrace': 'TON RAISONNEMENT',
    'whiteboard.tracePlaceholder': 'Explique ton raisonnement avec tes propres mots…',
    'whiteboard.askPlaceholder': 'Pose une question sur ce schéma…',
    'whiteboard.askHint': 'Redessine le tableau en direct avec ta réponse',

    'voice.start': 'Démarrer la dictée ({lang})',
    'voice.stop': 'Arrêter l’enregistrement',
    'voice.transcribing': 'Transcription…',

    'meta.title': 'Méta-apprentissage',
    'meta.subtitle': 'Dis à Socrates comment tu veux apprendre. Lance une rumination rapide immédiatement.',
    'meta.placeholder': 'ex. Insiste sur les mécanismes causaux, passe les définitions évidentes…',
    'meta.apply': 'Ruminer et appliquer',

    'overlay.researching': 'Recherche en cours…',
    'overlay.ruminating': 'Rumination…',
    'overlay.dropFiles': 'Déposez des fichiers pour les joindre',
  },
};

export function createTranslator(language: string = 'en') {
  const lang = normalizeLanguage(language);
  const dict = MESSAGES[lang] || MESSAGES.en;
  return function t(key: string, params?: Record<string, string | number | undefined>) {
    let str = dict[key] ?? MESSAGES.en[key] ?? key;
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        str = str.replaceAll(`{${k}}`, String(v ?? ''));
      }
    }
    return str;
  };
}

const I18nContext = createContext({
  language: 'en',
  languageMeta: SUPPORTED_LANGUAGES[0],
  t: createTranslator('en'),
});

export function I18nProvider({ language = 'en', children }) {
  const value = useMemo(() => {
    const norm = normalizeLanguage(language);
    return {
      language: norm,
      languageMeta: getLanguageMeta(norm),
      t: createTranslator(norm),
    };
  }, [language]);

  return createElement(I18nContext.Provider, { value }, children);
}

export function useI18n() {
  return useContext(I18nContext);
}
