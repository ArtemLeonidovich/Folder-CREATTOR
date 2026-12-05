import { useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FilePlus,
  FolderOutput,
  FolderPlus,
  Terminal,
} from 'lucide-react';
import {
  ExportFormat,
  ExportOptions,
  NamingCase,
  NodeType,
  TemplateVariable,
  TreeNode,
} from '../types/folder';
import {
  DiskWriteResult,
  createFoldersOnDisk,
  downloadTextFile,
  generateAsciiTree,
  generateBashScript,
  generateCmdScript,
  generateJsonBlueprint,
  generatePowerShellScript,
  isFileSystemAccessAvailable,
} from '../utils/exporters';
import { getNodePath } from '../utils/treeOps';

interface InspectorPanelProps {
  root: TreeNode;
  resolvedRoot: TreeNode;
  selectedNode: TreeNode | null;
  variables: TemplateVariable[];
  namingCase: NamingCase;
  exportOptions: ExportOptions;
  onRenameNode: (id: string, name: string) => void;
  onUpdateFileContent: (id: string, content: string) => void;
  onAddNode: (parentId: string, type: NodeType) => void;
  onDownloadZip: () => void;
}

const FILE_SNIPPETS: { label: string; content: string }[] = [
  {
    label: 'README',
    content: '# {{project_name}}\n\nCreated by {{author}} ({{year}}).\n',
  },
  {
    label: '.gitignore',
    content: 'node_modules/\ndist/\n.env\n.DS_Store\n',
  },
  {
    label: '.env.example',
    content: 'APP_NAME={{project_name}}\nPORT=3000\n',
  },
];

export function InspectorPanel({
  root,
  resolvedRoot,
  selectedNode,
  variables,
  exportOptions,
  onRenameNode,
  onUpdateFileContent,
  onAddNode,
  onDownloadZip,
}: InspectorPanelProps) {
  const [panelMode, setPanelMode] = useState<'inspector' | 'export'>('export');
  const [exportFormat, setExportFormat] = useState<ExportFormat>('bash');
  const [copied, setCopied] = useState(false);
  const [diskResult, setDiskResult] = useState<DiskWriteResult | null>(null);
  const [isWritingDisk, setIsWritingDisk] = useState(false);

  const selectedPath = selectedNode ? getNodePath(root, selectedNode.id) : null;
  const resolvedPath = selectedNode ? getNodePath(resolvedRoot, selectedNode.id) : null;

  const generatedOutput = (() => {
    switch (exportFormat) {
      case 'bash':
        return generateBashScript(resolvedRoot, exportOptions);
      case 'powershell':
        return generatePowerShellScript(resolvedRoot, exportOptions);
      case 'cmd':
        return generateCmdScript(resolvedRoot, exportOptions);
      case 'ascii':
        return generateAsciiTree(resolvedRoot);
      case 'json':
        return generateJsonBlueprint(resolvedRoot);
    }
  })();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(generatedOutput);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored if clipboard denied
    }
  };

  const handleDownloadScript = () => {
    const extMap: Record<ExportFormat, string> = {
      bash: 'create-folders.sh',
      powershell: 'create-folders.ps1',
      cmd: 'create-folders.bat',
      ascii: 'directory-tree.txt',
      json: 'folder-blueprint.json',
    };
    downloadTextFile(extMap[exportFormat], generatedOutput);
  };

  const handleCreateOnDisk = async () => {
    setIsWritingDisk(true);
    setDiskResult(null);
    const res = await createFoldersOnDisk(resolvedRoot, exportOptions);
    setDiskResult(res);
    setIsWritingDisk(false);
  };

  const fsSupported = isFileSystemAccessAvailable();

  return (
    <aside className="w-full lg:w-[410px] xl:w-[440px] shrink-0 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col">
      {/* Mode Switcher */}
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
        <div className="grid grid-cols-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
          <button
            type="button"
            onClick={() => setPanelMode('export')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              panelMode === 'export'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Create & Export
          </button>
          <button
            type="button"
            onClick={() => setPanelMode('inspector')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              panelMode === 'inspector'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Node Inspector
          </button>
        </div>
      </div>

      {panelMode === 'export' ? (
        <div className="p-4 flex-1 flex flex-col gap-5 overflow-y-auto">
          {/* Direct Output Actions */}
          <section className="space-y-2.5">
            <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400 tracking-wide">
              Direct Folder Generation
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleCreateOnDisk}
                disabled={isWritingDisk}
                className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <FolderOutput className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{isWritingDisk ? 'Writing...' : 'Create on Disk'}</span>
              </button>
              <button
                type="button"
                onClick={onDownloadZip}
                className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 text-xs font-medium text-slate-800 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Download .ZIP</span>
              </button>
            </div>

            {!fsSupported && (
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Direct folder picker requires Chromium; ZIP download and terminal scripts work everywhere.
              </p>
            )}

            {diskResult && (
              <div
                className={`p-3 rounded-lg border text-xs flex items-start gap-2 ${
                  diskResult.ok
                    ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                    : 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200'
                }`}
              >
                {diskResult.ok ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <span>
                  {diskResult.ok
                    ? `Created ${diskResult.foldersCreated} folders and ${diskResult.filesCreated} files in the selected directory.`
                    : diskResult.errorMessage}
                </span>
              </div>
            )}
          </section>

          <hr className="border-slate-200 dark:border-slate-800" />

          {/* Live Script & Tree Preview */}
          <section className="flex-1 flex flex-col min-h-[320px]">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400 tracking-wide flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Script & Tree Output</span>
              </h2>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  {copied ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-600" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" aria-hidden="true" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadScript}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <Download className="w-3 h-3" aria-hidden="true" />
                  <span>Save</span>
                </button>
              </div>
            </div>

            {/* Format Segmented Tabs */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg mb-3 overflow-x-auto">
              {(
                [
                  { id: 'bash', label: 'Bash' },
                  { id: 'powershell', label: 'PowerShell' },
                  { id: 'cmd', label: 'CMD' },
                  { id: 'ascii', label: 'ASCII' },
                  { id: 'json', label: 'JSON' },
                ] as { id: ExportFormat; label: string }[]
              ).map((fmt) => (
                <button
                  key={fmt.id}
                  type="button"
                  onClick={() => setExportFormat(fmt.id)}
                  className={`flex-1 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    exportFormat === fmt.id
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {fmt.label}
                </button>
              ))}
            </div>

            <pre className="flex-1 p-3.5 rounded-xl bg-slate-950 text-slate-100 font-mono text-xs leading-relaxed overflow-auto border border-slate-800 select-all">
              <code>{generatedOutput}</code>
            </pre>
          </section>
        </div>
      ) : (
        <div className="p-4 flex-1 flex flex-col gap-5 overflow-y-auto">
          {selectedNode ? (
            <>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Selected {selectedNode.type === 'folder' ? 'Folder' : 'File'}
                </div>
                {selectedPath && (
                  <div className="text-xs font-mono text-slate-600 dark:text-slate-300 break-all">
                    {selectedPath.join(' / ')}
                  </div>
                )}
              </div>

              <div>
                <label
                  htmlFor="inspector-node-name"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Template Name
                </label>
                <input
                  id="inspector-node-name"
                  type="text"
                  value={selectedNode.name}
                  onChange={(e) => onRenameNode(selectedNode.id, e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                />
                {resolvedPath && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 font-mono break-all">
                    Output: {resolvedPath.join('/')}
                  </p>
                )}
              </div>

              {/* Quick insert variables */}
              <div>
                <div className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Insert Variable Token
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {variables
                    .filter((v) => v.key.trim())
                    .map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() =>
                          onRenameNode(selectedNode.id, `${selectedNode.name}{{${v.key}}}`)
                        }
                        className="px-2 py-1 text-xs font-mono bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-md transition-colors"
                      >
                        {`{{${v.key}}}`}
                      </button>
                    ))}
                </div>
              </div>

              {selectedNode.type === 'folder' ? (
                <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                    <span>Direct children</span>
                    <span className="font-mono font-medium text-slate-900 dark:text-slate-100">
                      {selectedNode.children?.length ?? 0} items
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onAddNode(selectedNode.id, 'folder')}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors"
                    >
                      <FolderPlus className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
                      <span>Add Subfolder</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onAddNode(selectedNode.id, 'file')}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors"
                    >
                      <FilePlus className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
                      <span>Add File</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex-1 flex flex-col pt-2 border-t border-slate-200 dark:border-slate-800 min-h-[240px]">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label
                      htmlFor="file-starter-content"
                      className="text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      Starter File Content
                    </label>
                    <span className="text-xs text-slate-400 tabular-nums font-mono">
                      {(selectedNode.content ?? '').length} chars
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {FILE_SNIPPETS.map((snip) => (
                      <button
                        key={snip.label}
                        type="button"
                        onClick={() => onUpdateFileContent(selectedNode.id, snip.content)}
                        className="px-2 py-1 text-xs bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-md transition-colors"
                      >
                        Use {snip.label}
                      </button>
                    ))}
                  </div>
                  <textarea
                    id="file-starter-content"
                    value={selectedNode.content ?? ''}
                    onChange={(e) => onUpdateFileContent(selectedNode.id, e.target.value)}
                    placeholder="Optional starter file contents (leave empty for blank file)..."
                    className="flex-1 w-full p-3 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500 resize-none"
                  />
                </div>
              )}
            </>
          ) : (
            <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
              Select any folder or file in the tree to edit its name, variables, or starter content.
            </div>
          )}
        </div>
      )}
    </aside>
  );
}
