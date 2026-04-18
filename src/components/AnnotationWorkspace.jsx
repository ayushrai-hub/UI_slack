import { useMemo } from "react";
import { useTaskStore } from "../store/taskStore";
import { RubricBlock } from "./rubricControls.jsx";

function JsonBlock({ data }) {
  const text = useMemo(() => JSON.stringify(data, null, 2), [data]);
  return (
    <pre className="max-h-64 overflow-auto rounded-md border border-slate-800 bg-slate-950/80 p-2 font-mono text-[11px] leading-snug text-slate-300 scrollbar-thin">
      {text}
    </pre>
  );
}

function SourceBadge({ label, detail }) {
  return (
    <div className="rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2">
      <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</div>
      <p className="mt-1 text-sm text-slate-200">{detail}</p>
    </div>
  );
}

function Section({ title, subtitle, children, className = "" }) {
  return (
    <section
      className={`border-b border-panel-border bg-panel-bg px-4 py-6 sm:px-6 ${className}`}
    >
      <header className="mb-4">
        <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-slate-100">{title}</h2>
        {subtitle ? (
          <p className="mt-1 text-xs text-panel-muted">{subtitle}</p>
        ) : null}
      </header>
      {children}
    </section>
  );
}

export function AnnotationWorkspace() {
  const envelope = useTaskStore((s) => s.envelope);
  const runPhase = useTaskStore((s) => s.runPhase);
  const visibleStepCount = useTaskStore((s) => s.visibleStepCount);
  const runTask = useTaskStore((s) => s.runTask);
  const showOracle = useTaskStore((s) => s.showOracle);
  const toggleOracle = useTaskStore((s) => s.toggleOracle);

  const preferred = useTaskStore((s) => s.preferred);
  const setPreferred = useTaskStore((s) => s.setPreferred);
  const scoresA = useTaskStore((s) => s.scoresA);
  const scoresB = useTaskStore((s) => s.scoresB);
  const setScore = useTaskStore((s) => s.setScore);
  const comment = useTaskStore((s) => s.comment);
  const setComment = useTaskStore((s) => s.setComment);
  const writingRubrics = useTaskStore((s) => s.writingRubrics);
  const setWritingRubrics = useTaskStore((s) => s.setWritingRubrics);
  const idealResponse = useTaskStore((s) => s.idealResponse);
  const setIdealResponse = useTaskStore((s) => s.setIdealResponse);
  const submitEvaluation = useTaskStore((s) => s.submitEvaluation);
  const runError = useTaskStore((s) => s.runError);
  const lastExport = useTaskStore((s) => s.lastExport);

  const disabled = runPhase !== "ready";

  if (!envelope) {
    return (
      <div className="p-6">
        <p className="text-sm text-panel-muted">No task loaded.</p>
      </div>
    );
  }

  const { slack, gmail, drive, code } = envelope.dataContext;
  const visibleTrajectory = envelope.toolCallTrajectory.slice(0, visibleStepCount);
  const visibleRetrieved = envelope.retrievedData.slice(0, visibleStepCount);

  const inputBase =
    "w-full rounded-md border border-slate-800 bg-slate-950 p-3 text-sm leading-relaxed text-slate-100 outline-none ring-accent focus:ring-1 disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <div>
      <Section
        title="Task, prompt & tools"
        subtitle="Scenario, user query, mock data sources, and available tools — then run the simulated trajectory."
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-500">
            Run state: <span className="font-mono text-slate-300">{runPhase}</span>
          </p>
          <button
            type="button"
            onClick={runTask}
            disabled={runPhase === "running"}
            className="rounded-md bg-accent px-4 py-2 text-xs font-semibold text-white shadow hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {runPhase === "running" ? "Running…" : "Run task"}
          </button>
        </div>

        <div className="space-y-6">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Scenario</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-200">{envelope.scenario}</p>
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">User query</h3>
            <blockquote className="mt-2 rounded-md border border-slate-800 bg-slate-900/80 p-3 text-sm italic text-slate-100">
              {envelope.userQuery}
            </blockquote>
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Data sources (mock enterprise)
            </h3>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              <SourceBadge
                label="Slack"
                detail={`${slack.workspace} · ${slack.channels.length} indexed channels`}
              />
              <SourceBadge
                label="Gmail"
                detail={`${gmail.threads.length} threaded conversations`}
              />
              <SourceBadge
                label="Drive"
                detail={`${drive.documents.length} searchable documents`}
              />
              <SourceBadge
                label="Code / GitHub"
                detail={`${code.pull_requests.length} PRs · ${code.files.length} indexed files`}
              />
            </div>
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Available tools
            </h3>
            <ul className="mt-2 space-y-1 font-mono text-xs text-sky-300">
              {envelope.availableTools.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
        </div>
      </Section>

      <Section
        title="Tool calls & retrievals"
        subtitle="Step-by-step simulated tools and corpora slices fed to the generator."
      >
        <div className="space-y-8">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Tool calls (step-by-step)
            </h3>
            {visibleTrajectory.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">
                Run the task above to execute the deterministic tool chain.
              </p>
            ) : (
              <ol className="mt-3 space-y-3">
                {visibleTrajectory.map((step, idx) => (
                  <li
                    key={`${step.tool}-${idx}`}
                    className="rounded-lg border border-slate-800 bg-slate-900/50 p-3"
                  >
                    <span className="font-mono text-xs text-emerald-400">
                      {idx + 1}. {step.tool}
                      <span className="text-slate-500">(</span>
                      <span className="text-slate-300">
                        {Object.entries(step.args)
                          .map(([k, v]) => `${k}=${JSON.stringify(v)}`)
                          .join(", ")}
                      </span>
                      <span className="text-slate-500">)</span>
                    </span>
                    <div className="mt-2">
                      <JsonBlock data={step.result} />
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Retrieved documents (fed to generator)
            </h3>
            {visibleRetrieved.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">No retrievals yet.</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {visibleRetrieved.map((doc, idx) => (
                  <li key={idx}>
                    <JsonBlock data={doc} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </Section>

      <Section
        title="MODEL OUTPUTS"
        subtitle="Candidate responses after the tool run completes."
      >
        {runPhase !== "ready" ? (
          <p className="text-sm text-slate-500">Responses appear after the full tool run completes.</p>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:items-stretch">
            <article className="flex min-h-[160px] flex-col rounded-lg border border-slate-800 bg-slate-900/40 p-4 md:max-h-[min(70vh,36rem)] md:overflow-hidden">
              <h4 className="shrink-0 text-xs font-bold uppercase tracking-wide text-amber-300">
                Response A
              </h4>
              <p className="mt-3 min-h-0 flex-1 overflow-y-auto whitespace-pre-wrap text-sm leading-relaxed text-slate-200 scrollbar-thin">
                {envelope.modelOutputs.A}
              </p>
            </article>
            <article className="flex min-h-[160px] flex-col rounded-lg border border-slate-800 bg-slate-900/40 p-4 md:max-h-[min(70vh,36rem)] md:overflow-hidden">
              <h4 className="shrink-0 text-xs font-bold uppercase tracking-wide text-sky-300">
                Response B
              </h4>
              <p className="mt-3 min-h-0 flex-1 overflow-y-auto whitespace-pre-wrap text-sm leading-relaxed text-slate-200 scrollbar-thin">
                {envelope.modelOutputs.B}
              </p>
            </article>
          </div>
        )}

        <div className="mt-6 rounded-lg border border-dashed border-slate-700 bg-slate-900/30 p-3">
          <button
            type="button"
            onClick={toggleOracle}
            className="text-xs font-semibold text-slate-400 underline-offset-2 hover:text-slate-200 hover:underline"
          >
            {showOracle ? "Hide ideal answer (oracle)" : "Show ideal answer (oracle)"}
          </button>
          {showOracle ? (
            <div className="mt-3 space-y-2 text-sm">
              <p className="font-semibold text-emerald-400">Oracle — final answer</p>
              <p className="leading-relaxed text-slate-200">{envelope.oracleSolution.finalAnswer}</p>
              <p className="font-semibold text-emerald-400">Expected tool trajectory</p>
              <ol className="list-decimal space-y-1 pl-5 font-mono text-xs text-slate-300">
                {envelope.oracleSolution.expectedToolTrajectory.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ol>
              <p className="text-xs text-slate-500">{envelope.oracleSolution.rationale}</p>
            </div>
          ) : null}
        </div>
      </Section>

      {disabled ? (
        <div className="border-b border-amber-900/40 bg-amber-950/20 px-4 py-3 sm:px-6">
          <p className="text-xs text-amber-200">
            Run the task to load model outputs, then complete the rubric and evaluation blocks below.
          </p>
        </div>
      ) : null}

      <Section title="RESPONSE A — RUBRIC (1–5)" subtitle="Dimensional scores for candidate A.">
        <RubricBlock scores={scoresA} onChange={(key, v) => setScore("A", key, v)} />
      </Section>

      <Section title="RESPONSE B — RUBRIC (1–5)" subtitle="Dimensional scores for candidate B.">
        <RubricBlock scores={scoresB} onChange={(key, v) => setScore("B", key, v)} />
      </Section>

      <Section
        title="Your ideal response"
        subtitle="Write the answer you consider ideal given the task and evidence (saved with export)."
      >
        <textarea
          value={idealResponse}
          onChange={(e) => setIdealResponse(e.target.value)}
          disabled={disabled}
          rows={14}
          className={`${inputBase} min-h-[280px] resize-y font-sans`}
          placeholder="Draft your gold-standard response here…"
        />
      </Section>

      <Section title="WRITING RUBRICS" subtitle="Checklist + required notes for prose quality.">
        <div className="rounded-lg border border-violet-900/50 bg-violet-950/25 p-4">
          <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-slate-300">
            <li>Structure: logical flow; headings or bullets when they aid scanning</li>
            <li>Clarity: precise wording; minimal vague hedging where evidence allows</li>
            <li>Tone: fits the scenario (e.g. incident vs. legal vs. PR review)</li>
            <li>Mechanics: grammar, spelling, and formatting do not distract from the answer</li>
          </ul>
          <label className="mt-4 block text-xs font-semibold uppercase tracking-wide text-violet-200/90">
            Writing rubric notes{" "}
            <span className="font-normal normal-case tracking-normal text-violet-400/80">
              (required for submit)
            </span>
          </label>
          <textarea
            value={writingRubrics}
            onChange={(e) => setWritingRubrics(e.target.value)}
            disabled={disabled}
            rows={5}
            className="mt-2 w-full resize-y rounded-md border border-violet-900/60 bg-slate-950/90 p-3 text-sm leading-relaxed text-slate-100 outline-none ring-violet-500/40 focus:ring-1 disabled:cursor-not-allowed disabled:opacity-40"
            placeholder="e.g., A is terse but disorganized; B uses bullets and matches legal tone…"
          />
        </div>
      </Section>

      <Section title="FINAL PREFERENCE" subtitle="Which candidate is better overall?">
        <div className="flex flex-wrap gap-2 sm:max-w-md">
          {["A", "B"].map((k) => (
            <button
              key={k}
              type="button"
              disabled={disabled}
              onClick={() => setPreferred(k)}
              className={`min-h-[44px] flex-1 rounded-md border px-4 py-2 text-sm font-semibold transition sm:flex-none sm:min-w-[140px] ${
                preferred === k
                  ? "border-accent bg-accent/20 text-white"
                  : "border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500"
              } disabled:cursor-not-allowed disabled:opacity-40`}
            >
              Prefer {k}
            </button>
          ))}
        </div>
      </Section>

      <Section title="ANNOTATOR COMMENT (OPTIONAL)" subtitle="Short free-form notes on the pair.">
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          disabled={disabled}
          rows={4}
          className={`${inputBase} resize-y`}
          placeholder="e.g., B cites email thread; A invents dates…"
        />
      </Section>

      <Section title="Submit &amp; export" subtitle="Download JSON and append to the local dataset.">
        {runError ? (
          <p className="mb-3 rounded-md border border-red-900/60 bg-red-950/40 p-2 text-xs text-red-200">
            {runError}
          </p>
        ) : null}
        <button
          type="button"
          disabled={disabled}
          onClick={submitEvaluation}
          className="w-full rounded-md bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
        >
          Submit evaluation &amp; append dataset
        </button>
        {lastExport ? (
          <p className="mt-3 text-xs text-slate-500">
            Last export: <span className="font-mono text-slate-300">{lastExport.taskId}</span> at{" "}
            {lastExport.exportedAt}. Merged into{" "}
            <code className="text-sky-300">localStorage.rlhf_local_dataset</code>.
          </p>
        ) : null}
        {envelope?.humanPreferenceRanking ? (
          <p className="mt-2 text-[11px] text-slate-500">
            Preference locked:{" "}
            <span className="font-semibold text-slate-300">
              {envelope.humanPreferenceRanking.preferred}
            </span>
            . Switch tasks or re-run to annotate again.
          </p>
        ) : null}
      </Section>
    </div>
  );
}
