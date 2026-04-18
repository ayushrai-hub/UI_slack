# RLhf-two faced — OpenMemory guide

## Overview

Local-first **enterprise RLHF annotation** simulator: React (Vite) + Tailwind + Zustand. No backend, no real LLM/API calls. Each unit of work is a **Task Envelope** (scenario, mock corpora, query, tools, trajectory, retrievals, dual model outputs, human rubric + preference, oracle).

## Architecture

- **UI:** Single scroll column — task/tools → trajectory → model outputs → rubrics → export (`src/App.jsx`, `AnnotationWorkspace.jsx`).
- **State:** `src/store/taskStore.js` (Zustand) — selected task, envelope slice, run phase, rubric scores, export.
- **Data:** `src/data/mockEnterprise.json` (Slack, Gmail, Drive, code/PRs); `src/data/taskDefinitions.js` (three scripted tasks + planned tool steps + A/B text + oracle).
- **Simulation:** `src/simulation/engine.js` — deterministic JSON per tool call; `runTask` reveals steps with short delays.
- **Exports:** Downloaded JSON + append to `localStorage` key `rlhf_local_dataset` (summary envelope without full raw corpora blob).

## User defined namespaces

- (none — add if splitting memory domains)

## Components

| Area            | Location                         | Role                                      |
|-----------------|----------------------------------|-------------------------------------------|
| Task envelope   | `src/core/taskEnvelope.js`       | Rubric schema + metric metadata           |
| Tasks / scripts | `src/data/taskDefinitions.js`    | Scenarios, tool plans, A/B, oracle      |
| Tool sim        | `src/simulation/engine.js`       | `search_slack`, `open_email`, etc.        |
| Store           | `src/store/taskStore.js`         | Run pipeline, scoring, export             |

## Patterns

- **Hallucination metric:** `hallucinationResistance` — 5 = fewer / no hallucinations (reverse-scored framing in UI copy).
- **Oracle:** Toggle in center panel; does not mutate envelope until annotator runs task / submits preference.
