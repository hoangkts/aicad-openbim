#!/bin/bash
# ============================================================================
# AiCAD Web OpenBIM Studio — Clone Research Repos
# ============================================================================
# Script tải tất cả repos nghiên cứu theo ma trận ưu tiên P0/P1/P2.
# Sử dụng --depth 1 để tiết kiệm dung lượng.
# Chạy: chmod +x scripts/clone_research_repos.sh && ./scripts/clone_research_repos.sh
# ============================================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
RESEARCH_DIR="$PROJECT_DIR/research"

echo "============================================"
echo "  AiCAD — Clone Research Repos"
echo "  Target: $RESEARCH_DIR"
echo "============================================"
echo ""

# Tạo thư mục nghiên cứu
mkdir -p "$RESEARCH_DIR/p0-core"
mkdir -p "$RESEARCH_DIR/p1-ai-cad"
mkdir -p "$RESEARCH_DIR/p2-study"

# Hàm clone an toàn (skip nếu đã tồn tại)
clone_repo() {
    local url="$1"
    local target_dir="$2"
    local repo_name=$(basename "$url" .git)
    local full_path="$target_dir/$repo_name"

    if [ -d "$full_path" ]; then
        echo "  ⏭️  Đã tồn tại: $repo_name"
    else
        echo "  📦 Cloning: $repo_name ..."
        git clone --depth 1 "$url" "$full_path" 2>&1 | tail -1
        echo "  ✅ Done: $repo_name"
    fi
}

# ============================================================================
# P0 — Core Dependencies (Clone ngay)
# ============================================================================
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  🔴 P0 — Core Dependencies"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

clone_repo "https://github.com/ThatOpen/engine_components.git"    "$RESEARCH_DIR/p0-core"
clone_repo "https://github.com/ThatOpen/engine_web-ifc.git"       "$RESEARCH_DIR/p0-core"
clone_repo "https://github.com/ThatOpen/engine_fragment.git"      "$RESEARCH_DIR/p0-core"
clone_repo "https://github.com/IfcOpenShell/IfcOpenShell.git"     "$RESEARCH_DIR/p0-core"
clone_repo "https://github.com/buildingSMART/IDS.git"             "$RESEARCH_DIR/p0-core"
clone_repo "https://github.com/buildingSMART/BCF-API.git"         "$RESEARCH_DIR/p0-core"

# ============================================================================
# P1 — AI / Project Hub / CAD Sketch
# ============================================================================
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  🟡 P1 — AI / CAD / Data Hub"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

clone_repo "https://github.com/Show2Instruct/ifc-bonsai-mcp.git"  "$RESEARCH_DIR/p1-ai-cad"
clone_repo "https://github.com/dcy0577/Text2BIM.git"              "$RESEARCH_DIR/p1-ai-cad"
clone_repo "https://github.com/specklesystems/speckle-server.git"  "$RESEARCH_DIR/p1-ai-cad"
clone_repo "https://github.com/microsoft/maker.js.git"            "$RESEARCH_DIR/p1-ai-cad"
clone_repo "https://github.com/jscad/OpenJSCAD.org.git"           "$RESEARCH_DIR/p1-ai-cad"
clone_repo "https://github.com/sgenoud/replicad.git"              "$RESEARCH_DIR/p1-ai-cad"

# ============================================================================
# P2 — Alternatives / Study
# ============================================================================
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  🔵 P2 — Alternatives / Study"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

clone_repo "https://github.com/xeokit/xeokit-sdk.git"             "$RESEARCH_DIR/p2-study"
clone_repo "https://github.com/opensourceBIM/BIMserver.git"        "$RESEARCH_DIR/p2-study"
clone_repo "https://github.com/opensourceBIM/BIMsurfer.git"        "$RESEARCH_DIR/p2-study"
clone_repo "https://github.com/xBimTeam/XbimEssentials.git"       "$RESEARCH_DIR/p2-study"
clone_repo "https://github.com/xBimTeam/XbimWebUI.git"            "$RESEARCH_DIR/p2-study"
clone_repo "https://github.com/FreeCAD/FreeCAD.git"               "$RESEARCH_DIR/p2-study"
clone_repo "https://github.com/LibreCAD/LibreCAD.git"             "$RESEARCH_DIR/p2-study"

# ============================================================================
# Summary
# ============================================================================
echo ""
echo "============================================"
echo "  ✅ Hoàn thành clone tất cả repos!"
echo "============================================"
echo ""
echo "📊 Thống kê:"
echo "  P0 (Core):     $(ls -d "$RESEARCH_DIR/p0-core"/*/ 2>/dev/null | wc -l | tr -d ' ') repos"
echo "  P1 (AI/CAD):   $(ls -d "$RESEARCH_DIR/p1-ai-cad"/*/ 2>/dev/null | wc -l | tr -d ' ') repos"
echo "  P2 (Study):    $(ls -d "$RESEARCH_DIR/p2-study"/*/ 2>/dev/null | wc -l | tr -d ' ') repos"
echo ""
echo "📁 Dung lượng:"
du -sh "$RESEARCH_DIR/p0-core" "$RESEARCH_DIR/p1-ai-cad" "$RESEARCH_DIR/p2-study" "$RESEARCH_DIR" 2>/dev/null
echo ""
echo "🔍 Bước tiếp theo:"
echo "  1. Đọc README của mỗi repo P0"
echo "  2. Chạy examples/demos của ThatOpen Components"
echo "  3. Chạy IfcOpenShell extraction script"
echo "  4. Đọc IDS/BCF specs"
echo "  5. Review IFC Bonsai MCP và Text2BIM workflows"
