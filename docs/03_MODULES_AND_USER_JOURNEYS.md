# AiCAD Web OpenBIM Studio — Modules và User Journeys

Ngày cập nhật: 2026-05-21.

> **Dự án**: AiCAD Web OpenBIM Studio
> **Phiên bản tài liệu**: 1.0
> **Tham chiếu**: [AGENTS.md](../AGENTS.md) · [02_DOMAIN_GOVERNANCE.md](./02_DOMAIN_GOVERNANCE.md) · [04_DATA_MODEL_AND_API.md](./04_DATA_MODEL_AND_API.md)

---

## Mục lục

1. [Tổng quan 8 Modules](#1-tổng-quan-8-modules)
2. [Bảng MVP Scope](#2-bảng-mvp-scope)
3. [Chi tiết từng Module](#3-chi-tiết-từng-module)
4. [User Journeys](#4-user-journeys)
5. [Điều kiện MVP sẵn sàng pilot](#5-điều-kiện-mvp-sẵn-sàng-pilot)

---

## 1. Tổng quan 8 Modules

AiCAD Web OpenBIM Studio được tổ chức thành **8 module chính**, mỗi module đảm nhiệm một nhóm chức năng rõ ràng. Các module được thiết kế theo nguyên tắc **loose coupling** — có thể phát triển, kiểm thử và triển khai độc lập, nhưng tương tác chặt chẽ qua API và shared state.

```mermaid
graph LR
    A["① Project Hub"] --> B["② BIM Viewer"]
    B --> C["③ Smart Inspector"]
    B --> D["④ BIM Doctor"]
    D --> E["⑤ AI Assistant"]
    E --> F["⑥ Option Explorer"]
    F --> G["⑦ CAD Authoring"]
    D --> H["⑧ Publish Package"]

    style A fill:#4CAF50,color:#fff
    style B fill:#4CAF50,color:#fff
    style C fill:#4CAF50,color:#fff
    style D fill:#4CAF50,color:#fff
    style E fill:#4CAF50,color:#fff
    style F fill:#FF9800,color:#fff
    style G fill:#FF9800,color:#fff
    style H fill:#4CAF50,color:#fff
```

> 🟢 Xanh = MVP bắt buộc · 🟠 Cam = Phase sau

---

## 2. Bảng MVP Scope

| # | Module | MVP bắt buộc? | Giai đoạn | Ghi chú |
|---|--------|:---:|:---:|---------|
| 1 | **Project Hub / Start Center** | ✅ MVP | Phase 1–2 | Upload IFC, danh sách dự án, recent projects |
| 2 | **Web BIM Viewer + CAD Workspace** | ✅ MVP | Phase 2–3 | 3D viewer (Fragments), model tree, select/hide/isolate, section plane |
| 3 | **Smart Inspector + BIM Data Panel** | ✅ MVP | Phase 3 | General/BIM/Quality tabs, property display cho element đang chọn |
| 4 | **BIM Doctor + IDS/BCF Issue Management** | ✅ MVP | Phase 3–4 | 10-30 rules, issue table, focus element, severity filter |
| 5 | **AI BIM Assistant** | ✅ MVP | Phase 4–5 | Read-only chat, tool calls (query/inspect), report tiếng Việt |
| 6 | **AIArch Option Explorer** | ❌ Phase sau | Phase 6–7 | Brief → options → score → preview. Yêu cầu authoring ổn định |
| 7 | **Web CAD/BIM Authoring** | ❌ Phase sau | Phase 7–8 | Create/edit elements. Chỉ mở khi viewer + versioning đã ổn định |
| 8 | **Publish Package + Audit** | ✅ MVP | Phase 5 | Package ZIP, manifest, publish gate, audit log, share link |

> [!IMPORTANT]
> Nguyên tắc **Authoring-after-review**: Module 6 (Option Explorer) và Module 7 (CAD Authoring) chỉ phát triển khi Module 2–4 đã ổn định và có đủ test coverage. Không đưa authoring vào MVP.

---

## 3. Chi tiết từng Module

### 3.1 Module 1 — Project Hub / Start Center

| Thuộc tính | Giá trị |
|-----------|---------|
| **Chức năng chính** | Quản lý dự án, upload IFC, recent projects, template, engine health dashboard |
| **Đầu ra** | Project record trong DB, IFC file trong MinIO, model version với status UPLOADED |
| **Người dùng chính** | BIM Manager, Designer |
| **Công nghệ** | Next.js pages, FastAPI routes, MinIO S3 upload |

**MVP Scope:**

- Tạo dự án mới (name, description)
- Danh sách dự án (owner, shared, recent)
- Upload file IFC (drag-and-drop, max 200MB)
- Hiển thị trạng thái xử lý model (UPLOADED → PROCESSING → READY / FAILED)
- Xóa dự án (soft delete, audit log)
- Engine health indicator (API, DB, MinIO, Worker status)

---

### 3.2 Module 2 — Web BIM Viewer + CAD Workspace

| Thuộc tính | Giá trị |
|-----------|---------|
| **Chức năng chính** | Hiển thị mô hình 3D/2D, model tree, select/hide/isolate, section plane, measurement |
| **Đầu ra** | Viewer state (camera, selection, visibility), measurement results |
| **Người dùng chính** | Designer, BIM Manager, Reviewer |
| **Công nghệ** | ThatOpen Components, web-ifc, Fragments, Maker.js (2D overlay) |

**MVP Scope:**

- Load model từ Fragments (không load IFC raw trên client cho model > 50MB)
- Model tree (spatial structure: Site → Building → Storey → Elements)
- Click element → highlight + sync Inspector panel
- Hide / Isolate / Ghost elements theo IfcType hoặc Storey
- Section plane (1 plane X/Y/Z)
- Orbit, pan, zoom, fit-to-view
- Basic measurement (point-to-point distance)
- Responsive layout: model tree trái, viewer giữa, inspector phải

**Phase sau:**

- Multi-model overlay
- 2D CAD grid + snap (Maker.js integration)
- Animation / walkthrough
- Advanced measurement (area, angle)
- Annotation / markup

---

### 3.3 Module 3 — Smart Inspector + BIM Data Panel

| Thuộc tính | Giá trị |
|-----------|---------|
| **Chức năng chính** | Hiển thị thông tin chi tiết element: General, Geometry, BIM Properties, Quality, AI tabs |
| **Đầu ra** | Property display, quality status, AI insight cho element đang chọn |
| **Người dùng chính** | Designer, BIM Manager |
| **Công nghệ** | React components, API calls tới FastAPI, viewer selection sync |

**MVP Scope:**

- **Tab General**: GlobalId, IfcType, Name, Storey, Parent
- **Tab BIM Properties**: PropertySets (Pset) table — property name, value, unit
- **Tab Quantities**: BaseQuantities — area, volume, length, width, height
- **Tab Quality**: Danh sách issues liên quan đến element đang chọn (severity, rule, status)
- Sync với viewer: chọn element trong viewer → inspector cập nhật; click issue → viewer focus element

**Phase sau:**

- **Tab AI**: AI insight, suggestion cho element
- **Tab Geometry**: Bounding box, volume, surface area visualization
- Property comparison (so sánh giữa 2 versions)
- Bulk property edit proposal (qua AI action)

---

### 3.4 Module 4 — BIM Doctor + IDS/BCF Issue Management

| Thuộc tính | Giá trị |
|-----------|---------|
| **Chức năng chính** | Rule engine kiểm tra chất lượng model, tạo issues, quản lý issue lifecycle, BCF export/import |
| **Đầu ra** | Issue records, quality summary, BCF files, check report |
| **Người dùng chính** | BIM Manager, QA |
| **Công nghệ** | IfcOpenShell, ifctester, YAML rules, Python worker, BCF library |

> [!NOTE]
> BIM Doctor là năng lực lõi của AiCAD, không phải tính năng phụ. Nguyên tắc **BIM Doctor-first** yêu cầu publish bị chặn khi còn critical issue.

**MVP Scope:**

- **10-30 BIM Doctor rules** chia theo nhóm:
  - **Completeness** (5-8 rules): Missing name, missing Storey assignment, missing Pset, missing GlobalId, missing IfcType classification
  - **Naming convention** (3-5 rules): Tên element theo pattern, Storey naming, Pset naming
  - **Geometry validation** (3-5 rules): Zero-volume elements, duplicate elements (same GlobalId), bounding box check
  - **Property validation** (3-5 rules): Required properties present, value range check, unit consistency
  - **Relationship check** (2-4 rules): Orphan elements, spatial containment, missing IfcRelContainedInSpatialStructure
- Rules configurable bằng YAML/JSON, lưu trong `apps/worker-ifc/rules/`
- Quality summary dashboard: total elements, pass/fail count, severity breakdown (Critical/Major/Minor/Info)
- Issue table: sortable, filterable theo severity, status, IfcType, Storey, rule
- Click issue → viewer focus element (highlight + zoom-to)
- Issue status management: OPEN → ASSIGNED → IN_PROGRESS → RESOLVED → VERIFIED → CLOSED
- BCF export (xuất issues ra BCF XML cho Revit/Navisworks/Solibri)

**Phase sau:**

- IDS (Information Delivery Specification) import/validation
- BCF import (nhận BCF từ bên ngoài)
- Custom rule builder (UI)
- Rule marketplace / sharing
- Trend analysis (so sánh quality giữa các versions)

---

### 3.5 Module 5 — AI BIM Assistant

| Thuộc tính | Giá trị |
|-----------|---------|
| **Chức năng chính** | Chat AI hỗ trợ truy vấn model, giải thích issues, tạo report, hỗ trợ BIM workflow |
| **Đầu ra** | Chat responses với GlobalId references, report markdown, tool call results |
| **Người dùng chính** | Designer, BIM Manager |
| **Công nghệ** | LLM API (tool calling), pgvector (RAG), FastAPI worker, Python tools |

> [!CAUTION]
> AI chỉ **read-only** trong MVP. Mọi AI action thay đổi model phải qua preview → human approval → audit log. AI không trả lời pháp lý/quy chuẩn nếu chưa có rule và nguồn kiểm chứng.

**MVP Scope:**

- Chat interface tích hợp trong workspace
- **6 AI tools** (read-only):
  - `query_elements` — Truy vấn elements theo IfcType, Storey, Pset filter
  - `get_properties` — Lấy properties/quantities của element theo GlobalId
  - `list_issues` — Liệt kê issues theo severity, status, rule, element
  - `explain_issue` — Giải thích issue: nguyên nhân, cách sửa, quy chuẩn liên quan
  - `get_model_summary` — Tổng quan model: số elements theo IfcType, Storey, quality score
  - `create_report` — Tạo report markdown tổng hợp kết quả kiểm tra
- Mọi trả lời AI về model **phải có reference**: GlobalId, IssueId, RuleId hoặc query result count
- Report output bằng tiếng Việt
- AI session history (lưu vào DB, audit log)
- Click GlobalId trong chat → viewer focus element

**Phase sau:**

- RAG (Retrieval Augmented Generation) từ IFC/BIM specs, project briefs
- AI suggestion cho fix issues
- Multi-turn conversation context
- Voice input
- AI-generated BCF viewpoints

---

### 3.6 Module 6 — AIArch Option Explorer

| Thuộc tính | Giá trị |
|-----------|---------|
| **Chức năng chính** | Tạo phương án thiết kế từ brief, AI sinh 3-5 options, scoring, preview overlay, approve |
| **Đầu ra** | Design options (layout JSON, score, preview image), approved option → draft model version |
| **Người dùng chính** | Designer, BIM Manager |
| **Công nghệ** | LLM API, layout generation, scoring engine, viewer overlay |

> [!WARNING]
> Module này thuộc **phase sau MVP**. Chỉ phát triển khi Module 2 (Viewer), Module 4 (BIM Doctor) và Module 7 (Authoring) đã ổn định.

**Chức năng dự kiến:**

- Nhập design brief (mô tả bằng text: diện tích, số phòng, công năng, ràng buộc)
- AI sinh 3-5 phương án thiết kế (layout JSON)
- Scoring matrix: diện tích, tỷ lệ sử dụng, tuân thủ brief, tính khả thi
- Preview overlay trên viewer (2D floor plan hoặc 3D basic massing)
- Approve option → tạo draft model version
- Compare options side-by-side

---

### 3.7 Module 7 — Web CAD/BIM Authoring

| Thuộc tính | Giá trị |
|-----------|---------|
| **Chức năng chính** | Tạo/sửa BIM elements trực tiếp trên web: wall, space, slab, door, window |
| **Đầu ra** | Preview overlay, draft model version, export IFC |
| **Người dùng chính** | Designer |
| **Công nghệ** | Maker.js (2D), JSCAD/Replicad (3D parametric), IFC export |

> [!WARNING]
> Module này thuộc **phase sau MVP**. Nguyên tắc **Authoring-after-review**: chỉ mở authoring khi viewer, checker và versioning đã ổn định.

**Chức năng dự kiến:**

- Authoring tools: `create_wall`, `create_space`, `create_slab`, `create_door`, `create_window`
- 2D sketch mode (grid, snap, line, polyline, rectangle)
- Preview overlay trên viewer trước khi commit
- Commit → tạo model version mới (không sửa in-place)
- Export IFC từ authored elements
- Undo/redo trên session

---

### 3.8 Module 8 — Publish Package + Audit

| Thuộc tính | Giá trị |
|-----------|---------|
| **Chức năng chính** | Đóng gói hồ sơ phát hành, publish gate, audit trail, share link |
| **Đầu ra** | Package ZIP (IFC + manifest + report), audit log, public share link |
| **Người dùng chính** | BIM Manager, Reviewer |
| **Công nghệ** | FastAPI, MinIO (package storage), ZIP generation, JWT share tokens |

**MVP Scope:**

- Chọn model version để publish
- **Publish gate**: kiểm tra không còn critical issue OPEN → nếu còn → chặn publish, hiển thị danh sách
- Generate manifest JSON (project info, model stats, check results, timestamp)
- Tạo package ZIP: IFC file + manifest + BIM Doctor report (markdown)
- Upload package lên MinIO
- Audit log: ghi nhận ai publish, khi nào, model version nào, check results
- Share link: tạo link public/restricted cho reviewer xem model (read-only viewer)

**Phase sau:**

- Approval workflow (multi-level: BIM Manager → Chủ đầu tư)
- Package versioning / comparison
- PDF report generation
- Digital signature
- Notification (email, webhook) khi publish

---

## 4. User Journeys

### 4.1 Journey 1 — Upload IFC → Process → View

Hành trình cơ bản nhất: BIM Manager upload file IFC, hệ thống xử lý (parse, extract, convert Fragments), sau đó hiển thị mô hình 3D trên viewer.

```mermaid
sequenceDiagram
    actor User as BIM Manager
    participant UI as Next.js Frontend
    participant API as FastAPI Backend
    participant Worker as Worker-IFC
    participant S3 as MinIO Storage
    participant DB as PostgreSQL

    User->>UI: Chọn file IFC và upload
    UI->>API: POST /api/v1/models/upload<br/>(multipart/form-data)
    API->>API: Validate file (extension, size ≤ 200MB)
    API->>S3: Upload IFC file
    S3-->>API: file_url
    API->>DB: INSERT model_version<br/>(status = UPLOADED)
    API->>Worker: Enqueue task: process_ifc(model_version_id)
    API-->>UI: 202 Accepted<br/>{ok: true, data: {id, status: "UPLOADED"}}

    Note over Worker: Xử lý bất đồng bộ

    Worker->>S3: Download IFC file
    Worker->>DB: UPDATE status = PROCESSING
    Worker->>Worker: Parse IFC (IfcOpenShell)
    Worker->>Worker: Extract elements, properties, quantities
    Worker->>DB: INSERT elements + properties + quantities
    Worker->>Worker: Convert IFC → Fragments
    Worker->>S3: Upload Fragments file
    Worker->>DB: UPDATE model_version<br/>(status = READY, fragments_file_url)

    Note over Worker: Nếu lỗi → status = FAILED

    UI->>API: GET /api/v1/models/{id}/status (polling/WebSocket)
    API->>DB: SELECT status
    API-->>UI: {ok: true, data: {status: "READY"}}

    User->>UI: Click "Mở model"
    UI->>API: GET /api/v1/models/{id}/fragments
    API->>S3: Get presigned URL
    API-->>UI: {ok: true, data: {fragments_url}}
    UI->>UI: Load Fragments vào ThatOpen Viewer
    UI-->>User: Hiển thị mô hình 3D
```

**Acceptance Criteria:**

- IFC file ≤ 200MB upload thành công trong ≤ 30 giây (mạng tốt)
- Model 50-100MB xử lý hoàn tất trong ≤ 5 phút
- Viewer load Fragments và hiển thị 3D trong ≤ 10 giây
- Nếu xử lý thất bại, UI hiển thị thông báo lỗi rõ ràng (không treo)
- Audit log ghi nhận: user, filename, timestamp, model_version_id

---

### 4.2 Journey 2 — BIM Doctor Check

BIM Manager chạy kiểm tra chất lượng model. Hệ thống chạy tập rules, tạo issues cho mỗi vi phạm, và hiển thị kết quả trên UI với khả năng focus element trên viewer.

```mermaid
flowchart TD
    A["BIM Manager click<br/>Run BIM Doctor"] --> B["API nhận request<br/>POST /api/v1/doctor/check"]
    B --> C{"Model status<br/>= READY?"}
    C -- Không --> D["Trả lỗi 400<br/>MODEL_NOT_READY"]
    C -- Có --> E["UPDATE status = CHECKING<br/>Enqueue task"]
    E --> F["Worker load elements<br/>từ DB"]
    F --> G["Load YAML rules<br/>từ rules/ directory"]
    G --> H["Chạy từng rule<br/>trên từng element"]

    H --> I{"Rule vi phạm?"}
    I -- Có --> J["INSERT issue<br/>(severity, rule_id,<br/>element_global_id)"]
    I -- Không --> K["Element pass rule"]

    J --> L["Tiếp tục rule tiếp theo"]
    K --> L
    L --> H

    H --> M["Tất cả rules đã chạy xong"]
    M --> N["Tính quality summary<br/>total / pass / fail / critical / major / minor"]
    N --> O["UPDATE model_version<br/>status = CHECKED"]
    O --> P["Trả kết quả về UI"]

    P --> Q["UI hiển thị<br/>Quality Summary Dashboard"]
    Q --> R["Issue Table<br/>sortable + filterable"]
    R --> S{"User click issue?"}
    S -- Có --> T["Viewer focus element<br/>highlight + zoom-to"]
    S -- Không --> U["User filter/sort<br/>issues"]

    style A fill:#1976D2,color:#fff
    style D fill:#D32F2F,color:#fff
    style J fill:#FF9800,color:#fff
    style O fill:#4CAF50,color:#fff
    style T fill:#7B1FA2,color:#fff
```

**Ví dụ YAML Rule:**

```yaml
# rules/completeness/missing_name.yaml
id: COMP-001
name: Missing Element Name
description: Kiểm tra element có Name không rỗng
severity: major
applies_to:
  - IfcWall
  - IfcSlab
  - IfcDoor
  - IfcWindow
  - IfcColumn
  - IfcBeam
check:
  type: property_exists
  property: Name
  condition: not_empty
message: "Element {global_id} ({ifc_type}) thiếu Name"
```

**Acceptance Criteria:**

- Chạy 10-30 rules trên model 50-100MB hoàn tất trong ≤ 3 phút
- Mỗi issue có: severity, rule reference, element GlobalId, mô tả rõ ràng
- Click issue → viewer zoom-to và highlight element chính xác
- Quality summary hiển thị: tổng elements, pass/fail ratio, severity breakdown
- Audit log ghi nhận: user, model_version_id, rules ran, issues found, timestamp

---

### 4.3 Journey 3 — AI Assistant Query

Designer dùng AI chat để truy vấn thông tin model. AI sử dụng tool calling để truy vấn DB, trả kết quả có reference (GlobalId, IssueId).

```mermaid
sequenceDiagram
    actor User as Designer
    participant Chat as Chat UI
    participant API as FastAPI Backend
    participant AI as AI Worker (LLM)
    participant DB as PostgreSQL
    participant Viewer as BIM Viewer

    User->>Chat: "Liệt kê tất cả tường ở tầng 2<br/>thiếu thông tin vật liệu"
    Chat->>API: POST /api/v1/ai/chat<br/>{session_id, message, model_version_id}
    API->>DB: INSERT ai_session (nếu mới)
    API->>AI: Forward message + context

    Note over AI: LLM phân tích câu hỏi<br/>→ quyết định dùng tools

    AI->>AI: Tool call: query_elements<br/>{ifc_type: "IfcWall", storey: "Tầng 2"}
    AI->>DB: SELECT elements WHERE<br/>ifc_type='IfcWall' AND storey='Tầng 2'
    DB-->>AI: 15 elements found

    AI->>AI: Tool call: get_properties<br/>{global_ids: [...], pset: "Pset_WallCommon"}
    AI->>DB: SELECT properties WHERE<br/>element_id IN (...) AND pset='Pset_WallCommon'
    DB-->>AI: Properties for 15 walls

    AI->>AI: Filter: walls thiếu Material property
    AI->>AI: Compose response tiếng Việt<br/>với GlobalId references

    AI-->>API: Response + tool_call_log
    API->>DB: INSERT ai_action<br/>(session_id, tool calls, input/output)
    API-->>Chat: {ok: true, data: {message, references}}

    Chat-->>User: "Tìm thấy 4 tường ở Tầng 2<br/>thiếu thông tin vật liệu:<br/>1. 2OB$nZwO15... (IfcWall - W-201)<br/>2. 3KP$mYxR28... (IfcWall - W-205)<br/>3. 1LA$kWvT39... (IfcWall - W-208)<br/>4. 4NC$jUuS42... (IfcWall - W-212)"

    User->>Chat: Click GlobalId "2OB$nZwO15..."
    Chat->>Viewer: Focus element by GlobalId
    Viewer->>Viewer: Highlight + zoom-to element
    Viewer-->>User: Element highlighted trên model 3D
```

**Acceptance Criteria:**

- AI trả lời trong ≤ 15 giây (bao gồm tool calls)
- Mọi câu trả lời về model có ≥ 1 reference (GlobalId, IssueId, RuleId, hoặc count)
- Click GlobalId trong chat → viewer focus element chính xác
- Tool call inputs/outputs được log đầy đủ trong DB
- AI không trả lời ngoài phạm vi dữ liệu có trong DB (không hallucinate)
- Report output bằng tiếng Việt, thuật ngữ BIM giữ nguyên tiếng Anh

---

### 4.4 Journey 4 — Publish Package

BIM Manager đóng gói và phát hành hồ sơ model sau khi kiểm tra chất lượng đạt yêu cầu. Hệ thống kiểm tra publish gate, tạo package, và cung cấp share link.

```mermaid
flowchart TD
    A["BIM Manager click<br/>Publish Package"] --> B["Chọn Model Version<br/>để publish"]
    B --> C{"Model status<br/>= CHECKED?"}
    C -- Không --> D["Thông báo: Model chưa<br/>được kiểm tra BIM Doctor"]

    C -- Có --> E["Kiểm tra Publish Gate"]
    E --> F{"Còn Critical issue<br/>status = OPEN?"}
    F -- Có --> G["❌ CHẶN PUBLISH<br/>Hiển thị danh sách<br/>Critical issues còn mở"]
    G --> H["User phải resolve<br/>Critical issues trước"]
    H --> E

    F -- Không --> I["✅ Publish Gate PASS"]
    I --> J["Generate manifest JSON<br/>project info + model stats +<br/>check results + timestamp"]
    J --> K["Generate BIM Doctor Report<br/>(markdown)"]
    K --> L["Tạo Package ZIP<br/>IFC + manifest + report"]
    L --> M["Upload ZIP lên MinIO"]
    M --> N["INSERT publish_package<br/>(manifest, package_url,<br/>published_by)"]
    N --> O["INSERT audit_log<br/>(PUBLISH action)"]
    O --> P["Generate Share Link<br/>(JWT token, expiry)"]
    P --> Q["Trả kết quả về UI"]

    Q --> R["UI hiển thị:<br/>✅ Published successfully<br/>📦 Download package<br/>🔗 Share link"]

    R --> S{"User click Share Link?"}
    S -- Có --> T["Reviewer mở link<br/>→ Read-only Viewer"]
    S -- Không --> U["Publish flow hoàn tất"]

    style A fill:#1976D2,color:#fff
    style G fill:#D32F2F,color:#fff
    style I fill:#4CAF50,color:#fff
    style L fill:#FF9800,color:#fff
    style R fill:#4CAF50,color:#fff
    style T fill:#7B1FA2,color:#fff
```

**Manifest JSON structure:**

```json
{
  "package_version": "1.0",
  "project": {
    "id": "proj_abc123",
    "name": "Chung cư Sunrise Tower"
  },
  "model_version": {
    "id": "mv_def456",
    "version_name": "v2.1",
    "created_at": "2026-05-20T10:30:00Z"
  },
  "quality_summary": {
    "total_elements": 2847,
    "rules_checked": 25,
    "issues_total": 42,
    "issues_critical": 0,
    "issues_major": 12,
    "issues_minor": 28,
    "issues_info": 2,
    "pass_rate": 98.5
  },
  "published_by": "user_ghi789",
  "published_at": "2026-05-21T14:00:00Z",
  "files": [
    "model.ifc",
    "bim_doctor_report.md",
    "manifest.json"
  ]
}
```

**Acceptance Criteria:**

- Publish bị chặn 100% nếu còn ≥ 1 critical issue OPEN
- Package ZIP được tạo và upload trong ≤ 2 phút
- Manifest JSON chứa đầy đủ thông tin: project, model version, quality summary, publisher, timestamp
- Share link mở được read-only viewer (không cần login cho public link)
- Audit log ghi nhận đầy đủ: actor, action, model_version_id, package_id, timestamp
- Download package hoạt động đúng (ZIP integrity)

---

## 5. Điều kiện MVP sẵn sàng pilot

> [!IMPORTANT]
> MVP chỉ được coi là sẵn sàng pilot khi **tất cả** điều kiện dưới đây được thỏa mãn. Không triển khai pilot nếu còn điều kiện chưa đạt.

### 5.1 Checklist kỹ thuật

| # | Điều kiện | Metric | Trạng thái |
|---|-----------|--------|:----------:|
| 1 | IFC upload và xử lý thành công | File 50-100MB, thời gian ≤ 5 phút | ⬜ |
| 2 | Viewer load và hiển thị 3D | Fragments load ≤ 10 giây, FPS ≥ 30 (model 50MB) | ⬜ |
| 3 | Model tree + select + hide/isolate | Click element → highlight + inspector sync | ⬜ |
| 4 | Inspector hiển thị properties | General + BIM + Quantities tabs đầy đủ | ⬜ |
| 5 | BIM Doctor chạy 10-30 rules | Tất cả rules pass trên sample IFC, issues tạo đúng | ⬜ |
| 6 | Issue table + focus element | Click issue → viewer zoom-to element | ⬜ |
| 7 | AI read-only assistant | 6 tools hoạt động, response có reference, ≤ 15 giây | ⬜ |
| 8 | Publish gate hoạt động | Chặn khi còn critical, pass khi không còn | ⬜ |
| 9 | Package ZIP tạo đúng | IFC + manifest + report, download integrity | ⬜ |
| 10 | Audit log ghi đầy đủ | Upload, check, AI action, publish đều có log | ⬜ |
| 11 | Auth + RBAC hoạt động | JWT login, 5 roles, unauthorized → 403 | ⬜ |
| 12 | Share link viewer | Public link mở read-only viewer | ⬜ |

### 5.2 Checklist chất lượng

| # | Điều kiện | Metric |
|---|-----------|--------|
| 1 | Unit test coverage | ≥ 80% cho domain logic |
| 2 | API integration test | Mọi endpoint có test, RBAC coverage |
| 3 | IFC test fixtures | Mọi BIM Doctor rule có sample IFC test |
| 4 | E2E test | Happy path: Upload → View → Check → Publish |
| 5 | Performance test | Model 100MB không crash, FPS ≥ 20 |
| 6 | Error handling | Mọi failure case có thông báo lỗi rõ ràng |

### 5.3 Checklist vận hành

| # | Điều kiện | Mô tả |
|---|-----------|-------|
| 1 | Docker Compose chạy ổn định | Tất cả services (API, Worker, DB, MinIO, Redis, Nginx) khởi động thành công |
| 2 | Health checks | Mọi service có health endpoint, Docker HEALTHCHECK configured |
| 3 | Backup PostgreSQL | Script backup tự động, đã test restore |
| 4 | SSL/TLS | HTTPS qua Nginx, certificate hợp lệ |
| 5 | Monitoring | Logs tập trung, error alerting cơ bản |

### 5.4 Sample IFC test files

MVP phải được test với ít nhất các loại file IFC sau:

| File | Kích thước | Nội dung | Mục đích test |
|------|-----------|----------|--------------|
| `small_house.ifc` | 1-5 MB | Nhà 1 tầng, 10-50 elements | Smoke test, happy path |
| `medium_apartment.ifc` | 20-50 MB | Chung cư 5 tầng, 500-2000 elements | Performance baseline |
| `large_tower.ifc` | 80-120 MB | Tòa nhà cao tầng, 3000-8000 elements | Stress test, Fragments performance |
| `malformed.ifc` | < 1 MB | IFC có lỗi cú pháp | Error handling test |
| `missing_properties.ifc` | 5-10 MB | IFC thiếu nhiều properties | BIM Doctor rules test |

---

> **Tài liệu liên quan:**
> - Data model chi tiết: [04_DATA_MODEL_AND_API.md](./04_DATA_MODEL_AND_API.md)
> - Domain governance và BIM rules: [02_DOMAIN_GOVERNANCE.md](./02_DOMAIN_GOVERNANCE.md)
> - Architecture và deployment: [05_ARCHITECTURE_AND_SECURITY.md](./05_ARCHITECTURE_AND_SECURITY.md)
> - Roadmap và delivery plan: [06_ROADMAP_AND_DELIVERY_PLAN.md](./06_ROADMAP_AND_DELIVERY_PLAN.md)
