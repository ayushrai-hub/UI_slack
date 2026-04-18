import { create } from "zustand";
import mockEnterprise from "../data/mockEnterprise.json";
import { TASK_DEFINITIONS } from "../data/taskDefinitions";
import { materializeToolStep } from "../simulation/engine";
import { RUBRIC_METRICS } from "../core/taskEnvelope";

/** @typedef {'idle' | 'running' | 'ready'} RunPhase */

const emptyScores = () =>
  RUBRIC_METRICS.reduce((acc, m) => {
    acc[m.key] = 3;
    return acc;
  }, {});

function definitionFor(id) {
  return TASK_DEFINITIONS.find((t) => t.id === id);
}

function envelopeForTask(id) {
  const def = definitionFor(id);
  if (!def) return null;
  return {
    id: def.id,
    scenario: def.scenario,
    dataContext: mockEnterprise,
    userQuery: def.userQuery,
    availableTools: def.availableTools,
    toolCallTrajectory: [],
    retrievedData: [],
    modelOutputs: { A: "", B: "" },
    humanPreferenceRanking: null,
    oracleSolution: def.oracleSolution,
  };
}

export const useTaskStore = create((set, get) => ({
  taskIndex: TASK_DEFINITIONS,
  currentTaskId: TASK_DEFINITIONS[0]?.id ?? null,
  envelope: envelopeForTask(TASK_DEFINITIONS[0]?.id),
  runPhase: /** @type {RunPhase} */ ("idle"),
  visibleStepCount: 0,
  showOracle: false,
  preferred: /** @type {'A'|'B'|null} */ (null),
  scoresA: emptyScores(),
  scoresB: emptyScores(),
  comment: "",
  writingRubrics: "",
  idealResponse: "",
  lastExport: null,
  runError: null,

  selectTask: (id) => {
    const env = envelopeForTask(id);
    set({
      currentTaskId: id,
      envelope: env,
      runPhase: "idle",
      visibleStepCount: 0,
      showOracle: false,
      preferred: null,
      scoresA: emptyScores(),
      scoresB: emptyScores(),
      comment: "",
      writingRubrics: "",
      idealResponse: "",
      lastExport: null,
      runError: null,
    });
  },

  resetEvaluation: () => {
    set({
      preferred: null,
      scoresA: emptyScores(),
      scoresB: emptyScores(),
      comment: "",
      writingRubrics: "",
      idealResponse: "",
      lastExport: null,
    });
    const { envelope } = get();
    if (envelope) {
      set({
        envelope: { ...envelope, humanPreferenceRanking: null },
      });
    }
  },

  setPreferred: (p) => set({ preferred: p }),

  setScore: (response, key, value) => {
    const field = response === "A" ? "scoresA" : "scoresB";
    set({ [field]: { ...get()[field], [key]: value } });
  },

  setComment: (c) => set({ comment: c }),

  setWritingRubrics: (t) => set({ writingRubrics: t }),

  setIdealResponse: (t) => set({ idealResponse: t }),

  toggleOracle: () => set({ showOracle: (s) => !s.showOracle }),

  /** Sequentially reveal tool steps for UX */
  runTask: async () => {
    const { envelope, currentTaskId } = get();
    const def = definitionFor(currentTaskId);
    if (!envelope || !def) return;

    set({
      runPhase: "running",
      runError: null,
      visibleStepCount: 0,
      preferred: null,
      scoresA: emptyScores(),
      scoresB: emptyScores(),
      comment: "",
      writingRubrics: "",
      idealResponse: "",
      lastExport: null,
      envelope: {
        ...envelope,
        toolCallTrajectory: [],
        retrievedData: [],
        modelOutputs: { A: "", B: "" },
        humanPreferenceRanking: null,
      },
    });

    const trajectory = [];
    const retrieved = [];

    for (let i = 0; i < def.plannedSteps.length; i++) {
      const step = def.plannedSteps[i];
      const materialized = materializeToolStep(envelope.dataContext, step);
      trajectory.push({
        tool: materialized.tool,
        args: materialized.args,
        result: materialized.result,
      });
      retrieved.push(materialized.retrieved);

      set((state) => ({
        visibleStepCount: i + 1,
        envelope: state.envelope
          ? {
              ...state.envelope,
              toolCallTrajectory: [...trajectory],
              retrievedData: [...retrieved],
            }
          : state.envelope,
      }));

      await new Promise((r) => setTimeout(r, 520));
    }

    set((state) => ({
      runPhase: "ready",
      envelope: state.envelope
        ? {
            ...state.envelope,
            toolCallTrajectory: trajectory,
            retrievedData: retrieved,
            modelOutputs: def.modelOutputs,
          }
        : state.envelope,
    }));
  },

  submitEvaluation: () => {
    const {
      envelope,
      preferred,
      scoresA,
      scoresB,
      comment,
      writingRubrics,
      idealResponse,
      currentTaskId,
    } = get();
    if (!envelope || !preferred) {
      set({ runError: "Select preferred response (A or B) before submitting." });
      return;
    }

    const writingTrim = writingRubrics.trim();
    if (!writingTrim) {
      set({
        runError:
          "Enter writing rubric notes (how A and B compare on structure, clarity, tone, mechanics) before submitting.",
      });
      return;
    }

    const idealTrim = idealResponse.trim();
    const humanPreferenceRanking = {
      preferred,
      scoresByResponse: {
        A: { ...scoresA },
        B: { ...scoresB },
      },
      comment: comment.trim() || undefined,
      writingRubrics: writingTrim,
      ...(idealTrim ? { idealResponse: idealTrim } : {}),
    };

    const record = {
      exportedAt: new Date().toISOString(),
      taskId: currentTaskId,
      envelope: {
        id: envelope.id,
        scenario: envelope.scenario,
        userQuery: envelope.userQuery,
        availableTools: envelope.availableTools,
        toolCallTrajectory: envelope.toolCallTrajectory,
        retrievedData: envelope.retrievedData,
        modelOutputs: envelope.modelOutputs,
        humanPreferenceRanking,
        oracleSolution: envelope.oracleSolution,
        dataContextSummary: {
          slackChannels: envelope.dataContext.slack.channels.length,
          emailThreads: envelope.dataContext.gmail.threads.length,
          driveDocs: envelope.dataContext.drive.documents.length,
          pullRequests: envelope.dataContext.code.pull_requests.length,
        },
      },
    };

    set({
      envelope: { ...envelope, humanPreferenceRanking },
      lastExport: record,
      runError: null,
    });

    const blob = new Blob([JSON.stringify(record, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rlhf_export_${currentTaskId}_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);

    try {
      const key = "rlhf_local_dataset";
      const prev = JSON.parse(localStorage.getItem(key) || "[]");
      prev.push(record);
      localStorage.setItem(key, JSON.stringify(prev));
    } catch {
      /* ignore quota */
    }
  },
}));
