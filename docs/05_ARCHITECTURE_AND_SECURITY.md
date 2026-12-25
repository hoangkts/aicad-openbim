# 05 — Kiến trúc hệ thống và Bảo mật

> **Dự án**: AiCAD Web OpenBIM Studio
> **Tài liệu**: Kiến trúc chức năng, tích hợp, bảo mật, phân quyền, vận hành
> Ngày cập nhật: 2026-05-21.

---

## Mục lục

1. [Kiến trúc chức năng](#1-kiến-trúc-chức-năng)
2. [Lớp hệ thống chi tiết](#2-lớp-hệ-thống-chi-tiết)
3. [Kiến trúc triển khai](#3-kiến-trúc-triển-khai)
4. [Tích hợp ưu tiên](#4-tích-hợp-ưu-tiên)
5. [Bảo mật và AI Safety](#5-bảo-mật-và-ai-safety)
6. [Phân quyền RBAC](#6-phân-quyền-rbac)
7. [Vận hành bắt buộc](#7-vận-hành-bắt-buộc)

---

## 1. Kiến trúc chức năng

AiCAD Web OpenBIM Studio được tổ chức theo kiến trúc 5 lớp (layered architecture), trong đó mỗi lớp đảm nhận một trách nhiệm riêng biệt. Luồng dữ liệu chính đi từ người dùng qua Web Frontend, qua Viewer Engine để hiển thị 3D/2D, đến Application Backend xử lý nghiệp vụ, rồi phân tải sang IFC Processing Service hoặc AI Orchestrator, và cuối cùng lưu trữ tại Data Layer.

```mermaid
flowchart TB
    subgraph L1["🖥️ WEB FRONTEND — Next.js 14+ / React 18+ / TypeScript"]
        A1["Project Hub\nStart Center"]
        A2["BIM Viewer\nCAD Workspace"]
        A3["Smart Inspector\nBIM Data Panel"]
        A4["BIM Doctor Panel\nIssue Management"]
        A5["AI Chat Panel\nOption Explorer"]
        A6["Publish Package\nAudit Dashboard"]
    end

    subgraph L2["🔷 VIEWER ENGINE — ThatOpen Components / web-ifc / Fragments"]
        B1["3D Model Renderer\nFragments Loader"]
        B2["Selection / Highlight\nHide / Isolate / Ghost"]
        B3["Section Plane\nClipping / Measurement"]
        B4["Model Tree\nSpatial Structure"]
        B5["CAD 2D Overlay\nMaker.js Grid & Snap"]
    end

    subgraph L3["⚙️ APPLICATION BACKEND — FastAPI / Python 3.11+"]
        C1["Auth Service\nJWT + RBAC"]
        C2["Project API\nModel Version API"]
        C3["Element API\nProperty / Quantity API"]
        C4["Issue API\nBCF Import/Export"]
        C5["AI Session API\nAction Approval API"]
        C6["Publish API\nAudit Log API"]
    end

    subgraph L4["🔬 IFC PROCESSING — IfcOpenShell / ifctester / ifcpatch"]
        D1["IFC Parser\nProperty Extractor"]
        D2["IFC → Fragments\nConverter"]
        D3["BIM Doctor\nRule Engine"]
        D4["IDS Validator\nBCF Generator"]
        D5["IFC Patch\nModel Modifier"]
    end

    subgraph L5["🤖 AI ORCHESTRATOR — LLM API + Tool Calling + RAG"]
        E1["Tool Router\nSchema Validator"]
        E2["query_elements\nget_properties"]
        E3["list_issues\nexplain_issue"]
        E4["RAG Engine\npgvector / Qdrant"]
        E5["Option Generator\nLayout Scorer"]
    end

    subgraph L6["💾 DATA LAYER"]
        F1[("PostgreSQL 16\n+ PostGIS\n+ pgvector")]
        F2[("MinIO\nS3-compatible\nObject Storage")]
        F3[("Redis\nCache / Queue\nSession")]
    end

    L1 -->|"REST API + WebSocket"| L3
    L1 -->|"Fragments binary stream"| L2
    L2 -->|"Element selection events"| L1
    L3 -->|"Celery task queue"| L4
    L3 -->|"Celery task queue"| L5
    L4 -->|"Parse results / issues"| L3
    L5 -->|"AI response + references"| L3
    L3 -->|"SQL queries"| F1
    L3 -->|"File I/O"| F2
    L3 -->|"Cache / pub-sub"| F3
    L4 -->|"IFC files read"| F2
    L4 -->|"Fragments write"| F2
    L5 -->|"RAG vectors"| F1
```

### Nguyên tắc kiến trúc cốt lõi

| # | Nguyên tắc | Mô tả |
|---|-----------|-------|
| 1 | **IFC-first** | IFC là định dạng dữ liệu duy nhất trong MVP. RVT/DWG xử lý qua adapter ở phase sau |
| 2 | **Fragments for performance** | Model lớn (> 50 MB) bắt buộc convert IFC → Fragments ở backend. Client chỉ load Fragments |
| 3 | **Domain isolation** | Business logic thuần nằm trong `domain/`, không import I/O (database, HTTP, file system) |
| 4 | **API-first** | Mọi giao tiếp frontend ↔ backend qua REST API với response envelope thống nhất |
| 5 | **Docker-first** | Mọi service phát triển và triển khai trong container. Local dev cũng dùng `docker-compose` |
| 6 | **AI safety by design** | AI read-only mặc định. Mọi AI action phải qua preview → approval → audit |

---

## 2. Lớp hệ thống chi tiết

| Lớp | Công nghệ | Trách nhiệm | Giao tiếp | Vị trí code |
|-----|----------|-------------|-----------|-------------|
| **Frontend** | Next.js 14+ · React 18+ · TypeScript | SSR/SSG pages, UI components, state management, API client | REST + WebSocket tới Backend | `apps/web/` |
| **Viewer Engine** | ThatOpen Components · web-ifc · Fragments · Maker.js | Render 3D/2D, selection, section plane, measurement, CAD overlay | In-browser, nhận Fragments từ MinIO/Backend | `packages/bim-viewer/` · `packages/cad-canvas/` |
| **Backend API** | FastAPI · Python 3.11+ · Pydantic · SQLAlchemy | Auth, RBAC, CRUD, model versioning, audit log, task dispatch | REST + Celery tới Workers | `apps/api/` |
| **IFC Processing** | IfcOpenShell · ifctester · ifcpatch · bcf | Parse IFC, extract properties, validate rules, convert Fragments, export BCF | Celery worker, đọc/ghi MinIO + PostgreSQL | `apps/worker-ifc/` · `packages/rule-engine/` |
| **AI Orchestrator** | LLM API · tool calling · pgvector/Qdrant | AI assistant, option explorer, RAG, report generation | Celery worker, đọc PostgreSQL + pgvector | `apps/worker-ai/` · `packages/ai-tools/` |
| **Data Layer** | PostgreSQL 16 + PostGIS + pgvector · MinIO · Redis | Persistent storage, object storage, cache, message queue | TCP connections trong Docker network | `infra/` |
| **Infrastructure** | Nginx · Docker · docker-compose · GitHub Actions | Reverse proxy, SSL termination, rate limiting, CI/CD pipeline | HTTP/HTTPS, Docker internal network | `infra/` · `.github/workflows/` |

### Luồng dữ liệu chính

```
Người dùng upload IFC
  → Frontend gửi file qua POST /api/v1/models/upload
    → Backend lưu IFC vào MinIO, tạo ModelVersion (UPLOADED)
      → Celery task: worker-ifc parse IFC
        → Extract elements, properties, quantities → PostgreSQL
        → Convert IFC → Fragments → MinIO
        → ModelVersion chuyển PROCESSING → READY
          → Frontend load Fragments từ MinIO vào Viewer Engine
            → Người dùng xem, select, inspect element
```

---

## 3. Kiến trúc triển khai

### 3.1 Tổng quan môi trường

| Môi trường | Mục đích | Infra | Domain | Dữ liệu |
|-----------|---------|-------|--------|---------|
| **Local** | Phát triển, debug | `docker-compose.yml` trên máy dev | `localhost:3000` (web) · `localhost:8000` (api) | Sample IFC files từ `samples/ifc/` |
| **Staging** | Test tích hợp, demo | Docker Compose trên VPS / cloud VM | `staging.aicad.vn` | Dữ liệu test, có thể reset |
| **Production** | Người dùng thật | Docker Compose (MVP) → Kubernetes (scale) | `app.aicad.vn` | Dữ liệu production, backup bắt buộc |

### 3.2 Kiến trúc deployment — Docker Compose

```mermaid
flowchart LR
    subgraph EXTERNAL["🌐 Internet"]
        USER["Người dùng\nBrowser"]
    end

    subgraph DOCKER["🐳 Docker Network — aicad-network"]
        NGINX["Nginx\n:443 / :80\nSSL + Rate Limit"]

        subgraph APP["Application Tier"]
            WEB["Next.js\n:3000\nSSR / Static"]
            API["FastAPI\n:8000\nREST + WS"]
        end

        subgraph WORKER["Worker Tier"]
            WIFC["worker-ifc\nIfcOpenShell\nCelery"]
            WAI["worker-ai\nLLM + RAG\nCelery"]
        end

        subgraph DATA["Data Tier"]
            PG[("PostgreSQL\n:5432\n+ PostGIS\n+ pgvector")]
            MINIO[("MinIO\n:9000\nS3-compatible")]
            REDIS[("Redis\n:6379\nCache / Queue")]
        end
    end

    USER -->|"HTTPS"| NGINX
    NGINX -->|"proxy_pass :3000"| WEB
    NGINX -->|"proxy_pass :8000/api"| API
    WEB -->|"internal fetch"| API
    API -->|"Celery dispatch"| REDIS
    REDIS -->|"task consume"| WIFC
    REDIS -->|"task consume"| WAI
    API --> PG
    API --> MINIO
    WIFC --> PG
    WIFC --> MINIO
    WAI --> PG
```

### 3.3 Yêu cầu tài nguyên tối thiểu

| Service | CPU | RAM | Disk | Ghi chú |
|---------|-----|-----|------|---------|
| **Next.js** | 1 core | 512 MB | 500 MB | SSR rendering, static assets |
| **FastAPI** | 2 cores | 1 GB | 200 MB | API handling, WebSocket connections |
| **worker-ifc** | 2 cores | 2 GB | 1 GB | IfcOpenShell xử lý IFC lớn cần RAM |
| **worker-ai** | 1 core | 1 GB | 500 MB | LLM API calls, RAG queries |
| **PostgreSQL** | 2 cores | 2 GB | 20 GB+ | Elements, properties, vectors (pgvector) |
| **MinIO** | 1 core | 512 MB | 50 GB+ | IFC files, Fragments, packages |
| **Redis** | 1 core | 256 MB | 100 MB | Celery queue, cache, sessions |
| **Nginx** | 1 core | 128 MB | 50 MB | Reverse proxy, SSL |

### 3.4 Port mapping

> [!CAUTION]
> Chỉ Nginx expose port ra ngoài Docker network. PostgreSQL (5432), Redis (6379), MinIO (9000) KHÔNG được expose ra Internet.

| Service | Internal Port | External Port | Ghi chú |
|---------|--------------|--------------|---------|
| Nginx | 80, 443 | 80, 443 | Duy nhất expose ra ngoài |
| Next.js | 3000 | — | Nginx proxy_pass |
| FastAPI | 8000 | — | Nginx proxy_pass `/api` |
| PostgreSQL | 5432 | — | Docker internal only |
| MinIO | 9000, 9001 | — | 9001 console chỉ local dev |
| Redis | 6379 | — | Docker internal only |

---

## 4. Tích hợp ưu tiên

| # | Thành phần | Nguồn | Phương thức tích hợp | License | Ưu tiên |
|---|-----------|-------|---------------------|---------|---------|
| 1 | **ThatOpen Components** | NPM `@thatopen/components` | Import trực tiếp trong `packages/bim-viewer/` | MIT | 🔴 P0 — Core viewer |
| 2 | **web-ifc** | NPM `web-ifc` | WASM module, dùng qua ThatOpen hoặc trực tiếp | MPL-2.0 | 🔴 P0 — IFC parser client |
| 3 | **Fragments** | NPM `@thatopen/fragments` | Fragment loader trong viewer | MIT | 🔴 P0 — Performance |
| 4 | **IfcOpenShell** | pip `ifcopenshell` | Python library trong `worker-ifc` | LGPL-3.0 | 🔴 P0 — IFC processing |
| 5 | **ifctester** | pip `ifctester` | IDS validation trong rule engine | LGPL-3.0 | 🟡 P1 — IDS support |
| 6 | **bcf-client** | pip `bcf-client` / custom | BCF XML/JSON export/import | MIT | 🟡 P1 — BCF interop |
| 7 | **LLM API** | OpenAI / Anthropic / local | HTTP API calls từ `worker-ai` | Commercial/varies | 🟡 P1 — AI assistant |
| 8 | **pgvector** | PostgreSQL extension | RAG vector storage, similarity search | PostgreSQL License | 🟡 P1 — RAG engine |
| 9 | **MinIO** | Docker image `minio/minio` | S3-compatible object storage | AGPL-3.0 (server) | 🔴 P0 — File storage |
| 10 | **Redis** | Docker image `redis:7` | Task queue (Celery), cache, session | BSD-3-Clause | 🔴 P0 — Queue/cache |
| 11 | **Maker.js** | NPM `makerjs` | 2D CAD overlay trong `packages/cad-canvas/` | Apache-2.0 | 🟢 P2 — CAD authoring |
| 12 | **Meilisearch** | Docker image (optional) | Element search, issue search | MIT | 🟢 P2 — Search |

> [!NOTE]
> **License lưu ý**: MinIO server là AGPL-3.0 nhưng sử dụng dạng standalone service (Docker), không link vào source code sản phẩm nên không ảnh hưởng license. IfcOpenShell là LGPL — sử dụng dạng Python library (dynamic linking) trong backend service là hợp lệ. Xem thêm tại `AGENTS.md` mục 10 — Quy tắc dependency.

---

## 5. Bảo mật và AI Safety

> [!IMPORTANT]
> Bảo mật là ưu tiên hàng đầu do ứng dụng xử lý dữ liệu BIM nhạy cảm (mô hình kiến trúc, hồ sơ thiết kế) và AI actions có khả năng thay đổi model data.

### 5.1 Tổng quan chính sách bảo mật

| # | Chính sách | Mô tả chi tiết | Mức độ |
|---|-----------|----------------|--------|
| 1 | **AI read-only default** | AI chỉ đọc dữ liệu model từ DB/tools. Không có quyền tạo, sửa, xóa element trên model production trừ khi đi qua quy trình approval đầy đủ | 🔴 Critical |
| 2 | **Model versioning immutable** | Mỗi model version sau khi tạo là bất biến (immutable). Mọi thay đổi tạo version mới. Không sửa in-place. Rollback bằng cách chỉ định version cũ | 🔴 Critical |
| 3 | **Audit trail toàn diện** | Mọi thao tác thay đổi dữ liệu phải ghi AuditLog: who (user_id), what (action), when (timestamp), before (old state), after (new state). AuditLog không xóa được | 🔴 Critical |
| 4 | **JWT authentication** | Access token 15 phút, refresh token 7 ngày. Token rotation bắt buộc. Không lưu token trong localStorage — dùng httpOnly cookie hoặc memory | 🔴 Critical |
| 5 | **RBAC 5 roles** | Phân quyền dựa trên vai trò: Admin, BIM Manager, Designer, Reviewer, Viewer. Mọi API route phải khai báo required role. Không có route "mở" trừ public viewer | 🔴 Critical |
| 6 | **AI action approval flow** | Mọi AI action thay đổi model phải qua: schema validation → rule validation → preview render → human approval → commit → audit log. Không bypass bất kỳ bước nào | 🔴 Critical |
| 7 | **No arbitrary code execution** | Không chạy code tự do từ LLM output trong backend production. AI tools được định nghĩa sẵn (whitelisted tools) với schema validation chặt | 🟡 High |
| 8 | **AI reference required** | Mọi câu trả lời AI liên quan model phải kèm reference: GlobalId, IssueId, RuleId hoặc query result. Không trả lời "trôi nổi" không có dữ liệu backing | 🟡 High |
| 9 | **Object storage isolation** | IFC files lưu trong MinIO, không serve trực tiếp qua web server. Truy cập qua pre-signed URL có TTL. Fragments cached có TTL | 🟡 High |
| 10 | **Infrastructure hardening** | Database ports không expose ra ngoài Docker network. SSL termination tại Nginx. Secrets qua environment variables, không commit vào repo | 🟡 High |

### 5.2 AI Safety — Luồng phê duyệt AI Action

```mermaid
flowchart LR
    A["AI đề xuất\nAction"] --> B["Schema\nValidation"]
    B -->|"❌ Invalid"| X1["Reject\n+ Log"]
    B -->|"✅ Valid"| C["Rule\nValidation"]
    C -->|"❌ Violates rules"| X2["Reject\n+ Log"]
    C -->|"✅ Pass"| D["Preview\nRender"]
    D --> E["Human\nReview"]
    E -->|"❌ Reject"| X3["Rejected\n+ Log"]
    E -->|"✅ Approve"| F["Commit\nNew Version"]
    F --> G["Audit Log\n+ Notify"]
    G --> H{"Rollback\ncần thiết?"}
    H -->|"Có"| I["Revert to\nPrevious Version"]
    H -->|"Không"| J["Done ✅"]
```

### 5.3 Các thao tác bắt buộc ghi Audit Log

| Thao tác | Actor | Dữ liệu ghi | Retention |
|---------|-------|-------------|-----------|
| Upload IFC | User | file_name, file_size, model_version_id | Vĩnh viễn |
| BIM Doctor check | System/User | model_version_id, rule_count, issue_count, duration | Vĩnh viễn |
| AI action (create/modify) | AI + Approver | action_type, tool_name, input, output, approver_id | Vĩnh viễn |
| AI session | User | session_id, message_count, tool_calls, model_used | 1 năm |
| Publish package | User | package_id, model_version_id, gate_status | Vĩnh viễn |
| Approve/Reject | Reviewer | target_type, target_id, decision, comment | Vĩnh viễn |
| Export/Download | User | export_type, model_version_id, format | 1 năm |
| User login/logout | User | ip_address, user_agent, method | 90 ngày |
| Permission change | Admin | user_id, old_role, new_role | Vĩnh viễn |

---

## 6. Phân quyền RBAC

### 6.1 Ma trận phân quyền

| Quyền hạn | Admin | BIM Manager | Designer | Reviewer | Viewer |
|-----------|:-----:|:-----------:|:--------:|:--------:|:------:|
| **Quản lý người dùng** | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Tạo / xóa project** | ✅ | ✅ | ❌ | ❌ | ❌ |
| **Upload IFC model** | ✅ | ✅ | ✅ | ❌ | ❌ |
| **Xem model 3D/2D** | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Inspect element** | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Chạy BIM Doctor** | ✅ | ✅ | ✅ | ❌ | ❌ |
| **Quản lý rules** | ✅ | ✅ | ❌ | ❌ | ❌ |
| **Tạo / assign issue** | ✅ | ✅ | ✅ | ✅ | ❌ |
| **Resolve / verify issue** | ✅ | ✅ | ✅ | ✅ | ❌ |
| **Import / export BCF** | ✅ | ✅ | ✅ | ❌ | ❌ |
| **Dùng AI Assistant (read-only)** | ✅ | ✅ | ✅ | ✅ | ❌ |
| **AI authoring (tạo action)** | ✅ | ✅ | ✅ | ❌ | ❌ |
| **Approve AI action** | ✅ | ✅ | ❌ | ❌ | ❌ |
| **CAD/BIM Authoring** | ✅ | ✅ | ✅ | ❌ | ❌ |
| **Publish package** | ✅ | ✅ | ❌ | ❌ | ❌ |
| **Approve publish** | ✅ | ✅ | ❌ | ✅ | ❌ |
| **Xem audit log (project)** | ✅ | ✅ | ❌ | ❌ | ❌ |
| **Xem audit log (toàn hệ thống)** | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Export / download model** | ✅ | ✅ | ✅ | ❌ | ❌ |
| **Cấu hình hệ thống** | ✅ | ❌ | ❌ | ❌ | ❌ |

### 6.2 Mô tả vai trò

| Vai trò | Nhóm người dùng | Trách nhiệm chính |
|---------|-----------------|-------------------|
| **Admin** | Quản trị hệ thống | Quản lý user, cấu hình hệ thống, xem toàn bộ audit log, quản lý rules |
| **BIM Manager** | BIM Manager / QA Lead | Upload model, chạy BIM Doctor, quản lý issue, approve AI actions, publish package |
| **Designer** | Kiến trúc sư / Kỹ sư | Upload model, xem/inspect, dùng AI assistant, CAD authoring, resolve issue |
| **Reviewer** | Chủ đầu tư / Reviewer | Xem model, review issue, comment, approve publish package |
| **Viewer** | Khách / External stakeholder | Chỉ xem model 3D/2D và inspect element. Không có quyền thay đổi bất kỳ dữ liệu nào |

### 6.3 API Authorization

```python
# Ví dụ route declaration với RBAC
@router.post("/models/upload")
async def upload_model(
    file: UploadFile,
    current_user: User = Depends(require_roles(["admin", "bim_manager", "designer"]))
):
    ...

@router.post("/publish-packages")
async def create_publish_package(
    payload: PublishPackageCreate,
    current_user: User = Depends(require_roles(["admin", "bim_manager"]))
):
    ...

@router.get("/audit-logs")
async def list_audit_logs(
    current_user: User = Depends(require_roles(["admin"]))
):
    ...
```

Mọi route phải khai báo `require_roles()`. Route không có RBAC decorator sẽ bị CI check reject.

---

## 7. Vận hành bắt buộc

> [!WARNING]
> Các yêu cầu vận hành sau đây áp dụng từ Staging trở lên. Local dev có thể đơn giản hóa nhưng phải giữ cấu trúc tương tự.

### 7.1 Danh sách yêu cầu vận hành

| # | Hạng mục | Yêu cầu | Công cụ / Phương pháp | Tần suất |
|---|---------|---------|----------------------|---------|
| 1 | **Health check** | Mọi service phải có endpoint `/health` trả về status + version. Docker HEALTHCHECK bắt buộc | FastAPI `/health`, Nginx upstream check, Docker HEALTHCHECK | Liên tục (mỗi 30s) |
| 2 | **Monitoring** | Thu thập metrics: request latency, error rate, queue depth, DB connections, disk usage | Prometheus + Grafana (production) hoặc Docker stats (staging) | Liên tục |
| 3 | **Logging** | Structured logging (JSON format) cho mọi service. Log level: ERROR ở production, DEBUG ở staging | Python `structlog`, Next.js custom logger | Liên tục |
| 4 | **Database backup** | PostgreSQL full backup tự động. Lưu backup trên storage riêng (không cùng server DB) | `pg_dump` + cron + upload S3/MinIO backup bucket | Hàng ngày (production) |
| 5 | **Backup retention** | Giữ tối thiểu 30 bản backup gần nhất. Test restore mỗi tháng | Script kiểm tra + restore vào staging | 30 ngày rolling |
| 6 | **Audit log immutable** | AuditLog table không cho phép UPDATE/DELETE. Chỉ INSERT. Không có API endpoint xóa audit | PostgreSQL trigger + revoke DELETE permission | Vĩnh viễn |
| 7 | **Security review** | Review dependency vulnerabilities, Docker image CVE, secrets rotation | `npm audit`, `pip-audit`, Docker Scout, secrets rotation script | Hàng tuần (CI) |
| 8 | **SSL certificate** | HTTPS bắt buộc trên Staging + Production. Auto-renew certificate | Let's Encrypt + certbot (hoặc Cloudflare) | Auto-renew (90 ngày) |
| 9 | **Rate limiting** | API rate limit để chống abuse: 100 req/min cho authenticated, 20 req/min cho anonymous | Nginx `limit_req_zone` | Liên tục |
| 10 | **Disaster recovery** | Tài liệu quy trình khôi phục: restore DB, redeploy services, verify data integrity | Runbook trong `.reporting/runbooks/` | Review mỗi quý |

### 7.2 Health check endpoints

```
GET /health                → { status: "ok", version: "1.0.0", uptime: 3600 }
GET /health/db             → { status: "ok", connection_pool: { active: 5, idle: 10 } }
GET /health/redis          → { status: "ok", connected: true }
GET /health/minio          → { status: "ok", buckets: ["ifc-files", "fragments", "packages"] }
GET /health/worker-ifc     → { status: "ok", queue_depth: 3, active_tasks: 1 }
GET /health/worker-ai      → { status: "ok", queue_depth: 0, active_tasks: 0 }
```

### 7.3 Cấu trúc Docker Compose — Production

```yaml
# infra/docker-compose.prod.yml (structure overview)
services:
  nginx:
    image: nginx:1.25-alpine
    ports: ["443:443", "80:80"]
    depends_on: [web, api]
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost/health"]
      interval: 30s

  web:
    build: ../../apps/web
    expose: ["3000"]
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3000"]

  api:
    build: ../../apps/api
    expose: ["8000"]
    depends_on: [postgres, redis, minio]
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:8000/health"]

  worker-ifc:
    build: ../../apps/worker-ifc
    depends_on: [postgres, redis, minio]

  worker-ai:
    build: ../../apps/worker-ai
    depends_on: [postgres, redis]

  postgres:
    image: postgis/postgis:16-3.4
    volumes: ["pgdata:/var/lib/postgresql/data"]
    # KHÔNG expose port ra ngoài

  redis:
    image: redis:7-alpine
    # KHÔNG expose port ra ngoài

  minio:
    image: minio/minio:latest
    volumes: ["miniodata:/data"]
    # KHÔNG expose port ra ngoài

volumes:
  pgdata:
  miniodata:

networks:
  default:
    name: aicad-network
```

### 7.4 CI/CD Pipeline

```mermaid
flowchart LR
    A["Push / PR"] --> B["Lint\n(ESLint + Ruff)"]
    B --> C["Type Check\n(tsc + mypy)"]
    C --> D["Unit Test\n(Vitest + pytest)"]
    D --> E["Integration Test\n(pytest + httpx)"]
    E --> F["Security Audit\n(npm audit + pip-audit)"]
    F --> G["Build\n(Docker multi-stage)"]
    G --> H{"Branch?"}
    H -->|"main"| I["Deploy Staging\n+ E2E Test"]
    H -->|"release/*"| J["Deploy Production\n+ Smoke Test"]
    I --> K["Notify ✅"]
    J --> K
```

**Quy tắc CI/CD:**

- Không merge nếu CI đỏ. Không skip test.
- Docker build phải multi-stage để tối ưu image size.
- Mọi image phải có HEALTHCHECK instruction.
- Secrets inject qua GitHub Secrets → Docker environment variables.
- Rollback production bằng cách deploy lại image tag trước đó.

---

## Tham chiếu

| Tài liệu | Liên kết |
|----------|---------|
| Product Strategy | `docs/01_PRODUCT_STRATEGY.md` |
| Domain Governance | `docs/02_DOMAIN_GOVERNANCE.md` |
| Modules & User Journeys | `docs/03_MODULES_AND_USER_JOURNEYS.md` |
| Data Model & API | `docs/04_DATA_MODEL_AND_API.md` |
| Roadmap & Delivery Plan | `docs/06_ROADMAP_AND_DELIVERY_PLAN.md` |
| QA & Acceptance | `docs/07_QA_ACCEPTANCE.md` |
| Multi-Agent Guide | `AGENTS.md` |
