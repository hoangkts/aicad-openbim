# 06 — Lộ trình triển khai và Kế hoạch phát hành

> **Dự án**: AiCAD Web OpenBIM Studio
> **Tài liệu**: Roadmap 12 tháng, kế hoạch 90 ngày đầu, release gates, KPI kỹ thuật
> Ngày cập nhật: 2026-05-21.

---

## Mục lục

1. [Nguyên tắc triển khai](#1-nguyên-tắc-triển-khai)
2. [Lộ trình 12 tháng](#2-lộ-trình-12-tháng)
3. [Kế hoạch 90 ngày đầu](#3-kế-hoạch-90-ngày-đầu)
4. [Gantt Chart — Phase 0–2](#4-gantt-chart--phase-02)
5. [Release Gates](#5-release-gates)
6. [KPI kỹ thuật](#6-kpi-kỹ-thuật)
7. [Tiêu chí thành công sau 12 tháng](#7-tiêu-chí-thành-công-sau-12-tháng)
8. [Trọng số ưu tiên 6 tháng đầu](#8-trọng-số-ưu-tiên-6-tháng-đầu)

---

## 1. Nguyên tắc triển khai

> [!IMPORTANT]
> Ba nguyên tắc sau chi phối toàn bộ quyết định về thứ tự triển khai, phân bổ nguồn lực và tiêu chí release.

| # | Nguyên tắc | Mô tả | Hệ quả thực tế |
|---|-----------|-------|-----------------|
| 1 | **Docs-first** | Tài liệu canonical (8 files trong `docs/`) phải hoàn thiện trước khi viết code production. Mọi thay đổi kiến trúc / data model / module phải cập nhật docs trước, rồi mới code | Phase 0 tập trung docs + infra. Không merge code nếu docs chưa đồng bộ. ADR bắt buộc cho quyết định kiến trúc lớn |
| 2 | **IFC-first** | IFC là định dạng dữ liệu duy nhất trong MVP. Mọi tính năng viewer, inspector, BIM Doctor, AI assistant đều xây trên nền dữ liệu IFC. RVT/DWG adapter chỉ triển khai sau khi core IFC pipeline ổn định | Phase 1–5 chỉ xử lý IFC. Không lập kế hoạch converter/adapter trước Phase 8 |
| 3 | **Governance-first** | BIM Doctor (kiểm tra chất lượng), audit log, model versioning, RBAC và AI safety phải có mặt từ sớm — không phải tính năng "thêm sau". Publish package bị chặn khi còn critical issue | Phase 2 (BIM Doctor) phải hoàn thành trước Phase 4 (AI). Audit log có từ Phase 1. Publish gate bắt buộc từ Phase 5 |

### Mối quan hệ giữa các nguyên tắc

```
Docs-first ──────► IFC-first ──────► Governance-first
   │                  │                    │
   │                  │                    │
   ▼                  ▼                    ▼
Hiểu rõ domain    Tập trung vào        Kiểm soát chất lượng
trước khi code    một luồng dữ liệu    và an toàn từ đầu
                  duy nhất
```

---

## 2. Lộ trình 12 tháng

### 2.1 Tổng quan Phase Map

| Phase | Thời gian | Tên | Mục tiêu chính | Deliverables | Dependencies |
|:-----:|----------|-----|----------------|-------------|-------------|
| **0** | Tuần 1–2 | **Foundation** | Setup repo, infra, docs, sample data | Repo structure, Docker Compose, CI/CD pipeline, 8 canonical docs, sample IFC files | Không |
| **1** | Tháng 1–2 | **Web BIM Viewer + Inspector** | Upload IFC, viewer 3D, inspect element, model tree | Upload API, IFC → Fragments pipeline, ThatOpen viewer, Smart Inspector 5 tabs, audit log | Phase 0 |
| **2** | Tháng 3 | **BIM Doctor MVP** | Rule engine, quality checking, issue management | 10–30 BIM Doctor rules (YAML), quality summary, issue table, focus element trên viewer | Phase 1 |
| **3** | Tháng 4 | **BCF/IDS Advanced** | BCF interoperability, IDS schema validation | BCF export/import (XML/JSON), IDS rules import, viewpoint snapshot, BCF panel trên viewer | Phase 2 |
| **4** | Tháng 5 | **AI BIM Assistant** | AI read-only assistant với tool calling | Chat panel, 6 AI tools, RAG engine, AI session/action logging, prompt tiếng Việt | Phase 2 |
| **5** | Tháng 6 | **Publish Package** | Publish gate, package export, share link | Package ZIP + manifest, publish gate (block on critical), audit dashboard, public share link | Phase 2 |
| **6** | Tháng 7–8 | **AI Option Explorer** | AI-generated design options | Brief input → 3–5 layout options, scoring, preview overlay, approve → draft version | Phase 4 |
| **7** | Tháng 9–11 | **CAD/BIM Authoring MVP** | Web-based BIM authoring | create_wall/space/slab/door/window, CAD 2D overlay, preview, commit new version, export IFC | Phase 1, 5 |
| **8** | Tháng 12 | **Collaboration & Connectors** | Multi-user collaboration, external connectors | Real-time sync (WebSocket), comment threads, notification, RVT/DWG adapter (research), Speckle connector | Phase 5, 7 |

### 2.2 Sơ đồ phụ thuộc giữa các Phase

```mermaid
flowchart LR
    P0["Phase 0\nFoundation\n2 tuần"] --> P1["Phase 1\nViewer + Inspector\n2 tháng"]
    P1 --> P2["Phase 2\nBIM Doctor MVP\n1 tháng"]
    P2 --> P3["Phase 3\nBCF/IDS\n1 tháng"]
    P2 --> P4["Phase 4\nAI Assistant\n1 tháng"]
    P2 --> P5["Phase 5\nPublish Package\n1 tháng"]
    P4 --> P6["Phase 6\nOption Explorer\n2 tháng"]
    P1 --> P7["Phase 7\nCAD Authoring\n3 tháng"]
    P5 --> P7
    P5 --> P8["Phase 8\nCollaboration\n1 tháng"]
    P7 --> P8
```

> [!NOTE]
> Phase 3, 4, 5 có thể triển khai song song sau khi Phase 2 hoàn thành, tùy thuộc vào nguồn lực team. Nếu chỉ có 1 developer, ưu tiên: Phase 4 → Phase 5 → Phase 3.

---

## 3. Kế hoạch 90 ngày đầu

90 ngày đầu tương ứng với Phase 0 + Phase 1 + Phase 2, bao gồm toàn bộ MVP scope: Upload IFC → Viewer + Inspector → BIM Doctor → Issue panel.

### 3.1 Breakdown theo tuần

| Tuần | Phase | Mục tiêu | Output cụ thể | Tiêu chí hoàn thành |
|:----:|:-----:|---------|----------------|---------------------|
| **1** | 0 | Khởi tạo repo và docs | Repo structure theo `AGENTS.md` section 6, khởi tạo `package.json`, `tsconfig.json`, 8 file docs canonical (draft) | Repo có cấu trúc đầy đủ, `npm install` thành công |
| **2** | 0 | Docker Compose + CI/CD | `docker-compose.yml` với PostgreSQL, Redis, MinIO, Nginx. GitHub Actions pipeline: lint → test → build. Sample IFC files trong `samples/ifc/` | `docker compose up` chạy tất cả services, CI pipeline xanh |
| **3** | 1 | FastAPI skeleton + Auth | FastAPI app factory, JWT auth middleware, RBAC 5 roles, health endpoints, response envelope, Pydantic schemas | `POST /api/v1/auth/login` trả JWT, `GET /health` trả OK, RBAC test pass |
| **4** | 1 | Upload IFC + IFC Parser | Upload API (`POST /api/v1/models/upload`), lưu IFC vào MinIO, worker-ifc parse IFC bằng IfcOpenShell, extract elements + properties → PostgreSQL | Upload file IFC → DB có elements với GlobalId, IfcType, Name, Storey |
| **5** | 1 | IFC → Fragments pipeline | worker-ifc convert IFC → Fragments, lưu Fragments vào MinIO, model_version chuyển READY | Fragments file tồn tại trong MinIO, API trả URL Fragments |
| **6** | 1 | ThatOpen Viewer cơ bản | Next.js page với ThatOpen Components, load Fragments từ URL, render 3D, orbit/pan/zoom | Mở browser → viewer load model 3D, xoay/zoom được |
| **7** | 1 | Model tree + Selection | Model tree (IfcSpatialStructure), click element → highlight trên viewer, selection event sync | Click element trong tree → highlight trong 3D. Click 3D → highlight trong tree |
| **8** | 1 | Smart Inspector — General + Geometry | Inspector panel bên phải: tab General (GlobalId, Name, IfcType, Storey), tab Geometry (bounding box, volume, area) | Select element → Inspector hiển thị đúng thông tin |
| **9** | 1 | Smart Inspector — BIM + Quality + AI | Tab BIM (PropertySets, quantities), tab Quality (issues cho element), tab AI (placeholder cho Phase 4). Section plane + measurement tools | Đầy đủ 5 tabs. Section plane cắt model. Measurement đo khoảng cách |
| **10** | 2 | BIM Doctor — Rule engine | Rule engine đọc YAML rules, chạy validation trên model, trả danh sách issues. 10 rules đầu tiên: missing name, missing storey, duplicate GlobalId, missing Pset, v.v. | `POST /api/v1/models/{id}/check` trả issues JSON. 10 rules pass test fixtures |
| **11** | 2 | BIM Doctor — Issue panel + Focus | Issue table panel trong UI, click issue → viewer focus vào element, severity filter, status management (open/assigned/resolved) | Click issue → camera bay tới element. Filter theo severity hoạt động |
| **12** | 2 | BIM Doctor — 20 rules + Quality summary | Thêm 10–20 rules nữa (geometry, classification, spatial containment). Quality summary dashboard: total issues, by severity, by category | Dashboard hiển thị đúng stats. Tổng 20–30 rules pass test |
| **13** | 2 | Integration test + Polish | E2E test: upload → view → check → inspect → focus issue. Bug fixes, UI polish, performance optimization | E2E test pass. Upload file 50MB hoàn thành < 60s. Viewer load < 5s |

### 3.2 Milestone 90 ngày

```
Tuần 2:  ✅ Foundation complete — Repo + Docker + CI/CD + Docs + Samples
Tuần 9:  ✅ Viewer + Inspector complete — Upload → View → Select → Inspect
Tuần 13: ✅ BIM Doctor MVP complete — 20-30 rules + Issue panel + Focus element
```

---

## 4. Gantt Chart — Phase 0–2

```mermaid
gantt
    title AiCAD Web OpenBIM Studio — Phase 0–2 (90 ngày đầu)
    dateFormat  YYYY-MM-DD
    axisFormat  %d/%m

    section Phase 0 — Foundation
    Khởi tạo repo và docs             :p0a, 2026-06-01, 7d
    Docker Compose + CI/CD            :p0b, after p0a, 7d
    Sample IFC data                   :p0c, after p0a, 5d

    section Phase 1 — Viewer + Inspector
    FastAPI skeleton + Auth            :p1a, after p0b, 7d
    Upload IFC + IFC Parser            :p1b, after p1a, 7d
    IFC → Fragments pipeline           :p1c, after p1b, 7d
    ThatOpen Viewer cơ bản             :p1d, after p1c, 7d
    Model tree + Selection             :p1e, after p1d, 7d
    Smart Inspector — General/Geometry :p1f, after p1e, 7d
    Smart Inspector — BIM/Quality/AI   :p1g, after p1f, 7d

    section Phase 2 — BIM Doctor MVP
    Rule engine + 10 rules             :p2a, after p1g, 7d
    Issue panel + Focus element        :p2b, after p2a, 7d
    20-30 rules + Quality summary      :p2c, after p2b, 7d
    Integration test + Polish          :p2d, after p2c, 7d

    section Milestones
    Foundation Complete                :milestone, after p0b, 0d
    Viewer + Inspector Complete        :milestone, after p1g, 0d
    BIM Doctor MVP Complete            :milestone, after p2d, 0d
```

---

## 5. Release Gates

Mỗi phase kết thúc bằng một Release Gate — tập hợp các tiêu chí phải đạt trước khi chuyển sang phase tiếp theo. Không phase nào được bỏ qua gate.

| Gate | Sau Phase | Tên | Tiêu chí bắt buộc |
|:----:|:---------:|-----|-------------------|
| **Gate 0** | Phase 0 | **Infra Ready** | ✅ Repo structure đúng theo `AGENTS.md` section 6 · ✅ `docker compose up` chạy thành công tất cả services · ✅ CI pipeline (lint → test → build) xanh · ✅ 8 canonical docs có nội dung thực (không placeholder) · ✅ Ít nhất 3 sample IFC files trong `samples/ifc/` · ✅ Health check endpoints trả OK |
| **Gate 1** | Phase 1 | **Viewer + Inspector** | ✅ Upload IFC file ≤ 100 MB thành công · ✅ IFC → Fragments pipeline hoạt động end-to-end · ✅ Viewer load Fragments < 5 giây (file 50 MB) · ✅ Model tree hiển thị đúng IfcSpatialStructure · ✅ Select element → Inspector hiển thị 5 tabs · ✅ Section plane + measurement hoạt động · ✅ Audit log ghi đúng thao tác upload · ✅ RBAC test: Viewer role không upload được (403) · ✅ Unit test coverage domain ≥ 80% |
| **Gate 2** | Phase 2 | **BIM Doctor MVP** | ✅ 20–30 BIM Doctor rules YAML hoạt động · ✅ Mỗi rule có test fixture (sample IFC) · ✅ Issue panel hiển thị đầy đủ issues · ✅ Click issue → viewer focus element · ✅ Quality summary dashboard đúng số liệu · ✅ Issue status management (open → assigned → resolved) · ✅ E2E test pass: upload → view → check → inspect → focus issue · ✅ Performance: check model 1000 elements < 30 giây |
| **Gate 3** | Phase 4 | **AI Assistant** | ✅ 6 AI tools hoạt động với mock LLM · ✅ Tool calling: query_elements, get_properties, get_quantities, list_issues, explain_issue, create_report · ✅ Mọi AI response có reference (GlobalId/IssueId/RuleId) · ✅ AI session + action logging đầy đủ · ✅ RAG engine trả kết quả relevant · ✅ AI read-only — không modify model data · ✅ Prompt tiếng Việt hoạt động chính xác · ✅ AI tool schema validation test pass |

### Gate review process

```
Developer hoàn thành Phase
  → Tự kiểm tra checklist Gate
    → Tạo PR với label "gate-review"
      → CI chạy automated checks
        → Manual review (Orchestrator / BIM Manager)
          → ✅ Gate pass → Merge + tag release → Bắt đầu Phase mới
          → ❌ Gate fail → Liệt kê items chưa đạt → Fix → Re-review
```

---

## 6. KPI kỹ thuật

> [!NOTE]
> 7 KPI sau đây được đo liên tục qua CI/CD pipeline và monitoring. Giá trị mục tiêu áp dụng từ Gate 1 trở đi.

| # | KPI | Chỉ số đo | Mục tiêu | Công cụ đo | Ghi chú |
|---|-----|----------|---------|-----------|---------|
| 1 | **IFC Upload throughput** | Thời gian từ upload → model READY (bao gồm parse + Fragments conversion) | ≤ 60 giây cho file 50 MB · ≤ 5 phút cho file 200 MB | Backend timer + Celery task duration | Bao gồm upload, parse, extract, convert Fragments |
| 2 | **Viewer load time** | Thời gian từ page load → model hiển thị hoàn chỉnh trong viewer | ≤ 3 giây cho model < 10 MB Fragments · ≤ 10 giây cho model < 50 MB Fragments | Browser Performance API + Lighthouse | First Contentful Paint + Fragments load + render |
| 3 | **BIM Doctor check speed** | Thời gian chạy toàn bộ rule set trên một model version | ≤ 30 giây cho 1.000 elements · ≤ 5 phút cho 10.000 elements | Celery task duration + rule engine timer | Scale tuyến tính theo số elements × số rules |
| 4 | **API response latency** | P95 response time cho các API endpoints chính | ≤ 200ms cho read endpoints · ≤ 500ms cho write endpoints · ≤ 1s cho complex queries | Prometheus histogram + Grafana | Không tính upload file (riêng KPI #1) |
| 5 | **Test coverage** | Tỷ lệ code coverage cho domain logic | ≥ 80% cho `apps/api/app/domain/` · ≥ 70% cho `packages/rule-engine/` | pytest-cov (backend) · vitest --coverage (frontend) | Đo trên domain logic, không tính boilerplate |
| 6 | **System availability** | Uptime của production system | ≥ 99.5% (tương đương ≤ 3.6 giờ downtime/tháng) | Health check monitoring + uptime robot | Tính trên application layer, không tính planned maintenance |
| 7 | **Error rate** | Tỷ lệ request trả về 5xx error | ≤ 0.1% tổng số requests | Nginx access log + Prometheus counter | Không tính 4xx (client error) |

### Dashboard KPI

```
┌─────────────────────────────────────────────────────────────┐
│                    AiCAD KPI Dashboard                      │
├──────────────────┬──────────────────┬───────────────────────┤
│  Upload Speed    │  Viewer Load     │  BIM Doctor Speed     │
│  ██████████ 45s  │  ████████ 2.8s   │  ████████████ 22s     │
│  Target: ≤60s ✅ │  Target: ≤3s ✅  │  Target: ≤30s ✅      │
├──────────────────┼──────────────────┼───────────────────────┤
│  API Latency P95 │  Test Coverage   │  Availability         │
│  ████████ 180ms  │  ████████████ 83%│  ██████████████ 99.7% │
│  Target: ≤200ms✅│  Target: ≥80% ✅ │  Target: ≥99.5% ✅    │
├──────────────────┴──────────────────┴───────────────────────┤
│  Error Rate: 0.05%  │  Target: ≤0.1% ✅                     │
└─────────────────────────────────────────────────────────────┘
```

---

## 7. Tiêu chí thành công sau 12 tháng

### 7.1 Tiêu chí sản phẩm

| # | Tiêu chí | Đo lường | Mục tiêu |
|---|---------|---------|---------|
| 1 | **8 modules hoàn thiện** | Số modules đạt Gate review | 8/8 modules delivered (Phase 0–8) |
| 2 | **BIM Doctor rule coverage** | Số rules hoạt động trong production | ≥ 50 rules across 5+ categories (naming, spatial, geometry, classification, property) |
| 3 | **AI tool calling accuracy** | Tỷ lệ AI tool calls trả kết quả đúng (có reference) | ≥ 90% tool calls có valid reference |
| 4 | **IFC file size support** | Max file size upload + process thành công | ≤ 200 MB IFC file xử lý thành công |
| 5 | **Publish package workflow** | End-to-end publish flow hoạt động | Upload → Check → Fix → Approve → Publish → Share link |
| 6 | **BCF interoperability** | BCF export/import round-trip | Export BCF từ AiCAD → import vào BIM tool khác và ngược lại |
| 7 | **CAD Authoring MVP** | Số element types tạo được qua web | ≥ 5 types: Wall, Space, Slab, Door, Window |

### 7.2 Tiêu chí kỹ thuật

| # | Tiêu chí | Mục tiêu |
|---|---------|---------|
| 1 | **Uptime** | ≥ 99.5% trên production |
| 2 | **Test coverage** | ≥ 80% domain logic |
| 3 | **Security** | 0 critical vulnerabilities open |
| 4 | **Documentation** | 8 canonical docs + ≥ 5 ADRs |
| 5 | **CI/CD** | Full automated pipeline: commit → deploy < 15 phút |
| 6 | **Backup** | Daily backup PostgreSQL, tested restore monthly |
| 7 | **Audit** | 100% model-changing operations logged |

### 7.3 Tiêu chí vận hành

| # | Tiêu chí | Mục tiêu |
|---|---------|---------|
| 1 | **Onboarding time** | Developer mới productive trong ≤ 3 ngày (nhờ docs + Docker) |
| 2 | **Incident response** | Phát hiện + phản hồi sự cố ≤ 30 phút (monitoring + alerting) |
| 3 | **Rollback time** | Rollback production ≤ 5 phút (Docker image tag) |
| 4 | **Recovery time** | Khôi phục từ disaster ≤ 2 giờ (restore DB + redeploy) |

---

## 8. Trọng số ưu tiên 6 tháng đầu

Biểu đồ dưới thể hiện tỷ trọng phân bổ effort cho 6 tháng đầu (Phase 0–5), phản ánh nguyên tắc **IFC-first** và **Governance-first**: viewer và BIM Doctor chiếm tỷ trọng lớn nhất, tiếp theo là AI assistant và infrastructure.

```mermaid
pie title Phân bổ effort 6 tháng đầu (Phase 0–5)
    "Web BIM Viewer + Inspector" : 30
    "BIM Doctor + Issue Management" : 25
    "AI BIM Assistant" : 15
    "Infrastructure + DevOps" : 12
    "Publish Package + Audit" : 10
    "Documentation + Research" : 8
```

### Giải thích trọng số

| Hạng mục | Trọng số | Lý do |
|---------|:--------:|-------|
| **Web BIM Viewer + Inspector** | 30% | Nền tảng cốt lõi của sản phẩm. Upload, view, select, inspect là trải nghiệm người dùng chính. ThatOpen Components integration + Fragments pipeline cần effort lớn nhất |
| **BIM Doctor + Issue Management** | 25% | Năng lực lõi khác biệt (Governance-first). Rule engine, 30+ rules, issue workflow, BCF export — tất cả cần quality rất cao vì ảnh hưởng đến độ tin cậy sản phẩm |
| **AI BIM Assistant** | 15% | Giá trị khác biệt nhưng phụ thuộc Phase 1–2. Tool calling + RAG cần IFC data sẵn sàng. Read-only trong 6 tháng đầu giúp giảm rủi ro |
| **Infrastructure + DevOps** | 12% | Docker Compose, CI/CD, monitoring, backup — đầu tư sớm giúp delivery nhanh hơn ở các phase sau |
| **Publish Package + Audit** | 10% | Publish gate + audit trail là tính năng governance quan trọng nhưng scope nhỏ hơn viewer/checker |
| **Documentation + Research** | 8% | Docs-first nhưng sau Phase 0 effort giảm dần. Research repos (ThatOpen, IfcOpenShell) cần thời gian study |

---

## Tham chiếu

| Tài liệu | Liên kết |
|----------|---------|
| Product Strategy | `docs/01_PRODUCT_STRATEGY.md` |
| Domain Governance | `docs/02_DOMAIN_GOVERNANCE.md` |
| Modules & User Journeys | `docs/03_MODULES_AND_USER_JOURNEYS.md` |
| Data Model & API | `docs/04_DATA_MODEL_AND_API.md` |
| Architecture & Security | `docs/05_ARCHITECTURE_AND_SECURITY.md` |
| QA & Acceptance | `docs/07_QA_ACCEPTANCE.md` |
| Multi-Agent Guide | `AGENTS.md` |
