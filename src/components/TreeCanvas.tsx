import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowDownAZ,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Copy,
  FileCode2,
  FilePlus,
  FileText,
  Folder,
  FolderOpen,
  FolderPlus,
  ChevronsDownUp,
  ChevronsUpDown,
  Pencil,
  Redo2,
  Search,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { NamingCase, NodeType, TemplateVariable, TreeNode, TreeStats } from '../types/folder';
import { applyNamingCase, substituteVariables } from '../utils/treeOps';

interface TreeCanvasProps {
  root: TreeNode;
  resolvedRoot: TreeNode;
  stats: TreeStats;
  selectedId: string;
  onSelect: (id: string) => void;
  onToggleOpen: (id: string) => void;
  onExpandAll: () => void;
  onCollapseAll: () => void;
  onAddNode: (parentId: string, type: NodeType) => void;
  onRenameNode: (id: string, name: string) => void;
  onDeleteNode: (id: string) => void;
  onDuplicateNode: (id: string) => void;
  onReorderNode: (id: string, direction: 'up' | 'down') => void;
  onMoveNode: (nodeId: string, targetFolderId: string) => void;
  onSortAll: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  variables: TemplateVariable[];
  namingCase: NamingCase;
  autoNumberFolders: boolean;
  searchQuery: string;
  onSearchChange: (q: string) => void;
}

function getFileIcon(name: string) {
  const lower = name.toLowerCase();
  if (
    lower.endsWith('.ts') ||
    lower.endsWith('.tsx') ||
    lower.endsWith('.js') ||
    lower.endsWith('.jsx') ||
    lower.endsWith('.py') ||
    lower.endsWith('.json') ||
    lower.endsWith('.sh')
  ) {
    return <FileCode2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />;
  }
  return <FileText className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" aria-hidden="true" />;
}

export function TreeCanvas({
  root,
  resolvedRoot,
  stats,
  selectedId,
  onSelect,
  onToggleOpen,
  onExpandAll,
  onCollapseAll,
  onAddNode,
  onRenameNode,
  onDeleteNode,
  onDuplicateNode,
  onReorderNode,
  onMoveNode,
  onSortAll,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  variables,
  namingCase,
  autoNumberFolders,
  searchQuery,
  onSearchChange,
}: TreeCanvasProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const startRename = (node: TreeNode) => {
    setEditingId(node.id);
    setDraftName(node.name);
  };

  const commitRename = () => {
    if (editingId && draftName.trim()) {
      onRenameNode(editingId, draftName.trim());
    }
    setEditingId(null);
  };

  // Helper to lookup resolved name for a node id so users see live variable/case preview inline
  const findResolvedName = (node: TreeNode, id: string): string | null => {
    if (node.id === id) return node.name;
    if (!node.children) return null;
    for (const child of node.children) {
      const hit = findResolvedName(child, id);
      if (hit !== null) return hit;
    }
    return null;
  };

  const renderNode = (
    node: TreeNode,
    depth: number,
    isRoot: boolean,
    siblingIndex: number,
    siblingCount: number
  ) => {
    const isSelected = selectedId === node.id;
    const isEditing = editingId === node.id;
    const isOpen = node.isOpen ?? true;
    const isDragOver = dragOverId === node.id && node.type === 'folder';

    const resolvedName =
      findResolvedName(resolvedRoot, node.id) ??
      applyNamingCase(substituteVariables(node.name, variables), namingCase, node.type === 'file');

    const showResolvedHint =
      resolvedName !== node.name && (node.name.includes('{{') || namingCase !== 'preserve' || (!isRoot && autoNumberFolders && node.type === 'folder'));

    return (
      <div key={node.id}>
        <div
          draggable={!isRoot && !isEditing}
          onDragStart={(e) => {
            if (isRoot) return;
            e.stopPropagation();
            setDraggedId(node.id);
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', node.id);
          }}
          onDragEnd={() => {
            setDraggedId(null);
            setDragOverId(null);
          }}
          onDragOver={(e) => {
            if (node.type !== 'folder' || !draggedId || draggedId === node.id) return;
            e.preventDefault();
            e.stopPropagation();
            if (dragOverId !== node.id) setDragOverId(node.id);
          }}
          onDragLeave={(e) => {
            e.stopPropagation();
            if (dragOverId === node.id) setDragOverId(null);
          }}
          onDrop={(e) => {
            e.preventDefault();
            e.stopPropagation();
            const sourceId = e.dataTransfer.getData('text/plain') || draggedId;
            if (sourceId && node.type === 'folder' && sourceId !== node.id) {
              onMoveNode(sourceId, node.id);
            }
            setDraggedId(null);
            setDragOverId(null);
          }}
          onClick={() => onSelect(node.id)}
          onDoubleClick={(e) => {
            e.stopPropagation();
            startRename(node);
          }}
          style={{ paddingLeft: `${depth * 20 + 12}px` }}
          className={`group flex items-center justify-between gap-2 pr-3 min-h-[40px] border-b border-slate-100 dark:border-slate-800/60 cursor-pointer transition-colors select-none ${
            isDragOver
              ? 'bg-blue-100/80 dark:bg-blue-900/40 ring-1 ring-inset ring-blue-500'
              : isSelected
              ? 'bg-blue-50/90 dark:bg-blue-950/40'
              : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
          }`}
        >
          {/* Left Name & Icon */}
          <div className="flex items-center gap-2 min-w-0 flex-1 py-1.5">
            {node.type === 'folder' ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleOpen(node.id);
                }}
                aria-label={isOpen ? `Collapse ${node.name}` : `Expand ${node.name}`}
                className="w-5 h-5 flex items-center justify-center rounded hover:bg-slate-200/70 dark:hover:bg-slate-700/70 text-slate-500 dark:text-slate-400 shrink-0"
              >
                {isOpen ? (
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>
            ) : (
              <span className="w-5 shrink-0" aria-hidden="true" />
            )}

            {node.type === 'folder' ? (
              isOpen ? (
                <FolderOpen className="w-4 h-4 text-amber-500 dark:text-amber-400 shrink-0" aria-hidden="true" />
              ) : (
                <Folder className="w-4 h-4 text-amber-500 dark:text-amber-400 shrink-0" aria-hidden="true" />
              )
            ) : (
              getFileIcon(node.name)
            )}

            {isEditing ? (
              <input
                type="text"
                autoFocus
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                onClick={(e) => e.stopPropagation()}
                onBlur={commitRename}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitRename();
                  if (e.key === 'Escape') setEditingId(null);
                }}
                className="px-2 py-0.5 text-sm font-mono bg-white dark:bg-slate-900 border border-blue-500 rounded text-slate-900 dark:text-slate-100 focus:outline-none min-w-[160px]"
              />
            ) : (
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`text-sm font-mono truncate ${
                    isRoot
                      ? 'font-semibold text-slate-900 dark:text-slate-100'
                      : node.type === 'folder'
                      ? 'font-medium text-slate-800 dark:text-slate-200'
                      : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {node.name}
                  {node.type === 'folder' ? '/' : ''}
                </span>
                {showResolvedHint && (
                  <span className="text-xs font-mono text-slate-400 dark:text-slate-500 truncate hidden sm:inline">
                    → {resolvedName}
                    {node.type === 'folder' ? '/' : ''}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Right Row Actions */}
          <div
            className={`flex items-center gap-0.5 shrink-0 transition-opacity ${
              isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 focus-within:opacity-100'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            {node.type === 'folder' && (
              <>
                <button
                  type="button"
                  title="Add subfolder"
                  aria-label={`Add subfolder inside ${node.name}`}
                  onClick={() => onAddNode(node.id, 'folder')}
                  className="p-1.5 rounded text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 hover:bg-slate-200/70 dark:hover:bg-slate-700/70"
                >
                  <FolderPlus className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  title="Add file"
                  aria-label={`Add file inside ${node.name}`}
                  onClick={() => onAddNode(node.id, 'file')}
                  className="p-1.5 rounded text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 hover:bg-slate-200/70 dark:hover:bg-slate-700/70"
                >
                  <FilePlus className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </>
            )}

            <button
              type="button"
              title="Rename"
              aria-label={`Rename ${node.name}`}
              onClick={() => startRename(node)}
              className="p-1.5 rounded text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-slate-700/70"
            >
              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
            </button>

            {!isRoot && (
              <>
                <button
                  type="button"
                  title="Move up"
                  aria-label={`Move ${node.name} up`}
                  disabled={siblingIndex === 0}
                  onClick={() => onReorderNode(node.id, 'up')}
                  className="p-1.5 rounded text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-slate-700/70 disabled:opacity-30"
                >
                  <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  title="Move down"
                  aria-label={`Move ${node.name} down`}
                  disabled={siblingIndex === siblingCount - 1}
                  onClick={() => onReorderNode(node.id, 'down')}
                  className="p-1.5 rounded text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-slate-700/70 disabled:opacity-30"
                >
                  <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  title="Duplicate"
                  aria-label={`Duplicate ${node.name}`}
                  onClick={() => onDuplicateNode(node.id)}
                  className="p-1.5 rounded text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-slate-700/70"
                >
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  title="Delete"
                  aria-label={`Delete ${node.name}`}
                  onClick={() => onDeleteNode(node.id)}
                  className="p-1.5 rounded text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Children */}
        {node.type === 'folder' && isOpen && node.children && node.children.length > 0 && (
          <div>
            {node.children.map((child, idx) =>
              renderNode(child, depth + 1, false, idx, node.children!.length)
            )}
          </div>
        )}
      </div>
    );
  };

  const targetAddFolderId =
    (() => {
      const findSelected = (n: TreeNode): TreeNode | null => {
        if (n.id === selectedId) return n;
        for (const c of n.children || []) {
          const hit = findSelected(c);
          if (hit) return hit;
        }
        return null;
      };
      const sel = findSelected(root);
      return sel && sel.type === 'folder' ? sel.id : root.id;
    })();

  return (
    <main className="flex-1 min-w-0 flex flex-col bg-slate-50 dark:bg-slate-950">
      {/* Workbench Header & Summary */}
      <div className="px-5 py-3.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Directory Hierarchy
          </h1>
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
            <span>{stats.folders} folders</span>
            <span aria-hidden="true">·</span>
            <span>{stats.files} files</span>
            <span aria-hidden="true">·</span>
            <span>Depth {stats.maxDepth}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800/50 p-0.5">
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              title="Undo"
              aria-label="Undo last edit"
              className="p-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 disabled:opacity-35 transition-colors"
            >
              <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo}
              title="Redo"
              aria-label="Redo last edit"
              className="p-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 disabled:opacity-35 transition-colors"
            >
              <Redo2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onAddNode(targetAddFolderId, 'folder')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <FolderPlus className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
            <span>New Folder</span>
          </button>

          <button
            type="button"
            onClick={() => onAddNode(targetAddFolderId, 'file')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <FilePlus className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            <span>New File</span>
          </button>
        </div>
      </div>

      {/* Filter & Tree Controls Strip */}
      <div className="px-5 py-2.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search
            className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Filter folders and files..."
            aria-label="Filter directory tree"
            className="w-full pl-8 pr-8 py-1.5 text-xs bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear filter"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onSortAll}
            title="Sort folders and files A-Z"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowDownAZ className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Sort A–Z</span>
          </button>
          <button
            type="button"
            onClick={onExpandAll}
            title="Expand all folders"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <ChevronsUpDown className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Expand</span>
          </button>
          <button
            type="button"
            onClick={onCollapseAll}
            title="Collapse all folders"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <ChevronsDownUp className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Collapse</span>
          </button>
        </div>
      </div>

      {/* Tree Canvas */}
      <div className="flex-1 overflow-y-auto p-4 lg:p-5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          {renderNode(root, 0, true, 0, 1)}
          {(root.children?.length ?? 0) === 0 && (
            <div className="px-6 py-12 text-center">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                {searchQuery ? 'No matching folders or files found.' : 'This root folder is empty.'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4">
                {searchQuery
                  ? 'Clear your filter to view the full hierarchy.'
                  : 'Add a folder or starter file to begin structuring your project.'}
              </p>
              {!searchQuery && (
                <div className="flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => onAddNode(root.id, 'folder')}
                    className="px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
                  >
                    Add First Folder
                  </button>
                  <button
                    type="button"
                    onClick={() => onAddNode(root.id, 'file')}
                    className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors"
                  >
                    Add File
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
        <p className="text-xs text-slate-400 dark:text-slate-500 mt-3 px-1">
          Tip: Double-click any row to rename inline, or drag and drop items onto any folder to reorganize.
        </p>
      </div>
    </main>
  );
}
