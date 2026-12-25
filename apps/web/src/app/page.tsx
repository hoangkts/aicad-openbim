import { ModelTree } from "../components/ModelTree";
import { Inspector } from "../components/Inspector";
import { Viewer } from "../components/Viewer";

export default function Workspace() {
  return (
    <div className="flex flex-col h-screen w-full overflow-hidden bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 font-sans">
      {/* 3-Panel Workspace Grid */}
      <div className="grid grid-cols-[auto_1fr_auto] flex-1 min-h-0">
        <ModelTree />
        <Viewer />
        <Inspector />
      </div>

      {/* Status Bar */}
      <div className="h-6 bg-zinc-100 dark:bg-zinc-900 border-t border-zinc-200 dark:border-zinc-800 flex items-center px-3 text-xs text-zinc-500 dark:text-zinc-400 justify-between shrink-0">
        <div className="flex items-center gap-4">
          <span>Ready</span>
          <span>0 selected</span>
        </div>
        <div className="flex items-center gap-4">
          <span>WebGL 2.0</span>
          <span>AiCAD Core v1.0.0</span>
        </div>
      </div>
    </div>
  );
}
