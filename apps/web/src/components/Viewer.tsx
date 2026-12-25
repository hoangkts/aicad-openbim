"use client";

import React from 'react';
import { useViewer } from '../hooks/useViewer';
import { Maximize, Layers } from 'lucide-react';

export function Viewer() {
  const { containerRef, engine } = useViewer();

  return (
    <div className="flex-1 bg-zinc-100 dark:bg-zinc-950 relative overflow-hidden flex flex-col">
      {/* Top Toolbar */}
      <div className="absolute top-4 left-4 right-4 flex justify-between z-10 pointer-events-none">
        <div className="flex gap-2 pointer-events-auto">
          <button className="p-2 bg-white dark:bg-zinc-800 rounded shadow hover:bg-zinc-50 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200">
            <Layers size={18} />
          </button>
        </div>
        <div className="flex gap-2 pointer-events-auto">
          <button className="p-2 bg-white dark:bg-zinc-800 rounded shadow hover:bg-zinc-50 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200">
            <Maximize size={18} />
          </button>
        </div>
      </div>

      {/* Viewer Container */}
      <div ref={containerRef} className="w-full h-full" />
      
      {!engine && (
        <div className="absolute inset-0 flex items-center justify-center bg-zinc-100/50 dark:bg-zinc-900/50 backdrop-blur-sm">
          <div className="flex flex-col items-center gap-2">
            <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
            <span className="text-sm text-zinc-500 font-medium">Initializing Engine...</span>
          </div>
        </div>
      )}
    </div>
  );
}
