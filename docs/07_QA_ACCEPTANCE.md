# 07 — QA & Acceptance (Kiểm thử & Nghiệm thu)

> **Dự án**: AiCAD Web OpenBIM Studio
> **Ngày cập nhật: 2026-05-21.**

---

## Mục lục

1. [Chiến lược kiểm thử](#1-chiến-lược-kiểm-thử)
2. [Kịch bản nghiệm thu MVP](#2-kịch-bản-nghiệm-thu-mvp)
3. [Checklist IFC Test Fixtures](#3-checklist-ifc-test-fixtures)
4. [Checklist bảo mật trước Go-live](#4-checklist-bảo-mật-trước-go-live)
5. [Definition of Done](#5-definition-of-done)
6. [Lệnh kiểm thử](#6-lệnh-kiểm-thử)
7. [Quy trình CI/CD Gate](#7-quy-trình-cicd-gate)

---

## 1. Chiến lược kiểm thử

### 1.1 Tổng quan kim tự tháp kiểm thử

```mermaid
graph TB
    subgraph "Kim tự tháp kiểm thử AiCAD"
        UAT["🧑‍💼 UAT<br/>Demo end-to-end 15 phút"]
        E2E["🌐 E2E Test<br/>Upload → View → Check → Publish"]
        SEC["🔒 Security Test<br/>RBAC · AI Safety · Audit"]
        AI["🤖 AI Tool Test<br/>Schema · Mock LLM · Output"]
        IFC["📐 IFC Test<br/>Parse · Extract · Validate"]
        INT["🔗 Integration Test<br/>API routes · DB · Auth"]
        UNIT["⚙️ Unit Test<br/>Domain logic · Rules · Schemas"]
    end

    UAT --- E2E
    E2E --- SEC
    SEC --- AI
    AI --- IFC
    IFC --- INT
    INT --- UNIT

    style UNIT fill:#4CAF50,color:#fff
    style INT fill:#8BC34A,color:#fff
    style IFC fill:#CDDC39,color:#000
    style AI fill:#FFC107,color:#000
    style SEC fill:#FF9800,color:#fff
    style E2E fill:#FF5722,color:#fff
    style UAT fill:#9C27B0,color:#fff
```

### 1.2 Ma trận chiến lược kiểm thử

| Loại test | Công cụ | Scope | Coverage mục tiêu | Tần suất chạy | Thời gian tối đa |
|-----------|---------|-------|-------------------|---------------|-------------------|
| **Unit Test** | Vitest (frontend) · pytest (backend) | Domain logic, rule engine, Pydantic schemas, React hooks, utility functions | ≥ 80% line coverage | Mỗi commit | < 2 phút |
| **Integration Test** | pytest + httpx (API) · Vitest + MSW (frontend) | API routes, RBAC middleware, database queries, auth flow, WebSocket events | Mọi endpoint ≥ 1 test | Mỗi PR | < 5 phút |
| **IFC Test** | pytest + IfcOpenShell | IFC parse, property extraction, quantity extraction, rule validation, Fragments conversion | Mọi BIM Doctor rule | Mỗi PR thay đổi rules/ | < 3 phút |
| **E2E Test** | Playwright | Upload → View → Inspect → Check → Fix → Publish, full user journey | Happy path + 3 edge cases | Nightly + pre-release | < 10 phút |
| **Security Test** | pytest (RBAC matrix) · OWASP ZAP (scan) | RBAC trên mọi route, JWT expiry, AI action approval, audit immutability, injection | 100% routes tested RBAC | Mỗi PR thay đổi auth/ | < 5 phút |
| **AI Tool Test** | pytest + mock LLM | Tool schema validation, input/output contract, reference requirement, safety guardrails | Mọi tool schema | Mỗi PR thay đổi tools/ | < 2 phút |
| **UAT** | Manual + checklist | Demo end-to-end trước stakeholder, 12 kịch bản nghiệm thu | 12/12 kịch bản PASS | Trước mỗi milestone | ≤ 15 phút |

### 1.3 Nguyên tắc kiểm thử

> [!IMPORTANT]
> Không merge nếu CI đỏ. Không skip test. Không giảm coverage threshold mà không có ADR.

- **BIM data correctness > UI speed**: Test phải kiểm tra đúng GlobalId, đúng property value, đúng rule result trước khi kiểm tra UI render.
- **Mọi function trong `apps/api/app/domain/`** phải có unit test kèm theo cùng PR.
- **BIM Doctor rules** phải có IFC test fixtures tương ứng trong `samples/ifc/`.
- **API test** phải cover RBAC: đúng role → 200, sai role → 403, không auth → 401.
- **AI tool tests**: mock LLM response, validate tool input schema, validate output có reference (GlobalId/IssueId/RuleId).
- **Test data isolation**: mỗi test tự setup/teardown, không phụ thuộc test khác.

---

## 2. Kịch bản nghiệm thu MVP

### 2.1 Tổng quan

MVP được nghiệm thu thành công khi **tất cả 12 kịch bản** dưới đây đạt trạng thái **PASS**. Demo end-to-end phải hoàn thành trong **≤ 15 phút**.

### 2.2 Bảng kịch bản nghiệm thu

| # | Kịch bản | Mô tả chi tiết | Input | Expected Output | Tiêu chí PASS | Người kiểm tra |
|---|---------|----------------|-------|-----------------|---------------|-----------------|
| 1 | **Upload IFC thành công và tạo model version** | Người dùng upload file IFC qua giao diện web. Hệ thống nhận file, lưu vào MinIO, tạo bản ghi `ModelVersion` với trạng thái `UPLOADED → PROCESSING → READY`. | File IFC hợp lệ (≤ 100 MB) | ModelVersion ở trạng thái `READY`, file tồn tại trong MinIO, audit log ghi nhận upload | • ModelVersion.status == `READY` trong ≤ 60s<br>• File tồn tại trong MinIO bucket<br>• AuditLog có record `model.uploaded` | BIM Manager |
| 2 | **Backend parse được element/properties/quantities** | Sau khi upload, worker-ifc parse IFC file bằng IfcOpenShell, trích xuất elements, properties (Psets) và quantities (Qtos) lưu vào PostgreSQL. | ModelVersion ở trạng thái `READY` | Bảng `Element`, `ElementProperty`, `ElementQuantity` có dữ liệu đúng | • Số element trong DB khớp với IFC file<br>• Mỗi element có GlobalId duy nhất<br>• Properties/Quantities khớp mẫu IFC | QA Engineer |
| 3 | **Viewer load model và select element** | Viewer web load Fragments từ backend, hiển thị mô hình 3D. Người dùng click chọn element, element highlight. | ModelVersion đã `READY` | Mô hình 3D hiển thị đầy đủ, element được highlight khi click | • Model render trong ≤ 5s (file ≤ 50 MB)<br>• Click element → highlight + emit `element.selected` event<br>• GlobalId element chọn khớp DB | Designer |
| 4 | **Inspector hiển thị GlobalId, IfcType, Storey, Psets** | Khi chọn element trong viewer, panel Inspector hiển thị tabs: General (GlobalId, Name, IfcType), Geometry, BIM (Psets), Quality. | Element được chọn trong viewer | Inspector panel hiển thị đúng thông tin từ DB | • Tab General: GlobalId, IfcType, Name, Storey chính xác<br>• Tab BIM: liệt kê Pset_* với key-value đúng<br>• Dữ liệu khớp 100% với IFC gốc | BIM Manager |
| 5 | **Model tree theo IfcType/Storey** | Model tree panel hiển thị cây phân cấp elements, hỗ trợ 2 chế độ nhóm: theo IfcType (IfcWall, IfcDoor...) và theo Storey (Tầng 1, Tầng 2...). | Model đã load trong viewer | Cây phân cấp đúng, click node → select/highlight elements tương ứng | • Chuyển đổi IfcType ↔ Storey mode hoạt động<br>• Tổng element trong tree == tổng trong DB<br>• Click node → viewer highlight nhóm elements | Designer |
| 6 | **Hide/isolate/section/measure hoạt động** | Các công cụ viewer: hide element/group, isolate element/group, section plane (cắt mặt phẳng), measurement (đo khoảng cách 2 điểm). | Model đã load, element đã chọn | Mỗi công cụ hoạt động đúng chức năng | • Hide: element biến mất, unhide trả lại<br>• Isolate: chỉ hiển thị element chọn<br>• Section: mặt cắt đúng hướng, kéo được<br>• Measure: kết quả đo sai số ≤ 1mm | Designer |
| 7 | **BIM Doctor chạy 10 rule** | BIM Doctor chạy bộ 10 rules YAML trên model, mỗi rule kiểm tra một tiêu chí chất lượng (duplicate GlobalId, missing name, missing Pset, missing quantity...). Kết quả hiển thị summary + danh sách issues. | ModelVersion ở trạng thái `READY` | ModelVersion chuyển `CHECKING → CHECKED`, issues tạo đúng | • 10 rules chạy thành công, không crash<br>• Issues tạo đúng severity (Critical/Warning/Info)<br>• Mỗi issue gắn đúng GlobalId element<br>• Summary: tổng pass/fail/warning đúng | BIM Manager |
| 8 | **Issue focus đúng element** | Khi click vào issue trong bảng issue, viewer zoom-to-fit và highlight element liên quan. Element trong Inspector cũng cập nhật. | Danh sách issues từ BIM Doctor | Click issue → viewer focus element → Inspector update | • Click issue → viewer fly-to element trong ≤ 1s<br>• Element highlight đúng GlobalId trong issue<br>• Inspector tab Quality hiển thị issue details<br>• Issue status hiển thị đúng (OPEN) | BIM Manager |
| 9 | **AI trả lời bằng query tools** | Người dùng hỏi AI assistant câu hỏi về model (ví dụ: "Có bao nhiêu IfcWall?", "Liệt kê element thiếu tên"). AI gọi tools (query_elements, get_properties, list_issues) và trả lời có reference. | Câu hỏi tiếng Việt về model | AI trả lời đúng, có reference GlobalId/IssueId | • AI gọi đúng tool cho câu hỏi<br>• Kết quả trả về có reference (GlobalId, count, IssueId)<br>• Không hallucinate dữ liệu ngoài DB<br>• Response trong ≤ 10s | Designer |
| 10 | **Publish report/manifest/package cơ bản** | BIM Manager tạo publish package: hệ thống generate report (HTML/PDF), manifest.json (metadata), đóng gói ZIP. Nếu còn critical issue → chặn publish. | Model đã `CHECKED`, không còn critical issue OPEN | Package ZIP tải được, manifest đúng, audit log ghi publish | • Publish gate: block nếu còn critical OPEN<br>• Package chứa: report + manifest.json + model info<br>• manifest.json có: version, date, rule_summary, author<br>• AuditLog ghi `package.published` | BIM Manager |
| 11 | **Audit log ghi upload/check/AI/publish** | Kiểm tra AuditLog table ghi nhận đầy đủ các action: upload model, chạy BIM Doctor, AI tool call, publish package. Log không thể xóa/sửa. | Thực hiện flow upload → check → AI → publish | AuditLog có đủ records cho mọi action | • Có record: `model.uploaded`, `doctor.checked`, `ai.tool_called`, `package.published`<br>• Mỗi record có: who, what, when, traceId<br>• API không có endpoint DELETE/PUT cho AuditLog<br>• Chỉ Admin đọc được toàn bộ log | QA Engineer |
| 12 | **Demo end-to-end chạy trong 15 phút** | Demo liền mạch từ đầu đến cuối: Upload → View → Inspect → Tree → Tools → BIM Doctor → Issue Focus → AI Chat → Publish → Audit. Không lỗi crash, không cần restart. | File IFC mẫu, tài khoản BIM Manager | Demo hoàn thành ≤ 15 phút, không crash | • Toàn bộ flow chạy liền mạch<br>• Không có HTTP 5xx error<br>• Không cần refresh trình duyệt<br>• Tổng thời gian ≤ 15 phút<br>• Stakeholder confirm PASS | Toàn bộ team |

### 2.3 Flow nghiệm thu

```mermaid
flowchart LR
    S1["1. Upload IFC"] --> S2["2. Parse Elements"]
    S2 --> S3["3. Viewer Load"]
    S3 --> S4["4. Inspector"]
    S4 --> S5["5. Model Tree"]
    S5 --> S6["6. Viewer Tools"]
    S6 --> S7["7. BIM Doctor"]
    S7 --> S8["8. Issue Focus"]
    S8 --> S9["9. AI Assistant"]
    S9 --> S10["10. Publish"]
    S10 --> S11["11. Audit Log"]
    S11 --> S12["12. Demo E2E"]

    style S1 fill:#E3F2FD,stroke:#1565C0
    style S2 fill:#E3F2FD,stroke:#1565C0
    style S3 fill:#E8F5E9,stroke:#2E7D32
    style S4 fill:#E8F5E9,stroke:#2E7D32
    style S5 fill:#E8F5E9,stroke:#2E7D32
    style S6 fill:#E8F5E9,stroke:#2E7D32
    style S7 fill:#FFF3E0,stroke:#E65100
    style S8 fill:#FFF3E0,stroke:#E65100
    style S9 fill:#F3E5F5,stroke:#6A1B9A
    style S10 fill:#FCE4EC,stroke:#C62828
    style S11 fill:#FCE4EC,stroke:#C62828
    style S12 fill:#FFEB3B,stroke:#F57F17
```

### 2.4 Trạng thái nghiệm thu

| Trạng thái | Ký hiệu | Ý nghĩa |
|-----------|---------|---------|
| Chưa kiểm tra | ⬜ | Chưa bắt đầu test kịch bản |
| Đang kiểm tra | 🔵 | Đang trong quá trình test |
| Đạt | ✅ | Tất cả tiêu chí PASS |
| Không đạt | ❌ | Có ≥ 1 tiêu chí FAIL, cần fix |
| Đạt có điều kiện | ⚠️ | Đạt nhưng có warning/limitation ghi nhận |

---

## 3. Checklist IFC Test Fixtures

### 3.1 Danh sách file IFC mẫu cần có

Tất cả file đặt tại `samples/ifc/`. Mỗi file phục vụ một nhóm test case cụ thể.

| # | Tên file | Mô tả | Kích thước dự kiến | Dùng cho test |
|---|---------|-------|--------------------|--------------| 
| 1 | `minimal_valid.ifc` | File IFC tối giản hợp lệ: 1 IfcProject, 1 IfcSite, 1 IfcBuilding, 1 IfcBuildingStorey, 1 IfcWall | < 50 KB | Upload flow, parse cơ bản, viewer load tối thiểu |
| 2 | `multi_storey_building.ifc` | Tòa nhà 3 tầng: ~50 elements gồm Wall, Slab, Door, Window, Column | 500 KB – 2 MB | Model tree Storey mode, Inspector Storey field, BIM Doctor rules |
| 3 | `rich_properties.ifc` | Model có đầy đủ PropertySets (Pset_WallCommon, Pset_DoorCommon...) và QuantitySets (Qto_WallBaseQuantities...) | 200 KB – 1 MB | Inspector BIM tab, property extraction, quantity extraction |
| 4 | `missing_properties.ifc` | Model cố tình thiếu: Name trống, thiếu Pset_WallCommon, thiếu FireRating trên IfcWall | 100 KB – 500 KB | BIM Doctor rule: missing name, missing Pset, missing property |
| 5 | `duplicate_globalid.ifc` | Model có 2+ elements trùng GlobalId | < 100 KB | BIM Doctor rule: duplicate GlobalId detection |
| 6 | `missing_quantities.ifc` | Model có elements thiếu Qto_* (không có NetVolume, GrossArea...) | 100 KB – 500 KB | BIM Doctor rule: missing quantities |
| 7 | `large_model.ifc` | Model lớn: 500+ elements, nhiều tầng, nhiều loại IfcType | 5 – 50 MB | Performance test: parse time, viewer load time, Fragments conversion |
| 8 | `invalid_schema.ifc` | File IFC với lỗi schema (sai IfcType, sai attribute order) | < 50 KB | Error handling: upload reject hoặc parse error graceful |
| 9 | `empty_model.ifc` | File IFC hợp lệ schema nhưng không có element con nào (chỉ IfcProject) | < 20 KB | Edge case: viewer empty state, Inspector no-selection state |
| 10 | `mixed_ifc_versions.ifc` | File IFC 2x3 và file IFC 4 riêng biệt để test compatibility | < 100 KB mỗi file | Version compatibility: IFC2x3 vs IFC4 parse/display |
| 11 | `bcf_test_model.ifc` | Model có issues đã biết trước, dùng kèm `samples/bcf/test_topics.bcfzip` | 200 KB – 1 MB | BCF import/export, issue focus, viewpoint restore |
| 12 | `unicode_names.ifc` | Model có element names tiếng Việt, ký tự Unicode, ký tự đặc biệt | < 100 KB | Encoding test: hiển thị đúng tiếng Việt trong Inspector, search |

### 3.2 Ma trận test fixture × BIM Doctor rule

| BIM Doctor Rule | minimal | multi_storey | rich_props | missing_props | dup_globalid | missing_qty |
|----------------|---------|-------------|------------|--------------|-------------|-------------|
| R01: Duplicate GlobalId | — | — | — | — | ✅ Primary | — |
| R02: Missing Element Name | — | — | — | ✅ Primary | — | — |
| R03: Missing Pset Required | — | — | ✅ Baseline | ✅ Primary | — | — |
| R04: Missing Quantity | — | — | — | — | — | ✅ Primary |
| R05: Invalid IfcType | — | ✅ Baseline | — | — | — | — |
| R06: Orphan Element | — | ✅ Primary | — | — | — | — |
| R07: Missing Storey Assignment | — | ✅ Primary | — | — | — | — |
| R08: Empty PropertySet | — | — | ✅ Primary | ✅ Baseline | — | — |
| R09: Missing FireRating | — | — | ✅ Baseline | ✅ Primary | — | — |
| R10: Missing Material | — | ✅ Primary | ✅ Baseline | — | — | — |

> **✅ Primary**: File mẫu chính để test rule này (chứa case cố tình tạo lỗi).
> **✅ Baseline**: File mẫu dùng để xác nhận rule không tạo false positive (dữ liệu đúng).

---

## 4. Checklist bảo mật trước Go-live

### 4.1 Authentication & Authorization

| # | Hạng mục | Mô tả kiểm tra | Trạng thái | Ghi chú |
|---|---------|----------------|-----------|---------|
| S01 | **RBAC tested trên mọi route** | Mỗi API endpoint được test với 5 roles (Admin, BIM Manager, Designer, Reviewer, Viewer). Đúng role → 200, sai role → 403, không token → 401. | ⬜ | Bắt buộc 100% coverage |
| S02 | **JWT expiry hoạt động** | Access token hết hạn sau 15 phút, refresh token sau 7 ngày. Token expired → 401, refresh flow hoạt động. | ⬜ | Test cả clock skew |
| S03 | **JWT secret rotation** | Hệ thống hỗ trợ rotate JWT secret mà không invalid toàn bộ session đang active. | ⬜ | Cần ADR nếu chưa implement |
| S04 | **Password policy** | Tối thiểu 8 ký tự, có chữ hoa + chữ thường + số. Bcrypt hash, không lưu plaintext. | ⬜ | Kiểm tra DB trực tiếp |
| S05 | **Rate limiting** | Login endpoint: tối đa 5 lần/phút/IP. API chung: tối đa 100 req/phút/user. | ⬜ | Nginx + backend double-check |

### 4.2 AI Safety

| # | Hạng mục | Mô tả kiểm tra | Trạng thái | Ghi chú |
|---|---------|----------------|-----------|---------|
| S06 | **AI read-only mặc định** | AI tools chỉ có quyền đọc trên model production. Không có tool nào có side-effect write mà không qua approval. | ⬜ | Kiểm tra tool schema permissions |
| S07 | **AI action approval flow** | Mọi AI authoring action phải qua: DRAFT → PREVIEW → PENDING_APPROVAL → APPROVED → COMMITTED. Không có shortcut. | ⬜ | Test skip approval → phải bị block |
| S08 | **AI reference required** | Mọi response AI về model phải có reference (GlobalId, IssueId, RuleId, query result). Response không reference → warning log. | ⬜ | Test với câu hỏi mập mờ |
| S09 | **No free code execution** | Backend không chạy code tự do từ LLM output. Tool calling chỉ gọi registered functions với schema validation. | ⬜ | Code review + runtime check |
| S10 | **AI audit trail** | Mọi AI tool call được ghi audit: session_id, tool_name, input, output, duration, user_id. | ⬜ | Kiểm tra AuditLog records |

### 4.3 Data Protection

| # | Hạng mục | Mô tả kiểm tra | Trạng thái | Ghi chú |
|---|---------|----------------|-----------|---------|
| S11 | **Audit log immutable** | Không có API endpoint DELETE hoặc PUT cho AuditLog. Database-level: không có UPDATE/DELETE permission cho audit table role. | ⬜ | Test cả database role |
| S12 | **Model version immutable** | ModelVersion đã tạo không có endpoint PUT/PATCH để sửa nội dung. Chỉ status transition hợp lệ. | ⬜ | Test invalid state transition |
| S13 | **File access controlled** | IFC files trong MinIO không public accessible. Download qua pre-signed URL có TTL ≤ 1 giờ. | ⬜ | Test direct MinIO URL → 403 |
| S14 | **SQL injection prevented** | Parameterized queries hoặc ORM cho mọi DB query. Không string concatenation trong SQL. | ⬜ | Automated scan + code review |
| S15 | **XSS prevented** | Frontend sanitize mọi user input hiển thị. CSP header set đúng. | ⬜ | OWASP ZAP scan |

### 4.4 Infrastructure

| # | Hạng mục | Mô tả kiểm tra | Trạng thái | Ghi chú |
|---|---------|----------------|-----------|---------|
| S16 | **No exposed database ports** | PostgreSQL 5432, Redis 6379 không accessible từ ngoài Docker network. | ⬜ | `nmap` scan từ host |
| S17 | **Secrets không trong repo** | Không có secret, password, API key trong source code. Tất cả qua env vars. | ⬜ | `git-secrets` scan |
| S18 | **HTTPS enforced** | Nginx redirect HTTP → HTTPS. HSTS header set. TLS 1.2+ only. | ⬜ | SSL Labs scan |
| S19 | **CORS configured** | CORS whitelist chỉ domain production. Không `Access-Control-Allow-Origin: *` trong production. | ⬜ | Test cross-origin request |
| S20 | **Health check endpoints** | Mọi service có `/health` endpoint. Docker health check configured. Unhealthy → alert. | ⬜ | `docker inspect` verify |

---

## 5. Definition of Done

### 5.1 Definition of Done cho Feature

Một feature được coi là **DONE** khi đáp ứng **tất cả** tiêu chí sau:

| # | Tiêu chí | Chi tiết |
|---|---------|---------|
| 1 | **Code complete** | Code đã viết xong, đúng coding conventions, không có TODO/FIXME chưa giải quyết. |
| 2 | **Unit tests pass** | Domain logic có unit test, coverage ≥ 80%. Tất cả tests PASS trên CI. |
| 3 | **Integration tests pass** | API endpoints có integration test bao gồm RBAC check. Tất cả tests PASS. |
| 4 | **IFC tests pass** (nếu liên quan BIM) | Nếu feature liên quan IFC/BIM Doctor → có IFC test với fixture phù hợp. |
| 5 | **Type-safe** | Frontend: không có TypeScript `any` không cần thiết. Backend: Pydantic schemas cho input/output. |
| 6 | **Docs updated** | Nếu thêm module/entity/API → cập nhật docs canonical tương ứng. |
| 7 | **ADR created** (nếu thay đổi kiến trúc) | Thêm tech/pattern mới → có ADR trong `.reporting/adr/`. |
| 8 | **Audit log implemented** | Nếu feature thay đổi model data → có AuditLog record. |
| 9 | **RBAC enforced** | Route mới phải có role + permission check. Test RBAC trong integration test. |
| 10 | **Code reviewed** | Ít nhất 1 agent/người review approve. Diff nhỏ, tập trung. |
| 11 | **No regression** | Toàn bộ test suite hiện có vẫn PASS. Không break feature khác. |
| 12 | **Demo-able** | Feature có thể demo trực tiếp trên staging environment. |

### 5.2 Definition of Done cho BIM Doctor Rule

| # | Tiêu chí | Chi tiết |
|---|---------|---------|
| 1 | **Rule YAML valid** | File YAML trong `apps/worker-ifc/rules/` parse thành công, đúng schema. |
| 2 | **IFC fixture exists** | Có file IFC mẫu tạo lỗi cố tình (primary) và file IFC đúng (baseline). |
| 3 | **Positive test** | Rule phát hiện đúng lỗi trên primary fixture. |
| 4 | **Negative test** | Rule không tạo false positive trên baseline fixture. |
| 5 | **Issue created correctly** | Issue có đúng: severity, description, GlobalId, rule_id. |
| 6 | **Focus works** | Click issue → viewer highlight đúng element. |
| 7 | **Performance** | Rule chạy trên `large_model.ifc` (500+ elements) trong ≤ 5s. |

### 5.3 Definition of Done cho AI Tool

| # | Tiêu chí | Chi tiết |
|---|---------|---------|
| 1 | **Schema defined** | Tool có JSON Schema trong `apps/worker-ai/tools/` mô tả input/output. |
| 2 | **Schema test** | Test validate input/output đúng schema, reject input sai. |
| 3 | **Mock LLM test** | Test với mock LLM response, verify tool được gọi đúng, output đúng format. |
| 4 | **Reference included** | Output tool có reference: GlobalId, IssueId, RuleId, hoặc aggregate count. |
| 5 | **Read-only verified** | Tool không có side-effect write nếu là read tool. Write tool phải qua approval flow. |
| 6 | **Audit logged** | Tool call được ghi vào AuditLog. |
| 7 | **Error handling** | Tool trả lời hợp lý khi query không tìm thấy kết quả (không crash, không hallucinate). |

---

## 6. Lệnh kiểm thử

### 6.1 Backend (FastAPI + Python)

```bash
# Chạy toàn bộ unit tests backend
cd apps/api
pytest tests/unit/ -v --tb=short

# Chạy integration tests (cần Docker services)
pytest tests/integration/ -v --tb=short

# Chạy IFC tests
cd apps/worker-ifc
pytest tests/ -v --tb=short -k "ifc"

# Chạy tests với coverage report
pytest tests/ -v --cov=app --cov-report=html --cov-fail-under=80

# Chạy AI tool tests
cd apps/worker-ai
pytest tests/ -v --tb=short

# Chạy security/RBAC tests
cd apps/api
pytest tests/integration/ -v -k "rbac or auth or permission"

# Lint + type check backend
ruff check apps/api/
mypy apps/api/app/ --strict
```

### 6.2 Frontend (Next.js + TypeScript)

```bash
# Chạy toàn bộ unit tests frontend
cd apps/web
npx vitest run

# Chạy tests watch mode (dev)
npx vitest

# Chạy tests với coverage
npx vitest run --coverage

# Lint + type check frontend
npx eslint src/ --ext .ts,.tsx
npx tsc --noEmit
```

### 6.3 E2E Tests (Playwright)

```bash
# Install browsers (lần đầu)
npx playwright install

# Chạy toàn bộ E2E tests
npx playwright test

# Chạy E2E tests với UI mode (debug)
npx playwright test --ui

# Chạy E2E tests cho scenario cụ thể
npx playwright test tests/e2e/upload-flow.spec.ts
npx playwright test tests/e2e/viewer-tools.spec.ts
npx playwright test tests/e2e/bim-doctor.spec.ts
npx playwright test tests/e2e/publish-flow.spec.ts

# Generate HTML report
npx playwright show-report
```

### 6.4 Infrastructure Tests

```bash
# Kiểm tra Docker services healthy
docker-compose ps
docker-compose exec postgres pg_isready
docker-compose exec redis redis-cli ping

# Kiểm tra ports không exposed
nmap -p 5432,6379 localhost

# Scan secrets trong repo
git-secrets --scan

# OWASP ZAP scan (nếu cài đặt)
zap-cli quick-scan http://localhost:3000
```

### 6.5 Chạy toàn bộ test suite

```bash
# Script tổng hợp (tạo tại scripts/run_all_tests.sh)
#!/bin/bash
set -e

echo "=== Backend Unit Tests ==="
cd apps/api && pytest tests/unit/ -v --cov=app --cov-fail-under=80

echo "=== Backend Integration Tests ==="
pytest tests/integration/ -v

echo "=== IFC Worker Tests ==="
cd ../worker-ifc && pytest tests/ -v

echo "=== AI Worker Tests ==="
cd ../worker-ai && pytest tests/ -v

echo "=== Frontend Tests ==="
cd ../../apps/web && npx vitest run --coverage

echo "=== E2E Tests ==="
cd ../.. && npx playwright test

echo "=== All tests passed! ==="
```

---

## 7. Quy trình CI/CD Gate

### 7.1 Pipeline stages

```mermaid
flowchart LR
    LINT["🔍 Lint<br/>ruff + eslint + tsc"] --> UNIT["⚙️ Unit Test<br/>pytest + vitest"]
    UNIT --> INT["🔗 Integration<br/>pytest + httpx"]
    INT --> IFC["📐 IFC Test<br/>IfcOpenShell"]
    IFC --> SEC["🔒 Security<br/>RBAC + scan"]
    SEC --> BUILD["📦 Build<br/>Docker images"]
    BUILD --> E2E["🌐 E2E Test<br/>Playwright"]
    E2E --> DEPLOY["🚀 Deploy<br/>Staging / Prod"]

    style LINT fill:#E3F2FD,stroke:#1565C0
    style UNIT fill:#E8F5E9,stroke:#2E7D32
    style INT fill:#E8F5E9,stroke:#2E7D32
    style IFC fill:#FFF3E0,stroke:#E65100
    style SEC fill:#FCE4EC,stroke:#C62828
    style BUILD fill:#F3E5F5,stroke:#6A1B9A
    style E2E fill:#FFECB3,stroke:#FF8F00
    style DEPLOY fill:#C8E6C9,stroke:#388E3C
```

### 7.2 Gate rules

| Gate | Điều kiện bắt buộc | Fail action |
|------|-------------------|-------------|
| **Lint** | Zero errors (warnings OK cho phase đầu) | Block merge |
| **Unit Test** | 100% pass, coverage ≥ 80% | Block merge |
| **Integration Test** | 100% pass | Block merge |
| **IFC Test** | 100% pass (nếu thay đổi rules/) | Block merge |
| **Security** | RBAC tests pass, no critical findings | Block merge |
| **Build** | Docker images build thành công | Block merge |
| **E2E Test** | Happy path pass | Block deploy to staging |
| **Deploy Staging** | Health check pass | Block deploy to prod |
| **Deploy Prod** | Staging smoke test pass + manual approval | Block release |

> [!CAUTION]
> **Không có ngoại lệ**: CI đỏ = không merge. Không skip test. Không giảm coverage threshold mà không có ADR được approve.
