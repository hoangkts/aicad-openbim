# Tài liệu AiCAD Web OpenBIM Studio

> Ngày cập nhật: 2026-05-21.

---

## Giới thiệu

Đây là bộ tài liệu canonical cho **AiCAD Web OpenBIM Studio** — nền tảng CAD/BIM trên Web, tập trung vào ba trụ cột: **IFC-first** (dữ liệu BIM mở), **AI-first** (trợ lý AI có kiểm soát), và **BIM Doctor-first** (kiểm tra chất lượng mô hình là năng lực lõi).

Bộ tài liệu gồm **8 file chính**, mỗi file trả lời một nhóm câu hỏi cốt lõi của dự án. Mọi agent, developer, reviewer đều phải đọc các file liên quan trước khi bắt đầu công việc.

---

## Danh mục tài liệu

| # | File | Trả lời câu hỏi |
|---|------|-----------------|
| 1 | [01_PRODUCT_STRATEGY.md](./01_PRODUCT_STRATEGY.md) | Sản phẩm này là gì? Tầm nhìn, định vị, nguyên tắc sản phẩm, nhóm người dùng, ranh giới không làm? |
| 2 | [02_DOMAIN_GOVERNANCE.md](./02_DOMAIN_GOVERNANCE.md) | Quy tắc quản trị dữ liệu BIM, AI safety, model versioning, license compliance, publish gate? |
| 3 | [03_MODULES_AND_USER_JOURNEYS.md](./03_MODULES_AND_USER_JOURNEYS.md) | 8 module chính hoạt động thế nào? User journey của từng nhóm người dùng? MVP scope? |
| 4 | [04_DATA_MODEL_AND_API.md](./04_DATA_MODEL_AND_API.md) | Database schema, core entities, API endpoints, request/response format, error codes? |
| 5 | [05_ARCHITECTURE_AND_SECURITY.md](./05_ARCHITECTURE_AND_SECURITY.md) | Kiến trúc 5 tầng, tech stack, Docker topology, bảo mật, RBAC, audit trail? |
| 6 | [06_ROADMAP_AND_DELIVERY_PLAN.md](./06_ROADMAP_AND_DELIVERY_PLAN.md) | Roadmap Phase 0–8, kế hoạch 90 ngày MVP, milestones, KPIs? |
| 7 | [07_QA_ACCEPTANCE.md](./07_QA_ACCEPTANCE.md) | Chiến lược kiểm thử, acceptance criteria, checklist MVP, coverage targets? |
| 8 | [08_REPO_STUDY_MATRIX.md](./08_REPO_STUDY_MATRIX.md) | Ma trận 19 repos nghiên cứu, license, mục đích sử dụng, clone commands? |

---

## Sơ đồ quan hệ giữa các tài liệu

```mermaid
graph LR
    A["01 Product Strategy"] --> B["02 Domain Governance"]
    A --> C["03 Modules & Journeys"]
    B --> D["04 Data Model & API"]
    C --> D
    D --> E["05 Architecture & Security"]
    A --> F["06 Roadmap & Delivery"]
    C --> F
    E --> G["07 QA Acceptance"]
    F --> G
    E --> H["08 Repo Study Matrix"]
```

---

## Quy tắc cập nhật tài liệu

Tài liệu phải được cập nhật **trước khi code** (docs-first). Dưới đây là ma trận khi nào cần cập nhật file nào:

| Khi nào | File cần cập nhật |
|---------|-------------------|
| Thay đổi tầm nhìn, định vị, nguyên tắc sản phẩm | `01_PRODUCT_STRATEGY.md` |
| Thay đổi quy tắc BIM data, AI safety, license | `02_DOMAIN_GOVERNANCE.md` |
| Thêm/sửa module, thay đổi user journey | `03_MODULES_AND_USER_JOURNEYS.md` |
| Thêm entity, sửa schema, thêm API endpoint | `04_DATA_MODEL_AND_API.md` |
| Thay đổi kiến trúc, thêm service, sửa infra | `05_ARCHITECTURE_AND_SECURITY.md` |
| Điều chỉnh roadmap, thêm milestone | `06_ROADMAP_AND_DELIVERY_PLAN.md` |
| Thêm acceptance criteria, sửa test strategy | `07_QA_ACCEPTANCE.md` |
| Thêm repo nghiên cứu, cập nhật license | `08_REPO_STUDY_MATRIX.md` |
| Quyết định kiến trúc lớn | `.reporting/adr/NNN-tieu-de.md` |
| Release hoặc milestone hoàn thành | `.reporting/changelog.md` |

---

## Quy ước viết tài liệu

- **Ngôn ngữ**: Tiêu đề và mô tả bằng tiếng Việt. Code, thuật ngữ kỹ thuật (IFC, BIM, API, RBAC, JWT...) giữ nguyên tiếng Anh.
- **Ngày cập nhật**: Mỗi file bắt đầu bằng `Ngày cập nhật: YYYY-MM-DD.`
- **Mermaid diagrams**: Sử dụng khi cần minh hoạ flow, state machine, hoặc kiến trúc.
- **Tables**: Sử dụng cho dữ liệu có cấu trúc (entities, endpoints, rules, comparisons).
- **Code blocks**: Sử dụng cho ví dụ API request/response, SQL, YAML, JSON.
- **Không placeholder**: Mọi section phải có nội dung thực. Không dùng `TODO`, `TBD`, hoặc `placeholder`.

---

## Tài liệu vận hành liên quan

| File/Thư mục | Mô tả |
|--------------|-------|
| `AGENTS.md` | Hướng dẫn multi-agent, quy tắc cho từng agent, scope, nguyên tắc ưu tiên |
| `.reporting/status.md` | Trạng thái hiện tại của dự án |
| `.reporting/changelog.md` | Lịch sử thay đổi theo Conventional Commits |
| `.reporting/roadmap.md` | Roadmap chi tiết với timeline |
| `.reporting/adr/` | Architecture Decision Records |
