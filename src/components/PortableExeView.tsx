import { useState } from 'react';
import { Check, Copy, Download, FileCode2, FolderArchive, HardDrive, Monitor } from 'lucide-react';
import {
  FOLDER_CREATOR_EXE_SHA256,
  FOLDER_CREATOR_EXE_SIZE,
} from '../assets/folderCreatorExeBase64';
import { APP_RELEASE_CHANNEL, AppLanguage, APP_VERSION } from '../config/appMeta';
import {
  BUILD_PORTABLE_BAT,
  CSHARP_PORTABLE_SOURCE,
  downloadDirectPortableExe,
  downloadPortableExeBundle,
  downloadPortableExeZip,
} from '../utils/portableExeBuilder';
import { triggerTextDownload } from '../utils/windowsFolderOps';

interface PortableExeViewProps {
  language?: AppLanguage;
  onNotify: (msg: string) => void;
}

export function PortableExeView({ language = 'uk', onNotify }: PortableExeViewProps) {
  const isEn = language === 'en';
  const [isDownloadingZip, setIsDownloadingZip] = useState(false);
  const [isDownloadingBundle, setIsDownloadingBundle] = useState(false);
  const [activeCodeTab, setActiveCodeTab] = useState<'bat' | 'cs'>('bat');
  const [copied, setCopied] = useState(false);

  const handleDownloadExeZip = async () => {
    setIsDownloadingZip(true);
    try {
      await downloadPortableExeZip();
      onNotify(
        isEn
          ? 'Downloaded FolderCreator_Portable_Win64.zip with FolderCreator.exe'
          : 'Завантажено FolderCreator_Portable_Win64.zip з готовим FolderCreator.exe'
      );
    } finally {
      setIsDownloadingZip(false);
    }
  };

  const handleDownloadExeDirect = () => {
    downloadDirectPortableExe();
    onNotify(
      isEn
        ? 'Downloaded portable FolderCreator.exe (Windows x64)'
        : 'Завантажено готовий портативний файл FolderCreator.exe (Windows x64)'
    );
  };

  const handleDownloadBundle = async () => {
    setIsDownloadingBundle(true);
    try {
      await downloadPortableExeBundle();
      onNotify(
        isEn
          ? 'Downloaded source code archive FolderCreator_Portable_EXE_Builder.zip'
          : 'Завантажено архів із вихідним кодом FolderCreator_Portable_EXE_Builder.zip'
      );
    } finally {
      setIsDownloadingBundle(false);
    }
  };

  const handleCopyCode = async () => {
    const content = activeCodeTab === 'bat' ? BUILD_PORTABLE_BAT : CSHARP_PORTABLE_SOURCE;
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard restriction
    }
  };

  const sizeKb = (FOLDER_CREATOR_EXE_SIZE / 1024).toFixed(1);

  return (
    <main className="flex-1 min-h-0 overflow-y-auto bg-[var(--fc-canvas)]">
      <div className="max-w-5xl mx-auto px-4 lg:px-6 py-8 space-y-6">
        {/* Hero Card: Ready-to-run compiled FolderCreator.exe */}
        <section className="p-6 bg-[var(--fc-left-panel)] border border-[var(--fc-border)] rounded-lg flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--fc-text)]">
              {isEn ? 'Ready-to-Run Portable FolderCreator.exe' : 'Готовий портативний файл FolderCreator.exe'}
            </h1>
            <p className="text-sm text-[var(--fc-muted)] leading-relaxed">
              {isEn ? (
                <>
                  Compiled standalone Windows application (64-bit, PE32+ GUI, {sizeKb} KB) with Dark, Light, and Windows themes plus EN/UA interface switching. To avoid browser or antivirus blocking on `.exe` downloads, download the ZIP containing <code className="font-mono text-[var(--fc-accent)]">FolderCreator.exe</code> and extract it to a local drive (e.g. <code className="font-mono text-[var(--fc-accent)]">C:\</code> or <code className="font-mono text-[var(--fc-accent)]">D:\</code>).
                </>
              ) : (
                <>
                  Скомпільована автономна програма для Windows (64-bit, PE32+ GUI, {sizeKb} КБ) з підтримкою тем оформлення (Темна, Світла, Тема Windows) та перемиканням мови EN/UA. Щоб уникнути пошкодження або блокування `.exe` браузером чи антивірусом під час завантаження, рекомендуємо завантажити архів із готовим <code className="font-mono text-[var(--fc-accent)]">FolderCreator.exe</code> та розпакувати його на локальний диск (наприклад, <code className="font-mono text-[var(--fc-accent)]">C:\</code> чи <code className="font-mono text-[var(--fc-accent)]">D:\</code>).
                </>
              )}
            </p>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--fc-subtle)] pt-1 font-mono">
              <span>Windows 7/10/11 (x64)</span>
              <span aria-hidden="true">·</span>
              <span>
                v{APP_VERSION} ({APP_RELEASE_CHANNEL === 'beta' ? (isEn ? 'Beta' : 'Бета') : isEn ? 'Stable' : 'Стабільна'})
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {FOLDER_CREATOR_EXE_SIZE.toLocaleString(isEn ? 'en-US' : 'uk-UA')} {isEn ? 'bytes' : 'байт'}
              </span>
              <span aria-hidden="true">·</span>
              <span>SHA-256: {FOLDER_CREATOR_EXE_SHA256.slice(0, 12)}…</span>
            </div>
          </div>

          <div className="shrink-0 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={handleDownloadExeZip}
              disabled={isDownloadingZip}
              style={{ backgroundColor: 'var(--fc-create-btn)' }}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white hover:brightness-110 active:brightness-95 disabled:opacity-60 rounded transition-all whitespace-nowrap shrink-0"
            >
              <FolderArchive className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {isDownloadingZip
                  ? isEn
                    ? 'Preparing ZIP...'
                    : 'Підготовка ZIP...'
                  : isEn
                  ? 'Download FolderCreator_Portable.zip'
                  : 'Завантажити FolderCreator_Portable.zip'}
              </span>
            </button>
            <button
              type="button"
              onClick={handleDownloadExeDirect}
              style={{ backgroundColor: 'var(--fc-primary-btn)' }}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-white hover:brightness-110 rounded transition-all whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                {isEn ? 'Download FolderCreator.exe directly' : 'Завантажити напряму FolderCreator.exe'}
              </span>
            </button>
            <button
              type="button"
              onClick={handleDownloadBundle}
              disabled={isDownloadingBundle}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-[var(--fc-accent)] bg-[var(--fc-surface)] hover:bg-[var(--fc-surface-hover)] border border-[var(--fc-border)] disabled:opacity-60 rounded transition-colors whitespace-nowrap shrink-0"
            >
              <FileCode2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                {isDownloadingBundle
                  ? isEn
                    ? 'Preparing archive...'
                    : 'Підготовка архіву...'
                  : isEn
                  ? 'Alternative: C# source for local build'
                  : 'Альтернатива: C# код для збірки на ПК'}
              </span>
            </button>
          </div>
        </section>

        {/* Key Capabilities */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 bg-[var(--fc-left-panel)] border border-[var(--fc-border)] rounded-lg space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--fc-accent)]">
              <Monitor className="w-4 h-4" aria-hidden="true" />
              <span>{isEn ? 'UI, Languages & Themes' : 'Налаштування інтерфейсу і тем'}</span>
            </div>
            <p className="text-xs text-[var(--fc-muted)] leading-relaxed">
              {isEn
                ? 'Left panel: list/comma input with multi-layer numbering (numbers, words, letters) and EN/UA toggle. Right panel: drive selector, draggable column preview, and Create CTA.'
                : 'Зліва — поле для вставки списку або переліку через кому та налаштування кроку нумерації (число, слово, літери). Справа — вибір диска, попередній перегляд із редагуванням і кнопка «Створити».'}
            </p>
          </div>

          <div className="p-4 bg-[var(--fc-left-panel)] border border-[var(--fc-border)] rounded-lg space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--fc-accent)]">
              <HardDrive className="w-4 h-4" aria-hidden="true" />
              <span>{isEn ? 'Real Windows Drives' : 'Реальні диски Windows'}</span>
            </div>
            <p className="text-xs text-[var(--fc-muted)] leading-relaxed">
              {isEn ? (
                <>
                  Automatically detects all mounted drives (<code className="font-mono text-[var(--fc-text)]">C:\</code>, <code className="font-mono text-[var(--fc-text)]">D:\</code>, USB sticks), supports Browse..., and creates folders directly via Win32 API.
                </>
              ) : (
                <>
                  Програма автоматично знаходить усі підключені диски (<code className="font-mono text-[var(--fc-text)]">C:\</code>, <code className="font-mono text-[var(--fc-text)]">D:\</code>, флешки), дозволяє обрати шлях через «Огляд...» та миттєво створює папки через Win32 API.
                </>
              )}
            </p>
          </div>

          <div className="p-4 bg-[var(--fc-left-panel)] border border-[var(--fc-border)] rounded-lg space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--fc-accent)]">
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>100% Portable</span>
            </div>
            <p className="text-xs text-[var(--fc-muted)] leading-relaxed">
              {isEn ? (
                <>
                  Uses only built-in Windows system DLLs (<code className="font-mono text-[var(--fc-text)]">user32</code>, <code className="font-mono text-[var(--fc-text)]">shell32</code>, <code className="font-mono text-[var(--fc-text)]">comctl32</code>). Copy to a local drive if launching from a network share.
                </>
              ) : (
                <>
                  Використовує лише вбудовані системні DLL Windows (<code className="font-mono text-[var(--fc-text)]">user32</code>, <code className="font-mono text-[var(--fc-text)]">shell32</code>, <code className="font-mono text-[var(--fc-text)]">comctl32</code>). Якщо запускаєте з мережевого чи віртуального диска — скопіюйте на локальний диск.
                </>
              )}
            </p>
          </div>
        </section>

        {/* Optional Source Code Inspector */}
        <section className="bg-[var(--fc-left-panel)] border border-[var(--fc-border)] rounded-lg overflow-hidden">
          <div className="px-4 py-3 bg-[var(--fc-shell)] border-b border-[var(--fc-border)] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-[var(--fc-well)] border border-[var(--fc-border)] rounded">
              <button
                type="button"
                onClick={() => setActiveCodeTab('bat')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 ${
                  activeCodeTab === 'bat'
                    ? 'bg-[var(--fc-surface)] text-[var(--fc-accent)]'
                    : 'text-[var(--fc-subtle)] hover:text-[var(--fc-text)]'
                }`}
              >
                <FileCode2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Build_Portable_EXE.bat</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveCodeTab('cs')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 ${
                  activeCodeTab === 'cs'
                    ? 'bg-[var(--fc-surface)] text-[var(--fc-accent)]'
                    : 'text-[var(--fc-subtle)] hover:text-[var(--fc-text)]'
                }`}
              >
                <FileCode2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isEn ? 'FolderCreator.cs (alternative build)' : 'FolderCreator.cs (альтернативна збірка)'}</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[var(--fc-muted)] hover:text-[var(--fc-text)] bg-[var(--fc-surface)] hover:bg-[var(--fc-surface-hover)] rounded transition-colors whitespace-nowrap shrink-0"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#5BA32B]" aria-hidden="true" />
                    <span>{isEn ? 'Copied' : 'Скопійовано'}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{isEn ? 'Copy code' : 'Копіювати код'}</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() =>
                  activeCodeTab === 'bat'
                    ? triggerTextDownload(
                        'Build_Portable_EXE.bat',
                        BUILD_PORTABLE_BAT.replace(/\n/g, '\r\n'),
                        false
                      )
                    : triggerTextDownload('FolderCreator.cs', CSHARP_PORTABLE_SOURCE, true)
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[var(--fc-accent)] bg-[var(--fc-surface)] hover:bg-[var(--fc-surface-hover)] rounded transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isEn ? 'Download file' : 'Завантажити файл'}</span>
              </button>
            </div>
          </div>

          <pre className="p-4 bg-[var(--fc-well)] text-[var(--fc-text)] font-mono text-xs leading-relaxed overflow-auto max-h-[360px]">
            <code>{activeCodeTab === 'bat' ? BUILD_PORTABLE_BAT : CSHARP_PORTABLE_SOURCE}</code>
          </pre>
        </section>
      </div>
    </main>
  );
}
