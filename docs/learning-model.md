# Learning Model

`Socrates` is designed around **active recall, productive struggle, and causal reasoning traces**. Rather than acting as a passive Q&A chatbot, it structures every topic into a diagnostic and mastery-gated workflow.

---

## 1. Onboarding & Baseline

On first launch, `OnboardingFlow` collects your focus area, preferred exam format (if any), and AI provider settings. It analyzes your baseline to seed your initial `agent-instructions.md` and `learning-plan.md` in the local vault.

---

## 2. Diagnostic Probing

Before generating a full lesson plan for a new topic, `TopicProbeModal` can run a short diagnostic probe (`probeTopic` / `evaluateProbe`):
- Asks targeted Socratic questions to map what you already understand (`knownConcepts`) and where hidden misconceptions live (`gaps`).
- Feeds the diagnosis into the topic planner so lessons focus on what you actually need.

---

## 3. DAG Curriculum & Steps

When a topic is researched (`researchTopic` or `reResearchTopic`), the agent generates a sequence of `TopicStep` items normalized into a DAG by `dagPlanner.js`. Steps can include:
- **`lesson`**: Core concept explanation with optional SVG diagrams (`DiagramFrame`), math (KaTeX), or interactive sandboxed canvases (`SandboxedCanvas`).
- **`wall_question`**: A mastery gate that requires you to submit your reasoning one step at a time.
- **`core_concept`**: Foundational concept steps (including remedial steps inserted when a gap is detected).

Each step can declare `prereqIds` linking it to earlier concepts. The `TopicDagBar` visualizes your position and progress across the dependency graph.

---

## 4. Checkpoints, Wall-Question Gates & Remediation

At each gated step, you submit a **reasoning trace** (typed or dictated via Whisper):
- `evaluateCheckpoint` grades your trace with a verdict: **`strong`**, **`partial`**, or **`gap`**, along with specific feedback and `missingSteps`.
- **Wall-question gates** must be solved before advancing or fast-forwarding. The board and conversation are persisted after every successful response.
- **Adaptive remediation**: When a gap is detected, the system can:
  - Insert targeted remedial chunks (`remediationMode: 'insert_chunks'`),
  - Focus on a core concept (`remediationMode: 'core_concept'`), or
  - Route you back to an unmastered prerequisite (`routedPrereqStepId`).
- **Rewind & Fast-Forward**:
  - **Rewind** returns to the previous unlocked step without resetting your mastery progress.
  - **Fast-Forward** (`generateFastForward` / `evaluateFastForward`) lets you test out of upcoming material once current gates are cleared.

Existing topics keep their saved content until you explicitly choose **Re-research**.

---

## 5. Output Shaping & Essay Judgement

To separate understanding from exam formatting:
1. **Raw Practice Trace**: First, articulate your reasoning freely without worrying about structure.
2. **Output Shaping** (`shapeOutput`): Transform your reasoning trace into a target exam or essay format.
3. **Judgement** (`judgeEssay` / `JudgementView`): Evaluates the shaped draft against the topic's rubric, explicitly distinguishing **conceptual reasoning gaps** from **format/rubric gaps**.

---

## 6. Knowledge Graph & Memory Decay

- **Knowledge Graph (`KnowledgeGraphView`)**: Tracks concepts (`GraphNode`) and relationships (`GraphEdge`) across all topics, including confidence and practice counts.
- **Memory Decay (`MemoryDecayService` & `DecayReviewBanner`)**: Models each learned proposition with a stability duration (`stabilityDays`) and computes current retrievability over time. Concepts that drop below threshold appear in the review banner so you revisit them before forgetting.

---

## 7. Rumination Loop

The **Rumination Loop** (`RuminationView`, `Cmd/Ctrl + Shift + R`, or automatically on quit when enabled) reflects on your recent sessions, rubric scores, and gaps to update:
- `agent-instructions.md` — How the tutor should coach you (anchored to hard performance metrics so difficulty does not soften).
- `learning-plan.md` — Active struggle targets and performance anchors.

Both files are editable directly in the app and indexed in the local vector store for semantic retrieval.
