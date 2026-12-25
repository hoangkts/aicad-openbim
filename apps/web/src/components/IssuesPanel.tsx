"use client";

import React, { useState } from 'react';
import { AlertCircle, AlertTriangle, Info, X, CheckCircle2 } from 'lucide-react';

interface Issue {
  id: string;
  title: string;
  elementId: string;
  severity: 'critical' | 'warning' | 'info';
  status: 'open' | 'resolved';
  rule: string;
}

const mockIssues: Issue[] = [
  { id: 'ISS-001', title: 'Missing Fire Rating', elementId: '2A$4zB6yX...', severity: 'critical', status: 'open', rule: 'BIM-01' },
  { id: 'ISS-002', title: 'Door width < 900mm', elementId: '3C$9zD1yF...', severity: 'warning', status: 'open', rule: 'ARCH-05' },
  { id: 'ISS-003', title: 'Unclassified Space', elementId: '1F$2zE9yA...', severity: 'info', status: 'resolved', rule: 'BIM-02' },
];

export function IssuesPanel() {
  const [filter, setFilter] = useState<'all' | 'open' | 'resolved'>('all');

  const filteredIssues = mockIssues.filter(i => filter === 'all' ? true : i.status === filter);

  return (
    <div className="w-80 border-l border-zinc-200 bg-white h-full flex flex-col dark:bg-zinc-900 dark:border-zinc-800">
      <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 font-semibold text-zinc-900 dark:text-zinc-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <AlertCircle size={16} className="text-red-500" />
          BIM Doctor Issues
        </div>
        <button className="p-1 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded">
          <X size={16} />
        </button>
      </div>

      <div className="flex p-2 gap-2 border-b border-zinc-200 dark:border-zinc-800">
        <select 
          className="text-sm bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded p-1 w-full"
          value={filter}
          onChange={(e) => setFilter(e.target.value as any)}
        >
          <option value="all">All Issues</option>
          <option value="open">Open Issues</option>
          <option value="resolved">Resolved</option>
        </select>
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        <div className="space-y-2">
          {filteredIssues.map(issue => (
            <div key={issue.id} className="p-3 border border-zinc-200 dark:border-zinc-800 rounded-md bg-zinc-50 dark:bg-zinc-900/50 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer">
              <div className="flex items-start justify-between mb-1">
                <div className="flex items-center gap-2">
                  {issue.severity === 'critical' && <AlertCircle size={14} className="text-red-500" />}
                  {issue.severity === 'warning' && <AlertTriangle size={14} className="text-yellow-500" />}
                  {issue.severity === 'info' && <Info size={14} className="text-blue-500" />}
                  <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{issue.title}</span>
                </div>
                {issue.status === 'resolved' && <CheckCircle2 size={14} className="text-green-500" />}
              </div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-2 space-y-1">
                <div className="flex justify-between">
                  <span>Element:</span>
                  <span className="font-mono">{issue.elementId}</span>
                </div>
                <div className="flex justify-between">
                  <span>Rule:</span>
                  <span className="font-mono bg-zinc-200 dark:bg-zinc-700 px-1 rounded">{issue.rule}</span>
                </div>
              </div>
            </div>
          ))}
          {filteredIssues.length === 0 && (
            <div className="text-sm text-center text-zinc-500 py-4">
              No issues found.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
