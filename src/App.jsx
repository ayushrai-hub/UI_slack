import { AnnotationWorkspace } from "./components/AnnotationWorkspace.jsx";
import { useTaskStore } from "./store/taskStore.js";

export default function App() {
  const taskIndex = useTaskStore((s) => s.taskIndex);
  const currentTaskId = useTaskStore((s) => s.currentTaskId);
  const selectTask = useTaskStore((s) => s.selectTask);

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-slate-950 text-slate-100">
      <header className="shrink-0 border-b border-panel-border bg-slate-950 px-4 py-4 sm:px-6">
        <div className="mx-auto max-w-3xl">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">
            Local-first RLHF lab
          </p>
          <h1 className="text-xl font-semibold text-white">Enterprise two-response annotator</h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-400">
            Single scroll column: task &amp; tools → trajectory → model outputs → rubrics → ideal
            draft → preference → export.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Task
            </label>
            <select
              value={currentTaskId ?? ""}
              onChange={(e) => selectTask(e.target.value)}
              className="min-w-[240px] rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 outline-none ring-accent focus:ring-1"
            >
              {taskIndex.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.id.replace("task-", "").replace(/-/g, " ")}
                </option>
              ))}
            </select>
            <span className="text-xs text-slate-500">No network · static mock corpora</span>
          </div>
        </div>
      </header>

      <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto max-w-3xl">
          <AnnotationWorkspace />
        </div>
      </main>
    </div>
  );
}
