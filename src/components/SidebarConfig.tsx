import { Monitor, Moon, Plus, Sun, Trash2 } from 'lucide-react';
import { Blueprint, ExportOptions, NamingCase, TemplateVariable } from '../types/folder';

interface SidebarConfigProps {
  blueprints: Blueprint[];
  activeBlueprintId: string;
  onApplyBlueprint: (bp: Blueprint) => void;
  variables: TemplateVariable[];
  onUpdateVariable: (id: string, field: 'key' | 'value', val: string) => void;
  onAddVariable: () => void;
  onDeleteVariable: (id: string) => void;
  namingCase: NamingCase;
  onChangeNamingCase: (next: NamingCase) => void;
  autoNumberFolders: boolean;
  onToggleAutoNumber: () => void;
  exportOptions: ExportOptions;
  onChangeExportOptions: (next: ExportOptions) => void;
  theme: 'light' | 'dark';
  onSetTheme: (theme: 'light' | 'dark') => void;
  onSaveAsBlueprint: () => void;
}

const CASE_OPTIONS: { value: NamingCase; label: string }[] = [
  { value: 'preserve', label: 'As Typed' },
  { value: 'kebab', label: 'kebab-case' },
  { value: 'snake', label: 'snake_case' },
  { value: 'camel', label: 'camelCase' },
  { value: 'pascal', label: 'PascalCase' },
  { value: 'lower', label: 'lowercase' },
];

export function SidebarConfig({
  blueprints,
  activeBlueprintId,
  onApplyBlueprint,
  variables,
  onUpdateVariable,
  onAddVariable,
  onDeleteVariable,
  namingCase,
  onChangeNamingCase,
  autoNumberFolders,
  onToggleAutoNumber,
  exportOptions,
  onChangeExportOptions,
  theme,
  onSetTheme,
  onSaveAsBlueprint,
}: SidebarConfigProps) {
  return (
    <aside className="w-full lg:w-[272px] shrink-0 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col">
      <div className="p-4 space-y-6 flex-1 overflow-y-auto">
        {/* Blueprints Quick Switcher */}
        <section>
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400 tracking-wide">
              Quick Blueprints
            </h2>
            <button
              type="button"
              onClick={onSaveAsBlueprint}
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
            >
              Save Current
            </button>
          </div>
          <div className="space-y-1">
            {blueprints.slice(0, 6).map((bp) => {
              const isSelected = bp.id === activeBlueprintId;
              return (
                <button
                  key={bp.id}
                  type="button"
                  onClick={() => onApplyBlueprint(bp)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors flex items-center justify-between gap-2 ${
                    isSelected
                      ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-medium'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <span className="truncate">{bp.name}</span>
                </button>
              );
            })}
          </div>
        </section>

        <hr className="border-slate-200 dark:border-slate-800" />

        {/* Project Variables */}
        <section>
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400 tracking-wide">
              Template Variables
            </h2>
            <button
              type="button"
              onClick={onAddVariable}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add</span>
            </button>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-3 leading-relaxed">
            Use <code className="font-mono text-slate-700 dark:text-slate-300">{'{{key}}'}</code> inside any folder, file name, or starter content.
          </p>
          <div className="space-y-2.5">
            {variables.map((v) => (
              <div key={v.id} className="grid grid-cols-[1fr_1fr_auto] gap-1.5 items-center">
                <input
                  type="text"
                  value={v.key}
                  onChange={(e) => onUpdateVariable(v.id, 'key', e.target.value)}
                  aria-label="Variable key"
                  placeholder="key"
                  className="min-w-0 px-2 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-md text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-500"
                />
                <input
                  type="text"
                  value={v.value}
                  onChange={(e) => onUpdateVariable(v.id, 'value', e.target.value)}
                  aria-label={`Value for ${v.key}`}
                  placeholder="value"
                  className="min-w-0 px-2 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                />
                <button
                  type="button"
                  onClick={() => onDeleteVariable(v.id)}
                  aria-label={`Remove variable ${v.key}`}
                  className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded-md transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </section>

        <hr className="border-slate-200 dark:border-slate-800" />

        {/* Naming & Output Rules */}
        <section className="space-y-3.5">
          <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400 tracking-wide">
            Formatting & Export Rules
          </h2>

          <div>
            <label
              htmlFor="naming-case-select"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Naming Convention
            </label>
            <select
              id="naming-case-select"
              value={namingCase}
              onChange={(e) => onChangeNamingCase(e.target.value as NamingCase)}
              className="w-full px-2.5 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
            >
              {CASE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <label className="flex items-start gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoNumberFolders}
              onChange={onToggleAutoNumber}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500"
            />
            <span className="text-xs text-slate-700 dark:text-slate-300 leading-snug">
              Auto-number sibling folders (<code className="font-mono">01_</code>, <code className="font-mono">02_</code>)
            </span>
          </label>

          <label className="flex items-start gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={exportOptions.includeGitkeep}
              onChange={(e) =>
                onChangeExportOptions({
                  ...exportOptions,
                  includeGitkeep: e.target.checked,
                })
              }
              className="mt-0.5 h-4 w-4 rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500"
            />
            <span className="text-xs text-slate-700 dark:text-slate-300 leading-snug">
              Add <code className="font-mono">.gitkeep</code> inside empty folders
            </span>
          </label>

          <label className="flex items-start gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={exportOptions.includeRootFolder}
              onChange={(e) =>
                onChangeExportOptions({
                  ...exportOptions,
                  includeRootFolder: e.target.checked,
                })
              }
              className="mt-0.5 h-4 w-4 rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500"
            />
            <span className="text-xs text-slate-700 dark:text-slate-300 leading-snug">
              Wrap output inside root directory
            </span>
          </label>
        </section>
      </div>

      {/* Appearance Switcher */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
          <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
          Appearance
        </span>
        <div className="flex items-center p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg">
          <button
            type="button"
            onClick={() => onSetTheme('light')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              theme === 'light'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Sun className="w-3 h-3" aria-hidden="true" />
            <span>Light</span>
          </button>
          <button
            type="button"
            onClick={() => onSetTheme('dark')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              theme === 'dark'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Moon className="w-3 h-3" aria-hidden="true" />
            <span>Dark</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
