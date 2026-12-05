import { useMemo, useState } from 'react';
import { ArrowRight, FileText, Folder } from 'lucide-react';
import { TreeNode } from '../types/folder';
import { countTreeStats, makeNodeId, parseTextToNodes } from '../utils/treeOps';

interface BatchImportViewProps {
  currentRootName: string;
  onReplaceTree: (root: TreeNode) => void;
  onMergeIntoCurrent: (nodes: TreeNode[]) => void;
}

const SAMPLE_SLASH = `src/api/auth.ts
src/api/users.ts
src/components/ui/Button.tsx
src/components/ui/Modal.tsx
src/hooks/useDebounce.ts
docs/architecture.md
tests/unit/`;

const SAMPLE_ASCII = `├── 01_Brief
├── 02_Research
│   ├── Interviews
│   └── Competitor_Audit.md
├── 03_Design
│   ├── Wireframes
│   └── Tokens.json
└── 04_Delivery`;

export function BatchImportView({
  currentRootName,
  onReplaceTree,
  onMergeIntoCurrent,
}: BatchImportViewProps) {
  const [rootName, setRootName] = useState(currentRootName || '{{project_name}}');
  const [rawText, setRawText] = useState(SAMPLE_SLASH);

  const parsedNodes = useMemo(() => parseTextToNodes(rawText), [rawText]);

  const previewRoot: TreeNode = useMemo(
    () => ({
      id: makeNodeId('folder'),
      name: rootName.trim() || 'project-root',
      type: 'folder',
      isOpen: true,
      children: parsedNodes,
    }),
    [rootName, parsedNodes]
  );

  const stats = useMemo(() => countTreeStats(previewRoot), [previewRoot]);

  const renderPreview = (node: TreeNode, depth = 0) => (
    <div key={node.id}>
      <div
        style={{ paddingLeft: `${depth * 18 + 12}px` }}
        className="flex items-center gap-2 py-1.5 pr-3 text-xs font-mono border-b border-slate-100 dark:border-slate-800/60"
      >
        {node.type === 'folder' ? (
          <Folder className="w-3.5 h-3.5 text-amber-500 shrink-0" aria-hidden="true" />
        ) : (
          <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
        )}
        <span className="text-slate-800 dark:text-slate-200 truncate">
          {node.name}
          {node.type === 'folder' ? '/' : ''}
        </span>
      </div>
      {node.children?.map((c) => renderPreview(c, depth + 1))}
    </div>
  );

  return (
    <main className="flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-950">
      <div className="max-w-6xl mx-auto px-6 py-8 space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Batch Structure Import
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Paste slash-separated paths, indented folder outlines, or ASCII tree diagrams to generate an editable directory tree instantly.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          {/* Input Pane */}
          <section className="flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="batch-root-name"
                className="text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Root Directory Name
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRawText(SAMPLE_SLASH)}
                  className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                >
                  Load Path Example
                </button>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                  ·
                </span>
                <button
                  type="button"
                  onClick={() => setRawText(SAMPLE_ASCII)}
                  className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                >
                  Load ASCII Example
                </button>
              </div>
            </div>

            <input
              id="batch-root-name"
              type="text"
              value={rootName}
              onChange={(e) => setRootName(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
            />

            <div className="flex-1 flex flex-col">
              <label
                htmlFor="batch-raw-input"
                className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Paths, Indented Outline, or ASCII Tree
              </label>
              <textarea
                id="batch-raw-input"
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                rows={14}
                placeholder={`src/components/Button.tsx\nsrc/hooks/useAuth.ts\ndocs/`}
                className="flex-1 w-full p-3.5 text-xs font-mono leading-relaxed bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500 resize-y"
              />
            </div>
          </section>

          {/* Preview Pane */}
          <section className="flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Parsed Preview
                </h2>
                <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                  {stats.folders} folders · {stats.files} files · Depth {stats.maxDepth}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={parsedNodes.length === 0}
                  onClick={() => onMergeIntoCurrent(parsedNodes)}
                  className="px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Merge into Current
                </button>
                <button
                  type="button"
                  disabled={parsedNodes.length === 0}
                  onClick={() => onReplaceTree(previewRoot)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Open in Builder</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="flex-1 border border-slate-200 dark:border-slate-800 rounded-lg overflow-y-auto max-h-[420px] bg-slate-50/50 dark:bg-slate-950/50">
              {parsedNodes.length > 0 ? (
                renderPreview(previewRoot)
              ) : (
                <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                  Enter one path or folder per line on the left to preview the parsed hierarchy.
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
