import { useCallback, useEffect, useMemo, useState } from 'react';
import { BlueprintsGallery } from './components/BlueprintsGallery';
import { InspectorPanel } from './components/InspectorPanel';
import { MassFolderCreator } from './components/MassFolderCreator';
import { PortableExeView } from './components/PortableExeView';
import { SidebarConfig } from './components/SidebarConfig';
import { AppViewMode, TopBar } from './components/TopBar';
import { TreeCanvas } from './components/TreeCanvas';
import { BUILTIN_BLUEPRINTS, cloneTreeWithFreshIds } from './data/blueprints';
import {
  Blueprint,
  ExportOptions,
  NamingCase,
  NodeType,
  TemplateVariable,
  TreeNode,
} from './types/folder';
import { downloadZipArchive } from './utils/exporters';
import {
  countTreeStats,
  deleteNodeById,
  duplicateNodeById,
  filterTreeByQuery,
  findNodeById,
  insertChildNode,
  makeNodeId,
  moveNodeToFolder,
  renameNodeById,
  reorderSiblingNode,
  resolveTree,
  setAllFoldersOpen,
  sortFolderChildren,
  toggleFolderOpenById,
  updateFileContentById,
} from './utils/treeOps';
import { downloadFoldersZip } from './utils/windowsFolderOps';

const STORAGE_CUSTOM_BPS = 'foldercreator_custom_blueprints_v1';

const DEFAULT_VARIABLES: TemplateVariable[] = [
  { id: 'var-1', key: 'project_name', value: 'aurora-studio' },
  { id: 'var-2', key: 'client', value: 'AcmeCorp' },
  { id: 'var-3', key: 'year', value: '2026' },
  { id: 'var-4', key: 'author', value: 'Design Team' },
];

export default function App() {
  const [activeView, setActiveView] = useState<AppViewMode>('mass');
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');

  // Mass Creator synced state for TopBar ZIP export
  const [massExportState, setMassExportState] = useState<{
    drive: string;
    subPath: string;
    folders: string[];
  }>({ drive: 'D', subPath: 'Projects\\2026', folders: [] });

  const [customBlueprints, setCustomBlueprints] = useState<Blueprint[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_CUSTOM_BPS);
      return raw ? (JSON.parse(raw) as Blueprint[]) : [];
    } catch {
      return [];
    }
  });

  const allBlueprints = useMemo(
    () => [...customBlueprints, ...BUILTIN_BLUEPRINTS],
    [customBlueprints]
  );

  const [activeBlueprintId, setActiveBlueprintId] = useState<string>(BUILTIN_BLUEPRINTS[0].id);
  const [tree, setTree] = useState<TreeNode>(() =>
    cloneTreeWithFreshIds(BUILTIN_BLUEPRINTS[0].root)
  );
  const [historyPast, setHistoryPast] = useState<TreeNode[]>([]);
  const [historyFuture, setHistoryFuture] = useState<TreeNode[]>([]);

  const [selectedId, setSelectedId] = useState<string>(() => tree.id);
  const [variables, setVariables] = useState<TemplateVariable[]>(DEFAULT_VARIABLES);
  const [namingCase, setNamingCase] = useState<NamingCase>('preserve');
  const [autoNumberFolders, setAutoNumberFolders] = useState<boolean>(false);
  const [exportOptions, setExportOptions] = useState<ExportOptions>({
    includeGitkeep: true,
    includeRootFolder: true,
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [isExportingZip, setIsExportingZip] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  useEffect(() => {
    const rootEl = document.documentElement;
    if (theme === 'dark') {
      rootEl.classList.add('dark');
    } else {
      rootEl.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CUSTOM_BPS, JSON.stringify(customBlueprints));
    } catch {
      // Ignore storage errors
    }
  }, [customBlueprints]);

  const showNotice = useCallback((msg: string) => {
    setStatusNotice(msg);
    setTimeout(() => {
      setStatusNotice((curr) => (curr === msg ? null : curr));
    }, 3400);
  }, []);

  const handleSyncExternalFolders = useCallback(
    (drive: string, subPath: string, folders: string[]) => {
      setMassExportState({ drive, subPath, folders });
    },
    []
  );

  const commitTreeChange = useCallback((updater: (prev: TreeNode) => TreeNode) => {
    setTree((prev) => {
      const next = updater(prev);
      if (next === prev) return prev;
      setHistoryPast((past) => [...past.slice(-39), prev]);
      setHistoryFuture([]);
      return next;
    });
  }, []);

  const handleUndo = useCallback(() => {
    setHistoryPast((past) => {
      if (past.length === 0) return past;
      const previous = past[past.length - 1];
      setTree((curr) => {
        setHistoryFuture((f) => [curr, ...f]);
        return previous;
      });
      return past.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setHistoryFuture((future) => {
      if (future.length === 0) return future;
      const next = future[0];
      setTree((curr) => {
        setHistoryPast((p) => [...p, curr]);
        return next;
      });
      return future.slice(1);
    });
  }, []);

  const resolvedTree = useMemo(
    () => resolveTree(tree, variables, namingCase, autoNumberFolders),
    [tree, variables, namingCase, autoNumberFolders]
  );

  const visibleTree = useMemo(() => {
    if (!searchQuery.trim()) return tree;
    return (
      filterTreeByQuery(tree, searchQuery) ?? {
        ...tree,
        children: [],
      }
    );
  }, [tree, searchQuery]);

  const stats = useMemo(() => countTreeStats(resolvedTree), [resolvedTree]);
  const selectedNode = useMemo(() => findNodeById(tree, selectedId) ?? tree, [tree, selectedId]);

  const handleApplyBlueprint = (bp: Blueprint) => {
    const cloned = cloneTreeWithFreshIds(bp.root);
    commitTreeChange(() => cloned);
    setActiveBlueprintId(bp.id);
    setSelectedId(cloned.id);
    setActiveView('tree');
    showNotice(`Завантажено шаблон «${bp.name}»`);
  };

  const handleAddNode = (parentId: string, type: NodeType) => {
    const newId = makeNodeId(type);
    const newNode: TreeNode = {
      id: newId,
      name: type === 'folder' ? 'nova-papka' : 'untitled.txt',
      type,
      isOpen: true,
      children: type === 'folder' ? [] : undefined,
      content: type === 'file' ? '' : undefined,
    };
    commitTreeChange((prev) => insertChildNode(prev, parentId, newNode));
    setSelectedId(newId);
  };

  const handleRenameNode = (id: string, name: string) => {
    commitTreeChange((prev) => renameNodeById(prev, id, name));
  };

  const handleUpdateFileContent = (id: string, content: string) => {
    setTree((prev) => updateFileContentById(prev, id, content));
  };

  const handleDeleteNode = (id: string) => {
    if (id === tree.id) return;
    commitTreeChange((prev) => deleteNodeById(prev, id));
    if (selectedId === id) setSelectedId(tree.id);
  };

  const handleDuplicateNode = (id: string) => {
    commitTreeChange((prev) => duplicateNodeById(prev, id));
  };

  const handleReorderNode = (id: string, direction: 'up' | 'down') => {
    commitTreeChange((prev) => reorderSiblingNode(prev, id, direction));
  };

  const handleMoveNode = (nodeId: string, targetFolderId: string) => {
    commitTreeChange((prev) => moveNodeToFolder(prev, nodeId, targetFolderId));
  };

  const handleSaveCurrentBlueprint = (name: string, description: string) => {
    const newBp: Blueprint = {
      id: `custom-${Math.random().toString(36).slice(2, 9)}`,
      name,
      description,
      category: 'saved',
      root: cloneTreeWithFreshIds(tree),
      isCustom: true,
    };
    setCustomBlueprints((prev) => [newBp, ...prev]);
    setActiveBlueprintId(newBp.id);
    showNotice(`Збережено шаблон «${name}»`);
  };

  const handleDeleteCustomBlueprint = (id: string) => {
    setCustomBlueprints((prev) => prev.filter((bp) => bp.id !== id));
    showNotice('Шаблон видалено');
  };

  const handleDownloadZip = async () => {
    setIsExportingZip(true);
    try {
      if (activeView === 'mass') {
        if (massExportState.folders.length === 0) {
          showNotice('Додайте хоча б одну папку для експорту у ZIP');
          return;
        }
        const count = await downloadFoldersZip(
          massExportState.drive,
          massExportState.subPath,
          massExportState.folders
        );
        showNotice(`Завантажено ZIP-архів (${count} папок)`);
      } else {
        const result = await downloadZipArchive(resolvedTree, exportOptions);
        showNotice(
          `Експортовано ${resolvedTree.name}.zip (${result.folders} папок, ${result.files} файлів)`
        );
      }
    } finally {
      setIsExportingZip(false);
    }
  };

  return (
    <div className="min-h-screen h-screen flex flex-col bg-[#1B2838] text-[#E5E7EB]">
      <TopBar
        activeView={activeView}
        onSelectView={setActiveView}
        onDownloadZip={handleDownloadZip}
        isExportingZip={isExportingZip}
      />

      {activeView === 'mass' && (
        <MassFolderCreator
          onNotify={showNotice}
          onSyncExternalFolders={handleSyncExternalFolders}
        />
      )}

      {activeView === 'tree' && (
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden">
          <SidebarConfig
            blueprints={allBlueprints}
            activeBlueprintId={activeBlueprintId}
            onApplyBlueprint={handleApplyBlueprint}
            variables={variables}
            onUpdateVariable={(id, field, val) =>
              setVariables((prev) =>
                prev.map((v) => (v.id === id ? { ...v, [field]: val } : v))
              )
            }
            onAddVariable={() =>
              setVariables((prev) => [
                ...prev,
                {
                  id: `var-${Math.random().toString(36).slice(2, 8)}`,
                  key: `var_${prev.length + 1}`,
                  value: 'value',
                },
              ])
            }
            onDeleteVariable={(id) =>
              setVariables((prev) => prev.filter((v) => v.id !== id))
            }
            namingCase={namingCase}
            onChangeNamingCase={setNamingCase}
            autoNumberFolders={autoNumberFolders}
            onToggleAutoNumber={() => setAutoNumberFolders((v) => !v)}
            exportOptions={exportOptions}
            onChangeExportOptions={setExportOptions}
            theme={theme}
            onSetTheme={setTheme}
            onSaveAsBlueprint={() => setActiveView('blueprints')}
          />

          <TreeCanvas
            root={visibleTree}
            resolvedRoot={resolvedTree}
            stats={stats}
            selectedId={selectedId}
            onSelect={setSelectedId}
            onToggleOpen={(id) => setTree((prev) => toggleFolderOpenById(prev, id))}
            onExpandAll={() => setTree((prev) => setAllFoldersOpen(prev, true))}
            onCollapseAll={() => setTree((prev) => setAllFoldersOpen(prev, false))}
            onAddNode={handleAddNode}
            onRenameNode={handleRenameNode}
            onDeleteNode={handleDeleteNode}
            onDuplicateNode={handleDuplicateNode}
            onReorderNode={handleReorderNode}
            onMoveNode={handleMoveNode}
            onSortAll={() => commitTreeChange((prev) => sortFolderChildren(prev))}
            canUndo={historyPast.length > 0}
            canRedo={historyFuture.length > 0}
            onUndo={handleUndo}
            onRedo={handleRedo}
            variables={variables}
            namingCase={namingCase}
            autoNumberFolders={autoNumberFolders}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
          />

          <InspectorPanel
            root={tree}
            resolvedRoot={resolvedTree}
            selectedNode={selectedNode}
            variables={variables}
            namingCase={namingCase}
            exportOptions={exportOptions}
            onRenameNode={handleRenameNode}
            onUpdateFileContent={handleUpdateFileContent}
            onAddNode={handleAddNode}
            onDownloadZip={handleDownloadZip}
          />
        </div>
      )}

      {activeView === 'blueprints' && (
        <BlueprintsGallery
          blueprints={allBlueprints}
          activeBlueprintId={activeBlueprintId}
          onSelectBlueprint={handleApplyBlueprint}
          onSaveCurrentBlueprint={handleSaveCurrentBlueprint}
          onDeleteCustomBlueprint={handleDeleteCustomBlueprint}
        />
      )}

      {activeView === 'portable' && <PortableExeView onNotify={showNotice} />}

      {statusNotice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 px-4 py-2.5 text-xs font-medium bg-[#171A21] text-[#66C0F4] rounded border border-[#2A475E] shadow-lg"
        >
          {statusNotice}
        </div>
      )}
    </div>
  );
}
