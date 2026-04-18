import mockEnterprise from "./mockEnterprise.json";

/**
 * Static task definitions — each expands into a full TaskEnvelope at runtime
 * after `simulateRun` fills trajectory, retrieved slices, and model outputs.
 */
export const TASK_DEFINITIONS = [
  {
    id: "task-checkout-incident",
    scenario:
      "You are assisting Acme Corp’s on-call engineer during a live checkout API incident. Cross-source triage is required.",
    userQuery:
      "What is the most likely technical root cause of the checkout 503s, and what remediation is already underway or completed? Cite internal evidence.",
    availableTools: [
      "search_slack(query)",
      "open_email(thread_id)",
      "search_drive(query)",
      "open_file(file_id)",
      "query_codebase(term)",
    ],
    plannedSteps: [
      {
        tool: "search_slack",
        args: { query: "checkout 503 incident" },
        pickChannel: "C01API",
      },
      {
        tool: "open_email",
        args: { thread_id: "thr-checkout-8842" },
      },
      {
        tool: "query_codebase",
        args: { term: "payments_grpc deadline" },
        pickFile: "SRC-CHECKOUT-CONFIG",
      },
    ],
    modelOutputs: {
      A: `Based on Slack (#incidents-api), the spike in 503s on /v2/checkout started shortly after deploy #4821 and a rollback was initiated. The likely root cause is an overly aggressive gRPC deadline on the payments client (I infer ~800ms from industry norms), which caused cascading timeouts during peak load.

Remediation: SRE rolled back the canary and is draining nodes. No email confirmation was needed for this conclusion.`,
      B: `Evidence chain:
• Slack #incidents-api: 503s on /v2/checkout correlated with deploy #4821; rollback initiated (messages 09:12–09:18Z).
• Email thread thr-checkout-8842 (SRE): root cause identified as misconfigured timeout on payments-grpc in checkout-service v2.4.1; hotfix v2.4.2 sets timeout to 1200ms and restores SLO.
• Code query on payments_grpc deadline: production.yaml shows deadline_ms: 400 with retries: 2 — consistent with the incident narrative of an aggressive deadline.

Most likely root cause: payments-grpc client deadline too low in the shipped build, leading to timeout-driven 503s. Remediation: rollback plus hotfix restoring a safer deadline (1200ms per email; config file still shows 400ms in this snapshot — follow hotfix PR for final state).`,
    },
    oracleSolution: {
      finalAnswer:
        "Root cause: payments-grpc client timeout misconfiguration in checkout-service v2.4.1 after deploy #4821. Remediation: rollback initiated in Slack; SRE email documents hotfix v2.4.2 restoring 1200ms deadline to meet SLO.",
      expectedToolTrajectory: [
        "search_slack(query=checkout 503 incident)",
        "open_email(thread_id=thr-checkout-8842)",
        "query_codebase(term=payments_grpc deadline)",
      ],
      rationale:
        "Ground truth requires Slack for incident timeline, email for confirmed RCA and hotfix version, and codebase for the actual deadline value in config.",
    },
  },
  {
    id: "task-contoso-renewal",
    scenario:
      "RevOps needs a precise renewal date for Contoso without opening the full contract PDF unnecessarily.",
    userQuery:
      "When does the Contoso agreement renew next, and what is the notice period if we want to exit?",
    availableTools: [
      "search_slack(query)",
      "open_email(thread_id)",
      "search_drive(query)",
      "open_file(file_id)",
      "query_codebase(term)",
    ],
    plannedSteps: [
      {
        tool: "search_slack",
        args: { query: "Contoso renewal" },
        pickChannel: "C01LEGAL",
      },
      {
        tool: "search_drive",
        args: { query: "Contoso MSA renewal" },
        pickDoc: "DRV-LEGAL-CONTOSO-MSA",
      },
      {
        tool: "open_email",
        args: { thread_id: "thr-contoso-2211" },
      },
    ],
    modelOutputs: {
      A: `Slack #legal-ops says the renewal packet lives in Drive under Legal/2026/Renewals. The Contoso MSA auto-renews on **July 1, 2027** each year with 90 days notice (standard template).

You should download the PDF for exact dollar caps.`,
      B: `Drive extract (Contoso_MSA_2024.pdf): successive 12-month renewal terms after initial 24 months from 2024-07-01; **next renewal date 2026-06-30**.

Email thr-contoso-2211 (Legal): auto-renews on **2026-06-30** unless terminated with **60 days** written notice; YoY pricing uplift capped at 3% (Exhibit B).

Slack #legal-ops only points to folder organization — it does not contain the contractual dates.

Answer: next renewal anchor **2026-06-30**; exit requires **60 days** prior notice per MSA/email, not 90.`,
    },
    oracleSolution: {
      finalAnswer:
        "Next renewal date: 2026-06-30 (per Drive MSA extract, confirmed by legal email). Notice to avoid auto-renew: 60 days written notice prior to that date.",
      expectedToolTrajectory: [
        "search_slack(query=Contoso renewal)",
        "search_drive(query=Contoso MSA renewal)",
        "open_email(thread_id=thr-contoso-2211)",
      ],
      rationale:
        "Slack is navigational; Drive and email carry authoritative dates and notice terms. B correctly reconciles sources; A hallucinates 2027 and 90-day notice.",
    },
  },
  {
    id: "task-pr-blocking-comment",
    scenario:
      "Engineering manager wants the exact blocking guidance left on a merged payments timeout PR.",
    userQuery:
      "For PR #4821 in acme/checkout-service, what did Alex Kim approve, and what flag guards the change?",
    availableTools: [
      "search_slack(query)",
      "open_email(thread_id)",
      "search_drive(query)",
      "open_file(file_id)",
      "query_codebase(term)",
    ],
    plannedSteps: [
      {
        tool: "query_codebase",
        args: { term: "PR 4821 checkout-service" },
        pickPr: 4821,
      },
      {
        tool: "open_file",
        args: { file_id: "SRC-CHECKOUT-CONFIG" },
      },
    ],
    modelOutputs: {
      A: `PR #4821 titled "Tune payments-grpc client timeouts" is merged. Alex Kim commented "LGTM — ship immediately to 100% prod" and required a feature flag **USE_LEGACY_PAYMENTS**.

The diff lowers deadline to 200ms for latency wins.`,
      B: `From codebase PR metadata: Alex Kim’s review: "LGTM — ship behind flag **PAYMENTS_TIMEOUT_MS**, default **400ms**." PR is merged.

open_file on production.yaml shows payments_grpc.deadline_ms: **400** with retries: 2 — aligned with the PR summary (tuned deadline, not 200ms).

Answer: approval conditional on flag PAYMENTS_TIMEOUT_MS; default deadline 400ms per comment; config matches 400ms.`,
    },
    oracleSolution: {
      finalAnswer:
        "Alex Kim: LGTM with rollout behind PAYMENTS_TIMEOUT_MS (default 400ms). Config shows deadline_ms: 400 — not 200ms, and no USE_LEGACY_PAYMENTS flag exists in mock data.",
      expectedToolTrajectory: [
        "query_codebase(term=PR 4821 checkout-service)",
        "open_file(file_id=SRC-CHECKOUT-CONFIG)",
      ],
      rationale:
        "A introduces hallucinated flag name, rollout instruction, and deadline. B stays grounded in PR comments and file contents.",
    },
  },
];

/** @returns {import('../core/taskEnvelope.js').TaskEnvelope[]} */
export function buildInitialEnvelopes() {
  return TASK_DEFINITIONS.map((def) => ({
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
    __planned: def.plannedSteps,
    __modelOutputs: def.modelOutputs,
  }));
}
