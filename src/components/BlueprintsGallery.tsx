import { useState } from 'react';
import { BookmarkPlus, Search, Trash2 } from 'lucide-react';
import { Blueprint, BlueprintCategory } from '../types/folder';
import { generateAsciiTree } from '../utils/exporters';
import { countTreeStats } from '../utils/treeOps';

interface BlueprintsGalleryProps {
  blueprints: Blueprint[];
  activeBlueprintId: string;
  onSelectBlueprint: (bp: Blueprint) => void;
  onSaveCurrentBlueprint: (name: string, description: string) => void;
  onDeleteCustomBlueprint: (id: string) => void;
}

const CATEGORY_TABS: { id: 'all' | BlueprintCategory; label: string }[] = [
  { id: 'all', label: 'All Blueprints' },
  { id: 'software', label: 'Software' },
  { id: 'creative', label: 'Creative & Media' },
  { id: 'business', label: 'Research & Ops' },
  { id: 'saved', label: 'Saved' },
];

export function BlueprintsGallery({
  blueprints,
  activeBlueprintId,
  onSelectBlueprint,
  onSaveCurrentBlueprint,
  onDeleteCustomBlueprint,
}: BlueprintsGalleryProps) {
  const [category, setCategory] = useState<'all' | BlueprintCategory>('all');
  const [query, setQuery] = useState('');
  const [showSaveForm, setShowSaveForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');

  const filtered = blueprints.filter((bp) => {
    const matchesCat = category === 'all' || bp.category === category;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      bp.name.toLowerCase().includes(q) ||
      bp.description.toLowerCase().includes(q);
    return matchesCat && matchesQuery;
  });

  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onSaveCurrentBlueprint(newName.trim(), newDesc.trim() || 'Custom saved directory template.');
    setNewName('');
    setNewDesc('');
    setShowSaveForm(false);
    setCategory('saved');
  };

  return (
    <main className="flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-950">
      <div className="max-w-6xl mx-auto px-6 py-8 space-y-6">
        {/* Header Row */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Directory Blueprints
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Load a verified folder structure into the builder or save your current workspace as a reusable blueprint.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowSaveForm((prev) => !prev)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <BookmarkPlus className="w-4 h-4" aria-hidden="true" />
            <span>{showSaveForm ? 'Cancel' : 'Save Current Tree'}</span>
          </button>
        </div>

        {/* Inline Save Form */}
        {showSaveForm && (
          <form
            onSubmit={handleSaveSubmit}
            className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl grid grid-cols-1 md:grid-cols-[1fr_1.5fr_auto] gap-3 items-end"
          >
            <div>
              <label
                htmlFor="bp-name-input"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Blueprint Name
              </label>
              <input
                id="bp-name-input"
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Client Podcast Episode"
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label
                htmlFor="bp-desc-input"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Description
              </label>
              <input
                id="bp-desc-input"
                type="text"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Short note about what this folder layout is used for..."
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Save Blueprint
            </button>
          </form>
        )}

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg overflow-x-auto">
            {CATEGORY_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategory(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  category === tab.id
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search blueprints..."
              aria-label="Search blueprints"
              className="w-full pl-9 pr-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {/* Blueprints Grid */}
        {filtered.length === 0 ? (
          <div className="p-12 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              {category === 'saved'
                ? 'No saved custom blueprints yet.'
                : 'No blueprints match your filter.'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {category === 'saved'
                ? 'Click "Save Current Tree" above to store your own reusable layout.'
                : 'Try another category or clear your search query.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((bp) => {
              const stats = countTreeStats(bp.root);
              const previewLines = generateAsciiTree(bp.root).split('\n').slice(0, 8).join('\n');
              const isActive = bp.id === activeBlueprintId;

              return (
                <article
                  key={bp.id}
                  className={`flex flex-col justify-between p-5 bg-white dark:bg-slate-900 border rounded-xl transition-colors ${
                    isActive
                      ? 'border-blue-600 dark:border-blue-500'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                        {bp.name}
                      </h2>
                      {bp.isCustom && (
                        <button
                          type="button"
                          onClick={() => onDeleteCustomBlueprint(bp.id)}
                          aria-label={`Delete ${bp.name}`}
                          className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-1">
                      <span>{stats.folders} folders</span>
                      <span aria-hidden="true">·</span>
                      <span>{stats.files} files</span>
                      <span aria-hidden="true">·</span>
                      <span className="capitalize">{bp.category}</span>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-3 leading-relaxed">
                      {bp.description}
                    </p>

                    <pre className="mt-4 p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 text-[11px] font-mono text-slate-700 dark:text-slate-300 overflow-hidden leading-relaxed">
                      <code>{previewLines}</code>
                    </pre>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {isActive ? 'Loaded in builder' : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectBlueprint(bp)}
                      className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                        isActive
                          ? 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                          : 'bg-blue-600 hover:bg-blue-700 text-white'
                      }`}
                    >
                      {isActive ? 'Reload Blueprint' : 'Use Blueprint'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
