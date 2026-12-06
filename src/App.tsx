import { useCallback, useEffect, useMemo, useState } from 'react';
import { BlueprintsGallery } from './components/BlueprintsGallery';
import { InspectorPanel } from './components/InspectorPanel';
import { MassFolderCreator } from './components/MassFolderCreator';
import { PortableExeView } from './components/PortableExeView';
import { SettingsModal } from './components/SettingsModal';
import { SidebarConfig } from './components/SidebarConfig';
import { TopBar, AppViewMode } from './components/TopBar';
import { TreeCanvas } from './components/TreeCanvas';
import {
  APP_THEMES,
  AppLanguage,
  AppSettings,
  AppThemeMode,
  DEFAULT_APP_SETTINGS,
} from './config/appMeta';
import { checkOfficialGithubRelease, GithubReleaseInfo } from './utils/githubUpdate';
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
const STORAGE_SETTINGS = 'foldercreator_settings_v1';

const DEFAULT_VARIABLES: TemplateVariable[] = [
  { id: 'var-1', key: 'project_name', value: 'aurora-studio' },
  { id: 'var-2', key: 'client', value: 'AcmeCorp' },
  { id: 'var-3', key: 'year', value: '2026' },
  { id: 'var-4', key: 'author', value: 'Design Team' },
];

export default function App() {
  const [activeView, setActiveView] = useState<AppViewMode>('mass');

  const [settings, setSettings] = useState<AppSettings>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_SETTINGS);
      if (!raw) return DEFAULT_APP_SETTINGS;
      const parsed = JSON.parse(raw) as Partial<AppSettings>;
      const themeMode: AppThemeMode =
        parsed.themeMode === 'light' || parsed.themeMode === 'windows' || parsed.themeMode === 'dark'
          ? parsed.themeMode
          : 'dark';
      const language: AppLanguage = parsed.language === 'en' ? 'en' : 'uk';
      return {
        uiScale: parsed.uiScale ?? 100,
        themeMode,
        language,
        autoCheckUpdates: parsed.autoCheckUpdates ?? DEFAULT_APP_SETTINGS.autoCheckUpdates,
        useBetaChannel: parsed.useBetaChannel ?? DEFAULT_APP_SETTINGS.useBetaChannel,
        colors: {
          ...APP_THEMES[themeMode].colors,
          ...(parsed.colors || {}),
        },
      };
    } catch {
      return DEFAULT_APP_SETTINGS;
    }
  });

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [startupReleaseInfo, setStartupReleaseInfo] = useState<GithubReleaseInfo | null>(null);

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
    const isDark = settings.themeMode === 'dark';
    const tokens = APP_THEMES[settings.themeMode].tokens;

    if (isDark) {
      rootEl.classList.add('dark');
    } else {
      rootEl.classList.remove('dark');
    }

    rootEl.style.fontSize = `${(settings.uiScale / 100) * 16}px`;
    rootEl.style.setProperty('--fc-shell', settings.colors.shell);
    rootEl.style.setProperty('--fc-canvas', settings.colors.canvas);
    rootEl.style.setProperty('--fc-left-panel', settings.colors.leftPanel);
    rootEl.style.setProperty('--fc-right-panel', settings.colors.rightPanel);
    rootEl.style.setProperty('--fc-well', settings.colors.well);
    rootEl.style.setProperty('--fc-border', settings.colors.border);
    rootEl.style.setProperty('--fc-accent', settings.colors.accent);
    rootEl.style.setProperty('--fc-create-btn', settings.colors.createBtn);

    rootEl.style.setProperty('--fc-surface', tokens.surface);
    rootEl.style.setProperty('--fc-surface-hover', tokens.surfaceHover);
    rootEl.style.setProperty('--fc-subpanel', tokens.subpanel);
    rootEl.style.setProperty('--fc-header-band', tokens.headerBand);
    rootEl.style.setProperty('--fc-text', tokens.text);
    rootEl.style.setProperty('--fc-muted', tokens.muted);
    rootEl.style.setProperty('--fc-subtle', tokens.subtle);
    rootEl.style.setProperty('--fc-placeholder', tokens.placeholder);
    rootEl.style.setProperty('--fc-primary-btn', tokens.primaryBtn);
    rootEl.style.setProperty('--fc-primary-btn-hover', tokens.primaryBtnHover);
    rootEl.style.setProperty('--fc-status-ok-text', tokens.statusOkText);
    rootEl.style.setProperty('--fc-status-err-bg', tokens.statusErrBg);
    rootEl.style.setProperty('--fc-status-err-text', tokens.statusErrText);
    rootEl.style.setProperty('--fc-status-err-border', tokens.statusErrBorder);

    try {
      localStorage.setItem(STORAGE_SETTINGS, JSON.stringify(settings));
    } catch {
      // Ignore storage failures
    }
  }, [settings]);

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

  useEffect(() => {
    if (!settings.autoCheckUpdates) return;
    let cancelled = false;
    checkOfficialGithubRelease(settings.useBetaChannel).then((res) => {
      if (cancelled) return;
      if (res.ok && res.releaseInfo) {
        setStartupReleaseInfo(res.releaseInfo);
        if (res.releaseInfo.isChannelSwitch) {
          showNotice(
            settings.language === 'en'
              ? `Switch to ${res.releaseInfo.channel} (${res.releaseInfo.tag}) available in Settings`
              : `Доступний перехід на ${res.releaseInfo.channel === 'stable' ? 'стабільну' : 'бета'} версію (${res.releaseInfo.tag}) у Налаштуваннях`
          );
        } else if (res.releaseInfo.isNewer) {
          showNotice(
            settings.language === 'en'
              ? `Update ${res.releaseInfo.tag} is available in Settings`
              : `Доступне оновлення ${res.releaseInfo.tag} у Налаштуваннях`
          );
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, [settings.autoCheckUpdates, settings.useBetaChannel, settings.language, showNotice]);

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
    const isEn = settings.language === 'en';
    try {
      if (activeView === 'mass') {
        if (massExportState.folders.length === 0) {
          showNotice(
            isEn
              ? 'Add at least one folder before exporting to ZIP'
              : 'Додайте хоча б одну папку для експорту у ZIP'
          );
          return;
        }
        const count = await downloadFoldersZip(
          massExportState.drive,
          massExportState.subPath,
          massExportState.folders
        );
        showNotice(
          isEn
            ? `Downloaded ZIP archive (${count} folders)`
            : `Завантажено ZIP-архів (${count} папок)`
        );
      } else {
        const result = await downloadZipArchive(resolvedTree, exportOptions);
        showNotice(
          isEn
            ? `Exported ${resolvedTree.name}.zip (${result.folders} folders, ${result.files} files)`
            : `Експортовано ${resolvedTree.name}.zip (${result.folders} папок, ${result.files} файлів)`
        );
      }
    } finally {
      setIsExportingZip(false);
    }
  };

  return (
    <div
      style={{ backgroundColor: 'var(--fc-canvas)', color: 'var(--fc-text)' }}
      className="min-h-screen h-screen flex flex-col"
    >
      <TopBar
        activeView={activeView}
        onSelectView={setActiveView}
        onDownloadZip={handleDownloadZip}
        isExportingZip={isExportingZip}
        onOpenSettings={() => setIsSettingsOpen(true)}
        language={settings.language}
        onChangeLanguage={(language) =>
          setSettings((prev) => ({ ...prev, language }))
        }
      />

      {activeView === 'mass' && (
        <MassFolderCreator
          language={settings.language}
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
            theme={settings.themeMode === 'dark' ? 'dark' : 'light'}
            onSetTheme={(nextTheme) =>
              setSettings((prev) => ({
                ...prev,
                themeMode: nextTheme,
                colors: { ...APP_THEMES[nextTheme].colors },
              }))
            }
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

      {activeView === 'portable' && (
        <PortableExeView language={settings.language} onNotify={showNotice} />
      )}

      <SettingsModal
        isOpen={isSettingsOpen}
        settings={settings}
        onChangeSettings={setSettings}
        initialReleaseInfo={startupReleaseInfo}
        onNotify={showNotice}
        onClose={() => setIsSettingsOpen(false)}
      />

      {statusNotice && (
        <div
          role="status"
          aria-live="polite"
          style={{
            backgroundColor: 'var(--fc-shell)',
            borderColor: 'var(--fc-border)',
            color: 'var(--fc-accent)',
          }}
          className="fixed bottom-4 right-4 z-50 px-4 py-2.5 text-xs font-medium rounded border shadow-lg"
        >
          {statusNotice}
        </div>
      )}
    </div>
  );
}
