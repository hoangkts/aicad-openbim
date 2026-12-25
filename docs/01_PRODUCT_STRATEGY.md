# 01 — Chiến lược sản phẩm (Product Strategy)

> Ngày cập nhật: 2026-05-21.

---

## Mục lục

1. [Tuyên bố tầm nhìn](#1-tuyên-bố-tầm-nhìn)
2. [Kết quả cần đạt trong 12 tháng](#2-kết-quả-cần-đạt-trong-12-tháng)
3. [Nhóm người dùng](#3-nhóm-người-dùng)
4. [Lớp sản phẩm](#4-lớp-sản-phẩm)
5. [Năm nguyên tắc sản phẩm](#5-năm-nguyên-tắc-sản-phẩm)
6. [Định vị khác biệt](#6-định-vị-khác-biệt)
7. [Ranh giới không làm](#7-ranh-giới-không-làm)
8. [Phân tích bốn màn hình tham chiếu](#8-phân-tích-bốn-màn-hình-tham-chiếu)

---

## 1. Tuyên bố tầm nhìn

**AiCAD Web OpenBIM Studio** là nền tảng CAD/BIM trên Web dành cho ngành xây dựng Việt Nam.

AiCAD **không** thay thế AutoCAD, Revit hay Vectorworks. Thay vào đó, AiCAD đi theo hướng **OpenBIM Web Platform** — một không gian làm việc trên trình duyệt nơi các bên liên quan có thể:

- **Xem mô hình** IFC 3D/2D trực tiếp trên Web mà không cần cài phần mềm.
- **Kiểm tra chất lượng BIM** bằng bộ quy tắc BIM Doctor configurable.
- **Quản lý issue** theo chuẩn BCF, gắn issue vào element cụ thể trong model.
- **Publish hồ sơ** thiết kế dưới dạng package có kiểm soát chất lượng.
- **AI hỏi đáp** về model: truy vấn element, đọc property, liệt kê issue, tạo báo cáo tiếng Việt.
- **AI tạo phương án** thiết kế: từ brief → nhiều layout options → so sánh → chọn → commit.

Sản phẩm hướng đến cảm giác sử dụng giống ứng dụng CAD/BIM chuyên nghiệp (model tree, inspector, section plane, measurement) nhưng triển khai hoàn toàn trên nền web, dữ liệu mở IFC, và quy trình cộng tác nhiều bên.

---

## 2. Kết quả cần đạt trong 12 tháng

| # | Kết quả | Mô tả chi tiết | Tiêu chí đo lường |
|---|---------|----------------|--------------------|
| 1 | Upload & xem IFC trên Web | Người dùng upload file IFC 50–100 MB, hệ thống convert sang Fragments, viewer render 3D/2D, model tree hiển thị đúng cây phân cấp | File ≤ 100 MB load xong trong ≤ 60 giây, viewer tương tác mượt ≥ 30 FPS trên Chrome desktop |
| 2 | BIM Doctor kiểm tra chất lượng | Bộ 10–30 rules kiểm tra chất lượng mô hình IFC: thiếu tên, thiếu storey, GlobalId trùng, thiếu property bắt buộc, geometry validation | Mỗi rule có YAML definition, test fixture, severity level (critical/major/minor/info) |
| 3 | Issue management theo BCF | Issue gắn vào element qua GlobalId, có viewpoint snapshot, trạng thái lifecycle đầy đủ, export/import BCF XML | ≥ 90% issue tạo từ BIM Doctor có đúng GlobalId và viewpoint |
| 4 | AI read-only assistant | AI BIM Assistant trả lời câu hỏi về model bằng tool calling: truy vấn elements, đọc properties, liệt kê issues | Mọi câu trả lời có reference (GlobalId, IssueId, RuleId). AI không sửa model. Audit log đầy đủ |
| 5 | Publish package cơ bản | Đóng gói model + issues + metadata thành ZIP, có manifest, publish gate (chặn khi còn critical issue) | Publish thành công chỉ khi 0 critical issues open. Package có audit trail |
| 6 | Audit log toàn diện | Mọi thao tác thay đổi (upload, check, AI action, publish, approve) đều ghi audit log | 100% thao tác có audit log với who/what/when/before/after |

---

## 3. Nhóm người dùng

| # | Nhóm | Vai trò trong hệ thống | Hành trình chính | Tần suất sử dụng |
|---|------|------------------------|------------------|-------------------|
| 1 | **BIM Manager / QA** | Quản lý chất lượng mô hình, vận hành quy trình kiểm tra | Upload model → chạy BIM Doctor → review issues → assign → verify fix → publish package | Hàng ngày, là người dùng chính |
| 2 | **Kiến trúc sư / Designer** | Thiết kế, xem model, dùng AI hỗ trợ | Mở model → xem 3D → inspect element → hỏi AI → tạo phương án → submit draft | Hàng ngày khi có dự án |
| 3 | **Chủ đầu tư / Reviewer** | Duyệt mô hình, review issue, phê duyệt | Nhận link → xem model public → review issue list → comment → approve/reject | Hàng tuần, theo milestone |
| 4 | **AI Engineer / Developer** | Cấu hình hệ thống, mở rộng tính năng | Cấu hình AI tools → viết rules → quản lý pipeline → monitor logs | Khi phát triển tính năng mới |

---

## 4. Lớp sản phẩm

AiCAD được xây dựng theo **5 lớp giá trị**, mỗi lớp phải ổn định trước khi mở lớp tiếp theo:

```mermaid
flowchart LR
    A["🔍 BIM Viewer\n(Xem mô hình)"] --> B["🏥 BIM Doctor\n(Kiểm tra chất lượng)"]
    B --> C["🤖 AI Assistant\n(Hỏi đáp AI)"]
    C --> D["💡 Option Explorer\n(Tạo phương án)"]
    D --> E["✏️ CAD Authoring\n(Vẽ/sửa trực tiếp)"]

    style A fill:#e3f2fd,stroke:#1565c0,color:#0d47a1
    style B fill:#fce4ec,stroke:#c62828,color:#b71c1c
    style C fill:#f3e5f5,stroke:#6a1b9a,color:#4a148c
    style D fill:#fff3e0,stroke:#e65100,color:#bf360c
    style E fill:#e8f5e9,stroke:#2e7d32,color:#1b5e20
```

| Lớp | Module | Trạng thái MVP | Phụ thuộc |
|-----|--------|---------------|-----------|
| Lớp 1 | **BIM Viewer** — Upload IFC, convert Fragments, render 3D/2D, model tree, select/hide/isolate, section, measurement | ✅ MVP | Không |
| Lớp 2 | **BIM Doctor** — Rule engine YAML, chạy 10–30 rules, issue table, severity, focus element, BCF export | ✅ MVP | Lớp 1 |
| Lớp 3 | **AI Assistant** — Chat, tool calling (query_elements, get_properties, list_issues), RAG, báo cáo tiếng Việt | ✅ MVP (read-only) | Lớp 1 + 2 |
| Lớp 4 | **Option Explorer** — Brief → 3–5 layout options → điểm số → preview overlay → approve → draft version | ⏳ Phase sau | Lớp 1 + 3 |
| Lớp 5 | **CAD Authoring** — create_wall/space/slab/door/window, preview, commit version, export IFC | ⏳ Phase sau | Lớp 1 + 2 + 4 |

> **Nguyên tắc**: Không mở lớp N+1 nếu lớp N chưa ổn định. Viewer phải xem đúng trước khi Doctor kiểm tra. Doctor phải kiểm tra đúng trước khi AI trả lời. AI phải trả lời đúng trước khi tạo phương án. Phương án phải preview đúng trước khi cho authoring.

---

## 5. Năm nguyên tắc sản phẩm

| # | Nguyên tắc | Tuyên bố | Hệ quả thực thi |
|---|-----------|----------|-----------------|
| 1 | **IFC-first** | IFC là dữ liệu chuẩn cho MVP. RVT/DWG đi qua adapter hoặc connector ở giai đoạn sau, không đưa vào MVP. | Mọi pipeline (upload, parse, check, export) chỉ xử lý IFC. Không có code path nào xử lý format khác trong MVP. |
| 2 | **AI-first** | AI không chỉ là chatbot. AI có tool schema, preview, approval, audit và rollback. | Mọi AI action phải qua: schema validation → rule validation → preview → human approval → audit log. AI không commit trực tiếp. |
| 3 | **BIM Doctor-first** | Kiểm tra chất lượng dữ liệu/model là năng lực lõi, không phải tính năng phụ. | BIM Doctor có UI riêng, rules configurable, issue lifecycle đầy đủ. Publish bị chặn khi còn critical issue. |
| 4 | **Collaboration-first** | Issue, BCF, publish package, audit log, share link và phân quyền là trọng tâm. | RBAC 5 vai trò. Issue theo BCF standard. Publish package có manifest và gate. Mọi thao tác có audit trail. |
| 5 | **Authoring-after-review** | Tạo/sửa BIM trực tiếp trên Web chỉ mở khi viewer, checker và versioning đã ổn định. | CAD Authoring nằm ở Lớp 5, chỉ phát triển sau khi Lớp 1–3 đã stable. Model versioning bắt buộc trước authoring. |

---

## 6. Định vị khác biệt

| Tiêu chí | BIM Viewer thông thường | AiCAD Web OpenBIM Studio |
|----------|------------------------|--------------------------|
| **Dữ liệu đầu vào** | Nhiều format (IFC, RVT, DWG, DXF...) | IFC-first, tập trung làm đúng một format |
| **Kiểm tra chất lượng** | Không có hoặc rất cơ bản | BIM Doctor tích hợp, 10–30 rules, configurable YAML, severity levels |
| **Issue management** | Không có hoặc tách rời | Tích hợp sâu: issue gắn GlobalId, BCF standard, viewpoint, lifecycle |
| **AI hỗ trợ** | Không có | AI Assistant với tool calling, truy vấn model trực tiếp, báo cáo tiếng Việt |
| **Tạo phương án** | Không có | Option Explorer: brief → multi-option → score → preview → approve |
| **Publish workflow** | Download file | Package ZIP + manifest + publish gate + audit log |
| **Model versioning** | Overwrite file | Mỗi thay đổi tạo version mới, rollback by version |
| **Ngôn ngữ** | Tiếng Anh | Giao diện và AI đều hỗ trợ tiếng Việt |
| **Triển khai** | Desktop hoặc cloud vendor-lock | Web-native, Docker, self-host hoặc cloud |
| **CAD/BIM authoring** | Không có | Phase sau: vẽ tường, sàn, cửa trên Web, commit version, export IFC |

---

## 7. Ranh giới không làm

> Các ranh giới sau là cứng và không được vi phạm dưới bất kỳ hình thức nào — kể cả trong copy giao diện, marketing, hoặc khi AI trả lời.

| # | AiCAD KHÔNG phải là | Lý do |
|---|---------------------|-------|
| 1 | **Phần mềm thay thế hoàn toàn AutoCAD / Revit / Vectorworks** | AiCAD là nền tảng cộng tác và kiểm tra, không phải công cụ authoring toàn diện. CAD Authoring chỉ là lớp bổ sung ở phase sau. |
| 2 | **Công cụ xác nhận quy chuẩn xây dựng chính thức** | AiCAD kiểm tra theo rules configurable, không phải cơ quan có thẩm quyền xác nhận pháp lý. Kết quả BIM Doctor mang tính tham khảo. |
| 3 | **Nền tảng AI tự động sửa model production không cần approval** | Mọi AI action phải qua human approval. AI chỉ read-only mặc định. Không có chế độ "AI tự sửa" trên model production. |
| 4 | **Công cụ tính toán kết cấu / MEP** | AiCAD không thực hiện tính toán kỹ thuật chuyên ngành (structural analysis, MEP sizing, load calculation). |
| 5 | **Hệ thống quản lý dự án xây dựng (PM tool)** | AiCAD quản lý model và issue, không quản lý tiến độ, nhân sự, chi phí, hợp đồng. |

---

## 8. Phân tích bốn màn hình tham chiếu

### 8.1 Start Center (Project Hub)

**Mục đích**: Điểm khởi đầu khi người dùng mở ứng dụng. Hiển thị danh sách dự án, truy cập nhanh, và trạng thái hệ thống.

```
┌─────────────────────────────────────────────────────────────────────┐
│  AiCAD Web OpenBIM Studio                          [User] [Settings]│
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  ┌─── Dự án gần đây ──────────────────────────────────────────┐    │
│  │  📁 Chung cư Đà Nẵng        ✅ CHECKED    2h trước        │    │
│  │  📁 Biệt thự Hội An         🔄 PROCESSING  5h trước       │    │
│  │  📁 Văn phòng Sài Gòn       ⚠️ 3 issues    1 ngày trước   │    │
│  └────────────────────────────────────────────────────────────┘    │
│                                                                     │
│  ┌─── Quick Actions ──────────┐  ┌─── Engine Health ──────────┐   │
│  │  📤 Upload IFC             │  │  🟢 API: healthy            │   │
│  │  📋 Tạo dự án từ template  │  │  🟢 Worker IFC: 2/2 ready  │   │
│  │  🤖 Hỏi AI nhanh          │  │  🟢 Worker AI: 1/1 ready   │   │
│  └────────────────────────────┘  │  🟢 Storage: 45% used      │   │
│                                   └────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────┘
```

**Thành phần chính**:

| Thành phần | Chức năng | Dữ liệu hiển thị |
|-----------|-----------|-------------------|
| Dự án gần đây | Danh sách project đã mở, sắp xếp theo thời gian | Tên, trạng thái model, số issue open, last modified |
| Quick Actions | Các thao tác nhanh không cần vào dự án | Upload IFC, tạo project, AI quick query |
| Engine Health | Trạng thái các service backend | API, Worker IFC, Worker AI, Storage usage |
| Search | Tìm kiếm project, model, element | Full-text search qua Meilisearch |

---

### 8.2 CAD/BIM Workspace

**Mục đích**: Màn hình làm việc chính — nơi người dùng xem, kiểm tra, và tương tác với mô hình BIM.

```
┌───────────────────────────────────────────────────────────────────────────┐
│  Toolbar: [Select] [Hide] [Isolate] [Section] [Measure] [Ghost] [Reset] │
├──────────┬──────────────────────────────────────┬─────────────────────────┤
│ Model    │                                      │ Inspector               │
│ Tree     │                                      │ ┌─────────────────────┐ │
│ ─────    │          3D / 2D Viewer               │ │ General  │ BIM     │ │
│ 📁Site   │                                      │ │ Geometry │ Quality │ │
│  📁Bldg  │      (ThatOpen Components +          │ │ AI       │         │ │
│   📁F1   │       Fragments renderer)            │ ├─────────────────────┤ │
│    🧱Wall│                                      │ │ Name: Wall-01       │ │
│    🧱Wall│                                      │ │ GlobalId: 3x7K...   │ │
│    🚪Door│                                      │ │ IfcType: IfcWall    │ │
│   📁F2   │                                      │ │ Storey: 1F          │ │
│    🧱Wall│                                      │ │ Area: 25.4 m²       │ │
│    🪟Win │                                      │ │ Volume: 5.08 m³     │ │
│          │                                      │ │ ⚠️ 1 issue          │ │
├──────────┤                                      ├─────────────────────────┤
│ BIM      │                                      │ AI Assistant            │
│ Doctor   │                                      │ ┌─────────────────────┐ │
│ ─────    │                                      │ │ 🤖 "Tường Wall-01  │ │
│ ✅ 24/30 │                                      │ │ thiếu Pset_WallCom │ │
│ ⚠️ 4     │                                      │ │ mon. Có 3 tường     │ │
│ ❌ 2     │                                      │ │ cùng lỗi."         │ │
│          │                                      │ ├─────────────────────┤ │
│ [Run]    │                                      │ │ > Hỏi AI...        │ │
│ [Export] │                                      │ │ [Gửi]              │ │
└──────────┴──────────────────────────────────────┴─────────────────────────┘
│  Status: Model v3 · CHECKED · 156 elements · 2 critical issues           │
└───────────────────────────────────────────────────────────────────────────┘
```

**Layout nguyên tắc**: Model tree bên trái · Viewer giữa · Inspector bên phải · Status bar dưới. BIM Doctor và AI Assistant dưới panel trái/phải, có thể toggle.

**Các tab trong Inspector**:

| Tab | Nội dung | Dữ liệu |
|-----|----------|---------|
| General | Thông tin cơ bản element | Name, GlobalId, IfcType, Storey, description |
| Geometry | Số liệu hình học | Bounding box, area, volume, length, coordinates |
| BIM | Property sets và quantities | Tất cả Psets, BaseQuantities từ IFC |
| Quality | Kết quả BIM Doctor cho element | Issues liên quan, severity, rule reference |
| AI | AI insight cho element | AI-generated summary, related issues, suggestions |

---

### 8.3 AIArch Option Explorer

**Mục đích**: Tạo và so sánh nhiều phương án thiết kế từ brief bằng AI, trước khi chọn phương án tối ưu.

```
┌───────────────────────────────────────────────────────────────────────────┐
│  AIArch Option Explorer                                    [← Workspace] │
├───────────────┬───────────────────────────────────────────────────────────┤
│ Design Brief  │  Options (3/5)                                           │
│ ──────────    │  ┌─────────────┬─────────────┬─────────────┐            │
│ Loại: Căn hộ │  │  Option A   │  Option B   │  Option C   │            │
│ DT: 85 m²    │  │  ┌───────┐  │  ┌───────┐  │  ┌───────┐  │            │
│ Phòng: 2PN   │  │  │ Floor │  │  │ Floor │  │  │ Floor │  │            │
│ + 1 WC       │  │  │ Plan  │  │  │ Plan  │  │  │ Plan  │  │            │
│ + Bếp mở     │  │  │ View  │  │  │ View  │  │  │ View  │  │            │
│ + Ban công    │  │  └───────┘  │  └───────┘  │  └───────┘  │            │
│               │  │             │             │             │            │
│ Ràng buộc:   │  │ Score: 82   │ Score: 78   │ Score: 85   │            │
│ - QCVN       │  │ Area:  84m² │ Area:  86m² │ Area:  85m² │            │
│ - Thông gió  │  │ Rooms: 2+1  │ Rooms: 2+1  │ Rooms: 2+1  │            │
│ - Ánh sáng   │  │ Light: ★★★  │ Light: ★★☆  │ Light: ★★★  │            │
│               │  │ Wind:  ★★☆  │ Wind:  ★★★  │ Wind:  ★★★  │            │
│ [Generate]   │  │             │             │             │            │
│ [Reset]      │  │ [Preview]   │ [Preview]   │ [✅ Chọn]   │            │
└───────────────┴──┴─────────────┴─────────────┴─────────────┘────────────┘
```

**Quy trình**:

```mermaid
flowchart LR
    A["📝 Nhập Brief"] --> B["🤖 AI Generate\n3-5 Options"]
    B --> C["📊 Score &\nSo sánh"]
    C --> D["🔍 Preview\nOverlay trên Viewer"]
    D --> E["✅ Approve\nOption"]
    E --> F["📋 Draft\nVersion"]
```

| Bước | Actor | Mô tả | Output |
|------|-------|-------|--------|
| 1. Nhập Brief | Designer | Nhập loại không gian, diện tích, số phòng, ràng buộc | `DesignBrief` JSON |
| 2. AI Generate | System (AI Worker) | LLM tạo 3–5 layout options dạng `layout.json` | `DesignOption[]` với geometry data |
| 3. Score | System | Tính điểm tự động theo tiêu chí brief (diện tích, ánh sáng, thông gió) | Score card cho mỗi option |
| 4. Preview | Designer | Xem overlay option lên viewer 3D, so sánh trực quan | Preview trên viewer |
| 5. Approve | Designer + BIM Manager | Chọn option tốt nhất, approve | `AIAction` status → APPROVED |
| 6. Draft Version | System | Commit option thành draft model version | `ModelVersion` mới (DRAFT) |

---

### 8.4 Publish + BIM Doctor

**Mục đích**: Kiểm tra chất lượng mô hình và đóng gói publish package khi đạt tiêu chuẩn.

```
┌───────────────────────────────────────────────────────────────────────────┐
│  Publish Package — Chung cư Đà Nẵng                       [← Workspace] │
├───────────────────────────────────────────────────────────────────────────┤
│                                                                           │
│  ┌─── BIM Doctor Summary ────────────────────────────────────────────┐   │
│  │                                                                    │   │
│  │  Total Rules: 30    Passed: 24    Failed: 6                       │   │
│  │  ████████████████████████░░░░░░  80%                              │   │
│  │                                                                    │   │
│  │  ❌ Critical: 2   ⚠️ Major: 3   📋 Minor: 1   ℹ️ Info: 0         │   │
│  │                                                                    │   │
│  │  ❌ CRITICAL — Chặn publish:                                      │   │
│  │  ┌────────────────────────────────────────────────────────────┐   │   │
│  │  │ #ISS-001  GlobalId trùng lặp (2 elements)    [Focus]     │   │   │
│  │  │ #ISS-002  Element không gắn Storey            [Focus]     │   │   │
│  │  └────────────────────────────────────────────────────────────┘   │   │
│  │                                                                    │   │
│  │  ⚠️ MAJOR — Cần xử lý:                                           │   │
│  │  ┌────────────────────────────────────────────────────────────┐   │   │
│  │  │ #ISS-003  Thiếu Pset_WallCommon (12 walls)    [Focus]     │   │   │
│  │  │ #ISS-004  Tên element = "default" (5 items)   [Focus]     │   │   │
│  │  │ #ISS-005  Diện tích phòng < 9m² (1 space)     [Focus]     │   │   │
│  │  └────────────────────────────────────────────────────────────┘   │   │
│  └────────────────────────────────────────────────────────────────────┘   │
│                                                                           │
│  ┌─── Publish Gate ──────────────────────────────────────────────────┐   │
│  │  ❌ BLOCKED — Còn 2 critical issues. Không thể publish.          │   │
│  │                                                                    │   │
│  │  Khi tất cả critical issues được resolved:                        │   │
│  │  [📦 Tạo Package]  [📤 Export BCF]  [📊 Báo cáo PDF]            │   │
│  └────────────────────────────────────────────────────────────────────┘   │
│                                                                           │
└───────────────────────────────────────────────────────────────────────────┘
```

**Publish Gate Logic**:

```mermaid
flowchart TD
    A["Yêu cầu Publish"] --> B{"Còn Critical\nIssue Open?"}
    B -- Có --> C["❌ BLOCKED\nHiển thị danh sách\ncritical issues"]
    B -- Không --> D{"Model đã\nCHECKED?"}
    D -- Chưa --> E["⚠️ Chạy BIM Doctor\ntrước khi publish"]
    D -- Rồi --> F["✅ Cho phép\ntạo package"]
    F --> G["📦 Generate\nPackage ZIP"]
    G --> H["📝 Ghi Audit Log\n(who, when, version)"]
    H --> I["🔗 Share Link\n(optional)"]
```

**Nội dung Publish Package**:

| Thành phần | Định dạng | Bắt buộc | Mô tả |
|-----------|-----------|----------|-------|
| Model file | `.ifc` | ✅ | File IFC gốc của model version |
| Fragments cache | `.frag` | ✅ | File Fragments cho viewer |
| Manifest | `manifest.json` | ✅ | Metadata: project, version, author, timestamp, checksum |
| BIM Doctor report | `bim_doctor_report.json` | ✅ | Kết quả kiểm tra: rules, pass/fail, issues |
| Issue list | `issues.json` | ✅ | Danh sách issues với status, severity, GlobalId |
| BCF export | `issues.bcf` | ⬚ | File BCF cho interoperability |
| Thumbnails | `thumbnails/` | ⬚ | Ảnh preview các viewpoints |
| AI report | `ai_report.md` | ⬚ | Báo cáo AI tổng hợp (nếu có) |
