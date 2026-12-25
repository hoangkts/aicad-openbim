# 08 — Repo Study Matrix (Ma trận nghiên cứu Repo)

> **Dự án**: AiCAD Web OpenBIM Studio
> **Ngày cập nhật: 2026-05-21.**

---

## Mục lục

1. [Tổng quan chiến lược nghiên cứu](#1-tổng-quan-chiến-lược-nghiên-cứu)
2. [P0 — Core Dependencies (6 repos)](#2-p0--core-dependencies-6-repos)
3. [P1 — AI/CAD Extensions (6 repos)](#3-p1--aicad-extensions-6-repos)
4. [P2 — Study & Alternative (7 repos)](#4-p2--study--alternative-7-repos)
5. [Download Plan](#5-download-plan)
6. [Clone chiến lược](#6-clone-chiến-lược)
7. [License Compliance Notes](#7-license-compliance-notes)

---

## 1. Tổng quan chiến lược nghiên cứu

### 1.1 Phân loại ưu tiên

```mermaid
graph TD
    subgraph "P0 — Core Dependencies"
        P0A["ThatOpen Components<br/>Viewer engine"]
        P0B["web-ifc<br/>IFC WASM parser"]
        P0C["Fragments<br/>Performance format"]
        P0D["IfcOpenShell<br/>Backend IFC"]
        P0E["IDS<br/>BIM requirements"]
        P0F["BCF-API<br/>Issue exchange"]
    end

    subgraph "P1 — AI/CAD Extensions"
        P1A["IFC Bonsai MCP<br/>AI-driven IFC"]
        P1B["Text2BIM<br/>Text-to-BIM"]
        P1C["Speckle Server<br/>AEC data hub"]
        P1D["Maker.js<br/>2D CAD"]
        P1E["JSCAD<br/>Parametric 3D"]
        P1F["Replicad<br/>Browser 3D"]
    end

    subgraph "P2 — Study & Alternative"
        P2A["xeokit SDK"]
        P2B["BIMserver"]
        P2C["BIMsurfer"]
        P2D["xBIM Essentials"]
        P2E["xBIM WebUI"]
        P2F["FreeCAD"]
        P2G["LibreCAD"]
    end

    P0A --> P1D
    P0D --> P1A
    P0A -.-> P2A

    style P0A fill:#4CAF50,color:#fff
    style P0B fill:#4CAF50,color:#fff
    style P0C fill:#4CAF50,color:#fff
    style P0D fill:#4CAF50,color:#fff
    style P0E fill:#4CAF50,color:#fff
    style P0F fill:#4CAF50,color:#fff
    style P1A fill:#2196F3,color:#fff
    style P1B fill:#2196F3,color:#fff
    style P1C fill:#2196F3,color:#fff
    style P1D fill:#2196F3,color:#fff
    style P1E fill:#2196F3,color:#fff
    style P1F fill:#2196F3,color:#fff
    style P2A fill:#9E9E9E,color:#fff
    style P2B fill:#9E9E9E,color:#fff
    style P2C fill:#9E9E9E,color:#fff
    style P2D fill:#9E9E9E,color:#fff
    style P2E fill:#9E9E9E,color:#fff
    style P2F fill:#9E9E9E,color:#fff
    style P2G fill:#9E9E9E,color:#fff
```

### 1.2 Chiến lược sử dụng

| Chiến lược | Ký hiệu | Mô tả | Ví dụ |
|-----------|---------|-------|-------|
| **Core dependency** | 🟢 | Cài đặt qua package manager, dùng trực tiếp trong production code | ThatOpen Components, web-ifc, Fragments |
| **Core backend** | 🟢 | Cài đặt trong backend/worker, dùng cho IFC processing pipeline | IfcOpenShell |
| **Spec/reference** | 📘 | Đọc spec, implement theo chuẩn, không clone vào code | IDS, BCF-API |
| **Fork/adapt** | 🔵 | Fork repo, tùy chỉnh cho phù hợp dự án | IFC Bonsai MCP |
| **Use package** | 🔵 | Cài đặt package, dùng cho tính năng mở rộng | Maker.js, JSCAD |
| **Study architecture** | 📖 | Đọc code để học kiến trúc, pattern, không merge vào core | Text2BIM, BIMserver |
| **Study only** | ⬜ | Đọc tham khảo, không dùng trực tiếp (license hoặc tech mismatch) | xeokit, FreeCAD |
| **Prototype** | 🧪 | Dùng thử nghiệm trong sandbox, quyết định sau | Replicad |

---

## 2. P0 — Core Dependencies (6 repos)

> [!IMPORTANT]
> P0 là các repo **bắt buộc** cho MVP. Phải clone, study kỹ và tích hợp vào sản phẩm. Mọi breaking change từ P0 repos cần ADR.

| # | Priority | Repo | URL | Role / Purpose | Strategy | Recommended Action | Clone Command | Phase | License |
|---|----------|------|-----|---------------|----------|-------------------|--------------|-------|---------|
| 1 | P0 | **ThatOpen Components** | [engine_components](https://github.com/ThatOpen/engine_components) | Viewer Web BIM chính: load IFC/Fragments, render 3D, select/highlight, section plane, measurement. Là viewer engine cho toàn bộ module Viewer + Inspector. | 🟢 Core dependency | Cài đặt qua npm. Đọc kỹ API docs + examples. Wrap trong `packages/bim-viewer/` để tách abstraction. | `git clone https://github.com/ThatOpen/engine_components.git research/p0-core/engine_components` | MVP Sprint 1-2 | **MIT** ✅ |
| 2 | P0 | **web-ifc** | [engine_web-ifc](https://github.com/ThatOpen/engine_web-ifc) | Read/write IFC files trong browser bằng JS/WASM. Parse IFC geometry + data. Là engine bên dưới ThatOpen Components. | 🟢 Core dependency | Cài đặt qua npm (tự động theo ThatOpen). Study WASM build process. Lưu ý: file-level copyleft MPL-2.0. | `git clone https://github.com/ThatOpen/engine_web-ifc.git research/p0-core/engine_web-ifc` | MVP Sprint 1 | **MPL-2.0** ⚠️ |
| 3 | P0 | **Fragments** | [engine_fragment](https://github.com/ThatOpen/engine_fragment) | Format hiệu suất cao để load BIM model trong browser. IFC → Fragments conversion giúp load nhanh hơn 10-100x so với raw IFC. | 🟢 Core dependency | Cài đặt qua npm. Backend worker convert IFC → Fragments, frontend chỉ load Fragments. Study serialization format. | `git clone https://github.com/ThatOpen/engine_fragment.git research/p0-core/engine_fragment` | MVP Sprint 1-2 | **MIT** ✅ |
| 4 | P0 | **IfcOpenShell** | [IfcOpenShell](https://github.com/IfcOpenShell/IfcOpenShell) | Backend IFC parse/validate bằng Python. Extract elements, properties, quantities. Chạy ifctester (IDS validation), ifcpatch, bcf handler. Là engine chính cho worker-ifc. | 🟢 Core backend | Cài đặt qua pip (`ifcopenshell`). Study các modules: ifcopenshell.api, ifcopenshell.util, ifctester, ifcpatch. Dùng trong Docker worker. | `git clone https://github.com/IfcOpenShell/IfcOpenShell.git research/p0-core/IfcOpenShell` | MVP Sprint 1-3 | **LGPL/GPL** ⚠️ |
| 5 | P0 | **buildingSMART IDS** | [IDS](https://github.com/buildingSMART/IDS) | XML standard (Information Delivery Specification) để định nghĩa BIM information requirements. Dùng làm spec cho BIM Doctor rule engine. | 📘 Spec/reference | Đọc spec XML schema. Map IDS → internal rule YAML format. Implement IDS importer trong rule-engine package. Không cần clone toàn bộ. | `git clone https://github.com/buildingSMART/IDS.git research/p0-core/IDS` | MVP Sprint 3-4 | **CC-BY-SA-4.0** ✅ |
| 6 | P0 | **buildingSMART BCF-API** | [BCF-API](https://github.com/buildingSMART/BCF-API) | REST API specification cho BIM Collaboration Format. Chuẩn trao đổi issue/viewpoint giữa các phần mềm BIM. Dùng cho issue management + BCF export/import. | 📘 Spec/reference | Đọc API spec (OpenAPI). Implement BCF-compatible endpoints trong backend. Study topic/viewpoint/comment schema. Implement BCF XML export. | `git clone https://github.com/buildingSMART/BCF-API.git research/p0-core/BCF-API` | MVP Sprint 4-5 | **CC-BY-SA-4.0** ✅ |

### Ghi chú P0

- **ThatOpen ecosystem** (Components + web-ifc + Fragments) là bộ 3 không tách rời. Cài Components sẽ kéo theo web-ifc và Fragments.
- **IfcOpenShell** chạy ở backend Python, không chạy ở frontend. License LGPL cho phép dùng làm service (không link static).
- **IDS + BCF-API** là spec/reference, không phải thư viện. Clone để đọc schema, implement theo chuẩn.

---

## 3. P1 — AI/CAD Extensions (6 repos)

> [!NOTE]
> P1 là các repo cho **tính năng mở rộng** sau MVP core. Ưu tiên study architecture và prototype trước khi tích hợp.

| # | Priority | Repo | URL | Role / Purpose | Strategy | Recommended Action | Clone Command | Phase | License |
|---|----------|------|-----|---------------|----------|-------------------|--------------|-------|---------|
| 1 | P1 | **IFC Bonsai MCP** | [ifc-bonsai-mcp](https://github.com/Show2Instruct/ifc-bonsai-mcp) | MCP (Model Context Protocol) server cho AI-driven IFC editing. Cho phép LLM tương tác với IFC model qua tool calling. | 🔵 Fork/adapt | Fork repo. Study tool schema definitions. Adapt MCP tools cho AiCAD AI assistant. Tích hợp vào worker-ai. | `git clone https://github.com/Show2Instruct/ifc-bonsai-mcp.git research/p1-ai-cad/ifc-bonsai-mcp` | Phase 2 (AI tools) | **MIT** ✅ |
| 2 | P1 | **Text2BIM** | [Text2BIM](https://github.com/dcy0577/Text2BIM) | Multi-agent system: text description → BIM model (IFC). Dùng LLM + code generation + IfcOpenShell. | 📖 Study architecture | Study multi-agent architecture, prompt engineering, IFC generation pipeline. Áp dụng patterns cho AIArch Option Explorer. Không merge code trực tiếp. | `git clone https://github.com/dcy0577/Text2BIM.git research/p1-ai-cad/Text2BIM` | Phase 2-3 (Option Explorer) | **MIT** ✅ |
| 3 | P1 | **Speckle Server** | [speckle-server](https://github.com/specklesystems/speckle-server) | AEC data hub: version control cho 3D models, real-time collaboration, data connectors. Study kiến trúc versioning và collaboration. | 📖 Study / deploy optional | Study model versioning, stream/branch/commit pattern, GraphQL API design, real-time sync. Có thể deploy standalone để test interop. | `git clone https://github.com/specklesystems/speckle-server.git research/p1-ai-cad/speckle-server` | Phase 3 (Collaboration) | **Apache-2.0** ✅ |
| 4 | P1 | **Maker.js** | [maker.js](https://github.com/microsoft/maker.js) | Thư viện 2D vector/CAD sketch: tạo đường thẳng, arc, path, boolean operations. Dùng cho CAD overlay trong Web CAD Authoring module. | 🔵 Use package | Cài qua npm. Wrap trong `packages/cad-canvas/`. Study API: model, path, chain, measure. Tích hợp vào authoring canvas. | `git clone https://github.com/microsoft/maker.js.git research/p1-ai-cad/maker.js` | Phase 3 (CAD Authoring) | **Apache-2.0** ✅ |
| 5 | P1 | **JSCAD** | [OpenJSCAD.org](https://github.com/jscad/OpenJSCAD.org) | Parametric 2D/3D design bằng JavaScript. Code-first approach: viết JS/TS → generate geometry. Dùng cho parametric modeling trong authoring. | 🔵 Use package / study | Cài `@jscad/modeling` qua npm. Study parametric API: primitives, booleans, transforms, extrusions. Evaluate cho parametric wall/slab generation. | `git clone https://github.com/jscad/OpenJSCAD.org.git research/p1-ai-cad/OpenJSCAD` | Phase 3-4 (Parametric) | **MIT** ✅ |
| 6 | P1 | **Replicad** | [replicad](https://github.com/sgenoud/replicad) | Browser-based 3D modeling library dùng OpenCascade WASM. Tạo solid geometry (BRep) trong browser. Candidate cho advanced 3D authoring. | 🧪 Prototype | Clone và chạy demo. Evaluate WASM bundle size, performance, API ergonomics. So sánh với JSCAD. Quyết định dùng hay không qua ADR. | `git clone https://github.com/sgenoud/replicad.git research/p1-ai-cad/replicad` | Phase 4 (Advanced CAD) | **MIT** ✅ |

### Ghi chú P1

- **IFC Bonsai MCP** là repo quan trọng nhất trong P1 — cung cấp pattern cho AI ↔ IFC interaction qua tool calling.
- **Maker.js** (Microsoft, Apache-2.0) là lựa chọn an toàn cho 2D CAD overlay. Mature, well-documented.
- **JSCAD vs Replicad**: cần ADR để chọn 1 trong 2 cho 3D parametric. JSCAD nhẹ hơn, Replicad mạnh hơn (BRep via OpenCascade).
- **Speckle Server** là repo lớn (~500 MB). Chỉ clone khi cần study versioning pattern hoặc test interop.

---

## 4. P2 — Study & Alternative (7 repos)

> [!WARNING]
> P2 repos chỉ để **nghiên cứu và học hỏi**. Không merge code vào core product. Đặc biệt lưu ý license AGPL/GPL.

| # | Priority | Repo | URL | Role / Purpose | Strategy | Recommended Action | Clone Command | Phase | License |
|---|----------|------|-----|---------------|----------|-------------------|--------------|-------|---------|
| 1 | P2 | **xeokit SDK** | [xeokit-sdk](https://github.com/xeokit/xeokit-sdk) | BIM viewer SDK hiệu suất cao. Load IFC/glTF/XKT. Alternative viewer nếu ThatOpen không đáp ứng. | ⬜ Study only | Study architecture: scene graph, LOD, streaming, annotation. So sánh performance với ThatOpen. **KHÔNG dùng trong core** vì AGPL. | `git clone https://github.com/xeokit/xeokit-sdk.git research/p2-study/xeokit-sdk` | Khi cần benchmark | **AGPL-3.0** ❌ |
| 2 | P2 | **BIMserver** | [BIMserver](https://github.com/opensourceBIM/BIMserver) | IFC model server Java. Quản lý IFC models, versioning, query, plugin system. Reference architecture cho backend. | 📖 Study architecture | Study: model storage, versioning, query language (BimQL), plugin architecture, serializer pattern. Áp dụng concepts cho AiCAD backend. | `git clone https://github.com/opensourceBIM/BIMserver.git research/p2-study/BIMserver` | Khi thiết kế backend | **AGPL-3.0** ❌ |
| 3 | P2 | **BIMsurfer** | [BIMsurfer](https://github.com/opensourceBIM/BIMsurfer) | WebGL IFC viewer client cho BIMserver. Study rendering pipeline và BIMserver integration pattern. | ⬜ Study | Study: WebGL rendering, BIMserver client protocol, geometry streaming. So sánh approach với ThatOpen Fragments. | `git clone https://github.com/opensourceBIM/BIMsurfer.git research/p2-study/BIMsurfer` | Khi cần | **MIT** ✅ |
| 4 | P2 | **xBIM Essentials** | [XbimEssentials](https://github.com/xBimTeam/XbimEssentials) | .NET IFC read/write library. Alternative backend nếu cần .NET processing. Mature, well-tested IFC implementation. | ⬜ Alternative backend | Study: IFC object model trong .NET, geometry processing, COBie export. Tham khảo nếu cần .NET microservice cho heavy IFC processing. | `git clone https://github.com/xBimTeam/XbimEssentials.git research/p2-study/XbimEssentials` | Khi cần .NET | **CDDL-1.0** ⚠️ |
| 5 | P2 | **xBIM WebUI** | [XbimWebUI](https://github.com/xBimTeam/XbimWebUI) | Web components for xBIM ecosystem. WebGL viewer, navigator, property grid. Alternative viewer components. | ⬜ Alternative viewer | Study: component architecture, property grid UI, navigator pattern. Tham khảo UI patterns cho Inspector panel. | `git clone https://github.com/xBimTeam/XbimWebUI.git research/p2-study/XbimWebUI` | Khi cần UI ref | **CDDL-1.0** ⚠️ |
| 6 | P2 | **FreeCAD** | [FreeCAD](https://github.com/FreeCAD/FreeCAD) | Desktop parametric CAD/BIM application. Open-source, Python scriptable. Reference cho BIM authoring workflow và parametric modeling. | ⬜ Study | Study: BIM workbench, IFC export pipeline, parametric constraint solver, scripting API. **Repo rất lớn (~2 GB)** — chỉ clone khi cần nghiên cứu sâu. | `git clone --depth 1 https://github.com/FreeCAD/FreeCAD.git research/p2-study/FreeCAD` | Khi thiết kế authoring | **LGPL-2.1** ⚠️ |
| 7 | P2 | **LibreCAD** | [LibreCAD](https://github.com/LibreCAD/LibreCAD) | Desktop 2D CAD application. Open-source, C++. Reference cho 2D drafting tools, DXF format handling. | ⬜ Study | Study: 2D drawing tools, snap/grid system, layer management, DXF read/write. Tham khảo cho CAD canvas interactions. | `git clone --depth 1 https://github.com/LibreCAD/LibreCAD.git research/p2-study/LibreCAD` | Khi thiết kế 2D CAD | **GPL-2.0** ❌ |

### Ghi chú P2

- **xeokit SDK** và **BIMserver** có license **AGPL-3.0** — chỉ study, tuyệt đối không merge code vào core product.
- **FreeCAD** repo rất lớn (~2 GB), dùng `--depth 1` để shallow clone, tiết kiệm dung lượng.
- **xBIM** (CDDL-1.0) cho phép dùng nhưng cần review kỹ obligations nếu muốn tích hợp.
- P2 repos nên clone theo nhu cầu, không cần clone tất cả cùng lúc.

---

## 5. Download Plan

### 5.1 Chuẩn bị thư mục

```bash
# Tạo cấu trúc thư mục research
mkdir -p research/p0-core
mkdir -p research/p1-ai-cad
mkdir -p research/p2-study
```

### 5.2 Clone P0 — Core Dependencies (bắt buộc cho MVP)

```bash
# === P0: Core Dependencies ===
# Ưu tiên clone đầu tiên, cần thiết cho MVP

# 1. ThatOpen Components — Viewer engine
git clone https://github.com/ThatOpen/engine_components.git research/p0-core/engine_components

# 2. web-ifc — WASM IFC parser
git clone https://github.com/ThatOpen/engine_web-ifc.git research/p0-core/engine_web-ifc

# 3. Fragments — High-performance BIM format
git clone https://github.com/ThatOpen/engine_fragment.git research/p0-core/engine_fragment

# 4. IfcOpenShell — Backend IFC processing (repo lớn ~500 MB)
git clone https://github.com/IfcOpenShell/IfcOpenShell.git research/p0-core/IfcOpenShell

# 5. buildingSMART IDS — BIM requirements spec
git clone https://github.com/buildingSMART/IDS.git research/p0-core/IDS

# 6. buildingSMART BCF-API — Issue exchange spec
git clone https://github.com/buildingSMART/BCF-API.git research/p0-core/BCF-API

echo "✅ P0 repos cloned successfully"
```

### 5.3 Clone P1 — AI/CAD Extensions (khi bắt đầu phase 2+)

```bash
# === P1: AI/CAD Extensions ===
# Clone khi bắt đầu phát triển AI tools và CAD authoring

# 1. IFC Bonsai MCP — AI-driven IFC editing
git clone https://github.com/Show2Instruct/ifc-bonsai-mcp.git research/p1-ai-cad/ifc-bonsai-mcp

# 2. Text2BIM — Multi-agent Text-to-BIM (study)
git clone https://github.com/dcy0577/Text2BIM.git research/p1-ai-cad/Text2BIM

# 3. Speckle Server — AEC data hub (repo lớn ~500 MB, clone khi cần)
git clone https://github.com/specklesystems/speckle-server.git research/p1-ai-cad/speckle-server

# 4. Maker.js — 2D CAD sketch library
git clone https://github.com/microsoft/maker.js.git research/p1-ai-cad/maker.js

# 5. JSCAD — Parametric 2D/3D design
git clone https://github.com/jscad/OpenJSCAD.org.git research/p1-ai-cad/OpenJSCAD

# 6. Replicad — Browser-based 3D modeling
git clone https://github.com/sgenoud/replicad.git research/p1-ai-cad/replicad

echo "✅ P1 repos cloned successfully"
```

### 5.4 Clone P2 — Study & Alternative (theo nhu cầu)

```bash
# === P2: Study & Alternative ===
# Clone THEO NHU CẦU, không cần clone tất cả

# 1. xeokit SDK — Alternative BIM viewer (AGPL — study only!)
git clone https://github.com/xeokit/xeokit-sdk.git research/p2-study/xeokit-sdk

# 2. BIMserver — IFC model server (AGPL — study only!)
git clone https://github.com/opensourceBIM/BIMserver.git research/p2-study/BIMserver

# 3. BIMsurfer — WebGL IFC viewer
git clone https://github.com/opensourceBIM/BIMsurfer.git research/p2-study/BIMsurfer

# 4. xBIM Essentials — .NET IFC library
git clone https://github.com/xBimTeam/XbimEssentials.git research/p2-study/XbimEssentials

# 5. xBIM WebUI — Web viewer components
git clone https://github.com/xBimTeam/XbimWebUI.git research/p2-study/XbimWebUI

# 6. FreeCAD — Desktop parametric CAD/BIM (repo rất lớn — shallow clone!)
git clone --depth 1 https://github.com/FreeCAD/FreeCAD.git research/p2-study/FreeCAD

# 7. LibreCAD — 2D CAD reference (GPL — study only!)
git clone --depth 1 https://github.com/LibreCAD/LibreCAD.git research/p2-study/LibreCAD

echo "✅ P2 repos cloned successfully"
```

### 5.5 Script tổng hợp

Đặt script tại `scripts/clone_research_repos.sh`:

```bash
#!/bin/bash
# AiCAD Web OpenBIM Studio — Clone Research Repos
# Usage: bash scripts/clone_research_repos.sh [p0|p1|p2|all]

set -e

RESEARCH_DIR="research"
LEVEL="${1:-p0}"

clone_p0() {
    echo "📦 Cloning P0 — Core Dependencies..."
    mkdir -p "$RESEARCH_DIR/p0-core"
    
    repos=(
        "https://github.com/ThatOpen/engine_components.git|engine_components"
        "https://github.com/ThatOpen/engine_web-ifc.git|engine_web-ifc"
        "https://github.com/ThatOpen/engine_fragment.git|engine_fragment"
        "https://github.com/IfcOpenShell/IfcOpenShell.git|IfcOpenShell"
        "https://github.com/buildingSMART/IDS.git|IDS"
        "https://github.com/buildingSMART/BCF-API.git|BCF-API"
    )
    
    for entry in "${repos[@]}"; do
        IFS='|' read -r url name <<< "$entry"
        target="$RESEARCH_DIR/p0-core/$name"
        if [ -d "$target" ]; then
            echo "  ⏭️  $name already exists, skipping"
        else
            echo "  📥 Cloning $name..."
            git clone "$url" "$target"
        fi
    done
    echo "✅ P0 complete"
}

clone_p1() {
    echo "📦 Cloning P1 — AI/CAD Extensions..."
    mkdir -p "$RESEARCH_DIR/p1-ai-cad"
    
    repos=(
        "https://github.com/Show2Instruct/ifc-bonsai-mcp.git|ifc-bonsai-mcp"
        "https://github.com/dcy0577/Text2BIM.git|Text2BIM"
        "https://github.com/specklesystems/speckle-server.git|speckle-server"
        "https://github.com/microsoft/maker.js.git|maker.js"
        "https://github.com/jscad/OpenJSCAD.org.git|OpenJSCAD"
        "https://github.com/sgenoud/replicad.git|replicad"
    )
    
    for entry in "${repos[@]}"; do
        IFS='|' read -r url name <<< "$entry"
        target="$RESEARCH_DIR/p1-ai-cad/$name"
        if [ -d "$target" ]; then
            echo "  ⏭️  $name already exists, skipping"
        else
            echo "  📥 Cloning $name..."
            git clone "$url" "$target"
        fi
    done
    echo "✅ P1 complete"
}

clone_p2() {
    echo "📦 Cloning P2 — Study & Alternative..."
    mkdir -p "$RESEARCH_DIR/p2-study"
    
    # Regular clones
    repos=(
        "https://github.com/xeokit/xeokit-sdk.git|xeokit-sdk"
        "https://github.com/opensourceBIM/BIMserver.git|BIMserver"
        "https://github.com/opensourceBIM/BIMsurfer.git|BIMsurfer"
        "https://github.com/xBimTeam/XbimEssentials.git|XbimEssentials"
        "https://github.com/xBimTeam/XbimWebUI.git|XbimWebUI"
    )
    
    for entry in "${repos[@]}"; do
        IFS='|' read -r url name <<< "$entry"
        target="$RESEARCH_DIR/p2-study/$name"
        if [ -d "$target" ]; then
            echo "  ⏭️  $name already exists, skipping"
        else
            echo "  📥 Cloning $name..."
            git clone "$url" "$target"
        fi
    done
    
    # Shallow clones (large repos)
    shallow_repos=(
        "https://github.com/FreeCAD/FreeCAD.git|FreeCAD"
        "https://github.com/LibreCAD/LibreCAD.git|LibreCAD"
    )
    
    for entry in "${shallow_repos[@]}"; do
        IFS='|' read -r url name <<< "$entry"
        target="$RESEARCH_DIR/p2-study/$name"
        if [ -d "$target" ]; then
            echo "  ⏭️  $name already exists, skipping"
        else
            echo "  📥 Shallow cloning $name..."
            git clone --depth 1 "$url" "$target"
        fi
    done
    echo "✅ P2 complete"
}

case "$LEVEL" in
    p0)   clone_p0 ;;
    p1)   clone_p1 ;;
    p2)   clone_p2 ;;
    all)  clone_p0; clone_p1; clone_p2 ;;
    *)    echo "Usage: $0 [p0|p1|p2|all]"; exit 1 ;;
esac

echo ""
echo "📊 Research directory summary:"
echo "   P0 (core):    $(ls -d $RESEARCH_DIR/p0-core/*/ 2>/dev/null | wc -l | tr -d ' ') repos"
echo "   P1 (ai-cad):  $(ls -d $RESEARCH_DIR/p1-ai-cad/*/ 2>/dev/null | wc -l | tr -d ' ') repos"
echo "   P2 (study):   $(ls -d $RESEARCH_DIR/p2-study/*/ 2>/dev/null | wc -l | tr -d ' ') repos"
echo "   Total size:   $(du -sh $RESEARCH_DIR 2>/dev/null | cut -f1)"
```

---

## 6. Clone chiến lược

### 6.1 Khi nào Clone / Fork / Chỉ học

| Tình huống | Hành động | Lý do |
|-----------|----------|-------|
| Repo là **core dependency** (ThatOpen, web-ifc, Fragments) | **Clone để study** + **cài qua npm** | Cần đọc source code để hiểu API, debug. Production dùng package từ npm registry. |
| Repo là **backend engine** (IfcOpenShell) | **Clone để study** + **cài qua pip** | Cần đọc Python modules, test scripts. Production cài trong Docker image. |
| Repo là **spec/reference** (IDS, BCF-API) | **Clone để đọc schema** | Cần đọc XML/OpenAPI spec offline. Implement theo chuẩn, không import code. |
| Repo cần **tùy chỉnh** (IFC Bonsai MCP) | **Fork trên GitHub** + clone fork | Cần modify tool schemas, adapt cho AiCAD. Giữ upstream remote để sync updates. |
| Repo là **package sẵn dùng** (Maker.js, JSCAD) | **Clone để study** + **cài qua npm** | Đọc source để hiểu API, examples. Production cài package. |
| Repo cần **evaluate** (Replicad) | **Clone + prototype** | Chạy demo, benchmark, so sánh alternatives. Quyết định qua ADR. |
| Repo có **AGPL license** (xeokit, BIMserver) | **Clone để study ONLY** | Học architecture, patterns. Tuyệt đối không copy/merge code vào product. |
| Repo **rất lớn** (FreeCAD ~2 GB) | **Shallow clone** (`--depth 1`) | Tiết kiệm dung lượng. Chỉ cần latest source, không cần full history. |
| Repo chỉ cần **đọc tham khảo** (LibreCAD) | **Clone khi cần** hoặc **đọc trên GitHub** | Không urgent. Chỉ clone khi cần study cụ thể. |

### 6.2 Quy tắc quản lý research repos

| Quy tắc | Chi tiết |
|---------|---------|
| **Tách biệt hoàn toàn** | `research/` không được import vào `apps/` hoặc `packages/`. Không có symlink, alias, hay path reference. |
| **Gitignore** | Thêm `research/` vào `.gitignore` của repo chính. Repos nghiên cứu không commit vào product repo. |
| **Ghi chú phát hiện** | Khi study repo và phát hiện pattern hữu ích → ghi vào `.reporting/adr/` hoặc note trong docs. Trích dẫn nguồn. |
| **Không copy code** | Đặc biệt với AGPL/GPL repos. Study concept → viết lại từ đầu bằng logic riêng. |
| **Update định kỳ** | P0 repos: `git pull` hàng tuần. P1/P2: update khi cần. |

### 6.3 Fork workflow (cho IFC Bonsai MCP)

```bash
# 1. Fork trên GitHub UI: Show2Instruct/ifc-bonsai-mcp → your-org/ifc-bonsai-mcp

# 2. Clone fork
git clone https://github.com/your-org/ifc-bonsai-mcp.git research/p1-ai-cad/ifc-bonsai-mcp

# 3. Thêm upstream remote
cd research/p1-ai-cad/ifc-bonsai-mcp
git remote add upstream https://github.com/Show2Instruct/ifc-bonsai-mcp.git

# 4. Sync upstream khi cần
git fetch upstream
git merge upstream/main
```

---

## 7. License Compliance Notes

### 7.1 Ma trận License

| License | Loại | Dùng trong core? | Điều kiện | Repos |
|---------|------|-----------------|----------|-------|
| **MIT** | Permissive | ✅ Tự do | Giữ copyright notice | ThatOpen Components, Fragments, IFC Bonsai MCP, Text2BIM, JSCAD, Replicad, BIMsurfer |
| **Apache-2.0** | Permissive | ✅ Tự do | Giữ copyright + NOTICE file, ghi rõ modifications | Maker.js, Speckle Server |
| **MPL-2.0** | Weak copyleft | ✅ Cẩn thận | File-level copyleft: nếu sửa file gốc MPL → file đó phải public. File mới tự viết không bị ảnh hưởng. | web-ifc |
| **LGPL-2.1 / LGPL-3.0** | Weak copyleft | ⚠️ Backend service OK | Dùng làm library (dynamic link) OK. Không static link vào closed-source. Backend Docker service hoàn toàn OK. | IfcOpenShell (một số modules), FreeCAD |
| **GPL-2.0 / GPL-3.0** | Strong copyleft | ❌ Không dùng trong core | Nếu dùng → toàn bộ product phải GPL. Chỉ study. | IfcOpenShell (một số modules), LibreCAD |
| **AGPL-3.0** | Network copyleft | ❌ Tuyệt đối không | Nếu dùng trong web service → phải public toàn bộ source. Chỉ study architecture. | xeokit SDK, BIMserver |
| **CDDL-1.0** | Weak copyleft | ⚠️ Cần review | File-level copyleft tương tự MPL. Không phổ biến, cần legal review nếu muốn tích hợp. | xBIM Essentials, xBIM WebUI |
| **CC-BY-SA-4.0** | Creative Commons | ✅ Cho spec/docs | Dùng spec/schema tự do. Nếu tạo derivative → phải SA (ShareAlike). | buildingSMART IDS, BCF-API |

### 7.2 Quy tắc license bắt buộc

> [!CAUTION]
> Vi phạm license có thể dẫn đến hậu quả pháp lý nghiêm trọng. Tuân thủ nghiêm ngặt các quy tắc sau.

1. **Trước khi dùng bất kỳ repo/package nào**: kiểm tra license. Ghi vào PR description.
2. **AGPL repos** (xeokit, BIMserver): chỉ đọc, study architecture. Không copy code, không dùng API, không deploy cùng product.
3. **GPL repos** (LibreCAD, một số IfcOpenShell modules): chỉ study. Nếu cần tính năng tương tự → viết lại từ đầu.
4. **LGPL repos** (IfcOpenShell core): OK cho backend service chạy trong Docker container riêng. Không static link.
5. **MPL-2.0** (web-ifc): OK dùng trực tiếp. Nếu sửa file gốc → file đó phải public. File mới tự viết không bị ảnh hưởng.
6. **MIT/Apache-2.0**: tự do dùng. Giữ copyright notice và NOTICE file.
7. **Khi nghi ngờ**: hỏi, tạo ADR, hoặc không dùng. An toàn hơn rủi ro.

### 7.3 Checklist license cho production dependencies

| Kiểm tra | Trạng thái |
|---------|-----------|
| Tất cả npm dependencies có license compatible (MIT/Apache/ISC/BSD) | ⬜ |
| Tất cả pip dependencies có license compatible | ⬜ |
| web-ifc MPL-2.0: không có file gốc bị sửa mà chưa public | ⬜ |
| IfcOpenShell: chỉ dùng trong Docker service, không static link | ⬜ |
| Không có code copy từ AGPL/GPL repos trong `apps/` hoặc `packages/` | ⬜ |
| COPYRIGHT / NOTICE files giữ nguyên cho dependencies | ⬜ |
| `license-checker` hoặc `pip-licenses` chạy trong CI | ⬜ |
