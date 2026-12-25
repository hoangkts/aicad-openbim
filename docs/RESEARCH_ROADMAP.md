# AiCAD — Research Roadmap & Repo Integration Strategy

> Ngày cập nhật: 2026-05-21.
> Tài liệu này tổng hợp kết quả phân tích 19 repos và đưa ra chiến lược tích hợp chi tiết.

---

## 1. Triết lý tích hợp

> **AiCAD = Tổng hợp repos tốt nhất + Viết mới khi cần thiết**

| Nguyên tắc | Mô tả |
|-----------|-------|
| **Reuse > Rebuild** | Dùng thư viện có sẵn làm gốc, không tự viết lại engine |
| **UI từ repos** | Giao diện lấy từ ThatOpen Components, tuỳ biến thêm |
| **Backend tổng hợp** | IfcOpenShell ecosystem (parse/validate/patch/bcf/ai-tools) |
| **Viết mới** | Chỉ viết: API layer, business logic, state management, custom UI panels |
| **Study patterns** | Học kiến trúc từ xeokit, BIMserver, FreeCAD — không copy code |

---

## 2. Ma trận phân loại Repos

### 🔴 CORE DEPENDENCIES — Dùng trực tiếp làm gốc

| Repo | License | Module AiCAD | Vai trò cụ thể |
|------|---------|-------------|----------------|
| **ThatOpen Components** | MIT ✅ | `packages/bim-viewer/` | Viewer engine, UI components, IFC loading, measurements, clipping, BCF, IDS |
| **web-ifc** | MPL-2.0 ⚠️ | (qua Fragments) | WASM IFC parser — nền tảng cho Fragments |
| **Fragments** | MIT ✅ | `packages/bim-viewer/` | High-perf BIM format, IFC→Fragments converter |
| **IfcOpenShell** | LGPL ⚠️ | `apps/worker-ifc/` | IFC parse, property extraction, validation |
| **ifctester** | LGPL ⚠️ | `apps/worker-ifc/` | IDS-based BIM Doctor rule validation |
| **ifcpatch** | LGPL ⚠️ | `apps/worker-ifc/` | 38 pre-built IFC manipulation recipes |
| **bcf** (IfcOpenShell) | LGPL ⚠️ | `packages/bcf-client/` | BCF XML import/export |
| **ifcmcp** (IfcOpenShell) | LGPL ⚠️ | `apps/worker-ai/` | AI tool schemas + dispatcher cho LLM |
| **Maker.js** | Apache-2.0 ✅ | `packages/cad-canvas/` | 2D CAD drawing, SVG/DXF export |

### 🟡 SERVICE / FUTURE DEPENDENCIES — Dùng sau MVP

| Repo | License | Module AiCAD | Vai trò cụ thể |
|------|---------|-------------|----------------|
| **OpenJSCAD** | MIT ✅ | `packages/cad-canvas/` | Parametric 3D geometry (Phase 7) |
| **Replicad** | MIT ✅ | Module 7 Authoring | B-Rep CAD kernel + OpenCascade WASM (Phase 7) |

### 🔵 REFERENCE — Học cấu trúc & patterns

| Repo | License | Học gì | Áp dụng vào |
|------|---------|--------|------------|
| **IDS spec** | CC ✅ | XML schema cho BIM rules | BIM Doctor rule format |
| **BCF-API spec** | bSI ✅ | REST API design cho issues | Issue management API |
| **ifc-bonsai-mcp** | MIT ✅ | 42 tool schemas cho AI-BIM | `worker-ai/tools/` function signatures |
| **Text2BIM** | MIT ✅ | Multi-agent workflow + prompts | AIArch Option Explorer pipeline |
| **Speckle Server** | Apache ✅ | Viewer extension pattern, server module arch | Viewer wrapper, API module org |

### ⚪ STUDY ONLY — Học patterns, KHÔNG dùng code

| Repo | License | Patterns cần học |
|------|---------|-----------------|
| **xeokit SDK** | AGPL ❌ | Plugin architecture, FastNav degradation, BCF viewpoint, DTX memory, canvas scaling |
| **BIMserver** | AGPL ❌ | Version=immutable revision, Change=Command pattern, Transaction, Check-in/out, Branching |
| **BIMsurfer** | MIT ✅ | Vertex quantization, geometry streaming, SVG overlay |
| **XbimEssentials** | CDDL ✅ | IFC property extraction patterns, transaction wrapping |
| **XbimWebUI** | CDDL ✅ | Plugin lifecycle hooks, section box, data visualization |
| **FreeCAD** | LGPL ✅ | Workbench architecture, NativeIFC integration, BIM tool patterns, shape modes |
| **LibreCAD** | GPL ❌ | Snap system (9 modes), entity types, action state machine, preview pattern |

---

## 3. Kiến trúc tổng hợp — Repo → AiCAD Module Mapping

```mermaid
graph TB
    subgraph "Frontend Layer (Next.js)"
        UI["Custom React UI<br/>(viết mới)"]
        BV["packages/bim-viewer/<br/>(ThatOpen Components wrapper)"]
        CC["packages/cad-canvas/<br/>(Maker.js wrapper)"]
    end

    subgraph "Backend Layer (FastAPI)"
        API["apps/api/<br/>(viết mới)"]
        WIFC["apps/worker-ifc/<br/>(IfcOpenShell + ifctester + ifcpatch)"]
        WAI["apps/worker-ai/<br/>(ifcmcp patterns + LLM)"]
    end

    subgraph "Core Dependencies (npm)"
        TC["@thatopen/components"]
        TCF["@thatopen/components-front"]
        TF["@thatopen/fragments"]
        WI["web-ifc"]
        MJ["makerjs"]
    end

    subgraph "Core Dependencies (pip)"
        IOS["ifcopenshell"]
        IFT["ifctester"]
        IFP["ifcpatch"]
        BCF["bcf-client"]
    end

    subgraph "Reference (read-only)"
        IDS["IDS XML Schema"]
        BCFA["BCF-API JSON Schemas"]
        BMCP["ifc-bonsai-mcp tool schemas"]
        T2B["Text2BIM prompts/workflow"]
    end

    UI --> BV
    UI --> CC
    UI --> API
    BV --> TC & TCF & TF
    TF --> WI
    CC --> MJ
    API --> WIFC & WAI
    WIFC --> IOS & IFT & IFP & BCF
    WAI -.->|"học patterns"| BMCP & T2B
    WIFC -.->|"rule format"| IDS
    API -.->|"API design"| BCFA
```

---

## 4. Chi tiết từng module — Cái gì dùng, cái gì viết mới

### 4.1 `packages/bim-viewer/` — BIM Viewer Engine

| Thành phần | Nguồn | Cách tích hợp |
|-----------|-------|---------------|
| 3D Viewer core | `@thatopen/components` → `Worlds`, `SimpleScene`, `SimpleCamera`, `SimpleRenderer` | npm install, khởi tạo trong React component |
| IFC Loading | `@thatopen/components` → `IfcLoader` + `@thatopen/fragments` → `FragmentsManager` | Gọi API, load Fragments từ MinIO |
| Model Tree | `@thatopen/components` → `Classifier` (classify by storey/type) | Wrap thành React TreeView component |
| Select/Highlight | `@thatopen/components-front` → `Highlighter`, `Hoverer` | Event listeners → sync với Inspector |
| Hide/Isolate/Ghost | `@thatopen/components` → `Hider` | Toggle visibility per element |
| Section Planes | `@thatopen/components` → `Clipper` | Expose UI controls |
| Measurements | `@thatopen/components-front` → `LengthMeasurement`, `AreaMeasurement`, `AngleMeasurement`, `VolumeMeasurement` | Toggle measurement tools |
| BCF Viewpoints | `@thatopen/components` → `Viewpoints` + `BCFTopics` | Save/restore camera + visibility state |
| IDS Validation | `@thatopen/components` → `IDSSpecifications` | Client-side IDS check |
| Postprocessing | `@thatopen/components-front` → `PostproductionRenderer` | Ambient occlusion, outlines |
| Annotations | `@thatopen/components-front` → `Marker` | 3D labels cho issues |
| **React wrapper** | **Viết mới** | Custom hooks: `useViewer()`, `useSelection()`, `useClipping()` |
| **Performance tricks** | **Học từ xeokit** | FastNav degradation: scale canvas 0.5x during camera move |
| **Plugin system** | **Học từ xeokit + Speckle** | Extension base class cho custom viewer plugins |

**Kế hoạch thực hiện:**
1. Tạo `packages/bim-viewer/src/ViewerEngine.ts` — khởi tạo ThatOpen Components
2. Tạo React hooks: `useViewer`, `useSelection`, `useModelTree`, `useClipping`, `useMeasurement`
3. Implement FastNav degradation (học từ xeokit `FastNavPlugin`)
4. Wrap `BCFTopics` + `Viewpoints` cho BCF export/import

---

### 4.2 `packages/cad-canvas/` — 2D CAD Overlay

| Thành phần | Nguồn | Cách tích hợp |
|-----------|-------|---------------|
| 2D Geometry | `makerjs` | npm install, sử dụng `IModel`, `IPath`, `IPoint` |
| SVG Rendering | `makerjs` → `exporter.toSVG()` | Render SVG overlay trên viewer |
| DXF Export | `makerjs` → `exporter.toDXF()` | Export button |
| Boolean Operations | `makerjs` → `model.combine()` | Union/subtract cho floor plans |
| Built-in Shapes | `makerjs` → `models.Rectangle`, `models.Polygon`, etc. | Room/space primitives |
| **Snap System** | **Viết mới** (học từ LibreCAD) | 6 snap modes: endpoint, intersection, grid, center, midpoint, onEntity |
| **Drawing Tools** | **Viết mới** (học từ LibreCAD) | Action state machine: click → preview → commit |
| **Grid System** | **Viết mới** (học từ LibreCAD) | Ortho/Iso grid with configurable spacing |

**Kế hoạch thực hiện:**
1. `npm install makerjs` → wrap trong `CadCanvas` class
2. Implement snap system (6 modes) dựa trên patterns LibreCAD `RS_Snapper`
3. Implement drawing tools dạng state machine (LibreCAD `RS_ActionInterface`)
4. Grid overlay với snap-to-grid

---

### 4.3 `apps/worker-ifc/` — IFC Processing Worker

| Thành phần | Nguồn | Cách tích hợp |
|-----------|-------|---------------|
| IFC Parsing | `ifcopenshell` → `ifcopenshell.open()` | pip install, Celery task |
| Property Extraction | `ifcopenshell.util.element` (73KB!) + `ifcopenshell.util.pset` | Extract GlobalId, IfcType, Name, Storey, Psets, Quantities |
| Element Selector | `ifcopenshell.util.selector` (51KB) | Query language: `IfcWall[Name="Wall-001"]` |
| IDS Validation | `ifctester` → `ids.py`, `facet.py` | Parse IDS XML → validate IFC → generate issues |
| IFC Patching | `ifcpatch` → 38 recipes | ConvertLengthUnit, Migrate, Optimise, SplitByStorey, etc. |
| IFC→Fragments | `@thatopen/fragments` → `IfcImporter` (Node.js worker) | Convert uploaded IFC to Fragments for viewer |
| BCF Export | `bcf` → `bcfxml.py` | Export issues as BCF XML |
| Shape Building | `ifcopenshell.util.shape_builder` (95KB) | Tạo geometry cho BIM authoring |
| Clash Detection | `ifcclash` | Tìm va chạm giữa elements |
| **BIM Doctor Rules** | **Viết mới** (format từ IDS spec) | YAML/JSON rules → convert sang IDS → validate qua ifctester |
| **Rule Engine Wrapper** | **Viết mới** | Orchestrate: load rules → run ifctester → create issues → BCF export |
| **Version Management** | **Viết mới** (patterns từ BIMserver) | Immutable versions, Change=Command, audit trail |

**Kế hoạch thực hiện:**
1. `pip install ifcopenshell ifctester ifcpatch bcf-client`
2. Tạo Celery tasks: `process_ifc`, `extract_elements`, `run_bim_doctor`, `export_bcf`
3. Implement BIM Doctor rules engine: YAML → IDS → ifctester
4. Implement version management dựa trên BIMserver patterns

---

### 4.4 `apps/worker-ai/` — AI Orchestrator

| Thành phần | Nguồn | Cách tích hợp |
|-----------|-------|---------------|
| Tool Schemas | **Học từ `ifcmcp`** → `IfcSession` class (20+ tools) + `openai_tools()` | Adapt tool signatures cho web context |
| Tool Dispatcher | **Học từ `ifcmcp`** → `dispatch(name, args)` | Generic dispatcher cho LLM tool calling |
| AI Tool Functions | **Học từ `ifc-bonsai-mcp`** → 42 `@mcp.tool()` functions | Adapt tool parameters (wall coords, slab outlines, etc.) |
| Multi-Agent Workflow | **Học từ `Text2BIM`** → PO→Architect→Coder→Reviewer pipeline | Adapt cho AIArch Option Explorer |
| Prompt Templates | **Học từ `Text2BIM`** → `muti_agent_prompt/` | Vietnamese prompts cho AI BIM Assistant |
| Multi-LLM Adapter | **Học từ `Text2BIM`** → `Agent` base class + Claude/OpenAI/Gemini | Unified LLM interface |
| RAG Pipeline | **Học từ `ifc-bonsai-mcp`** → ChromaDB + sentence-transformers | pgvector/Qdrant cho BIM docs |
| **Tool Implementations** | **Viết mới** | `query_elements`, `get_properties`, `list_issues`, `create_report` |
| **AI Safety Layer** | **Viết mới** | Preview → approval → audit → rollback |
| **Option Explorer** | **Viết mới** | Brief → options → score → preview → approve |

**Tool schemas cần implement (tham khảo ifcmcp + bonsai-mcp):**

```python
# Từ ifcmcp (IfcOpenShell) — đọc/query tools
ifc_summary()           # Tóm tắt model
ifc_tree()              # Spatial tree
ifc_info(global_id)     # Element details
ifc_select(query)       # Query elements
ifc_relations(global_id) # Element relationships
ifc_materials()         # Material list
ifc_validate()          # IDS validation
ifc_quantify()          # Quantity take-off

# Từ bonsai-mcp — authoring tools (phase sau)
create_wall(start, end, height, thickness)
create_slab(outline_points, thickness)
create_door(wall_id, position, width, height)
create_window(wall_id, position, width, height)
```

---

### 4.5 `apps/web/` — Frontend (Next.js)

| Thành phần | Nguồn | Cách tích hợp |
|-----------|-------|---------------|
| **Layout** | **Viết mới** (học từ FreeCAD workbench) | Model tree trái, viewer giữa, inspector phải, status bar dưới |
| **Toolbar** | **Viết mới** (học từ FreeCAD tool categorization) | Nhóm: Select, View, Measure, Section, Check, AI |
| **Model Tree** | ThatOpen `Classifier` → **wrap React** | TreeView component với classify by IfcType/Storey |
| **Inspector Panel** | **Viết mới** | Tabs: General, Geometry, BIM, Quality, AI |
| **BIM Doctor Panel** | **Viết mới** | Rule list, issue table, severity badges, focus button |
| **AI Chat Panel** | **Viết mới** | Chat UI, tool call results, GlobalId references |
| **Publish Panel** | **Viết mới** | Package builder, manifest viewer, publish gate |
| **Project Hub** | **Viết mới** | Recent projects, upload, templates |
| **State Management** | **Viết mới** | Zustand stores: viewer, selection, issues, ai |
| **API Client** | **Viết mới** | Single point of contact with backend |

**Kế hoạch thực hiện:**
1. Tạo layout CAD/BIM workspace (3-panel: tree + viewer + inspector)
2. Wrap ThatOpen Components trong React hooks
3. Build Inspector panel với 5 tabs
4. Build BIM Doctor panel với issue table
5. Build AI Chat panel

---

### 4.6 `apps/api/` — Backend API (FastAPI)

| Thành phần | Nguồn | Cách tích hợp |
|-----------|-------|---------------|
| **API Design** | **Học từ BCF-API spec** | REST endpoints cho projects, models, elements, issues |
| **Response Format** | **Viết mới** | `{ ok, data, meta, warnings, traceId }` |
| **Auth/RBAC** | **Viết mới** | JWT + 5 roles |
| **Issue Management** | **Học từ BCF-API** | Topic/Comment/Viewpoint endpoints |
| **Model Versioning** | **Học từ BIMserver** | Immutable versions, Change as Command |
| **Audit Trail** | **Viết mới** (patterns từ BIMserver) | AuditLog cho mọi thao tác |

---

## 5. Top 15 Patterns từ Research — Phải áp dụng

| # | Pattern | Nguồn | Áp dụng vào | Độ ưu tiên |
|---|---------|-------|------------|-----------|
| 1 | **Plugin architecture** | xeokit | `packages/bim-viewer/` Extension system | 🔴 HIGH |
| 2 | **FastNav degradation** | xeokit | Viewer — scale canvas 0.5x khi camera di chuyển | 🔴 HIGH |
| 3 | **Component.get() singleton** | ThatOpen | Viewer — lazy init components | 🔴 HIGH |
| 4 | **Version = immutable revision** | BIMserver | Backend — model_version states | 🔴 HIGH |
| 5 | **Change = Command pattern** | BIMserver | Backend — audit log + rollback | 🔴 HIGH |
| 6 | **IDS-based rule validation** | IDS + ifctester | BIM Doctor — rule engine | 🔴 HIGH |
| 7 | **BCF API design** | BCF-API spec | Issue management endpoints | 🔴 HIGH |
| 8 | **Tool calling + dispatcher** | ifcmcp | AI assistant — LLM tool calling | 🔴 HIGH |
| 9 | **42 tool schemas** | bonsai-mcp | AI tool function signatures | 🟡 MEDIUM |
| 10 | **Multi-agent pipeline** | Text2BIM | Option Explorer — PO→Architect→Coder→Reviewer | 🟡 MEDIUM |
| 11 | **Snap system (9 modes)** | LibreCAD | CAD overlay — snap-to-endpoint/grid/center | 🟡 MEDIUM |
| 12 | **Action state machine** | LibreCAD | Drawing tools — click→preview→commit | 🟡 MEDIUM |
| 13 | **Workbench tool grouping** | FreeCAD | Toolbar organization by purpose | 🟡 MEDIUM |
| 14 | **NativeIFC api_run() wrapper** | FreeCAD | worker-ifc — auto-flag modifications | 🟡 MEDIUM |
| 15 | **Shape modes (Full/Coin/None)** | FreeCAD | Viewer LOD — full geo / lightweight / data only | 🔵 LOW |

---

## 6. Roadmap triển khai chi tiết — 8 Phases

### Phase 0 — Foundation (2 tuần)

> **Mục tiêu**: Monorepo sẵn sàng, dependencies cài đặt, viewer chạy được

| Tuần | Task | Repos sử dụng | Output |
|------|------|---------------|--------|
| 0.1 | Setup monorepo (apps/ + packages/) | — | `package.json`, `tsconfig.json`, workspace config |
| 0.1 | Setup Docker (PostgreSQL, Redis, MinIO, Nginx) | — | `docker-compose.yml` chạy được |
| 0.1 | `npm install @thatopen/components @thatopen/components-front @thatopen/fragments web-ifc` | ThatOpen + web-ifc | Dependencies installed |
| 0.1 | `pip install ifcopenshell ifctester ifcpatch bcf-client` | IfcOpenShell | Python deps installed |
| 0.1 | `npm install makerjs` | Maker.js | CAD dep installed |
| 0.2 | Tạo `packages/bim-viewer/` — wrap ThatOpen Components | ThatOpen | `ViewerEngine.ts` chạy được |
| 0.2 | Tạo sample IFC files trong `samples/ifc/` | IDS examples | 3-5 sample IFC files |
| 0.2 | Tạo `apps/api/` skeleton FastAPI | BCF-API | Health endpoint + CORS |
| 0.2 | Tạo `apps/web/` skeleton Next.js | — | Dev server chạy được |
| 0.2 | IFC load test: upload → IfcOpenShell parse → Fragments convert → viewer display | ThatOpen + IfcOpenShell + Fragments | End-to-end proof of concept |

**Acceptance criteria**: Upload IFC file → hiển thị 3D model trong browser.

---

### Phase 1 — Web BIM Viewer + Inspector (Tháng 1-2)

> **Mục tiêu**: Viewer đầy đủ tính năng, Inspector panel hoạt động

| Task | Repos sử dụng | Chi tiết |
|------|---------------|----------|
| Viewer React wrapper | ThatOpen Components | `useViewer()`, `useSelection()` hooks |
| Model Tree component | ThatOpen `Classifier` | Classify by IfcType, Storey; TreeView React |
| Select/Highlight | ThatOpen `Highlighter` + `Hoverer` | Click → highlight → sync inspector |
| Hide/Isolate/Ghost | ThatOpen `Hider` | Context menu: Show All, Hide Selected, Isolate |
| Section Planes | ThatOpen `Clipper` | 1-6 clipping planes, interactive |
| Measurements | ThatOpen `LengthMeasurement`, `AreaMeasurement`, `AngleMeasurement` | Toggle measurement tools |
| Postprocessing | ThatOpen `PostproductionRenderer` | Ambient occlusion, outlines |
| FastNav performance | **Học từ xeokit** | Canvas resolution scaling during camera interaction |
| Inspector - General tab | **Viết mới** | GlobalId, Name, IfcType, Storey |
| Inspector - Geometry tab | **Viết mới** + IfcOpenShell | Bounding box, volume, area, coordinates |
| Inspector - BIM tab | **Viết mới** + IfcOpenShell | PropertySets, Quantities, Materials |
| Backend - Element API | IfcOpenShell + FastAPI | `GET /api/v1/elements/{global_id}`, properties, quantities |
| Backend - Upload API | IfcOpenShell + Fragments | `POST /api/v1/models/upload` → parse → convert → store |
| CAD workspace layout | **Viết mới** (học FreeCAD) | 3-panel: Model Tree | Viewer | Inspector |

**Acceptance criteria**: Upload IFC → navigate model tree → select element → xem properties trong inspector → đo kích thước → section plane.

---

### Phase 2 — BIM Doctor MVP (Tháng 3)

> **Mục tiêu**: Rule engine chạy 10-30 rules, issue panel hoạt động

| Task | Repos sử dụng | Chi tiết |
|------|---------------|----------|
| Rule engine core | ifctester + IDS spec | Parse IDS XML → validate IFC → generate results |
| 10 built-in rules (YAML) | IDS examples | Property existence, naming, type checks |
| BIM Doctor panel | **Viết mới** | Summary (pass/fail/warning), rule list, issue table |
| Issue creation | ifctester → API | Auto-create issues from validation results |
| Issue focus | ThatOpen `Highlighter` | Click issue → camera flies to element → highlight |
| Issue detail panel | **Viết mới** | Severity badge, rule reference, element link, fix suggestion |
| Quality tab (Inspector) | **Viết mới** | Issues cho element đang chọn |
| Custom rule authoring | IDS spec + **Viết mới** | Rule editor: YAML → IDS XML conversion |
| Backend - Rules API | FastAPI | CRUD rules, run validation, get results |
| Backend - Issues API | BCF-API spec + FastAPI | CRUD issues, status transitions, viewpoints |
| BCF Export | IfcOpenShell `bcf` | Export issues as BCF XML file |

**Acceptance criteria**: Upload IFC → chạy BIM Doctor → xem 10+ issues → click issue → focus element → xem chi tiết → export BCF.

---

### Phase 3 — BCF/IDS Advanced (Tháng 4)

> **Mục tiêu**: BCF import/export hoàn chỉnh, IDS import, issue workflow

| Task | Repos sử dụng | Chi tiết |
|------|---------------|----------|
| BCF Import | IfcOpenShell `bcf` + BCF-API | Import BCF XML → create issues + viewpoints |
| BCF Viewpoint save/load | ThatOpen `BCFTopics` + `Viewpoints` | Save camera + visibility → BCF viewpoint JSON |
| IDS Import | ThatOpen `IDSSpecifications` + ifctester | Upload IDS file → parse → add rules |
| Issue status workflow | **Viết mới** | OPEN → ASSIGNED → IN_PROGRESS → RESOLVED → VERIFIED → CLOSED |
| Issue comments | BCF-API spec | Add/edit comments on issues |
| Issue assignment | **Viết mới** | Assign to team member |
| Batch operations | **Viết mới** | Bulk resolve/close/assign issues |
| 20 thêm rules | IDS spec | Total 30 rules for BIM Doctor |

**Acceptance criteria**: Import BCF từ Revit/Navisworks → xem issues → resolve → export BCF lại.

---

### Phase 4 — AI BIM Assistant (Tháng 5)

> **Mục tiêu**: AI trả lời câu hỏi về model, có reference

| Task | Repos sử dụng | Chi tiết |
|------|---------------|----------|
| Tool schemas design | **Học từ ifcmcp** + **bonsai-mcp** | 8 read-only tools: summary, tree, info, select, relations, materials, validate, quantify |
| Tool implementations | IfcOpenShell + FastAPI | Python functions truy vấn DB/IFC |
| LLM integration | **Viết mới** | LLM API + tool calling (OpenAI/Gemini/Claude) |
| Chat UI | **Viết mới** | Chat panel, tool call results, GlobalId links |
| AI tab (Inspector) | **Viết mới** | AI notes cho element đang chọn |
| Reference system | **Viết mới** | Mọi AI response có GlobalId/IssueId reference |
| RAG pipeline | **Học từ bonsai-mcp** + pgvector | Embed BIM docs → vector search → context injection |
| AI safety layer | **Viết mới** | Read-only default, audit all queries |
| Vietnamese prompts | **Học từ Text2BIM** | System prompts tiếng Việt cho BIM context |

**Acceptance criteria**: Hỏi "có bao nhiêu cửa?" → AI trả lời "32 IfcDoor" với danh sách GlobalId → click → focus element.

---

### Phase 5 — Publish Package (Tháng 6)

> **Mục tiêu**: Publish gate, manifest, package ZIP, audit log

| Task | Repos sử dụng | Chi tiết |
|------|---------------|----------|
| Publish gate | **Viết mới** | Block publish nếu còn critical issue |
| Manifest generator | **Viết mới** | Model info, rules run, issues summary, sign-off |
| Package builder | **Viết mới** | ZIP: IFC + Fragments + BCF + manifest + screenshots |
| Share link | **Viết mới** | Public viewer cho package |
| Audit log | **Viết mới** (patterns BIMserver) | Upload, check, AI, publish, approve events |
| Export options | IfcOpenShell | IFC, BCF, CSV, PDF report |

**Acceptance criteria**: Upload → Check → Fix → Publish → Share link → Viewer public.

---

### Phase 6 — AI Option Explorer (Tháng 7-8)

> **Mục tiêu**: AI tạo 3-5 phương án thiết kế

| Task | Repos sử dụng | Chi tiết |
|------|---------------|----------|
| Brief input UI | **Viết mới** | Form: program, constraints, site |
| Multi-agent pipeline | **Học từ Text2BIM** | Brief → PO → Layout Generator → Scorer → Reviewer |
| Option generation | LLM + Maker.js | Tạo floor plan variants |
| Score comparison | **Viết mới** | Radar chart, metric table |
| Preview overlay | Maker.js + Viewer | 2D plans overlaid trên site |
| Approval workflow | **Viết mới** | Preview → approve → create draft version |

---

### Phase 7 — CAD/BIM Authoring MVP (Tháng 9-11)

> **Mục tiêu**: Tạo wall/space/slab/door/window, export IFC

| Task | Repos sử dụng | Chi tiết |
|------|---------------|----------|
| 2D sketcher | Maker.js + **snap system** (LibreCAD patterns) | Draw walls, spaces on plan |
| 3D preview | Replicad hoặc OpenJSCAD | Extrude 2D → 3D preview |
| BIM element creation | IfcOpenShell API + **bonsai-mcp** tool params | create_wall, create_slab, create_door, create_window |
| Commit version | **Viết mới** (BIMserver patterns) | Preview → commit → new model_version |
| IFC Export | IfcOpenShell | Export authored elements as IFC |
| Parametric editing | **Học từ FreeCAD** | Edit wall thickness, door size, etc. |

---

### Phase 8 — Collaboration & Connectors (Tháng 12)

> **Mục tiêu**: Multi-user, RVT adapter, API integrations

| Task | Repos sử dụng | Chi tiết |
|------|---------------|----------|
| Multi-user | **Viết mới** | Real-time sync, presence indicators |
| RVT/DWG adapter | IfcOpenShell + ifcpatch | Convert RVT→IFC (via adapter) |
| Webhook API | **Học từ Speckle** | Event notifications |
| Mobile responsive | **Viết mới** | Viewer responsive cho tablet |

---

## 7. Ước lượng effort — Viết mới vs Tái sử dụng

```mermaid
pie showData
  title Code Origin Distribution
  "ThatOpen Components (reuse)" : 25
  "IfcOpenShell ecosystem (reuse)" : 20
  "Maker.js/JSCAD/Replicad (reuse)" : 5
  "Patterns from study repos (adapt)" : 15
  "Custom code (write new)" : 35
```

| Nguồn | Estimated % | Ghi chú |
|-------|------------|---------|
| **ThatOpen Components** | ~25% | Viewer, loaders, measurements, BCF, IDS |
| **IfcOpenShell ecosystem** | ~20% | Parse, validate, patch, BCF, AI tools |
| **Maker.js + CAD libs** | ~5% | 2D drawing, DXF export |
| **Adapted patterns** | ~15% | xeokit perf, BIMserver versioning, LibreCAD snap, FreeCAD workbench |
| **Custom new code** | ~35% | API layer, React UI, state management, business logic, AI safety |

---

## 8. Dependency Installation Checklist

### Frontend (npm)
```bash
# Core viewer
npm install @thatopen/components @thatopen/components-front @thatopen/fragments web-ifc three

# 2D CAD
npm install makerjs

# Post-MVP
npm install @jscad/modeling  # Phase 7
npm install replicad replicad-opencascadejs  # Phase 7
```

### Backend (pip)
```bash
# Core IFC processing
pip install ifcopenshell ifctester ifcpatch bcf-client

# API framework
pip install fastapi uvicorn python-multipart

# Database
pip install sqlalchemy asyncpg alembic

# AI
pip install openai anthropic google-generativeai pgvector

# Utils
pip install celery redis pydantic python-jose passlib
```

---

## 9. Rủi ro và biện pháp

| Rủi ro | Mức | Biện pháp |
|--------|-----|-----------|
| ThatOpen Components thiếu tính năng | Trung bình | Có xeokit patterns làm fallback study |
| IfcOpenShell LGPL concern | Thấp | Tách thành worker service, không static link |
| web-ifc WASM performance | Trung bình | Dùng Fragments format, server-side conversion |
| Model >100MB chậm | Cao | Fragments + lazy loading + FastNav degradation |
| AI hallucination | Cao | Tool-only (no free text), reference required, audit |
| Maker.js không đủ cho 3D | Thấp | JSCAD/Replicad cho Phase 7 |

---

## 10. Kết luận

AiCAD sẽ là **tổng hợp thông minh** của:
- 🏗️ **ThatOpen** (viewer + loaders + tools) — Giao diện BIM viewer
- 🔧 **IfcOpenShell** (parse + validate + patch + BCF + AI tools) — Backend IFC xử lý
- 📐 **Maker.js** (2D CAD) — CAD overlay
- 🧠 **ifcmcp + bonsai-mcp** (tool schemas) — AI tool calling patterns
- 📚 **xeokit + BIMserver + FreeCAD + LibreCAD** (architecture patterns) — Học và áp dụng

Chỉ **~35% code cần viết mới**: API layer, React UI panels, state management, business logic, và AI safety layer.
