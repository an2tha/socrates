function createCompletedBioExamTopic() {
  const now = new Date().toISOString();
  const id = 'bio-exam-abitur-example';

  const modules = [
    {
      id: 'mod-molgen',
      title: 'Molekulargenetik & Genexpression',
      summary: 'Proteinbiosynthese, genetischer Code, Punktmutationen und Genregulation (AFB I–II).',
    },
    {
      id: 'mod-neuro',
      title: 'Neurobiologie & Erregungsleitung',
      summary: 'Ruhepotenzial, Aktionspotenzial, spannungsgesteuerte Ionenkanäle und chemische Synapse (AFB I–II).',
    },
    {
      id: 'mod-bridge',
      title: 'Inter-Topic Transfer (Abitur-Synthese)',
      summary: 'Verknüpfung von Genmutationen mit Kanalopathien und synaptischer Signalübertragung (AFB III).',
    },
  ];

  const steps = [
    {
      id: 'step-1',
      moduleId: 'mod-molgen',
      moduleTitle: 'Molekulargenetik & Genexpression',
      kind: 'lesson',
      requiresCheck: false,
      prereqIds: [],
      title: 'Vom Gen zum Kanalprotein: Transkription & Translation',
      explanation:
        'Ein Strukturgen wie *SCN1A* codiert für die $\\alpha$-Untereinheit eines spannungsabhängigen $\\text{Na}^+$-Kanals. Die RNA-Polymerase transkribiert den codogenen $3\'\\to 5\'$-Strang in prä-mRNA; nach dem Spleißen übersetzen Ribosomen die Tripletts (Codons) in die Aminosäuresequenz, die die 3D-Faltung der Kanalpore bestimmt.',
      checkpointPrompt: '',
      expectedTrace: '',
      diagram: {
        viewBox: '0 0 840 240',
        elements: [
          { id: 'n1', type: 'box', x: 40, y: 80, width: 170, height: 76, label: 'DNA (SCN1A)', sublabel: "3' -> 5' Matrize" },
          { id: 'n2', type: 'box', x: 280, y: 80, width: 170, height: 76, label: 'Reife mRNA', sublabel: 'Exons gespleißt' },
          { id: 'n3', type: 'box', x: 520, y: 80, width: 240, height: 76, label: 'Na+-Kanalprotein', sublabel: 'Tertiärstruktur = Pore' },
          { id: 'p1', type: 'path', d: 'M 210 118 L 274 118', arrow: true, label: 'Transkription' },
          { id: 'p2', type: 'path', d: 'M 450 118 L 514 118', arrow: true, label: 'Translation' },
        ],
      },
    },
    {
      id: 'step-2',
      moduleId: 'mod-molgen',
      moduleTitle: 'Molekulargenetik & Genexpression',
      kind: 'composite_block',
      requiresCheck: true,
      prereqIds: ['step-1'],
      title: 'Composite Block: Punktmutationen & Funktionsverlust',
      explanation:
        'Je nach Position im Codon führt eine Basensubstitution zu einer stummen Mutation (Degeneration des Codes), einer Missense-Mutation (veränderte Aminosäure → veränderte Seitenketten-Wechselwirkungen) oder einer Nonsense-Mutation (vorzeitiges Stopp-Codon → verkürztes, funktionsloses Protein).',
      checkpointPrompt:
        'Erkläre, warum eine Missense-Mutation in der Porendomäne eines Ionenkanals gravierendere Folgen hat als eine Basensubstitution an der 3. Codonposition außerhalb des aktiven Zentrums.',
      expectedTrace:
        '3. Codonposition oft stumm wegen Degeneration; Missense in Pore ändert Ladung/Polarität der Seitenkette, stört Sekundär-/Tertiärstruktur und Ionenselektivität.',
      diagram: {
        viewBox: '0 0 840 240',
        elements: [
          { id: 'm1', type: 'box', x: 60, y: 35, width: 210, height: 68, label: 'Stumme Mutation', sublabel: '3. Base · gleiche AS' },
          { id: 'm2', type: 'box', x: 60, y: 135, width: 210, height: 68, label: 'Missense-Mutation', sublabel: 'andere AS in Pore' },
          { id: 'm3', type: 'box', x: 380, y: 35, width: 280, height: 68, label: 'Normale Faltung', sublabel: 'Kanal funktionsfähig' },
          { id: 'm4', type: 'box', x: 380, y: 135, width: 280, height: 68, label: 'Veränderte Tertiärstruktur', sublabel: 'Inaktivierung gestört' },
          { id: 'mp1', type: 'path', d: 'M 270 69 L 374 69', arrow: true },
          { id: 'mp2', type: 'path', d: 'M 270 169 L 374 169', arrow: true },
        ],
      },
    },
    {
      id: 'step-3',
      moduleId: 'mod-neuro',
      moduleTitle: 'Neurobiologie & Erregungsleitung',
      kind: 'lesson',
      requiresCheck: false,
      prereqIds: ['step-1'],
      title: 'Aktionspotenzial & Refraktärzeit',
      explanation:
        'Überschreitet das Membranpotenzial am Axonhügel den Schwellenwert (ca. $-50\\,\\text{mV}$), öffnen spannungsgesteuerte $\\text{Na}^+$-Kanäle explosionsartig (Depolarisation). Nach ca. $1\\,\\text{ms}$ inaktivieren sie automatisch, während $\\text{K}^+$-Kanäle öffnen (Repolarisation) — das sichert die gerichtete Weiterleitung.',
      checkpointPrompt: '',
      expectedTrace: '',
      diagram: {
        viewBox: '0 0 840 240',
        elements: [
          { id: 'ap1', type: 'circle', cx: 140, cy: 120, r: 58, label: 'Schwelle', sublabel: '-50 mV' },
          { id: 'ap2', type: 'circle', cx: 360, cy: 120, r: 58, label: 'Na+-Einstrom', sublabel: 'Depolarisation' },
          { id: 'ap3', type: 'circle', cx: 580, cy: 120, r: 58, label: 'Inaktivierung', sublabel: 'K+-Ausstrom' },
          { id: 'app1', type: 'path', d: 'M 198 120 L 296 120', arrow: true },
          { id: 'app2', type: 'path', d: 'M 418 120 L 516 120', arrow: true },
        ],
      },
    },
    {
      id: 'step-4',
      moduleId: 'mod-neuro',
      moduleTitle: 'Neurobiologie & Erregungsleitung',
      kind: 'composite_block',
      requiresCheck: true,
      prereqIds: ['step-3'],
      title: 'Composite Block: Chemische Synapse & Frequenzcodierung',
      explanation:
        'An der Präsynapse bestimmt die Aktionspotenzial-Frequenz, wie viele spannungsgesteuerte $\\text{Ca}^{2+}$-Kanäle öffnen, wie viele Vesikel per Exozytose Neurotransmitter (z. B. GABA oder Acetylcholin) ausschütten und wie stark das EPSP bzw. IPSP an der Postsynapse ausfällt.',
      checkpointPrompt:
        'Begründe, wie sich eine dauerhaft erhöhte AP-Frequenz an einer hemmenden GABA-Synapse auf die Erregbarkeit des nachgeschalteten Neurons auswirkt.',
      expectedTrace:
        'Höhere AP-Frequenz -> mehr Ca2+-Einstrom -> mehr GABA-Exozytose -> Cl--Kanäle öffnen stärker -> stärkeres IPSP (Hyperpolarisation) -> Schwelle am Axonhügel schwerer erreichbar.',
      diagram: {
        viewBox: '0 0 840 240',
        elements: [
          { id: 's1', type: 'box', x: 40, y: 80, width: 170, height: 76, label: 'AP-Frequenz', sublabel: 'Präsynapse' },
          { id: 's2', type: 'box', x: 270, y: 80, width: 190, height: 76, label: 'Ca2+ & Exozytose', sublabel: 'GABA im Spalt' },
          { id: 's3', type: 'box', x: 520, y: 80, width: 240, height: 76, label: 'Cl--Einstrom (IPSP)', sublabel: 'Hyperpolarisation' },
          { id: 'sp1', type: 'path', d: 'M 210 118 L 264 118', arrow: true },
          { id: 'sp2', type: 'path', d: 'M 460 118 L 514 118', arrow: true },
        ],
      },
    },
    {
      id: 'step-5',
      moduleId: 'mod-bridge',
      moduleTitle: 'Inter-Topic Transfer (Abitur-Synthese)',
      kind: 'inter_topic_wall',
      bridgedModules: ['mod-molgen', 'mod-neuro'],
      requiresCheck: true,
      prereqIds: ['step-2', 'step-4'],
      title: 'Inter-Topic Wall: SCN1A-Mutation & Epileptische Übererregbarkeit',
      explanation:
        'In einer klassischen Abitur-Transferaufgabe (AFB III) führt eine Missense-Mutation im *SCN1A*-Gen gezielt in hemmenden Interneuronen zu einer verzögerten Öffnung der $\\text{Na}^+$-Kanäle. Dadurch sinkt die AP-Frequenz dieser hemmenden Neurone, es wird weniger GABA ausgeschüttet, und die nachgeschalteten Pyramidenzellen werden enthemmt (Disinhibition).',
      checkpointPrompt:
        'Verknüpfe Molekulargenetik und Neurobiologie: Warum kann ein Funktionsverlust eines erregenden Na+-Kanals (durch eine Missense-Mutation) paradoxerweise zu epileptischen Anfällen (Übererregbarkeit) führen?',
      expectedTrace:
        'Missense-Mutation verändert Kanalprotein in hemmenden Interneuronen -> geringerer Na+-Einstrom -> niedrigere AP-Frequenz -> weniger Ca2+-Einstrom & GABA-Ausschüttung -> schwächeres IPSP an Zielneuronen -> Wegfall der Hemmung (Disinhibition) -> unkontrollierte AP-Salven.',
      diagram: {
        viewBox: '0 0 840 240',
        elements: [
          { id: 'b1', type: 'box', x: 30, y: 80, width: 175, height: 76, label: 'SCN1A Missense', sublabel: 'Molekulargenetik' },
          { id: 'b2', type: 'box', x: 245, y: 80, width: 175, height: 76, label: 'Weniger APs', sublabel: 'Hemmendes Neuron' },
          { id: 'b3', type: 'box', x: 460, y: 80, width: 165, height: 76, label: 'Weniger GABA', sublabel: 'Schwächeres IPSP' },
          { id: 'b4', type: 'box', x: 660, y: 80, width: 155, height: 76, label: 'Disinhibition', sublabel: 'Übererregbarkeit' },
          { id: 'bp1', type: 'path', d: 'M 205 118 L 239 118', arrow: true },
          { id: 'bp2', type: 'path', d: 'M 420 118 L 454 118', arrow: true },
          { id: 'bp3', type: 'path', d: 'M 625 118 L 654 118', arrow: true },
        ],
      },
    },
  ];

  const checkpoints = {
    'step-2': {
      userTrace:
        'An der 3. Base ist der genetische Code degeneriert, sodass oft dieselbe Aminosäure eingebaut wird. In der Porendomäne ändert eine Missense-Mutation die Seitenkette und damit die Tertiärstruktur und Ionenselektivität.',
      verdict: 'strong',
      feedback: 'Präzise Verknüpfung von Degeneration des Codes und Struktur-Funktions-Beziehung am Kanalprotein.',
      missingSteps: [],
      updatedAt: now,
    },
    'step-4': {
      userTrace:
        'Eine höhere AP-Frequenz führt zu stärkerem Ca2+-Einstrom und mehr GABA-Exozytose. Dadurch öffnen mehr Cl--Kanäle an der Postsynapse, das IPSP hyperpolarisiert stärker und hemmt das Nachbarneuron.',
      verdict: 'strong',
      feedback: 'Kausalkette von Frequenzcodierung über Exozytose bis zum IPSP vollständig dargestellt.',
      missingSteps: [],
      updatedAt: now,
    },
    'step-5': {
      userTrace:
        'Wenn der Na+-Kanal durch die Missense-Mutation in hemmenden Interneuronen ausfällt, feuern diese weniger APs und schütten weniger GABA aus. Dadurch fehlt das IPSP am Zielneuron (Disinhibition) und es kommt zu Übererregbarkeit.',
      verdict: 'strong',
      feedback: 'Starker AFB-III-Transfer: Das scheinbare Paradoxon über Disinhibition sauber aufgelöst.',
      missingSteps: [],
      updatedAt: now,
    },
  };

  const briefMarkdown = `# Bio Exam — Abitur Standards (Molekulargenetik & Neurobiologie)

## Modul 1: Molekulargenetik & Genexpression
- **Struktur-Funktions-Prinzip:** DNA-Sequenz ($3'\\to 5'$ codogener Strang) $\\to$ reife mRNA $\\to$ Aminosäuresequenz $\\to$ Tertiärstruktur des Ionenkanals.
- **Mutationsfolgen:** Stumme Mutation (Degeneration an 3. Position) vs. Missense (veränderte Seitenkette in der Porendomäne) vs. Nonsense (vorzeitiges Stopp-Codon).

## Modul 2: Neurobiologie & Synaptische Übertragung
- **Aktionspotenzial:** Alles-oder-Nichts ab Schwellenwert ($-50\\,\\text{mV}$), $\\text{Na}^+$-Einstrom (Depolarisation), automatische Inaktivierung + $\\text{K}^+$-Ausstrom (Repolarisation).
- **Chemische Synapse:** AP-Frequenz $\\to$ $\\text{Ca}^{2+}$-Einstrom $\\to$ Neurotransmitter-Exozytose $\\to$ EPSP/IPSP.

## Inter-Topic Reasoning Wall (AFB III)
- **Disinhibition:** Eine Loss-of-Function-Mutation im *SCN1A*-Gen schwächt **hemmende** GABAerge Interneurone $\\to$ weniger IPSP an nachgeschalteten Pyramidenzellen $\\to$ nettopositive Übererregbarkeit (epileptische Anfälle).
`;

  const practicePrompt = `**Abitur-Übungsaufgabe (AFB I–III · Molekulargenetik & Neurobiologie)**

Beim Dravet-Syndrom liegt häufig eine heterozygote Missense-Mutation im *SCN1A*-Gen vor, das für spannungsgesteuerte $\\text{Na}^+$-Kanäle in hemmenden GABAergen Interneuronen des Gehirns codiert.

1. **Beschreiben Sie (AFB I)** den Weg vom mutierten *SCN1A*-Gen bis zum veränderten Kanalprotein.
2. **Erklären Sie (AFB II)** die molekularen Folgen der Missense-Mutation für die Entstehung von Aktionspotenzialen in einem betroffenen Interneuron.
3. **Begründen Sie (AFB III)**, weshalb dieser Funktionsverlust eines erregenden Ionenkanals klinisch zu epileptischen Anfällen führt, und **bewerten Sie** kurz, warum ein Medikament, das $\\text{Na}^+$-Kanäle blockiert, die Symptome verschlimmern könnte.`;

  const practiceMaterial = {
    caption: 'Material M1: Aktionspotenzial-Frequenz hemmender Interneurone (Wildtyp vs. SCN1A-Missense)',
    viewBox: '0 0 840 240',
    svgMarkup: `
      <rect x="44" y="24" width="340" height="170" rx="8" fill="none" stroke="currentColor" stroke-opacity="0.18" stroke-width="1.2"/>
      <text x="60" y="48" font-size="13" font-weight="600" fill="currentColor">Wildtyp (SCN1A+/+)</text>
      <text x="60" y="66" font-size="11" fill="currentColor" fill-opacity="0.65">Hohe AP-Frequenz → starke GABA-Hemmung</text>
      <path d="M 60 160 L 82 160 L 88 92 L 95 166 L 106 160 L 128 160 L 134 92 L 141 166 L 152 160 L 174 160 L 180 92 L 187 166 L 198 160 L 220 160 L 226 92 L 233 166 L 244 160 L 266 160 L 272 92 L 279 166 L 290 160 L 312 160 L 318 92 L 325 166 L 364 160" fill="none" stroke="#16a34a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
      <line x1="60" y1="142" x2="364" y2="142" stroke="currentColor" stroke-opacity="0.25" stroke-dasharray="4 4"/>
      <text x="60" y="182" font-size="10.5" fill="currentColor" fill-opacity="0.6">Schwelle (-50 mV) · 6 APs / 100 ms</text>

      <rect x="446" y="24" width="350" height="170" rx="8" fill="none" stroke="currentColor" stroke-opacity="0.18" stroke-width="1.2"/>
      <text x="462" y="48" font-size="13" font-weight="600" fill="currentColor">SCN1A-Missense (Dravet)</text>
      <text x="462" y="66" font-size="11" fill="currentColor" fill-opacity="0.65">Reduzierte AP-Frequenz → Disinhibition</text>
      <path d="M 462 160 L 520 160 L 528 96 L 537 166 L 552 160 L 664 160 L 672 98 L 681 166 L 696 160 L 776 160" fill="none" stroke="#0e7490" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
      <line x1="462" y1="142" x2="776" y2="142" stroke="currentColor" stroke-opacity="0.25" stroke-dasharray="4 4"/>
      <text x="462" y="182" font-size="10.5" fill="currentColor" fill-opacity="0.6">Schwelle (-50 mV) · 2 APs / 100 ms</text>
    `,
  };

  const rawPracticeTrace =
    'Bei der Mutation ändert sich eine Base im SCN1A Gen, dadurch kommt beim Spleißen und der Translation eine falsche Aminosäure in den Na+ Kanal rein und er faltet sich falsch. Deshalb kann im Interneuron nicht genug Na+ einströmen, die Schwelle wird nicht richtig ausgelöst und es gibt weniger Aktionspotenziale. Weil das aber ein hemmendes Neuron ist, schüttet es weniger GABA aus, also weniger Cl- Einstrom und schwächeres IPSP beim nächsten Neuron. Das nächste Neuron wird nicht mehr gebremst und feuert zu viel (Epilepsie). Ein Na+ Blocker würde die hemmenden Neurone noch weiter abschalten.';

  return {
    id,
    title: 'Bio Exam — Abitur Standards (Molekulargenetik & Neurobiologie)',
    scope: 'Komplette Abitur-Vorbereitung: Molekulargenetik, Neurobiologie und Inter-Topic Transfer (AFB I–III)',
    examFormat: 'Abitur Biologie (AFB I–III, Operatoren: Beschreiben, Erklären, Begründen, Bewerten)',
    rubric:
      'Operatorengerechte Struktur (AFB I/II/III), Fachsprache (codogener Strang, Tertiärstruktur, Schwellenwert, Ca2+-abhängige Exozytose, IPSP, Disinhibition), lückenlose Kausalkette.',
    overview:
      'Abgeschlossenes Beispiel-Thema mit 3 Modulen, Composite Blocks und einer Inter-Topic Reasoning Wall — alle Schritte sind bereits gemeistert, damit du direkt am Output-Structuring und der Abitur-Bewertung arbeiten kannst.',
    modules,
    steps,
    briefMarkdown,
    practicePrompt,
    practiceMaterial,
    source: 'example',
    currentStepIndex: steps.length - 1,
    checkpoints,
    rawPracticeTrace,
    shapedDraft: '',
    judgement: null,
    createdAt: now,
    updatedAt: now,
  };
}

module.exports = { createCompletedBioExamTopic };
