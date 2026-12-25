import React from 'react';
import { FolderOpen, FileText, ChevronDown } from 'lucide-react';

export function ModelTree() {
  return (
    <div className="w-64 border-r border-zinc-200 bg-white h-full flex flex-col dark:bg-zinc-900 dark:border-zinc-800">
      <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 font-semibold text-zinc-900 dark:text-zinc-100 flex items-center justify-between">
        Model Tree
        <button className="p-1 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded">
          <FolderOpen size={16} />
        </button>
      </div>
      
      <div className="flex-1 overflow-y-auto p-2 text-sm text-zinc-700 dark:text-zinc-300">
        <div className="space-y-1">
          {/* Mock Tree Item */}
          <div className="flex items-center gap-1 cursor-pointer hover:bg-zinc-100 dark:hover:bg-zinc-800 p-1 rounded">
            <ChevronDown size={16} className="text-zinc-400" />
            <FolderOpen size={16} className="text-blue-500" />
            <span>Project Architecture</span>
          </div>
          
          <div className="pl-5 space-y-1">
            <div className="flex items-center gap-1 cursor-pointer hover:bg-zinc-100 dark:hover:bg-zinc-800 p-1 rounded">
              <ChevronDown size={16} className="text-zinc-400" />
              <FolderOpen size={16} className="text-blue-500" />
              <span>Level 1</span>
            </div>
            
            <div className="pl-5 space-y-1">
              <div className="flex items-center gap-1 cursor-pointer hover:bg-zinc-100 dark:hover:bg-zinc-800 p-1 rounded">
                <span className="w-4" />
                <FileText size={16} className="text-zinc-500" />
                <span>Wall Basic</span>
              </div>
              <div className="flex items-center gap-1 cursor-pointer bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 font-medium p-1 rounded">
                <span className="w-4" />
                <FileText size={16} className="text-zinc-500 dark:text-zinc-400" />
                <span>Window Standard</span>
              </div>
              <div className="flex items-center gap-1 cursor-pointer hover:bg-zinc-100 dark:hover:bg-zinc-800 p-1 rounded">
                <span className="w-4" />
                <FileText size={16} className="text-zinc-500" />
                <span>Door Internal</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
