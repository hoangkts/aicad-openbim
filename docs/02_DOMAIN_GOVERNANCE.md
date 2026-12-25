# 02 — Quản trị nghiệp vụ (Domain Governance)

> Ngày cập nhật: 2026-05-21.

---

## Mục lục

1. [Mục tiêu Governance](#1-mục-tiêu-governance)
2. [Quản trị dữ liệu IFC](#2-quản-trị-dữ-liệu-ifc)
3. [Quản trị BIM Doctor](#3-quản-trị-bim-doctor)
4. [Quản trị AI Safety](#4-quản-trị-ai-safety)
5. [Quản trị Model Version](#5-quản-trị-model-version)
6. [Tuân thủ License](#6-tuân-thủ-license)
7. [Quản trị Publish Package](#7-quản-trị-publish-package)
8. [Guardrail cho AI](#8-guardrail-cho-ai)

---

## 1. Mục tiêu Governance

AiCAD Web OpenBIM Studio vận hành trên ba loại dữ liệu nhạy cảm:

- **Dữ liệu BIM**: Mô hình IFC chứa thông tin kiến trúc, kết cấu, không gian — là tài sản trí tuệ của dự án.
- **Mô hình kiến trúc**: Element, property, quantity, spatial hierarchy — phải đúng, đủ, nhất quán.
- **AI actions**: Mọi hành động AI (truy vấn, tạo phương án, tạo báo cáo) đều có khả năng ảnh hưởng đến quyết định thiết kế.

**Governance không phải tính năng phụ — governance là lõi sản phẩm.** Nếu dữ liệu sai, kiểm tra thiếu, hoặc AI hành động không kiểm soát, toàn bộ giá trị của AiCAD bị vô hiệu.

Bộ quy tắc governance này áp dụng cho mọi agent, developer, và service trong hệ thống. Vi phạm governance cần escalate lên Orchestrator và ghi ADR nếu cần thay đổi.

---

## 2. Quản trị dữ liệu IFC

### 2.1 Nguyên tắc tổng quan

| # | Nguyên tắc | Mô tả | Hệ quả |
|---|-----------|-------|--------|
| 1 | **IFC-first** | MVP chỉ xử lý format IFC (IFC2x3, IFC4, IFC4.3). Không hỗ trợ RVT, DWG, DXF, DGN trong MVP. | Mọi upload endpoint chỉ accept `.ifc`. Backend reject file khác format với error code rõ ràng. |
| 2 | **Model versioning** | Mọi thay đổi tạo `ModelVersion` mới. Không sửa model đã tạo in-place. | `ModelVersion` table có `version_number` auto-increment. Record cũ giữ nguyên, không UPDATE. |
| 3 | **GlobalId integrity** | Mỗi IFC element có `GlobalId` (UUID) duy nhất. Đây là anchor cho issue, AI reference, BCF viewpoint. | BIM Doctor rule kiểm tra GlobalId trùng lặp. Issue, AI tool response, BCF topic đều reference GlobalId. |
| 4 | **Immutable source file** | File IFC gốc được upload lên object storage (MinIO) và không bị sửa đổi sau khi lưu. | Storage path: `projects/{project_id}/versions/{version_id}/model.ifc`. Không overwrite. |

### 2.2 Chuẩn trích xuất Property và Quantity

Khi parse IFC file, hệ thống trích xuất và lưu vào database theo chuẩn sau:

| Loại dữ liệu | Nguồn trong IFC | Lưu vào table | Ghi chú |
|--------------|-----------------|---------------|---------|
| Element cơ bản | `IfcProduct` subtypes | `elements` | GlobalId, Name, IfcType, ObjectType, Description |
| Spatial containment | `IfcRelContainedInSpatialStructure` | `elements.storey_id` | Gắn element vào Storey/BuildingStorey |
| Property sets | `IfcPropertySet` via `IfcRelDefinesByProperties` | `element_properties` | Tên Pset, tên property, giá trị, đơn vị |
| Quantities | `IfcElementQuantity` via `IfcRelDefinesByProperties` | `element_quantities` | Tên quantity set, tên quantity, giá trị, đơn vị |
| Type properties | `IfcTypeObject` via `IfcRelDefinesByType` | `element_properties` | Flag `is_type_property = true` |
| Material | `IfcRelAssociatesMaterial` | `element_properties` | Pset ảo `Material`, property `MaterialName` |
| Classification | `IfcRelAssociatesClassification` | `element_properties` | Pset ảo `Classification`, property `System`, `Code` |

### 2.3 Chuẩn convert IFC → Fragments

| Bước | Công cụ | Input | Output | Ghi chú |
|------|---------|-------|--------|---------|
| 1. Upload | API endpoint | `.ifc` file | Lưu vào MinIO | Ghi audit log |
| 2. Parse metadata | IfcOpenShell | `.ifc` file | `elements`, `element_properties`, `element_quantities` records | Chạy trên Worker IFC |
| 3. Convert Fragments | web-ifc (WASM) hoặc IfcOpenShell | `.ifc` file | `.frag` file | Lưu vào MinIO, TTL cache |
| 4. Generate thumbnail | IfcOpenShell + IfcConvert | `.ifc` file | `.png` thumbnail | Optional, dùng cho listing |

---

## 3. Quản trị BIM Doctor

### 3.1 Cấu trúc Rule

Mỗi BIM Doctor rule được định nghĩa bằng file YAML hoặc JSON, lưu tại `apps/worker-ifc/rules/`. Cấu trúc bắt buộc:

```yaml
# Ví dụ: rule kiểm tra element có tên
id: "BDR-001"
name: "Element must have a name"
description: "Mọi IfcProduct phải có thuộc tính Name không rỗng."
severity: "major"              # critical | major | minor | info
category: "naming"             # naming | spatial | property | geometry | classification
applies_to:                    # Danh sách IfcType áp dụng
  - "IfcWall"
  - "IfcSlab"
  - "IfcDoor"
  - "IfcWindow"
  - "IfcColumn"
  - "IfcBeam"
  - "IfcSpace"
check:
  type: "property_exists"      # property_exists | property_not_empty | property_matches
  target: "Name"               # Tên property cần kiểm tra
  condition: "not_empty"       # not_null | not_empty | matches_regex | in_list
message_template: "Element {global_id} ({ifc_type}) thiếu tên (Name is empty)."
auto_fix: false                # Có thể auto-fix không
fix_suggestion: "Đặt tên cho element trong phần mềm BIM authoring gốc."
references:
  - "IFC4 Documentation — IfcRoot.Name"
  - "ISO 19650 — Naming Convention"
```

### 3.2 Severity Levels

| Level | Ký hiệu | Ý nghĩa | Hành động | Ảnh hưởng Publish |
|-------|---------|---------|-----------|-------------------|
| **Critical** | ❌ | Lỗi nghiêm trọng, dữ liệu sai hoặc thiếu, ảnh hưởng tính toàn vẹn model | Phải sửa trước khi tiếp tục | **Chặn publish** — không thể tạo package |
| **Major** | ⚠️ | Lỗi quan trọng, thiếu dữ liệu cần thiết, ảnh hưởng chất lượng BIM | Nên sửa, cần lý do nếu bỏ qua | Cảnh báo khi publish, không chặn |
| **Minor** | 📋 | Lỗi nhỏ, thiếu dữ liệu không bắt buộc, ảnh hưởng chất lượng phụ | Nên sửa khi có thời gian | Ghi nhận, không cảnh báo |
| **Info** | ℹ️ | Thông tin tham khảo, gợi ý cải thiện, best practice | Tùy chọn | Không ảnh hưởng |

### 3.3 Danh mục Rule tham khảo (MVP: 10–30 rules)

| # | Rule ID | Tên | Category | Severity | Mô tả |
|---|---------|-----|----------|----------|-------|
| 1 | BDR-001 | Element must have a name | naming | major | IfcProduct.Name không được rỗng |
| 2 | BDR-002 | Element name not default | naming | major | Name không được là "default", "unnamed", "object" |
| 3 | BDR-003 | Unique GlobalId | integrity | critical | Không có 2 element trùng GlobalId |
| 4 | BDR-004 | Element assigned to Storey | spatial | critical | Mọi IfcProduct phải thuộc một IfcBuildingStorey |
| 5 | BDR-005 | Building has at least one Storey | spatial | critical | IfcBuilding phải chứa ≥ 1 IfcBuildingStorey |
| 6 | BDR-006 | Wall has Pset_WallCommon | property | major | IfcWall phải có PropertySet Pset_WallCommon |
| 7 | BDR-007 | Door has Pset_DoorCommon | property | major | IfcDoor phải có PropertySet Pset_DoorCommon |
| 8 | BDR-008 | Window has Pset_WindowCommon | property | major | IfcWindow phải có PropertySet Pset_WindowCommon |
| 9 | BDR-009 | Space has area quantity | property | major | IfcSpace phải có BaseQuantities.NetFloorArea |
| 10 | BDR-010 | Space area minimum | geometry | minor | IfcSpace.NetFloorArea ≥ 4 m² (phòng nhỏ nhất) |
| 11 | BDR-011 | Element has material | property | minor | IfcProduct có IfcRelAssociatesMaterial |
| 12 | BDR-012 | Slab has thickness | geometry | major | IfcSlab phải có thuộc tính hoặc quantity Width/Depth |
| 13 | BDR-013 | Wall height positive | geometry | critical | IfcWall height > 0 |
| 14 | BDR-014 | No duplicate element names per storey | naming | minor | Không trùng Name trong cùng Storey |
| 15 | BDR-015 | Project has address | property | info | IfcProject hoặc IfcSite có address information |
| 16 | BDR-016 | Valid IFC schema version | integrity | critical | File phải là IFC2x3, IFC4, hoặc IFC4.3 hợp lệ |
| 17 | BDR-017 | No orphan elements | spatial | major | Element không thuộc spatial structure nào |
| 18 | BDR-018 | Column has Pset_ColumnCommon | property | minor | IfcColumn phải có PropertySet Pset_ColumnCommon |
| 19 | BDR-019 | Beam has Pset_BeamCommon | property | minor | IfcBeam phải có PropertySet Pset_BeamCommon |
| 20 | BDR-020 | Element has description | naming | info | IfcProduct.Description không rỗng |

### 3.4 Issue Lifecycle

Mỗi issue được tạo từ BIM Doctor (hoặc manual) và đi qua các trạng thái sau:

```mermaid
stateDiagram-v2
    [*] --> OPEN: BIM Doctor phát hiện lỗi
    OPEN --> ASSIGNED: BIM Manager gán cho Designer
    ASSIGNED --> IN_PROGRESS: Designer bắt đầu sửa
    IN_PROGRESS --> RESOLVED: Designer đánh dấu đã sửa
    RESOLVED --> VERIFIED: BIM Manager xác nhận
    VERIFIED --> CLOSED: Issue hoàn thành
    RESOLVED --> REOPENED: BIM Manager phát hiện chưa sửa đúng
    REOPENED --> ASSIGNED: Gán lại
```

| Trạng thái | Actor chuyển | Điều kiện | Ghi chú |
|-----------|-------------|-----------|---------|
| `OPEN` | System (BIM Doctor) | Rule check fail | Tự động tạo khi chạy BIM Doctor |
| `ASSIGNED` | BIM Manager | Chọn người xử lý | Gắn `assignee_id` |
| `IN_PROGRESS` | Designer/Assignee | Accept assignment | Bắt đầu sửa |
| `RESOLVED` | Designer/Assignee | Đã sửa trong model mới | Gắn `resolved_in_version` |
| `VERIFIED` | BIM Manager | Chạy lại BIM Doctor, rule pass | BIM Doctor tự verify khi re-check |
| `CLOSED` | System hoặc BIM Manager | Verified hoàn tất | Final state |
| `REOPENED` | BIM Manager | Rule vẫn fail sau re-check | Quay lại ASSIGNED |

### 3.5 BCF Interoperability

| Thành phần BCF | Mapping trong AiCAD | Ghi chú |
|---------------|---------------------|---------|
| Topic | `Issue` record | 1:1 mapping, title = issue message |
| Viewpoint | Camera state + highlighted elements | Lưu camera position, direction, highlighted GlobalIds |
| Snapshot | PNG screenshot | Capture từ viewer tại thời điểm tạo issue |
| Comment | Issue comments | Thread comments trên issue |
| Status | Issue status | Mapping BCF status ↔ AiCAD issue status |

Export/import BCF hỗ trợ **BCF XML 2.1** và **BCF API 3.0** (JSON).

---

## 4. Quản trị AI Safety

### 4.1 Nguyên tắc AI Safety

| # | Nguyên tắc | Chi tiết | Cơ chế thực thi |
|---|-----------|----------|-----------------|
| 1 | **AI read-only mặc định** | AI chỉ đọc dữ liệu từ database và tools. Không được sửa, tạo, hoặc xóa element trên model production. | AI tools chỉ có query (SELECT). Không có tool nào thực hiện INSERT/UPDATE/DELETE trên model data. |
| 2 | **Preview trước mọi action** | Mọi AI action có side-effect (tạo phương án, tạo báo cáo, suggest fix) phải có bước preview trước khi commit. | Frontend hiển thị preview overlay. User phải click "Approve" để tiến hành. |
| 3 | **Human approval bắt buộc** | Không có AI action nào được commit tự động. Mọi action cần human review và explicit approval. | `AIAction` table có status machine, không có transition nào skip `PENDING_APPROVAL`. |
| 4 | **Audit log đầy đủ** | Mọi AI interaction (prompt, response, tool calls, approval/rejection) đều được ghi log. | `AISession` + `AIAction` tables. Không xóa được. Admin đọc toàn bộ. |
| 5 | **Reference bắt buộc** | Mọi câu trả lời AI về model phải có reference: GlobalId, IssueId, RuleId, hoặc query result. | System prompt enforce. Tool response format include references. |
| 6 | **Không tư vấn pháp lý** | AI không đưa ra kết luận cuối cùng về tuân thủ quy chuẩn xây dựng, pháp luật, hoặc tiêu chuẩn kỹ thuật. | System prompt forbidden. Response phải ghi disclaimer nếu liên quan đến quy chuẩn. |
| 7 | **Không chạy code tự do** | LLM output không được execute trực tiếp trong backend production. Nếu cần dynamic code, phải chạy trong sandbox riêng. | Không có `eval()`, `exec()`, hoặc dynamic code execution trong AI pipeline. |

### 4.2 AI Action States

```mermaid
stateDiagram-v2
    [*] --> DRAFT: AI tạo action
    DRAFT --> PREVIEW: User xem preview
    PREVIEW --> PENDING_APPROVAL: User submit để approve
    PENDING_APPROVAL --> APPROVED: BIM Manager approve
    PENDING_APPROVAL --> REJECTED: BIM Manager reject
    APPROVED --> COMMITTED: System commit vào model
    COMMITTED --> ROLLED_BACK: Rollback nếu cần
    REJECTED --> [*]
    ROLLED_BACK --> [*]
```

| Trạng thái | Ai chuyển | Điều kiện | Dữ liệu lưu |
|-----------|----------|-----------|-------------|
| `DRAFT` | AI Worker | LLM generate xong action | `action_type`, `action_data` (JSON), `ai_session_id` |
| `PREVIEW` | Frontend | User click "Preview" | `preview_data` (geometry/diff preview) |
| `PENDING_APPROVAL` | User (Designer) | User click "Submit for Approval" | `submitted_at`, `submitted_by` |
| `APPROVED` | BIM Manager | Review và approve | `approved_by`, `approved_at`, `approval_note` |
| `REJECTED` | BIM Manager | Review và reject | `rejected_by`, `rejected_at`, `rejection_reason` |
| `COMMITTED` | System | Auto-commit sau approve | `committed_version_id`, `committed_at` |
| `ROLLED_BACK` | BIM Manager | Rollback action đã commit | `rolled_back_by`, `rolled_back_at`, `rollback_reason` |

### 4.3 AI Tools — Phạm vi cho phép

| Tool | Loại | Mô tả | Side-effect |
|------|------|-------|-------------|
| `query_elements` | Read-only | Truy vấn elements theo filter (IfcType, Storey, Name pattern) | Không |
| `get_properties` | Read-only | Đọc property sets của element theo GlobalId | Không |
| `get_quantities` | Read-only | Đọc quantities của element theo GlobalId | Không |
| `list_issues` | Read-only | Liệt kê issues theo filter (severity, status, rule_id) | Không |
| `explain_issue` | Read-only | Giải thích chi tiết issue: rule, affected elements, fix suggestion | Không |
| `create_report` | Write (draft) | Tạo báo cáo tổng hợp từ model data + issues | Tạo draft report, cần approval |
| `generate_options` | Write (draft) | Tạo layout options cho Option Explorer | Tạo draft DesignOption[], cần approval |
| `suggest_fix` | Write (draft) | Gợi ý cách sửa issue | Tạo draft suggestion, cần approval nếu auto-apply |

### 4.4 System Prompt — Các ràng buộc bắt buộc

System prompt cho AI BIM Assistant phải chứa các ràng buộc sau (không được bỏ):

```
BẮT BUỘC:
1. Trả lời bằng tiếng Việt. Thuật ngữ BIM/CAD giữ nguyên tiếng Anh.
2. Mọi câu trả lời về model PHẢI có reference: GlobalId, IssueId, RuleId, hoặc trích dẫn query result.
3. KHÔNG đưa ra kết luận cuối cùng về tuân thủ quy chuẩn xây dựng hoặc pháp luật. Ghi rõ: "Đây là kết quả kiểm tra tham khảo, không thay thế đánh giá chuyên môn."
4. KHÔNG sửa, tạo, hoặc xóa element trên model production. Chỉ read-only.
5. Nếu user yêu cầu thao tác ngoài phạm vi tool, trả lời: "Tôi chỉ có thể [liệt kê khả năng]. Thao tác này cần thực hiện trong phần mềm BIM authoring."
6. KHÔNG fabricate dữ liệu. Nếu không tìm thấy kết quả, trả lời: "Không tìm thấy dữ liệu phù hợp."
```

---

## 5. Quản trị Model Version

### 5.1 State Machine

```mermaid
stateDiagram-v2
    [*] --> UPLOADED: User upload IFC
    UPLOADED --> PROCESSING: Worker bắt đầu parse
    PROCESSING --> READY: Parse thành công
    PROCESSING --> FAILED: Parse lỗi
    READY --> CHECKING: BIM Doctor bắt đầu
    CHECKING --> CHECKED: Check hoàn tất
    CHECKING --> FAILED: Check lỗi hệ thống
    CHECKED --> PUBLISHING: User tạo package
    PUBLISHING --> PUBLISHED: Package hoàn tất
    PUBLISHING --> FAILED: Package lỗi
    FAILED --> [*]
    PUBLISHED --> [*]
```

### 5.2 Nguyên tắc versioning

| # | Nguyên tắc | Chi tiết |
|---|-----------|----------|
| 1 | **Immutable versions** | Sau khi tạo, `ModelVersion` record không được UPDATE (trừ status transition). File IFC trên storage không được overwrite. |
| 2 | **Version number auto-increment** | Mỗi upload mới trong project tạo version mới: v1, v2, v3... Không có version 0. |
| 3 | **Rollback by version** | Muốn "rollback" = set active version về version cũ. Version mới vẫn tồn tại trong database. |
| 4 | **Active version** | Mỗi project có 1 `active_version`. Viewer, Inspector, BIM Doctor mặc định load active version. |
| 5 | **Concurrent versions** | Cho phép nhiều version tồn tại. So sánh version (diff) là tính năng phase sau. |
| 6 | **Cascade relationships** | Issues gắn vào version cụ thể. Khi chuyển active version, issues của version cũ vẫn hiển thị (read-only). |

### 5.3 Storage layout

```
MinIO/S3 Bucket: aicad-models
├── projects/
│   ├── {project_id}/
│   │   ├── versions/
│   │   │   ├── {version_id}/
│   │   │   │   ├── model.ifc          # IFC gốc (immutable)
│   │   │   │   ├── model.frag         # Fragments cache
│   │   │   │   ├── thumbnail.png      # Preview image
│   │   │   │   └── metadata.json      # Parse metadata cache
│   │   │   └── {version_id_2}/
│   │   │       └── ...
│   │   └── packages/
│   │       ├── {package_id}/
│   │       │   ├── package.zip        # Published package
│   │       │   └── manifest.json      # Package manifest
│   │       └── ...
│   └── ...
```

---

## 6. Tuân thủ License

### 6.1 Nguyên tắc tổng quan

- Kiểm tra license **trước khi** sử dụng bất kỳ repo/package nào.
- **AGPL/GPL repos**: Chỉ dùng để nghiên cứu (study), không merge code vào core nếu sản phẩm đóng mã nguồn.
- **MPL-2.0**: Sử dụng được, nhưng cẩn thận file-level copyleft — file sửa đổi phải giữ MPL-2.0.
- **MIT/Apache-2.0**: Sử dụng tự do, chỉ cần giữ license notice.
- **LGPL**: Backend service gọi qua API/CLI thì OK. Không link static vào binary.

### 6.2 Ma trận License — 19 Repos

| # | Repo | License | Dùng trong core? | Ghi chú |
|---|------|---------|-----------------|---------|
| 1 | ThatOpen/engine_components | MIT | ✅ Có | Viewer engine chính, MIT toàn bộ |
| 2 | ThatOpen/engine_fragment | MIT | ✅ Có | Fragment loader, MIT toàn bộ |
| 3 | ThatOpen/web-ifc | MPL-2.0 | ✅ Có | WASM IFC parser, cẩn thận file-level copyleft |
| 4 | IfcOpenShell/IfcOpenShell | LGPL-3.0 (core) | ✅ Backend service | Gọi qua CLI/API, không link static |
| 5 | IfcOpenShell/ifctester | LGPL-3.0 | ✅ Backend service | IDS validation, gọi qua Python import |
| 6 | IfcOpenShell/ifcpatch | LGPL-3.0 | ✅ Backend service | IFC patching, gọi qua Python import |
| 7 | IfcOpenShell/bcf | LGPL-3.0 | ✅ Backend service | BCF read/write, gọi qua Python import |
| 8 | buildingSMART/IDS | CC-BY-SA-4.0 | ✅ Spec reference | Schema/spec tham chiếu |
| 9 | buildingSMART/BCF-API | CC-BY-SA-4.0 | ✅ Spec reference | API spec tham chiếu |
| 10 | IFC Bonsai MCP | GPL-3.0 | ❌ Study only | Nghiên cứu MCP pattern, không merge code |
| 11 | Text2BIM | Kiểm tra repo | ⚠️ Cần verify | Nghiên cứu text-to-BIM pattern |
| 12 | Speckle/speckle-server | Apache-2.0 | ⚠️ Study/reference | Nghiên cứu pattern collaboration, không merge trực tiếp |
| 13 | Maker.js | Apache-2.0 | ✅ Có | 2D CAD overlay, Apache thoải mái |
| 14 | JSCAD/OpenJSCAD | MIT | ✅ Có (phase sau) | Parametric 3D, MIT toàn bộ |
| 15 | Replicad | MIT | ✅ Có (phase sau) | BREP modeling, MIT toàn bộ |
| 16 | xeokit-sdk | AGPL-3.0 | ❌ Study only | Viewer alternative, AGPL không dùng trong core |
| 17 | BIMserver | AGPL-3.0 | ❌ Study only | Server pattern, AGPL không dùng trong core |
| 18 | FreeCAD | LGPL-2.1 | ❌ Study only | Desktop CAD, không liên quan trực tiếp |
| 19 | LibreCAD | GPL-2.0 | ❌ Study only | 2D CAD, GPL không dùng trong core |

### 6.3 Quy trình thêm dependency mới

Trước khi thêm bất kỳ production dependency nào, phải trả lời đủ 4 câu hỏi:

| # | Câu hỏi | Yêu cầu |
|---|---------|---------|
| 1 | **Tradeoff** | Thư viện giải quyết gì mà code tự viết không hợp lý? |
| 2 | **License** | License tương thích? AGPL/GPL → chặn. MPL-2.0 → cẩn thận. MIT/Apache → OK. |
| 3 | **Chi phí vận hành** | Bundle size, maintenance status, breaking change history, last release date? |
| 4 | **Phương án thay thế** | Có alternative nhẹ hơn hoặc built-in không? |

Nếu không trả lời đủ → không thêm. Ghi lý do vào ADR (`.reporting/adr/`).

---

## 7. Quản trị Publish Package

### 7.1 Publish Gate — Điều kiện publish

| # | Điều kiện | Loại | Hành động khi vi phạm |
|---|----------|------|----------------------|
| 1 | Không còn critical issue OPEN | **Hard block** | ❌ Chặn hoàn toàn. Không cho tạo package. Hiển thị danh sách critical issues cần resolve. |
| 2 | Model đã ở trạng thái CHECKED | **Hard block** | ❌ Chặn. Yêu cầu chạy BIM Doctor trước. |
| 3 | Không còn major issue OPEN | **Soft warning** | ⚠️ Cảnh báo, cho phép publish nếu user acknowledge. |
| 4 | Manifest metadata đầy đủ | **Hard block** | ❌ Chặn. Yêu cầu điền project name, version, author. |

### 7.2 Manifest Structure

```json
{
  "schema_version": "1.0.0",
  "package_id": "pkg_abc123",
  "project": {
    "id": "prj_xyz789",
    "name": "Chung cư Đà Nẵng",
    "description": "Mô hình kiến trúc chung cư 15 tầng"
  },
  "model_version": {
    "id": "ver_def456",
    "version_number": 3,
    "ifc_schema": "IFC4",
    "element_count": 1560,
    "file_size_bytes": 52428800
  },
  "quality_summary": {
    "total_rules": 30,
    "passed": 28,
    "failed": 2,
    "critical_open": 0,
    "major_open": 1,
    "minor_open": 1
  },
  "published_by": {
    "user_id": "usr_001",
    "name": "Nguyễn Văn A",
    "role": "BIM Manager"
  },
  "published_at": "2026-05-21T15:30:00+07:00",
  "checksum": {
    "algorithm": "sha256",
    "value": "a1b2c3d4e5f6..."
  },
  "files": [
    { "path": "model.ifc", "size_bytes": 52428800, "type": "ifc_model" },
    { "path": "model.frag", "size_bytes": 12582912, "type": "fragments" },
    { "path": "bim_doctor_report.json", "size_bytes": 45200, "type": "quality_report" },
    { "path": "issues.json", "size_bytes": 12800, "type": "issue_list" },
    { "path": "issues.bcf", "size_bytes": 89600, "type": "bcf_export" },
    { "path": "thumbnail.png", "size_bytes": 204800, "type": "thumbnail" }
  ]
}
```

### 7.3 Audit Log cho Publish

Mọi thao tác publish đều ghi audit log với đầy đủ thông tin:

| Field | Mô tả | Ví dụ |
|-------|-------|-------|
| `action` | Loại thao tác | `PUBLISH_PACKAGE` |
| `actor_id` | Người thực hiện | `usr_001` |
| `actor_role` | Vai trò | `BIM Manager` |
| `project_id` | Dự án | `prj_xyz789` |
| `model_version_id` | Version model | `ver_def456` |
| `package_id` | Package tạo ra | `pkg_abc123` |
| `timestamp` | Thời điểm | `2026-05-21T15:30:00+07:00` |
| `quality_snapshot` | Snapshot kết quả BIM Doctor tại thời điểm publish | JSON summary |
| `metadata` | Thông tin bổ sung | Checksum, file count, total size |

---

## 8. Guardrail cho AI

### 8.1 Tổng hợp Guardrails

```mermaid
flowchart TD
    A["User gửi câu hỏi/yêu cầu"] --> B{"Loại request?"}
    B -- "Hỏi về model" --> C["Tool calling:\nquery_elements\nget_properties\nlist_issues"]
    B -- "Yêu cầu tạo/sửa" --> D{"Read-only\nmode?"}
    B -- "Hỏi quy chuẩn" --> E["Trả lời + Disclaimer:\nĐây là tham khảo,\nkhông thay thế\nđánh giá chuyên môn"]
    
    C --> F["Response + References\n(GlobalId, IssueId, RuleId)"]
    
    D -- "Có (default)" --> G["Từ chối:\nChỉ hỗ trợ đọc dữ liệu.\nThao tác sửa cần thực hiện\ntrong phần mềm BIM."]
    D -- "Không (authoring mode)" --> H["Tạo DRAFT action\n→ Preview\n→ Approval\n→ Commit"]
    
    F --> I["Audit Log"]
    G --> I
    H --> I
    E --> I
```

### 8.2 Bảng tổng hợp các ràng buộc

| # | Ràng buộc | Cơ chế | Mức độ |
|---|----------|--------|--------|
| 1 | AI chỉ dùng dữ liệu từ database và tools đã đăng ký | Tool calling pattern — LLM chỉ gọi được tools có schema | **Cứng** — vi phạm = bug |
| 2 | AI không fabricate dữ liệu model | System prompt + tool response validation | **Cứng** — vi phạm = bug |
| 3 | AI không đưa kết luận cuối cùng về quy chuẩn xây dựng | System prompt + disclaimer template | **Cứng** — vi phạm = bug |
| 4 | Mọi AI action side-effect cần human approval | `AIAction` state machine, không có auto-commit | **Cứng** — vi phạm = security issue |
| 5 | AI response phải có reference khi nói về model | System prompt enforce + response format check | **Mềm** — cảnh báo nếu thiếu |
| 6 | AI audit log không được xóa | Database constraint, no DELETE permission | **Cứng** — vi phạm = compliance issue |
| 7 | AI không chạy dynamic code trong production | No `eval()`/`exec()` trong AI pipeline code | **Cứng** — vi phạm = security issue |
| 8 | AI prompt/response tổng hợp ≤ context limit | Token counting trước khi gửi LLM | **Kỹ thuật** — truncate nếu vượt |
| 9 | AI response timeout ≤ 30 giây | Timeout config trên API gateway | **Kỹ thuật** — trả lỗi nếu timeout |
| 10 | AI không truy cập file system trực tiếp | Tool không có file system access, chỉ qua DB/MinIO API | **Cứng** — vi phạm = security issue |
