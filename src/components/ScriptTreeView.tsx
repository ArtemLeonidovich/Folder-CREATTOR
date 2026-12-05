import { useState } from 'react';
import { Check, Copy, Download, FolderOutput } from 'lucide-react';
import { ExportFormat, ExportOptions, TreeNode } from '../types/folder';
import {
  DiskWriteResult,
  createFoldersOnDisk,
  downloadTextFile,
  generateAsciiTree,
  generateBashScript,
  generateCmdScript,
  generateJsonBlueprint,
  generatePowerShellScript,
} from '../utils/exporters';
import { countTreeStats } from '../utils/treeOps';

interface ScriptTreeViewProps {
  resolvedRoot: TreeNode;
  exportOptions: ExportOptions;
  onDownloadZip: () => void;
}

export function ScriptTreeView({
  resolvedRoot,
  exportOptions,
  onDownloadZip,
}: ScriptTreeViewProps) {
  const [format, setFormat] = useState<ExportFormat | 'markdown'>('bash');
  const [copied, setCopied] = useState(false);
  const [diskStatus, setDiskStatus] = useState<DiskWriteResult | null>(null);

  const stats = countTreeStats(resolvedRoot);

  const output = (() => {
    switch (format) {
      case 'bash':
        return generateBashScript(resolvedRoot, exportOptions);
      case 'powershell':
        return generatePowerShellScript(resolvedRoot, exportOptions);
      case 'cmd':
        return generateCmdScript(resolvedRoot, exportOptions);
      case 'ascii':
        return generateAsciiTree(resolvedRoot);
      case 'markdown':
        return ['```text', generateAsciiTree(resolvedRoot), '```'].join('\n');
      case 'json':
        return generateJsonBlueprint(resolvedRoot);
    }
  })();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleSaveFile = () => {
    const filenames: Record<ExportFormat | 'markdown', string> = {
      bash: 'create-folders.sh',
      powershell: 'create-folders.ps1',
      cmd: 'create-folders.bat',
      ascii: 'tree.txt',
      markdown: 'tree.md',
      json: 'blueprint.json',
    };
    downloadTextFile(filenames[format], output);
  };

  const handleDiskWrite = async () => {
    const res = await createFoldersOnDisk(resolvedRoot, exportOptions);
    setDiskStatus(res);
  };

  return (
    <main className="flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-950">
      <div className="max-w-5xl mx-auto px-6 py-8 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Scripts & Documentation Output
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 tabular-nums">
              Resolved structure for <code className="font-mono">{resolvedRoot.name}/</code> · {stats.folders} folders · {stats.files} files
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDiskWrite}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <FolderOutput className="w-4 h-4" aria-hidden="true" />
              <span>Create on Disk</span>
            </button>
            <button
              type="button"
              onClick={onDownloadZip}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Download .ZIP</span>
            </button>
          </div>
        </div>

        {diskStatus && (
          <div
            className={`p-3.5 rounded-xl border text-xs ${
              diskStatus.ok
                ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                : 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200'
            }`}
          >
            {diskStatus.ok
              ? `Created ${diskStatus.foldersCreated} folders and ${diskStatus.filesCreated} files directly in your chosen folder.`
              : diskStatus.errorMessage}
          </div>
        )}

        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto">
              {(
                [
                  { id: 'bash', label: 'Bash (macOS / Linux)' },
                  { id: 'powershell', label: 'PowerShell' },
                  { id: 'cmd', label: 'Windows CMD' },
                  { id: 'ascii', label: 'ASCII Tree' },
                  { id: 'markdown', label: 'Markdown' },
                  { id: 'json', label: 'JSON Blueprint' },
                ] as { id: ExportFormat | 'markdown'; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFormat(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    format === tab.id
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copy Output</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleSaveFile}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Download File</span>
              </button>
            </div>
          </div>

          <pre className="p-5 bg-slate-950 text-slate-100 font-mono text-xs leading-relaxed overflow-x-auto max-h-[560px]">
            <code>{output}</code>
          </pre>
        </section>
      </div>
    </main>
  );
}
