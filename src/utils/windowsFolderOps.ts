import JSZip from 'jszip';

export type InputDelimiterMode = 'auto' | 'lines' | 'comma';

export type NumberingMode = 'none' | 'number' | 'word';

export type WordNumberingStyle =
  | 'static_word'
  | 'word_plus_num'
  | 'word_list'
  | 'latin_letters'
  | 'ukrainian_letters';

export type NumberingPosition = 'prefix' | 'suffix';

export type CreateMethod = 'disk' | 'bat' | 'ps1' | 'zip';

export interface NumberingConfig {
  mode: NumberingMode;
  startNumber: number;
  step: number;
  padDigits: 1 | 2 | 3 | 4;
  wordStyle: WordNumberingStyle;
  wordText: string;
  wordStep: number;
  position: NumberingPosition;
  separator: '_' | '-' | ' ' | '. ';
}

export interface NumberingLayer extends NumberingConfig {
  id: string;
}

export const FOLDER_SEGMENT_ID = 'folder';
export const DRAFT_SEGMENT_ID = '__draft__';

export interface PreviewFolderItem {
  id: string;
  rawName: string;
  generatedName: string;
  customName: string | null;
  removed: boolean;
}

const WINDOWS_RESERVED_NAMES = new Set([
  'CON',
  'PRN',
  'AUX',
  'NUL',
  'COM1',
  'COM2',
  'COM3',
  'COM4',
  'COM5',
  'COM6',
  'COM7',
  'COM8',
  'COM9',
  'LPT1',
  'LPT2',
  'LPT3',
  'LPT4',
  'LPT5',
  'LPT6',
  'LPT7',
  'LPT8',
  'LPT9',
]);

const LATIN_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const UKRAINIAN_ALPHABET = 'АБВГҐДЕЄЖЗИІЇЙКЛМНОПРСТУФХЦЧШЩЬЮЯ';

export function hasInvalidWindowsChars(name: string): boolean {
  // Allow slash only when user intentionally enters nested subpath segments
  const segments = name.split(/[/\\]+/);
  return segments.some((seg) => {
    if (!seg) return false;
    if (/[<>:"|?*\x00-\x1F]/.test(seg)) return true;
    if (/[. ]$/.test(seg)) return true;
    const upper = seg.toUpperCase();
    return WINDOWS_RESERVED_NAMES.has(upper);
  });
}

export function sanitizeWindowsPath(name: string): string {
  const segments = name
    .split(/[/\\]+/)
    .map((seg) => {
      let clean = seg.replace(/[<>:"|?*\x00-\x1F]/g, '').replace(/[. ]+$/g, '').trim();
      if (!clean) return '';
      if (WINDOWS_RESERVED_NAMES.has(clean.toUpperCase())) {
        clean = `_${clean}`;
      }
      return clean;
    })
    .filter(Boolean);

  return segments.join('\\') || 'Нова_папка';
}

export function parseFolderList(rawText: string, mode: InputDelimiterMode): string[] {
  const trimmed = rawText.trim();
  if (!trimmed) return [];

  let effectiveMode: 'lines' | 'comma' = 'lines';
  if (mode === 'comma') {
    effectiveMode = 'comma';
  } else if (mode === 'lines') {
    effectiveMode = 'lines';
  } else {
    // Auto-detect: if single line or heavily comma-delimited, split by comma & newline
    const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
    const hasCommas = trimmed.includes(',');
    if (hasCommas && (lines.length <= 2 || lines.every((l) => l.includes(',')))) {
      effectiveMode = 'comma';
    } else {
      effectiveMode = 'lines';
    }
  }

  const rawTokens =
    effectiveMode === 'comma'
      ? trimmed.split(/[\n,]+/)
      : trimmed.split(/\r?\n/);

  return rawTokens
    .map((item) => item.trim().replace(/^["']|["']$/g, '').trim())
    .filter((item) => item.length > 0);
}

function indexToAlphabet(index: number, alphabet: string): string {
  const len = alphabet.length;
  let n = Math.max(0, index);
  let result = '';
  do {
    result = alphabet[n % len] + result;
    n = Math.floor(n / len) - 1;
  } while (n >= 0);
  return result;
}

export function formatTokenForIndex(index: number, cfg: NumberingConfig): string {
  if (cfg.mode === 'none') return '';

  const safeStep = Number.isFinite(cfg.step) && cfg.step !== 0 ? cfg.step : 1;
  const safeStart = Number.isFinite(cfg.startNumber) ? cfg.startNumber : 1;
  const numericVal = safeStart + index * safeStep;
  const paddedNum =
    numericVal < 0
      ? `-${String(Math.abs(numericVal)).padStart(cfg.padDigits, '0')}`
      : String(numericVal).padStart(cfg.padDigits, '0');

  if (cfg.mode === 'number') {
    return paddedNum;
  }

  // mode === 'word'
  const safeWordStep = Number.isFinite(cfg.wordStep) && cfg.wordStep >= 1 ? Math.floor(cfg.wordStep) : 1;
  const steppedIdx = index * safeWordStep;

  switch (cfg.wordStyle) {
    case 'static_word': {
      return cfg.wordText.trim() || 'Етап';
    }
    case 'word_plus_num': {
      const label = cfg.wordText.trim() || 'Етап';
      return `${label} ${paddedNum}`;
    }
    case 'word_list': {
      const words = cfg.wordText
        .split(',')
        .map((w) => w.trim())
        .filter(Boolean);
      if (words.length === 0) return paddedNum;
      const chosen = words[steppedIdx % words.length];
      const cycle = Math.floor(steppedIdx / words.length);
      return cycle > 0 ? `${chosen} ${cycle + 1}` : chosen;
    }
    case 'latin_letters':
      return indexToAlphabet(steppedIdx, LATIN_ALPHABET);
    case 'ukrainian_letters':
      return indexToAlphabet(steppedIdx, UKRAINIAN_ALPHABET);
  }
}

export function getLayerColumnLabel(
  cfg: NumberingConfig,
  lang: 'uk' | 'en' = 'uk'
): string {
  const isEn = lang === 'en';
  if (cfg.mode === 'none') return isEn ? 'No numbering' : 'Без нумерації';
  if (cfg.mode === 'number') {
    return `${isEn ? 'Number' : 'Число'} (${formatTokenForIndex(0, cfg)})`;
  }
  switch (cfg.wordStyle) {
    case 'static_word': {
      const word = cfg.wordText.trim() || (isEn ? 'Stage' : 'Етап');
      return `${isEn ? 'Word' : 'Слово'}: ${word.length > 14 ? `${word.slice(0, 14)}…` : word}`;
    }
    case 'word_plus_num': {
      const tok = formatTokenForIndex(0, cfg);
      return tok.length > 18 ? `${tok.slice(0, 18)}…` : tok;
    }
    case 'word_list':
      return isEn ? 'Words' : 'Слова';
    case 'latin_letters':
      return isEn ? 'Letters (A)' : 'Літери (A)';
    case 'ukrainian_letters':
      return isEn ? 'Ukr. Letters (А)' : 'Літери (А)';
  }
}

export function composeFolderNameFromOrder(
  rawFolderName: string,
  index: number,
  segmentOrder: string[],
  layersById: Record<string, NumberingConfig>
): string {
  const normalized = rawFolderName.replace(/\\/g, '/');
  const slashIdx = normalized.indexOf('/');
  const hasSub = slashIdx > 0;
  const baseSeg = hasSub ? normalized.slice(0, slashIdx) : rawFolderName;
  const restSeg = hasSub ? normalized.slice(slashIdx + 1) : '';

  const parts: { text: string; sep: string; isFolder: boolean }[] = [];
  for (const segId of segmentOrder) {
    if (segId === FOLDER_SEGMENT_ID) {
      parts.push({ text: baseSeg, sep: '', isFolder: true });
    } else {
      const cfg = layersById[segId];
      if (!cfg || cfg.mode === 'none') continue;
      const tok = formatTokenForIndex(index, cfg);
      if (tok) {
        parts.push({ text: tok, sep: cfg.separator, isFolder: false });
      }
    }
  }

  if (parts.length === 0) return rawFolderName;

  let composed = parts[0].text;
  for (let i = 0; i < parts.length - 1; i++) {
    const cur = parts[i];
    const next = parts[i + 1];
    const sep = !cur.isFolder ? cur.sep : next.sep;
    composed += `${sep}${next.text}`;
  }

  return hasSub ? `${composed}/${restSeg}` : composed;
}

export function applyNumberingToFolder(
  rawName: string,
  index: number,
  cfg: NumberingConfig
): string {
  if (cfg.mode === 'none') return rawName;

  const token = formatTokenForIndex(index, cfg);
  if (!token) return rawName;

  // If nested path (e.g. "Parent/Child"), apply numbering to the leaf or top folder cleanly
  const normalized = rawName.replace(/\\/g, '/');
  const slashIdx = normalized.indexOf('/');
  if (slashIdx > 0) {
    const first = normalized.slice(0, slashIdx);
    const rest = normalized.slice(slashIdx + 1);
    const updatedFirst =
      cfg.position === 'prefix'
        ? `${token}${cfg.separator}${first}`
        : `${first}${cfg.separator}${token}`;
    return `${updatedFirst}/${rest}`;
  }

  return cfg.position === 'prefix'
    ? `${token}${cfg.separator}${rawName}`
    : `${rawName}${cfg.separator}${token}`;
}

export function buildFullWindowsBasePath(driveLetter: string, subPath: string): string {
  const cleanDrive = (driveLetter.trim().toUpperCase().replace(/[^A-Z]/g, '') || 'D').slice(0, 1);
  const cleanSub = subPath
    .trim()
    .replace(/^[A-Za-z]:[\\/]+/, '')
    .replace(/[/\\]+/g, '\\')
    .replace(/^\\+|\\+$/g, '');

  return cleanSub ? `${cleanDrive}:\\${cleanSub}` : `${cleanDrive}:\\`;
}

export function joinWindowsPath(basePath: string, folderName: string): string {
  const cleanFolder = sanitizeWindowsPath(folderName);
  return basePath.endsWith('\\') ? `${basePath}${cleanFolder}` : `${basePath}\\${cleanFolder}`;
}

export function generateWindowsBatScript(
  driveLetter: string,
  subPath: string,
  folderNames: string[]
): string {
  const basePath = buildFullWindowsBasePath(driveLetter, subPath);
  const lines: string[] = [
    '@echo off',
    'chcp 65001 > nul',
    `echo Створення ${folderNames.length} папок у "${basePath}"...`,
    '',
  ];

  if (basePath.length > 3) {
    lines.push(`if not exist "${basePath}" mkdir "${basePath}"`);
  }

  for (const name of folderNames) {
    const fullPath = joinWindowsPath(basePath, name);
    lines.push(`if not exist "${fullPath}" mkdir "${fullPath}"`);
  }

  lines.push('');
  lines.push(`echo Готово! Створено масив із ${folderNames.length} папок.`);
  lines.push('pause');
  return lines.join('\r\n');
}

export function generateWindowsPs1Script(
  driveLetter: string,
  subPath: string,
  folderNames: string[]
): string {
  const basePath = buildFullWindowsBasePath(driveLetter, subPath);
  const esc = (s: string) => `'${s.replace(/'/g, "''")}'`;

  const lines: string[] = [
    '$ErrorActionPreference = "Stop"',
    `$basePath = ${esc(basePath)}`,
    'if (-not (Test-Path -LiteralPath $basePath)) { New-Item -ItemType Directory -Force -Path $basePath | Out-Null }',
    '',
    '$folders = @(',
    ...folderNames.map((n, i) => {
      const comma = i < folderNames.length - 1 ? ',' : '';
      return `  ${esc(sanitizeWindowsPath(n))}${comma}`;
    }),
    ')',
    '',
    'foreach ($f in $folders) {',
    '  $target = Join-Path $basePath $f',
    '  New-Item -ItemType Directory -Force -Path $target | Out-Null',
    '}',
    '',
    `Write-Host "Створено папок: ${folderNames.length} у $basePath" -ForegroundColor Green`,
  ];

  return lines.join('\r\n');
}

export function generateOneLineCmd(
  driveLetter: string,
  subPath: string,
  folderNames: string[]
): string {
  const basePath = buildFullWindowsBasePath(driveLetter, subPath);
  const paths = folderNames.map((n) => `"${joinWindowsPath(basePath, n)}"`).join(' ');
  return paths ? `mkdir ${paths}` : '';
}

export function triggerTextDownload(filename: string, content: string, addBom = false) {
  const payload = addBom ? `\uFEFF${content}` : content;
  const blob = new Blob([payload], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function downloadFoldersZip(
  driveLetter: string,
  subPath: string,
  folderNames: string[]
): Promise<number> {
  const zip = new JSZip();
  const cleanSub = subPath
    .trim()
    .replace(/^[A-Za-z]:[\\/]+/, '')
    .replace(/\\+/g, '/')
    .replace(/^\/+|\/+$/g, '');

  for (const rawName of folderNames) {
    const cleanRel = sanitizeWindowsPath(rawName).replace(/\\+/g, '/');
    const zipPath = cleanSub ? `${cleanSub}/${cleanRel}` : cleanRel;
    zip.folder(zipPath);
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const archiveLabel = cleanSub
    ? cleanSub.split('/').pop() || 'folders'
    : `Drive_${driveLetter.toUpperCase()}_folders`;
  a.download = `${archiveLabel}.zip`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  return folderNames.length;
}

export interface LocalCreationOutcome {
  ok: boolean;
  createdCount: number;
  message: string;
  needsFallback?: boolean;
}

export async function createFoldersOnLocalHandle(
  folderNames: string[],
  existingHandle?: FileSystemDirectoryHandle | null
): Promise<{ outcome: LocalCreationOutcome; handle: FileSystemDirectoryHandle | null }> {
  if (typeof window === 'undefined' || !('showDirectoryPicker' in window)) {
    return {
      handle: null,
      outcome: {
        ok: false,
        createdCount: 0,
        needsFallback: true,
        message:
          'Ваш браузер не підтримує прямий вибір диска. Використайте запуск через Windows .BAT або .ZIP.',
      },
    };
  }

  try {
    const picker = (
      window as unknown as {
        showDirectoryPicker: (opts?: { mode?: string }) => Promise<FileSystemDirectoryHandle>;
      }
    ).showDirectoryPicker;

    const rootHandle = existingHandle ?? (await picker({ mode: 'readwrite' }));
    let count = 0;

    for (const rawName of folderNames) {
      const segments = sanitizeWindowsPath(rawName).split('\\').filter(Boolean);
      let cursor = rootHandle;
      for (const seg of segments) {
        cursor = await cursor.getDirectoryHandle(seg, { create: true });
      }
      count += 1;
    }

    return {
      handle: rootHandle,
      outcome: {
        ok: true,
        createdCount: count,
        message: `Успішно створено ${count} папок у вибраній теці "${rootHandle.name}".`,
      },
    };
  } catch (err) {
    const domErr = err as DOMException;
    if (domErr?.name === 'AbortError') {
      return {
        handle: existingHandle ?? null,
        outcome: {
          ok: false,
          createdCount: 0,
          message: 'Вибір папки на диску скасовано.',
        },
      };
    }
    if (domErr?.name === 'SecurityError') {
      return {
        handle: null,
        outcome: {
          ok: false,
          createdCount: 0,
          needsFallback: true,
          message:
            'Вбудоване вікно перегляду обмежує прямий доступ до диска. Завантажте готовий .BAT-файл для обраного диска Windows або .ZIP-архів.',
        },
      };
    }
    return {
      handle: existingHandle ?? null,
      outcome: {
        ok: false,
        createdCount: 0,
        message: domErr?.message || 'Не вдалося створити папки на диску.',
      },
    };
  }
}
