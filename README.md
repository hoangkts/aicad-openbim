# AiCAD OpenBIM Studio — Browser 3D IFC Viewer, BIM Doctor & BCF Sync

[![Three.js](https://img.shields.io/badge/3D-Three.js-black?logo=three.js)](https://threejs.org/)
[![ThatOpen](https://img.shields.io/badge/OpenBIM-ThatOpen%20%2B%20web--ifc-blue)](https://thatopen.com/)
[![Next.js](https://img.shields.io/badge/Frontend-Next.js%20%2B%20TypeScript-black?logo=next.js)](https://nextjs.org/)
[![FastAPI](https://img.shields.io/badge/Backend-FastAPI%20%2B%20Python-009688?logo=fastapi)](https://fastapi.tiangolo.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

**AiCAD OpenBIM Studio** is a browser-based OpenBIM platform for viewing IFC models, running automated **YAML-driven quality checks (BIM Doctor)**, tracking issues, and syncing **BCF viewpoint cameras**—built with **`@thatopen/components`**, **`Three.js`**, **`web-ifc`**, **`Next.js`**, and **`FastAPI`**.

### Live Studio Demo — 3D IFC4 Viewer, BIM Doctor & BCF 3.0 Viewpoint Sync

![AiCAD OpenBIM Studio Demo](docs/media/aicad-demo.gif)

*15-second capture running Three.js + `web-ifc` in browser WebGL 2.0: 3D IFC4 orbit, `ModelTree` & `Inspector` property drill-down, automated 5-rule YAML **BIM Doctor** check, and **BCF 3.0 Viewpoint Camera Sync** (with X-Ray ghost mode highlighting MEP/structural clashes).*

![AiCAD OpenBIM Studio Overview](docs/media/aicad-overview.png)

---

## Architecture

```mermaid
flowchart LR
    User["Architect / BIM Coordinator"] --> Web["apps/web<br/>Next.js + Three.js + ThatOpen"]
    Web <--> Viewer["packages/bim-viewer<br/>(ViewerEngine.ts)"]
    Web <--> API["apps/api<br/>FastAPI (Models, Elements, Issues)"]
    API <--> Worker["apps/worker-ifc<br/>YAML Rule Checks"]
    Worker <--> Rules["packages/rule-engine<br/>(clash, duplicate, global_id, ifc_type, pset)"]
    API <--> BCF["packages/bcf-client<br/>(BCF Viewpoint Exporter)"]
```

## Implemented Modules (Phase 1–3)

| Path | Stack | What's Built |
| :--- | :--- | :--- |
| **`apps/web`** | Next.js, React, TypeScript, Tailwind CSS | `Viewer`, `ModelTree`, `Inspector`, `IssuesPanel`, and `RulesEditor` UI components with `useViewer` hook |
| **`packages/bim-viewer`** | `@thatopen/components`, `Three.js`, `web-ifc`, `makerjs` | Reusable `ViewerEngine.ts` with 3D model loading, selection, and **BCF viewpoint camera sync** |
| **`apps/api`** | Python, FastAPI, Pydantic | REST routes for `models`, `elements`, and `issues` plus domain processing layer and typed schemas |
| **`apps/worker-ifc`** | Python, YAML | 5 built-in BIM Doctor rule definitions: `clash.yaml`, `duplicate.yaml`, `global_id.yaml`, `ifc_type.yaml`, `pset.yaml` |
| **`packages/rule-engine`** | Python | YAML rule parser, core validation engine, and issue formatter |
| **`packages/bcf-client`** | Python | BCF viewpoint exporter linked to API issues |
| **`samples/ifc/`** | IFC | Included `sample.ifc` and `test_model.ifc` models for immediate testing |
| **`tests/`** | `pytest` + Playwright | Unit tests (`test_processing.py`, `test_issues.py`) and E2E tests (`upload.spec.ts`, `bim_doctor.spec.ts`) |

## Quickstart

### Option A: Docker Compose
```bash
docker compose -f infra/docker-compose.yml up --build
```

### Option B: Local Development
```bash
# Install workspace dependencies
npm install

# Run web frontend
npm run dev

# In a separate terminal: run FastAPI backend
cd apps/api
pip install -r requirements.txt
uvicorn main:app --reload
```

### Running Tests
```bash
# Python unit tests
pytest tests/unit

# Playwright E2E tests
npx playwright test tests/e2e
```

## Documentation

Canonical product, architecture, data model, and QA specs live in [`docs/`](docs/) (note: some deep internal design notes are written in Vietnamese).

## License

Released under the [MIT License](LICENSE).

---

### Need a Custom OpenBIM / IFC Viewer or AEC Web Tool?

I'm an **Architect & Full-Stack Engineer** building browser-based 3D BIM viewers, CAD/DXF automation, and rule-checking tools for architecture and construction teams.  
Available for fixed-price, milestone-based contracts via [GitHub (`@hoangkts`)](https://github.com/hoangkts).
