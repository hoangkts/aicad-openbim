# AiCAD Web OpenBIM Studio — Data Model và API

Ngày cập nhật: 2026-05-21.

> **Dự án**: AiCAD Web OpenBIM Studio
> **Phiên bản tài liệu**: 1.0
> **Tham chiếu**: [AGENTS.md](../AGENTS.md) · [03_MODULES_AND_USER_JOURNEYS.md](./03_MODULES_AND_USER_JOURNEYS.md) · [05_ARCHITECTURE_AND_SECURITY.md](./05_ARCHITECTURE_AND_SECURITY.md)

---

## Mục lục

1. [Nguyên tắc dữ liệu](#1-nguyên-tắc-dữ-liệu)
2. [Entity Target Table](#2-entity-target-table)
3. [Database Schema](#3-database-schema)
4. [State Machines](#4-state-machines)
5. [API Conventions](#5-api-conventions)
6. [API Endpoints](#6-api-endpoints)
7. [Error Codes](#7-error-codes)
8. [JSON Response Examples](#8-json-response-examples)

---

## 1. Nguyên tắc dữ liệu

Mọi agent và developer PHẢI tuân thủ 4 nguyên tắc dữ liệu bất biến sau:

| # | Nguyên tắc | Mô tả | Hệ quả |
|---|-----------|-------|--------|
| 1 | **Model Versioning** | Mọi thay đổi model tạo `model_version` mới. Không sửa version đã tạo in-place. | `model_versions` table là immutable sau khi status = READY. Rollback bằng cách chọn version cũ. |
| 2 | **GlobalId Integrity** | Mỗi IFC element có `global_id` duy nhất (IFC GUID, 22 ký tự base64). Mọi reference (issue, AI, BCF viewpoint) gắn qua GlobalId. | `elements.global_id` có UNIQUE constraint trong scope model_version. Foreign key từ `issues`, `ai_actions` reference qua GlobalId. |
| 3 | **IFC-first** | MVP chỉ xử lý dữ liệu IFC. Mọi element, property, quantity đều parse từ IFC file qua IfcOpenShell. | Không có input thủ công cho element data. RVT/DWG converter là phase sau. |
| 4 | **Fragments for Performance** | Model lớn (> 50MB IFC) được convert thành Fragments ở backend. Client chỉ load Fragments, không load IFC raw. | `model_versions.fragments_file_url` là bắt buộc khi status = READY. Viewer KHÔNG parse IFC trực tiếp. |

> [!CAUTION]
> Nguyên tắc **Model Versioning** là tuyệt đối. Không có UPDATE statement nào được phép thay đổi element data của model_version đã ở status READY/CHECKED/PUBLISHED. Chỉ có status transitions là hợp lệ.

---

## 2. Entity Target Table

Hệ thống AiCAD có **13 core entities**. Bảng dưới đây mô tả chức năng, fields chính, và quan hệ của từng entity.

| # | Entity | Chức năng | Fields chính | Quan hệ |
|---|--------|-----------|-------------|---------|
| 1 | **Project** | Dự án BIM, container cho models, issues, AI sessions | `id`, `name`, `description`, `owner_id`, `created_at`, `updated_at` | 1→N `ModelVersion`, 1→N `AISession`, 1→N `OptionRun` |
| 2 | **ModelVersion** | Phiên bản model IFC, immutable sau khi xử lý | `id`, `project_id`, `version_name`, `source_file_url`, `fragments_file_url`, `status`, `element_count`, `created_at` | N→1 `Project`, 1→N `Element`, 1→N `Issue`, 1→N `PublishPackage` |
| 3 | **Element** | IFC element đã parse (wall, slab, door, etc.) | `id`, `model_version_id`, `global_id`, `ifc_type`, `name`, `storey`, `parent_global_id`, `geometry_ref` | N→1 `ModelVersion`, 1→N `ElementProperty`, 1→N `ElementQuantity` |
| 4 | **ElementProperty** | Property của element (từ PropertySets/Psets) | `id`, `element_id`, `pset`, `property_name`, `value`, `unit` | N→1 `Element` |
| 5 | **ElementQuantity** | Quantity của element (area, volume, length, etc.) | `id`, `element_id`, `quantity_name`, `value`, `unit` | N→1 `Element` |
| 6 | **Rule** | BIM Doctor rule definition (YAML/JSON) | `id`, `code`, `name`, `description`, `severity`, `category`, `rule_type`, `definition_json`, `is_active`, `created_at` | 1→N `Issue` |
| 7 | **Issue** | Vi phạm do BIM Doctor phát hiện | `id`, `model_version_id`, `rule_id`, `element_global_id`, `title`, `description`, `severity`, `status`, `assignee_id`, `viewpoint_json`, `created_at`, `updated_at` | N→1 `ModelVersion`, N→1 `Rule` |
| 8 | **AISession** | Phiên chat AI của user trên model | `id`, `project_id`, `model_version_id`, `user_id`, `title`, `created_at` | N→1 `Project`, N→1 `ModelVersion`, 1→N `AIAction` |
| 9 | **AIAction** | Một action/tool call trong phiên AI | `id`, `session_id`, `action_type`, `input_json`, `output_json`, `tool_calls_json`, `status`, `approved_by`, `created_at` | N→1 `AISession` |
| 10 | **OptionRun** | Phiên tạo phương án thiết kế | `id`, `project_id`, `brief`, `constraints_json`, `status`, `created_at` | N→1 `Project`, 1→N `DesignOption` |
| 11 | **DesignOption** | Một phương án trong OptionRun | `id`, `option_run_id`, `name`, `layout_json`, `score_json`, `preview_file_url`, `approved`, `approved_by`, `created_at` | N→1 `OptionRun` |
| 12 | **PublishPackage** | Gói phát hành hồ sơ model | `id`, `model_version_id`, `manifest_json`, `package_file_url`, `published_by`, `share_token`, `expires_at`, `created_at` | N→1 `ModelVersion` |
| 13 | **AuditLog** | Nhật ký kiểm toán (immutable, không xóa) | `id`, `actor_id`, `action`, `entity_type`, `entity_id`, `old_value`, `new_value`, `ip_address`, `user_agent`, `timestamp` | — (standalone, reference bằng entity_type + entity_id) |

### Entity Relationship Diagram

```mermaid
erDiagram
    Project ||--o{ ModelVersion : "has versions"
    Project ||--o{ AISession : "has AI sessions"
    Project ||--o{ OptionRun : "has option runs"

    ModelVersion ||--o{ Element : "contains"
    ModelVersion ||--o{ Issue : "has issues"
    ModelVersion ||--o{ PublishPackage : "published as"

    Element ||--o{ ElementProperty : "has properties"
    Element ||--o{ ElementQuantity : "has quantities"

    Rule ||--o{ Issue : "creates"

    AISession ||--o{ AIAction : "contains"

    OptionRun ||--o{ DesignOption : "generates"

    Project {
        uuid id PK
        string name
        string description
        uuid owner_id
        timestamp created_at
    }

    ModelVersion {
        uuid id PK
        uuid project_id FK
        string version_name
        string source_file_url
        string fragments_file_url
        enum status
        integer element_count
        timestamp created_at
    }

    Element {
        uuid id PK
        uuid model_version_id FK
        string global_id
        string ifc_type
        string name
        string storey
        string parent_global_id
        string geometry_ref
    }

    Issue {
        uuid id PK
        uuid model_version_id FK
        uuid rule_id FK
        string element_global_id
        string title
        enum severity
        enum status
        uuid assignee_id
        jsonb viewpoint_json
    }

    AuditLog {
        uuid id PK
        uuid actor_id
        string action
        string entity_type
        uuid entity_id
        jsonb old_value
        jsonb new_value
        timestamp timestamp
    }
```

---

## 3. Database Schema

> [!NOTE]
> Database: **PostgreSQL 16** với extensions: `uuid-ossp` (UUID generation), `PostGIS` (spatial queries, phase sau), `pgvector` (AI embeddings, phase sau).

### 3.1 SQL Schema đầy đủ

```sql
-- ============================================
-- AiCAD Web OpenBIM Studio — Database Schema
-- PostgreSQL 16 + uuid-ossp
-- Ngày cập nhật: 2026-05-21
-- ============================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- 1. Projects
-- ============================================
CREATE TABLE projects (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name            VARCHAR(255) NOT NULL,
    description     TEXT,
    owner_id        UUID NOT NULL,
    is_deleted      BOOLEAN DEFAULT FALSE,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_projects_owner ON projects(owner_id) WHERE is_deleted = FALSE;

-- ============================================
-- 2. Model Versions
-- ============================================
CREATE TYPE model_status AS ENUM (
    'UPLOADED', 'PROCESSING', 'READY', 'FAILED',
    'CHECKING', 'CHECKED', 'PUBLISHING', 'PUBLISHED'
);

CREATE TABLE model_versions (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id          UUID NOT NULL REFERENCES projects(id),
    version_name        VARCHAR(100) NOT NULL,
    source_file_url     TEXT NOT NULL,
    fragments_file_url  TEXT,
    status              model_status NOT NULL DEFAULT 'UPLOADED',
    element_count       INTEGER DEFAULT 0,
    file_size_bytes     BIGINT,
    error_message       TEXT,
    created_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_model_versions_project ON model_versions(project_id);
CREATE INDEX idx_model_versions_status ON model_versions(status);

-- ============================================
-- 3. Elements
-- ============================================
CREATE TABLE elements (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    model_version_id    UUID NOT NULL REFERENCES model_versions(id),
    global_id           VARCHAR(64) NOT NULL,
    ifc_type            VARCHAR(100) NOT NULL,
    name                VARCHAR(500),
    storey              VARCHAR(255),
    parent_global_id    VARCHAR(64),
    geometry_ref        TEXT,

    UNIQUE (model_version_id, global_id)
);

CREATE INDEX idx_elements_model_version ON elements(model_version_id);
CREATE INDEX idx_elements_global_id ON elements(global_id);
CREATE INDEX idx_elements_ifc_type ON elements(model_version_id, ifc_type);
CREATE INDEX idx_elements_storey ON elements(model_version_id, storey);

-- ============================================
-- 4. Element Properties
-- ============================================
CREATE TABLE element_properties (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    element_id      UUID NOT NULL REFERENCES elements(id) ON DELETE CASCADE,
    pset            VARCHAR(255) NOT NULL,
    property_name   VARCHAR(255) NOT NULL,
    value           TEXT,
    unit            VARCHAR(50)
);

CREATE INDEX idx_element_properties_element ON element_properties(element_id);
CREATE INDEX idx_element_properties_pset ON element_properties(element_id, pset);

-- ============================================
-- 5. Element Quantities
-- ============================================
CREATE TABLE element_quantities (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    element_id      UUID NOT NULL REFERENCES elements(id) ON DELETE CASCADE,
    quantity_name   VARCHAR(255) NOT NULL,
    value           DOUBLE PRECISION NOT NULL,
    unit            VARCHAR(50)
);

CREATE INDEX idx_element_quantities_element ON element_quantities(element_id);

-- ============================================
-- 6. Rules (BIM Doctor)
-- ============================================
CREATE TYPE severity_level AS ENUM ('critical', 'major', 'minor', 'info');
CREATE TYPE rule_type AS ENUM ('completeness', 'naming', 'geometry', 'property', 'relationship', 'custom');

CREATE TABLE rules (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code            VARCHAR(20) NOT NULL UNIQUE,
    name            VARCHAR(255) NOT NULL,
    description     TEXT,
    severity        severity_level NOT NULL DEFAULT 'major',
    category        VARCHAR(100),
    rule_type       rule_type NOT NULL DEFAULT 'custom',
    definition_json JSONB NOT NULL,
    is_active       BOOLEAN DEFAULT TRUE,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_rules_code ON rules(code);
CREATE INDEX idx_rules_active ON rules(is_active) WHERE is_active = TRUE;

-- ============================================
-- 7. Issues
-- ============================================
CREATE TYPE issue_status AS ENUM (
    'OPEN', 'ASSIGNED', 'IN_PROGRESS',
    'RESOLVED', 'VERIFIED', 'CLOSED', 'REOPENED'
);

CREATE TABLE issues (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    model_version_id    UUID NOT NULL REFERENCES model_versions(id),
    rule_id             UUID REFERENCES rules(id),
    element_global_id   VARCHAR(64),
    title               VARCHAR(500) NOT NULL,
    description         TEXT,
    severity            severity_level NOT NULL DEFAULT 'major',
    status              issue_status NOT NULL DEFAULT 'OPEN',
    assignee_id         UUID,
    viewpoint_json      JSONB,
    bcf_topic_guid      VARCHAR(64),
    created_at          TIMESTAMPTZ DEFAULT NOW(),
    updated_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_issues_model_version ON issues(model_version_id);
CREATE INDEX idx_issues_severity ON issues(model_version_id, severity);
CREATE INDEX idx_issues_status ON issues(model_version_id, status);
CREATE INDEX idx_issues_element ON issues(element_global_id);
CREATE INDEX idx_issues_rule ON issues(rule_id);

-- ============================================
-- 8. AI Sessions
-- ============================================
CREATE TABLE ai_sessions (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id          UUID NOT NULL REFERENCES projects(id),
    model_version_id    UUID REFERENCES model_versions(id),
    user_id             UUID NOT NULL,
    title               VARCHAR(255),
    created_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_ai_sessions_project ON ai_sessions(project_id);
CREATE INDEX idx_ai_sessions_user ON ai_sessions(user_id);

-- ============================================
-- 9. AI Actions
-- ============================================
CREATE TYPE ai_action_status AS ENUM (
    'DRAFT', 'PREVIEW', 'PENDING_APPROVAL',
    'APPROVED', 'COMMITTED', 'REJECTED', 'ROLLED_BACK'
);

CREATE TABLE ai_actions (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id      UUID NOT NULL REFERENCES ai_sessions(id),
    action_type     VARCHAR(100) NOT NULL,
    input_json      JSONB NOT NULL,
    output_json     JSONB,
    tool_calls_json JSONB,
    status          ai_action_status NOT NULL DEFAULT 'DRAFT',
    approved_by     UUID,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_ai_actions_session ON ai_actions(session_id);
CREATE INDEX idx_ai_actions_status ON ai_actions(status);

-- ============================================
-- 10. Option Runs
-- ============================================
CREATE TYPE option_run_status AS ENUM (
    'PENDING', 'GENERATING', 'COMPLETED', 'FAILED'
);

CREATE TABLE option_runs (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id      UUID NOT NULL REFERENCES projects(id),
    brief           TEXT NOT NULL,
    constraints_json JSONB,
    status          option_run_status NOT NULL DEFAULT 'PENDING',
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_option_runs_project ON option_runs(project_id);

-- ============================================
-- 11. Design Options
-- ============================================
CREATE TABLE design_options (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    option_run_id   UUID NOT NULL REFERENCES option_runs(id),
    name            VARCHAR(255) NOT NULL,
    layout_json     JSONB NOT NULL,
    score_json      JSONB,
    preview_file_url TEXT,
    approved        BOOLEAN DEFAULT FALSE,
    approved_by     UUID,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_design_options_run ON design_options(option_run_id);

-- ============================================
-- 12. Publish Packages
-- ============================================
CREATE TABLE publish_packages (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    model_version_id    UUID NOT NULL REFERENCES model_versions(id),
    manifest_json       JSONB NOT NULL,
    package_file_url    TEXT NOT NULL,
    published_by        UUID NOT NULL,
    share_token         VARCHAR(255) UNIQUE,
    expires_at          TIMESTAMPTZ,
    created_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_publish_packages_model ON publish_packages(model_version_id);
CREATE INDEX idx_publish_packages_token ON publish_packages(share_token)
    WHERE share_token IS NOT NULL;

-- ============================================
-- 13. Audit Logs (immutable — không UPDATE, không DELETE)
-- ============================================
CREATE TABLE audit_logs (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    actor_id    UUID NOT NULL,
    action      VARCHAR(100) NOT NULL,
    entity_type VARCHAR(100) NOT NULL,
    entity_id   UUID,
    old_value   JSONB,
    new_value   JSONB,
    ip_address  INET,
    user_agent  TEXT,
    timestamp   TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_actor ON audit_logs(actor_id);
CREATE INDEX idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_logs_action ON audit_logs(action);
CREATE INDEX idx_audit_logs_timestamp ON audit_logs(timestamp);

-- Ngăn chặn UPDATE và DELETE trên audit_logs
CREATE OR REPLACE FUNCTION prevent_audit_modification()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'audit_logs is immutable: % operations are not allowed', TG_OP;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_audit_no_update
    BEFORE UPDATE ON audit_logs
    FOR EACH ROW EXECUTE FUNCTION prevent_audit_modification();

CREATE TRIGGER trg_audit_no_delete
    BEFORE DELETE ON audit_logs
    FOR EACH ROW EXECUTE FUNCTION prevent_audit_modification();
```

### 3.2 Ghi chú quan trọng về schema

| Chủ đề | Ghi chú |
|--------|---------|
| **UUID** | Tất cả primary keys dùng UUID v4. Tránh auto-increment integer để hỗ trợ distributed systems. |
| **Timestamps** | Dùng `TIMESTAMPTZ` (timestamp with time zone). Server luôn lưu UTC. |
| **JSONB** | Dùng cho flexible data: `definition_json`, `viewpoint_json`, `manifest_json`, `score_json`. Không dùng cho data cần query thường xuyên. |
| **Soft delete** | `projects` dùng `is_deleted` flag. Các entity khác phụ thuộc project sẽ được filter theo project status. |
| **Audit immutability** | `audit_logs` có trigger ngăn UPDATE/DELETE. Chỉ INSERT. |
| **Indexes** | Partial indexes cho boolean flags (`is_deleted`, `is_active`). Composite indexes cho query patterns phổ biến. |
| **PostGIS** | Extension sẵn sàng cho spatial queries (phase sau: element bounding box, proximity search). |
| **pgvector** | Extension sẵn sàng cho AI embeddings (phase sau: RAG, semantic search). |

---

## 4. State Machines

### 4.1 Model Version States

```mermaid
stateDiagram-v2
    [*] --> UPLOADED : Upload IFC file
    UPLOADED --> PROCESSING : Worker picks up task
    PROCESSING --> READY : Parse + extract + convert thành công
    PROCESSING --> FAILED : Lỗi parse/extract/convert

    READY --> CHECKING : Run BIM Doctor
    CHECKING --> CHECKED : Tất cả rules đã chạy xong
    CHECKING --> FAILED : Lỗi trong quá trình check

    CHECKED --> PUBLISHING : Publish gate pass
    PUBLISHING --> PUBLISHED : Package tạo thành công
    PUBLISHING --> FAILED : Lỗi tạo package

    FAILED --> [*] : Terminal state
    PUBLISHED --> [*] : Terminal state
```

**Quy tắc transition:**

| From | To | Điều kiện | Actor |
|------|----|-----------|-------|
| UPLOADED | PROCESSING | Worker dequeue task | System |
| PROCESSING | READY | Elements + Fragments extracted thành công | System |
| PROCESSING | FAILED | Exception trong parsing/extraction | System |
| READY | CHECKING | BIM Manager trigger check | User + System |
| CHECKING | CHECKED | Tất cả rules chạy xong, issues tạo | System |
| CHECKED | PUBLISHING | Không còn critical issue OPEN | User + System |
| PUBLISHING | PUBLISHED | Package ZIP tạo + upload thành công | System |

### 4.2 Issue States

```mermaid
stateDiagram-v2
    [*] --> OPEN : BIM Doctor tạo issue
    OPEN --> ASSIGNED : BIM Manager assign
    ASSIGNED --> IN_PROGRESS : Assignee bắt đầu sửa
    IN_PROGRESS --> RESOLVED : Assignee đánh dấu đã sửa
    RESOLVED --> VERIFIED : BIM Manager xác nhận
    VERIFIED --> CLOSED : Đóng issue
    RESOLVED --> REOPENED : Kiểm tra lại thấy chưa ổn
    REOPENED --> ASSIGNED : Assign lại
    CLOSED --> [*]
```

### 4.3 AI Action States

```mermaid
stateDiagram-v2
    [*] --> DRAFT : AI tạo action proposal
    DRAFT --> PREVIEW : User xem preview
    PREVIEW --> PENDING_APPROVAL : User submit để approve
    PENDING_APPROVAL --> APPROVED : Approver chấp nhận
    PENDING_APPROVAL --> REJECTED : Approver từ chối
    APPROVED --> COMMITTED : System apply vào model
    COMMITTED --> ROLLED_BACK : User rollback

    REJECTED --> [*]
    ROLLED_BACK --> [*]
    COMMITTED --> [*]
```

---

## 5. API Conventions

### 5.1 Base URL và Versioning

```
Base URL:     /api/v1
Content-Type: application/json
Auth:         Bearer <JWT access_token>
```

### 5.2 Authentication

| Token | TTL | Mục đích |
|-------|-----|----------|
| Access Token (JWT) | 15 phút | API authentication, chứa user_id + role |
| Refresh Token | 7 ngày | Renew access token |
| Share Token | Configurable (default 30 ngày) | Public/restricted viewer access |

### 5.3 Authorization (RBAC)

5 vai trò với permission hierarchy:

| Role | Xem model | Upload | BIM Doctor | AI Chat | Publish | Admin |
|------|:---------:|:------:|:----------:|:-------:|:-------:|:-----:|
| **Viewer** | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **Reviewer** | ✅ | ❌ | ✅ (xem) | ✅ (read-only) | ❌ | ❌ |
| **Designer** | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ |
| **BIM Manager** | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ |
| **Admin** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |

### 5.4 Response Envelope

**Success response:**

```json
{
  "ok": true,
  "data": "<T>",
  "meta": {
    "page": 1,
    "per_page": 20,
    "total": 150
  },
  "warnings": [],
  "traceId": "tr_abc123def456"
}
```

**Error response:**

```json
{
  "ok": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "File size exceeds maximum allowed (200MB)",
    "details": {
      "field": "file",
      "max_size_bytes": 209715200,
      "actual_size_bytes": 314572800
    },
    "action": "Giảm kích thước file IFC hoặc chia nhỏ model"
  },
  "traceId": "tr_xyz789ghi012"
}
```

**Quy tắc envelope:**

- `ok`: luôn có, boolean
- `data`: chỉ có khi `ok = true`. Có thể là object, array, hoặc null
- `meta`: chỉ có khi response là paginated list
- `warnings`: array string, dùng cho non-critical notices (vd: "Model có 5 elements thiếu name")
- `error.code`: machine-readable, UPPER_SNAKE_CASE
- `error.message`: human-readable, tiếng Việt hoặc tiếng Anh tùy context
- `error.action`: gợi ý hành động sửa lỗi cho user (optional)
- `traceId`: unique per request, dùng cho debugging và audit

### 5.5 Pagination

```
GET /api/v1/elements?page=2&per_page=50&sort=ifc_type&order=asc
```

| Parameter | Default | Max | Mô tả |
|-----------|---------|-----|-------|
| `page` | 1 | — | Trang hiện tại |
| `per_page` | 20 | 100 | Số items per page |
| `sort` | `created_at` | — | Field để sort |
| `order` | `desc` | — | `asc` hoặc `desc` |

### 5.6 Filtering

Dùng query parameters cho filter đơn giản:

```
GET /api/v1/elements?ifc_type=IfcWall&storey=Tầng 2
GET /api/v1/issues?severity=critical&status=OPEN
```

---

## 6. API Endpoints

### 6.1 Tổng quan nhóm API

| Nhóm | Prefix | Số endpoints | MVP? |
|------|--------|:---:|:---:|
| Auth | `/api/v1/auth` | 3 | ✅ |
| Projects | `/api/v1/projects` | 5 | ✅ |
| Models | `/api/v1/models` | 5 | ✅ |
| Elements | `/api/v1/elements` | 4 | ✅ |
| Rules | `/api/v1/rules` | 3 | ✅ |
| Issues | `/api/v1/issues` | 5 | ✅ |
| BIM Doctor | `/api/v1/doctor` | 2 | ✅ |
| AI | `/api/v1/ai` | 3 | ✅ |
| Options | `/api/v1/options` | 3 | ❌ |
| Publish | `/api/v1/publish` | 3 | ✅ |
| Audit | `/api/v1/audit` | 2 | ✅ |
| **Tổng** | | **38** | |

### 6.2 Chi tiết Endpoints

#### Auth — Xác thực

| Method | Endpoint | Mô tả | Auth | Roles |
|--------|----------|-------|:----:|-------|
| `POST` | `/api/v1/auth/login` | Đăng nhập, trả JWT access + refresh tokens | ❌ | Public |
| `POST` | `/api/v1/auth/refresh` | Renew access token bằng refresh token | ❌ | Public |
| `POST` | `/api/v1/auth/logout` | Invalidate refresh token | ✅ | All |

#### Projects — Quản lý dự án

| Method | Endpoint | Mô tả | Auth | Roles |
|--------|----------|-------|:----:|-------|
| `POST` | `/api/v1/projects` | Tạo dự án mới | ✅ | Designer+ |
| `GET` | `/api/v1/projects` | Danh sách dự án (owned + shared) | ✅ | All |
| `GET` | `/api/v1/projects/{id}` | Chi tiết dự án | ✅ | All (project member) |
| `PATCH` | `/api/v1/projects/{id}` | Cập nhật thông tin dự án | ✅ | BIM Manager+ |
| `DELETE` | `/api/v1/projects/{id}` | Xóa dự án (soft delete) | ✅ | Admin |

#### Models — Quản lý Model Version

| Method | Endpoint | Mô tả | Auth | Roles |
|--------|----------|-------|:----:|-------|
| `POST` | `/api/v1/models/upload` | Upload IFC file, tạo model version | ✅ | Designer+ |
| `GET` | `/api/v1/models?project_id={id}` | Danh sách model versions của project | ✅ | All (project member) |
| `GET` | `/api/v1/models/{id}` | Chi tiết model version (status, stats) | ✅ | All (project member) |
| `GET` | `/api/v1/models/{id}/status` | Polling status xử lý model | ✅ | All (project member) |
| `GET` | `/api/v1/models/{id}/fragments` | Lấy presigned URL cho Fragments file | ✅ | All (project member) |

#### Elements — Truy vấn Elements

| Method | Endpoint | Mô tả | Auth | Roles |
|--------|----------|-------|:----:|-------|
| `GET` | `/api/v1/elements?model_version_id={id}` | Danh sách elements (paginated, filterable) | ✅ | All (project member) |
| `GET` | `/api/v1/elements/{id}` | Chi tiết element | ✅ | All (project member) |
| `GET` | `/api/v1/elements/{id}/properties` | Properties (Psets) của element | ✅ | All (project member) |
| `GET` | `/api/v1/elements/{id}/quantities` | Quantities của element | ✅ | All (project member) |

#### Rules — BIM Doctor Rules

| Method | Endpoint | Mô tả | Auth | Roles |
|--------|----------|-------|:----:|-------|
| `GET` | `/api/v1/rules` | Danh sách rules (active/inactive) | ✅ | All |
| `GET` | `/api/v1/rules/{id}` | Chi tiết rule + definition | ✅ | All |
| `PUT` | `/api/v1/rules/{id}` | Cập nhật rule (activate/deactivate, sửa definition) | ✅ | Admin |

#### Issues — Quản lý Issues

| Method | Endpoint | Mô tả | Auth | Roles |
|--------|----------|-------|:----:|-------|
| `GET` | `/api/v1/issues?model_version_id={id}` | Danh sách issues (filterable: severity, status, rule) | ✅ | All (project member) |
| `GET` | `/api/v1/issues/{id}` | Chi tiết issue + viewpoint | ✅ | All (project member) |
| `PATCH` | `/api/v1/issues/{id}` | Cập nhật status, assignee | ✅ | Designer+ |
| `POST` | `/api/v1/issues/{id}/comment` | Thêm comment vào issue | ✅ | Reviewer+ |
| `GET` | `/api/v1/issues/export/bcf?model_version_id={id}` | Export issues ra BCF XML file | ✅ | BIM Manager+ |

#### BIM Doctor — Kiểm tra chất lượng

| Method | Endpoint | Mô tả | Auth | Roles |
|--------|----------|-------|:----:|-------|
| `POST` | `/api/v1/doctor/check` | Chạy BIM Doctor check trên model version | ✅ | BIM Manager+ |
| `GET` | `/api/v1/doctor/summary?model_version_id={id}` | Quality summary (total, pass, fail, breakdown) | ✅ | All (project member) |

#### AI — AI BIM Assistant

| Method | Endpoint | Mô tả | Auth | Roles |
|--------|----------|-------|:----:|-------|
| `POST` | `/api/v1/ai/chat` | Gửi message, nhận AI response + tool call results | ✅ | Reviewer+ |
| `GET` | `/api/v1/ai/sessions?project_id={id}` | Danh sách AI sessions của project | ✅ | Reviewer+ |
| `GET` | `/api/v1/ai/sessions/{id}/history` | Lịch sử chat + tool calls của session | ✅ | Reviewer+ |

#### Options — AIArch Option Explorer (Phase sau)

| Method | Endpoint | Mô tả | Auth | Roles |
|--------|----------|-------|:----:|-------|
| `POST` | `/api/v1/options/run` | Tạo option run từ brief | ✅ | Designer+ |
| `GET` | `/api/v1/options/{id}` | Chi tiết option run + design options | ✅ | Designer+ |
| `POST` | `/api/v1/options/{id}/approve/{option_id}` | Approve một design option | ✅ | BIM Manager+ |

#### Publish — Phát hành Package

| Method | Endpoint | Mô tả | Auth | Roles |
|--------|----------|-------|:----:|-------|
| `POST` | `/api/v1/publish` | Tạo publish package (kiểm tra publish gate) | ✅ | BIM Manager+ |
| `GET` | `/api/v1/publish/{id}` | Chi tiết package + download URL | ✅ | All (project member) |
| `GET` | `/api/v1/publish/shared/{token}` | Public access qua share token (read-only viewer) | ❌ | Public (token-based) |

#### Audit — Nhật ký kiểm toán

| Method | Endpoint | Mô tả | Auth | Roles |
|--------|----------|-------|:----:|-------|
| `GET` | `/api/v1/audit?entity_type={type}&entity_id={id}` | Audit logs theo entity | ✅ | BIM Manager+ |
| `GET` | `/api/v1/audit/all` | Toàn bộ audit logs (paginated) | ✅ | Admin |

---

## 7. Error Codes

Mỗi error code là machine-readable, UPPER_SNAKE_CASE. Frontend dùng `error.code` để hiển thị thông báo phù hợp.

| Code | HTTP Status | Mô tả | Ví dụ trigger |
|------|:---:|-------|---------------|
| `AUTH_REQUIRED` | 401 | Thiếu hoặc hết hạn access token | Request không có `Authorization` header |
| `FORBIDDEN` | 403 | User không có quyền thực hiện action | Viewer cố upload model |
| `VALIDATION_ERROR` | 422 | Dữ liệu request không hợp lệ | File không phải IFC, tên project rỗng, field bắt buộc thiếu |
| `MODEL_NOT_READY` | 400 | Model version chưa ở trạng thái phù hợp cho action requested | Chạy BIM Doctor trên model đang PROCESSING |
| `ELEMENT_NOT_FOUND` | 404 | Element với GlobalId không tồn tại trong model version | AI tool query GlobalId sai |
| `RULE_VALIDATION_FAILED` | 400 | Rule definition JSON/YAML không hợp lệ | Admin submit rule thiếu `check` field |
| `ISSUE_STATUS_CONFLICT` | 409 | Transition status issue không hợp lệ | Cố CLOSE issue đang OPEN (phải qua RESOLVED trước) |
| `AI_ACTION_REJECTED` | 400 | AI action đã bị reject hoặc không thể process | Submit approve cho action đã REJECTED |
| `PUBLISH_BLOCKED_CRITICAL` | 400 | Không thể publish vì còn critical issues mở | Publish model còn 3 critical issues OPEN |
| `EXPORT_FAILED` | 500 | Lỗi trong quá trình export (BCF, package ZIP) | BCF export thất bại do missing viewpoint data |
| `RATE_LIMITED` | 429 | Quá nhiều requests trong thời gian ngắn | AI chat > 30 requests/phút |
| `CONFLICT` | 409 | Resource đã tồn tại hoặc đang bị conflict | Upload model version trùng tên trong project |

### Chi tiết error response cho publish gate

Khi `PUBLISH_BLOCKED_CRITICAL` xảy ra, `error.details` chứa danh sách critical issues:

```json
{
  "ok": false,
  "error": {
    "code": "PUBLISH_BLOCKED_CRITICAL",
    "message": "Không thể phát hành: còn 3 lỗi nghiêm trọng (critical) chưa giải quyết",
    "details": {
      "critical_issues_count": 3,
      "critical_issues": [
        {
          "id": "iss_abc123",
          "title": "Element 2OB$nZwO15... thiếu GlobalId hợp lệ",
          "rule_code": "COMP-005",
          "element_global_id": "2OB$nZwO15eRgXY8k3Mn9Z"
        },
        {
          "id": "iss_def456",
          "title": "Zero-volume element detected: IfcSlab",
          "rule_code": "GEOM-001",
          "element_global_id": "3KP$mYxR28fSgZA9l4No0A"
        },
        {
          "id": "iss_ghi789",
          "title": "Orphan element không thuộc Storey nào",
          "rule_code": "REL-001",
          "element_global_id": "1LA$kWvT39gThBB0m5Op1B"
        }
      ]
    },
    "action": "Giải quyết tất cả critical issues trước khi phát hành. Xem tab BIM Doctor để xử lý."
  },
  "traceId": "tr_pub_block_001"
}
```

---

## 8. JSON Response Examples

### 8.1 Tạo Project thành công

**Request:**

```http
POST /api/v1/projects
Authorization: Bearer eyJhbGciOi...
Content-Type: application/json

{
  "name": "Chung cư Sunrise Tower",
  "description": "Dự án chung cư 25 tầng, quận 7, TP.HCM"
}
```

**Response (201 Created):**

```json
{
  "ok": true,
  "data": {
    "id": "proj_a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "name": "Chung cư Sunrise Tower",
    "description": "Dự án chung cư 25 tầng, quận 7, TP.HCM",
    "owner_id": "user_f1e2d3c4-b5a6-7890-1234-567890abcdef",
    "created_at": "2026-05-21T14:30:00Z",
    "updated_at": "2026-05-21T14:30:00Z"
  },
  "traceId": "tr_proj_create_001"
}
```

### 8.2 Danh sách Elements (paginated + filtered)

**Request:**

```http
GET /api/v1/elements?model_version_id=mv_abc123&ifc_type=IfcWall&storey=Tầng 2&page=1&per_page=5
Authorization: Bearer eyJhbGciOi...
```

**Response (200 OK):**

```json
{
  "ok": true,
  "data": [
    {
      "id": "elem_001",
      "global_id": "2OB$nZwO15eRgXY8k3Mn9Z",
      "ifc_type": "IfcWall",
      "name": "W-201",
      "storey": "Tầng 2",
      "parent_global_id": "0YB$aZwO15eRgXY8k3Mn9Z"
    },
    {
      "id": "elem_002",
      "global_id": "3KP$mYxR28fSgZA9l4No0A",
      "ifc_type": "IfcWall",
      "name": "W-202",
      "storey": "Tầng 2",
      "parent_global_id": "0YB$aZwO15eRgXY8k3Mn9Z"
    },
    {
      "id": "elem_003",
      "global_id": "4LQ$nZyS39gThBB0m5Op1B",
      "ifc_type": "IfcWall",
      "name": "W-203",
      "storey": "Tầng 2",
      "parent_global_id": "0YB$aZwO15eRgXY8k3Mn9Z"
    },
    {
      "id": "elem_004",
      "global_id": "5MR$oAzT40hUiCC1n6Pq2C",
      "ifc_type": "IfcWall",
      "name": "W-204",
      "storey": "Tầng 2",
      "parent_global_id": "0YB$aZwO15eRgXY8k3Mn9Z"
    },
    {
      "id": "elem_005",
      "global_id": "6NS$pBAU51iVjDD2o7Qr3D",
      "ifc_type": "IfcWall",
      "name": "W-205",
      "storey": "Tầng 2",
      "parent_global_id": "0YB$aZwO15eRgXY8k3Mn9Z"
    }
  ],
  "meta": {
    "page": 1,
    "per_page": 5,
    "total": 15
  },
  "warnings": [],
  "traceId": "tr_elem_list_001"
}
```

### 8.3 AI Chat response với tool calls

**Request:**

```http
POST /api/v1/ai/chat
Authorization: Bearer eyJhbGciOi...
Content-Type: application/json

{
  "session_id": "sess_abc123",
  "model_version_id": "mv_def456",
  "message": "Có bao nhiêu cửa sổ ở tầng 3? Cửa nào thiếu thông tin chiều cao?"
}
```

**Response (200 OK):**

```json
{
  "ok": true,
  "data": {
    "session_id": "sess_abc123",
    "message": "Tầng 3 có **12 cửa sổ** (IfcWindow). Trong đó, **2 cửa sổ** thiếu thông tin chiều cao (OverallHeight):\n\n1. **WIN-301** (GlobalId: `2OB$nZwO15eRgXY8k3Mn9Z`) — thiếu OverallHeight trong Pset_WindowCommon\n2. **WIN-308** (GlobalId: `5MR$oAzT40hUiCC1n6Pq2C`) — thiếu OverallHeight trong Pset_WindowCommon\n\nBạn có thể click vào GlobalId để xem vị trí trên model.",
    "references": [
      {
        "type": "element",
        "global_id": "2OB$nZwO15eRgXY8k3Mn9Z",
        "label": "WIN-301"
      },
      {
        "type": "element",
        "global_id": "5MR$oAzT40hUiCC1n6Pq2C",
        "label": "WIN-308"
      }
    ],
    "tool_calls": [
      {
        "tool": "query_elements",
        "input": {
          "ifc_type": "IfcWindow",
          "storey": "Tầng 3",
          "model_version_id": "mv_def456"
        },
        "output": {
          "count": 12,
          "elements": ["..."]
        }
      },
      {
        "tool": "get_properties",
        "input": {
          "global_ids": ["2OB$nZwO15eRgXY8k3Mn9Z", "3KP$mYxR28fSgZA9l4No0A", "..."],
          "pset": "Pset_WindowCommon"
        },
        "output": {
          "results": ["..."]
        }
      }
    ]
  },
  "traceId": "tr_ai_chat_001"
}
```

### 8.4 BIM Doctor Quality Summary

**Request:**

```http
GET /api/v1/doctor/summary?model_version_id=mv_def456
Authorization: Bearer eyJhbGciOi...
```

**Response (200 OK):**

```json
{
  "ok": true,
  "data": {
    "model_version_id": "mv_def456",
    "check_completed_at": "2026-05-21T14:45:00Z",
    "total_elements": 2847,
    "total_rules_checked": 25,
    "total_issues": 42,
    "severity_breakdown": {
      "critical": 0,
      "major": 12,
      "minor": 28,
      "info": 2
    },
    "category_breakdown": {
      "completeness": 15,
      "naming": 8,
      "geometry": 5,
      "property": 10,
      "relationship": 4
    },
    "pass_rate": 98.52,
    "top_rules_violated": [
      {
        "rule_code": "COMP-001",
        "rule_name": "Missing Element Name",
        "issue_count": 8,
        "severity": "major"
      },
      {
        "rule_code": "NAME-002",
        "rule_name": "Storey Naming Convention",
        "issue_count": 6,
        "severity": "minor"
      },
      {
        "rule_code": "PROP-003",
        "rule_name": "Missing Material Property",
        "issue_count": 5,
        "severity": "major"
      }
    ]
  },
  "traceId": "tr_doctor_summary_001"
}
```

### 8.5 Error Response — Unauthorized

**Request:**

```http
GET /api/v1/projects
(không có Authorization header)
```

**Response (401 Unauthorized):**

```json
{
  "ok": false,
  "error": {
    "code": "AUTH_REQUIRED",
    "message": "Access token is required. Please login first.",
    "action": "Đăng nhập tại POST /api/v1/auth/login để lấy access token"
  },
  "traceId": "tr_auth_err_001"
}
```

### 8.6 Error Response — Forbidden (RBAC)

**Request:**

```http
POST /api/v1/publish
Authorization: Bearer eyJhbGciOi... (role: Designer)
```

**Response (403 Forbidden):**

```json
{
  "ok": false,
  "error": {
    "code": "FORBIDDEN",
    "message": "Role 'Designer' does not have permission to publish packages",
    "details": {
      "required_role": "BIM Manager",
      "current_role": "Designer"
    },
    "action": "Liên hệ BIM Manager hoặc Admin để phát hành package"
  },
  "traceId": "tr_rbac_err_001"
}
```

---

> **Tài liệu liên quan:**
> - Modules và user journeys: [03_MODULES_AND_USER_JOURNEYS.md](./03_MODULES_AND_USER_JOURNEYS.md)
> - Architecture và security: [05_ARCHITECTURE_AND_SECURITY.md](./05_ARCHITECTURE_AND_SECURITY.md)
> - Domain governance: [02_DOMAIN_GOVERNANCE.md](./02_DOMAIN_GOVERNANCE.md)
> - QA và acceptance criteria: [07_QA_ACCEPTANCE.md](./07_QA_ACCEPTANCE.md)
