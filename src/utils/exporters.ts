import JSZip from 'jszip';
import { ExportOptions, TreeNode } from '../types/folder';

interface FlatEntry {
  path: string;
  type: 'folder' | 'file';
  content: string;
  isEmptyFolder: boolean;
}

function collectEntries(
  node: TreeNode,
  prefix: string,
  includeRoot: boolean
): FlatEntry[] {
  const entries: FlatEntry[] = [];
  const currentPath = prefix ? `${prefix}/${node.name}` : node.name;

  if (node.type === 'folder') {
    const children = node.children || [];
    entries.push({
      path: currentPath,
      type: 'folder',
      content: '',
      isEmptyFolder: children.length === 0,
    });
    for (const child of children) {
      entries.push(...collectEntries(child, currentPath, true));
    }
  } else {
    entries.push({
      path: currentPath,
      type: 'file',
      content: node.content ?? '',
      isEmptyFolder: false,
    });
  }

  return includeRoot ? entries : entries;
}

function getEffectiveEntries(root: TreeNode, options: ExportOptions): FlatEntry[] {
  if (options.includeRootFolder) {
    return collectEntries(root, '', true);
  }
  const results: FlatEntry[] = [];
  for (const child of root.children || []) {
    results.push(...collectEntries(child, '', true));
  }
  return results;
}

function escapePosixSingle(str: string): string {
  return `'${str.replace(/'/g, `'\\''`)}'`;
}

export function generateBashScript(root: TreeNode, options: ExportOptions): string {
  const entries = getEffectiveEntries(root, options);
  const folders = entries.filter((e) => e.type === 'folder');
  const files = entries.filter((e) => e.type === 'file');

  const lines: string[] = ['#!/usr/bin/env bash', 'set -euo pipefail', ''];

  if (folders.length > 0) {
    lines.push('# Create directories');
    for (const f of folders) {
      lines.push(`mkdir -p ${escapePosixSingle(f.path)}`);
      if (options.includeGitkeep && f.isEmptyFolder) {
        lines.push(`touch ${escapePosixSingle(`${f.path}/.gitkeep`)}`);
      }
    }
    lines.push('');
  }

  if (files.length > 0) {
    lines.push('# Create starter files');
    for (const file of files) {
      if (!file.content) {
        lines.push(`touch ${escapePosixSingle(file.path)}`);
      } else {
        lines.push(`cat <<'FOLDERCREATOR_EOF' > ${escapePosixSingle(file.path)}`);
        lines.push(file.content.replace(/\n$/, ''));
        lines.push('FOLDERCREATOR_EOF');
      }
    }
    lines.push('');
  }

  lines.push(`echo "Created ${folders.length} folders and ${files.length} files."`);
  return lines.join('\n');
}

export function generatePowerShellScript(root: TreeNode, options: ExportOptions): string {
  const entries = getEffectiveEntries(root, options);
  const folders = entries.filter((e) => e.type === 'folder');
  const files = entries.filter((e) => e.type === 'file');

  const escPs = (s: string) => `'${s.replace(/'/g, "''")}'`;

  const lines: string[] = ['$ErrorActionPreference = "Stop"', ''];

  if (folders.length > 0) {
    lines.push('# Create directories');
    for (const f of folders) {
      const winPath = f.path.replace(/\//g, '\\');
      lines.push(`New-Item -ItemType Directory -Force -Path ${escPs(winPath)} | Out-Null`);
      if (options.includeGitkeep && f.isEmptyFolder) {
        lines.push(
          `New-Item -ItemType File -Force -Path ${escPs(`${winPath}\\.gitkeep`)} | Out-Null`
        );
      }
    }
    lines.push('');
  }

  if (files.length > 0) {
    lines.push('# Create starter files');
    for (const file of files) {
      const winPath = file.path.replace(/\//g, '\\');
      if (!file.content) {
        lines.push(`New-Item -ItemType File -Force -Path ${escPs(winPath)} | Out-Null`);
      } else {
        lines.push(`@'`);
        lines.push(file.content.replace(/\n$/, ''));
        lines.push(`'@ | Set-Content -Encoding UTF8 -Path ${escPs(winPath)}`);
      }
    }
    lines.push('');
  }

  lines.push(`Write-Host "Created ${folders.length} folders and ${files.length} files."`);
  return lines.join('\n');
}

export function generateCmdScript(root: TreeNode, options: ExportOptions): string {
  const entries = getEffectiveEntries(root, options);
  const folders = entries.filter((e) => e.type === 'folder');
  const files = entries.filter((e) => e.type === 'file');

  const lines: string[] = ['@echo off', ''];

  for (const f of folders) {
    const winPath = f.path.replace(/\//g, '\\');
    lines.push(`if not exist "${winPath}" mkdir "${winPath}"`);
    if (options.includeGitkeep && f.isEmptyFolder) {
      lines.push(`type nul > "${winPath}\\.gitkeep"`);
    }
  }

  for (const file of files) {
    const winPath = file.path.replace(/\//g, '\\');
    lines.push(`type nul > "${winPath}"`);
  }

  lines.push('');
  lines.push(`echo Created ${folders.length} folders and ${files.length} files.`);
  return lines.join('\n');
}

export function generateAsciiTree(root: TreeNode): string {
  const lines: string[] = [`${root.name}/`];

  function walk(children: TreeNode[], prefix: string) {
    children.forEach((child, index) => {
      const isLast = index === children.length - 1;
      const connector = isLast ? '└── ' : '├── ';
      const suffix = child.type === 'folder' ? '/' : '';
      lines.push(`${prefix}${connector}${child.name}${suffix}`);
      if (child.type === 'folder' && child.children && child.children.length > 0) {
        const nextPrefix = prefix + (isLast ? '    ' : '│   ');
        walk(child.children, nextPrefix);
      }
    });
  }

  walk(root.children || [], '');
  return lines.join('\n');
}

export function generateJsonBlueprint(root: TreeNode): string {
  const stripUiState = (node: TreeNode): Record<string, unknown> => {
    if (node.type === 'folder') {
      return {
        name: node.name,
        type: 'folder',
        children: (node.children || []).map(stripUiState),
      };
    }
    return {
      name: node.name,
      type: 'file',
      ...(node.content ? { content: node.content } : {}),
    };
  };

  return JSON.stringify(stripUiState(root), null, 2);
}

export async function downloadZipArchive(
  root: TreeNode,
  options: ExportOptions
): Promise<{ folders: number; files: number }> {
  const zip = new JSZip();
  const entries = getEffectiveEntries(root, options);

  let folderCount = 0;
  let fileCount = 0;

  for (const entry of entries) {
    if (entry.type === 'folder') {
      zip.folder(entry.path);
      folderCount += 1;
      if (options.includeGitkeep && entry.isEmptyFolder) {
        zip.file(`${entry.path}/.gitkeep`, '');
      }
    } else {
      zip.file(entry.path, entry.content);
      fileCount += 1;
    }
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${root.name || 'folder-structure'}.zip`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  return { folders: folderCount, files: fileCount };
}

export function downloadTextFile(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export interface DiskWriteResult {
  ok: boolean;
  foldersCreated: number;
  filesCreated: number;
  errorMessage?: string;
}

export function isFileSystemAccessAvailable(): boolean {
  return typeof window !== 'undefined' && 'showDirectoryPicker' in window;
}

export async function createFoldersOnDisk(
  root: TreeNode,
  options: ExportOptions
): Promise<DiskWriteResult> {
  if (!isFileSystemAccessAvailable()) {
    return {
      ok: false,
      foldersCreated: 0,
      filesCreated: 0,
      errorMessage:
        'Direct folder creation requires a Chromium browser outside restricted frames. Use Download ZIP or Terminal Script instead.',
    };
  }

  try {
    const picker = (window as unknown as { showDirectoryPicker: (opts?: { mode?: string }) => Promise<FileSystemDirectoryHandle> }).showDirectoryPicker;
    const baseHandle = await picker({ mode: 'readwrite' });

    let foldersCreated = 0;
    let filesCreated = 0;

    async function writeRecursive(node: TreeNode, parentDir: FileSystemDirectoryHandle) {
      if (node.type === 'folder') {
        const dirHandle = await parentDir.getDirectoryHandle(node.name, { create: true });
        foldersCreated += 1;
        const children = node.children || [];
        if (children.length === 0 && options.includeGitkeep) {
          const keepHandle = await dirHandle.getFileHandle('.gitkeep', { create: true });
          const writable = await keepHandle.createWritable();
          await writable.write('');
          await writable.close();
        }
        for (const child of children) {
          await writeRecursive(child, dirHandle);
        }
      } else {
        const fileHandle = await parentDir.getFileHandle(node.name, { create: true });
        const writable = await fileHandle.createWritable();
        await writable.write(node.content ?? '');
        await writable.close();
        filesCreated += 1;
      }
    }

    if (options.includeRootFolder) {
      await writeRecursive(root, baseHandle);
    } else {
      for (const child of root.children || []) {
        await writeRecursive(child, baseHandle);
      }
    }

    return { ok: true, foldersCreated, filesCreated };
  } catch (err) {
    const error = err as DOMException;
    if (error?.name === 'AbortError') {
      return {
        ok: false,
        foldersCreated: 0,
        filesCreated: 0,
        errorMessage: 'Folder selection was cancelled.',
      };
    }
    if (error?.name === 'SecurityError') {
      return {
        ok: false,
        foldersCreated: 0,
        filesCreated: 0,
        errorMessage:
          'Browser security blocks direct disk picker inside embedded preview frames. Use Download ZIP or copy the Terminal Script.',
      };
    }
    return {
      ok: false,
      foldersCreated: 0,
      filesCreated: 0,
      errorMessage: error?.message || 'Unable to write folders to disk.',
    };
  }
}
