"use client";

import React, { useState } from 'react';
import { Plus, Trash2, Save, Play } from 'lucide-react';

interface Rule {
  id: string;
  name: string;
  ifcClass: string;
  propertySet: string;
  property: string;
  operator: 'exists' | 'equals' | 'not_equals' | 'greater_than' | 'less_than';
  value: string;
  severity: 'critical' | 'warning' | 'info';
}

export function RulesEditor() {
  const [rules, setRules] = useState<Rule[]>([
    {
      id: '1',
      name: 'Door Fire Rating Required',
      ifcClass: 'IfcDoor',
      propertySet: 'Pset_DoorCommon',
      property: 'FireRating',
      operator: 'exists',
      value: '',
      severity: 'critical'
    }
  ]);

  const addRule = () => {
    setRules([...rules, {
      id: Date.now().toString(),
      name: 'New Rule',
      ifcClass: 'IfcElement',
      propertySet: '',
      property: '',
      operator: 'equals',
      value: '',
      severity: 'warning'
    }]);
  };

  const updateRule = (id: string, field: keyof Rule, val: string) => {
    setRules(rules.map(r => r.id === id ? { ...r, [field]: val } : r));
  };

  const deleteRule = (id: string) => {
    setRules(rules.filter(r => r.id !== id));
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-semibold">BIM Doctor Rules</h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Configure data validation rules for your models</p>
        </div>
        <div className="flex gap-2">
          <button className="flex items-center gap-2 px-3 py-1.5 text-sm bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 rounded border border-zinc-200 dark:border-zinc-700">
            <Save size={16} /> Save Rules
          </button>
          <button className="flex items-center gap-2 px-3 py-1.5 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded">
            <Play size={16} /> Run Check
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-4">
        {rules.map((rule, index) => (
          <div key={rule.id} className="border border-zinc-200 dark:border-zinc-800 rounded-lg p-4 bg-zinc-50 dark:bg-zinc-900/50">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-zinc-200 dark:bg-zinc-700 text-xs font-medium">
                  {index + 1}
                </span>
                <input 
                  type="text" 
                  value={rule.name}
                  onChange={(e) => updateRule(rule.id, 'name', e.target.value)}
                  className="font-medium bg-transparent border-none focus:ring-1 focus:ring-blue-500 rounded px-1 w-64"
                  placeholder="Rule Name"
                />
              </div>
              <button onClick={() => deleteRule(rule.id)} className="text-red-500 hover:text-red-600 p-1">
                <Trash2 size={16} />
              </button>
            </div>

            <div className="grid grid-cols-6 gap-3 text-sm">
              <div className="col-span-1">
                <label className="block text-xs text-zinc-500 mb-1">IFC Class</label>
                <input 
                  type="text" 
                  value={rule.ifcClass}
                  onChange={(e) => updateRule(rule.id, 'ifcClass', e.target.value)}
                  className="w-full bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded p-1.5 focus:ring-1 focus:ring-blue-500" 
                  placeholder="e.g. IfcWall"
                />
              </div>
              <div className="col-span-1">
                <label className="block text-xs text-zinc-500 mb-1">Property Set</label>
                <input 
                  type="text" 
                  value={rule.propertySet}
                  onChange={(e) => updateRule(rule.id, 'propertySet', e.target.value)}
                  className="w-full bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded p-1.5 focus:ring-1 focus:ring-blue-500" 
                  placeholder="e.g. Pset_WallCommon"
                />
              </div>
              <div className="col-span-1">
                <label className="block text-xs text-zinc-500 mb-1">Property</label>
                <input 
                  type="text" 
                  value={rule.property}
                  onChange={(e) => updateRule(rule.id, 'property', e.target.value)}
                  className="w-full bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded p-1.5 focus:ring-1 focus:ring-blue-500" 
                  placeholder="e.g. IsExternal"
                />
              </div>
              <div className="col-span-1">
                <label className="block text-xs text-zinc-500 mb-1">Condition</label>
                <select 
                  value={rule.operator}
                  onChange={(e) => updateRule(rule.id, 'operator', e.target.value)}
                  className="w-full bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded p-1.5 focus:ring-1 focus:ring-blue-500"
                >
                  <option value="exists">Exists</option>
                  <option value="equals">Equals</option>
                  <option value="not_equals">Not Equals</option>
                  <option value="greater_than">Greater Than</option>
                  <option value="less_than">Less Than</option>
                </select>
              </div>
              <div className="col-span-1">
                <label className="block text-xs text-zinc-500 mb-1">Value</label>
                <input 
                  type="text" 
                  value={rule.value}
                  onChange={(e) => updateRule(rule.id, 'value', e.target.value)}
                  disabled={rule.operator === 'exists'}
                  className="w-full bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded p-1.5 focus:ring-1 focus:ring-blue-500 disabled:opacity-50" 
                  placeholder={rule.operator === 'exists' ? 'N/A' : 'Expected value'}
                />
              </div>
              <div className="col-span-1">
                <label className="block text-xs text-zinc-500 mb-1">Severity</label>
                <select 
                  value={rule.severity}
                  onChange={(e) => updateRule(rule.id, 'severity', e.target.value)}
                  className="w-full bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded p-1.5 focus:ring-1 focus:ring-blue-500"
                >
                  <option value="critical">Critical</option>
                  <option value="warning">Warning</option>
                  <option value="info">Info</option>
                </select>
              </div>
            </div>
          </div>
        ))}
        
        <button 
          onClick={addRule}
          className="flex items-center justify-center gap-2 w-full py-3 border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-lg text-sm font-medium text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors"
        >
          <Plus size={16} /> Add Rule
        </button>
      </div>
    </div>
  );
}
