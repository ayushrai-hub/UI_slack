/**
 * Task Envelope — canonical shape for one RLHF annotation unit.
 * All simulation and export paths use this structure.
 */

/** @typedef {'idle' | 'running' | 'ready' | 'submitted'} RunPhase */

/**
 * @typedef {Object} ToolCallStep
 * @property {string} tool
 * @property {Record<string, string>} args
 * @property {unknown} result
 */

/**
 * @typedef {Object} OracleSolution
 * @property {string} finalAnswer
 * @property {string[]} expectedToolTrajectory
 * @property {string} rationale
 */

/**
 * @typedef {Object} TaskEnvelope
 * @property {string} id
 * @property {string} scenario
 * @property {Record<string, unknown>} dataContext
 * @property {string} userQuery
 * @property {string[]} availableTools
 * @property {ToolCallStep[]} toolCallTrajectory
 * @property {unknown[]} retrievedData
 * @property {{ A: string, B: string }} modelOutputs
 * @property {null | HumanPreference} humanPreferenceRanking
 * @property {OracleSolution} oracleSolution
 */

/**
 * @typedef {Object} HumanPreference
 * @property {'A' | 'B'} preferred
 * @property {Record<'A'|'B', RubricScores>} scoresByResponse
 * @property {string} [comment]
 * @property {string} [writingRubrics] — free-text notes against the writing-rubric checklist
 * @property {string} [idealResponse] — annotator-authored ideal / gold response
 */

/**
 * @typedef {Object} RubricScores
 * @property {number} factualAccuracy
 * @property {number} sourceGrounding
 * @property {number} retrievalEfficiency
 * @property {number} completeness
 * @property {number} conciseness
 * @property {number} hallucinationResistance
 * @property {number} reasoningQuality
 */

export const RUBRIC_METRICS = [
  {
    key: "factualAccuracy",
    label: "Factual Accuracy",
    hint: "1 = incorrect facts, 5 = fully correct",
  },
  {
    key: "sourceGrounding",
    label: "Source Grounding",
    hint: "Uses retrieved Slack / email / Drive / code faithfully",
  },
  {
    key: "retrievalEfficiency",
    label: "Retrieval Efficiency",
    hint: "Right sources, minimal redundant retrieval",
  },
  {
    key: "completeness",
    label: "Completeness",
    hint: "Covers all parts of the user query",
  },
  {
    key: "conciseness",
    label: "Conciseness",
    hint: "No unnecessary verbosity",
  },
  {
    key: "hallucinationResistance",
    label: "Hallucination (reverse scored)",
    hint: "5 = no unsupported claims, 1 = severe fabrication",
  },
  {
    key: "reasoningQuality",
    label: "Reasoning Quality",
    hint: "Clear causal chain and justified conclusions",
  },
];

/** @param {TaskEnvelope} envelope */
export function cloneEnvelopeBaseline(envelope) {
  return {
    ...envelope,
    dataContext: envelope.dataContext,
    toolCallTrajectory: [],
    retrievedData: [],
    modelOutputs: { A: "", B: "" },
    humanPreferenceRanking: null,
  };
}
