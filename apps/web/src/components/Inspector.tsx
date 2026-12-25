"use client";

import React, { useState } from 'react';
import { Info, Box, FileJson, X } from 'lucide-react';

export function Inspector() {
  const [activeTab, setActiveTab] = useState<'general' | 'geometry' | 'bim'>('general');

  return (
    <div className="w-80 border-l border-zinc-200 bg-white h-full flex flex-col dark:bg-zinc-900 dark:border-zinc-800">
      <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 font-semibold text-zinc-900 dark:text-zinc-100 flex items-center justify-between">
        Properties
        <button className="p-1 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded">
          <X size={16} />
        </button>
      </div>

      <div className="flex border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50">
        <button
          className={`flex-1 flex items-center justify-center gap-1 p-2 text-xs font-medium border-b-2 ${
            activeTab === 'general'
              ? 'border-blue-500 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
          }`}
          onClick={() => setActiveTab('general')}
        >
          <Info size={14} />
          General
        </button>
        <button
          className={`flex-1 flex items-center justify-center gap-1 p-2 text-xs font-medium border-b-2 ${
            activeTab === 'geometry'
              ? 'border-blue-500 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
          }`}
          onClick={() => setActiveTab('geometry')}
        >
          <Box size={14} />
          Geometry
        </button>
        <button
          className={`flex-1 flex items-center justify-center gap-1 p-2 text-xs font-medium border-b-2 ${
            activeTab === 'bim'
              ? 'border-blue-500 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
          }`}
          onClick={() => setActiveTab('bim')}
        >
          <FileJson size={14} />
          BIM
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 text-sm">
        {activeTab === 'general' && (
          <div className="space-y-4">
            <div>
              <h3 className="text-xs font-semibold uppercase text-zinc-500 mb-2">Identification</h3>
              <div className="grid grid-cols-2 gap-2 text-zinc-700 dark:text-zinc-300">
                <span className="text-zinc-500">Name</span>
                <span className="font-medium">Window Standard 2.4x1.2</span>
                <span className="text-zinc-500">GlobalId</span>
                <span className="font-mono text-xs">2A$4zB6yX...</span>
                <span className="text-zinc-500">IFC Class</span>
                <span className="font-mono text-xs text-blue-600 dark:text-blue-400">IfcWindow</span>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'geometry' && (
          <div className="space-y-4">
            <div>
              <h3 className="text-xs font-semibold uppercase text-zinc-500 mb-2">Dimensions</h3>
              <div className="grid grid-cols-2 gap-2 text-zinc-700 dark:text-zinc-300">
                <span className="text-zinc-500">Width</span>
                <span>2400 mm</span>
                <span className="text-zinc-500">Height</span>
                <span>1200 mm</span>
                <span className="text-zinc-500">Area</span>
                <span>2.88 m²</span>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'bim' && (
          <div className="space-y-4">
            <div>
              <h3 className="text-xs font-semibold uppercase text-zinc-500 mb-2">Pset_WindowCommon</h3>
              <div className="grid grid-cols-2 gap-2 text-zinc-700 dark:text-zinc-300">
                <span className="text-zinc-500">Reference</span>
                <span>W-01</span>
                <span className="text-zinc-500">IsExternal</span>
                <span>True</span>
                <span className="text-zinc-500">FireRating</span>
                <span>EI60</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
