import { useState } from 'react';
import { Check, Copy, Download, FileCode2, FolderArchive, HardDrive, Monitor } from 'lucide-react';
import {
  FOLDER_CREATOR_EXE_SHA256,
  FOLDER_CREATOR_EXE_SIZE,
} from '../assets/folderCreatorExeBase64';
import {
  BUILD_PORTABLE_BAT,
  CSHARP_PORTABLE_SOURCE,
  downloadDirectPortableExe,
  downloadPortableExeBundle,
  downloadPortableExeZip,
} from '../utils/portableExeBuilder';
import { triggerTextDownload } from '../utils/windowsFolderOps';

interface PortableExeViewProps {
  onNotify: (msg: string) => void;
}

export function PortableExeView({ onNotify }: PortableExeViewProps) {
  const [isDownloadingZip, setIsDownloadingZip] = useState(false);
  const [isDownloadingBundle, setIsDownloadingBundle] = useState(false);
  const [activeCodeTab, setActiveCodeTab] = useState<'bat' | 'cs'>('bat');
  const [copied, setCopied] = useState(false);

  const handleDownloadExeZip = async () => {
    setIsDownloadingZip(true);
    try {
      await downloadPortableExeZip();
      onNotify('Завантажено FolderCreator_Portable_Win64.zip з готовим FolderCreator.exe');
    } finally {
      setIsDownloadingZip(false);
    }
  };

  const handleDownloadExeDirect = () => {
    downloadDirectPortableExe();
    onNotify('Завантажено готовий портативний файл FolderCreator.exe (Windows x64)');
  };

  const handleDownloadBundle = async () => {
    setIsDownloadingBundle(true);
    try {
      await downloadPortableExeBundle();
      onNotify('Завантажено архів із вихідним кодом FolderCreator_Portable_EXE_Builder.zip');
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
    <main className="flex-1 min-h-0 overflow-y-auto bg-[#1B2838]">
      <div className="max-w-5xl mx-auto px-4 lg:px-6 py-8 space-y-6">
        {/* Hero Card: Ready-to-run compiled FolderCreator.exe */}
        <section className="p-6 bg-[#16202D] border border-[#2A475E] rounded-lg flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#F3F4F6]">
              Готовий портативний файл FolderCreator.exe
            </h1>
            <p className="text-sm text-[#ACB2B8] leading-relaxed">
              Скомпільована автономна програма для Windows (64-bit, PE32+ GUI, {sizeKb} КБ) з інтерфейсом у стилі Steam. Щоб уникнути пошкодження або блокування `.exe` браузером чи антивірусом під час завантаження, рекомендуємо завантажити архів із готовим <code className="font-mono text-[#66C0F4]">FolderCreator.exe</code> та розпакувати його на локальний диск (наприклад, <code className="font-mono text-[#66C0F4]">C:\</code> чи <code className="font-mono text-[#66C0F4]">D:\</code>).
            </p>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#8F98A0] pt-1 font-mono">
              <span>Windows 7/10/11 (x64)</span>
              <span aria-hidden="true">·</span>
              <span>{FOLDER_CREATOR_EXE_SIZE.toLocaleString('uk-UA')} байт</span>
              <span aria-hidden="true">·</span>
              <span>SHA-256: {FOLDER_CREATOR_EXE_SHA256.slice(0, 12)}…</span>
            </div>
          </div>

          <div className="shrink-0 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={handleDownloadExeZip}
              disabled={isDownloadingZip}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#5BA32B] hover:bg-[#6CBE35] active:bg-[#4E8E24] disabled:opacity-60 rounded transition-colors whitespace-nowrap shrink-0"
            >
              <FolderArchive className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {isDownloadingZip
                  ? 'Підготовка ZIP...'
                  : 'Завантажити FolderCreator_Portable.zip'}
              </span>
            </button>
            <button
              type="button"
              onClick={handleDownloadExeDirect}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-[#F3F4F6] bg-[#1A9FFF] hover:bg-[#32ABFF] rounded transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Завантажити напряму FolderCreator.exe</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadBundle}
              disabled={isDownloadingBundle}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-[#66C0F4] bg-[#202F42] hover:bg-[#2A475E] border border-[#2A475E] disabled:opacity-60 rounded transition-colors whitespace-nowrap shrink-0"
            >
              <FileCode2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                {isDownloadingBundle
                  ? 'Підготовка архіву...'
                  : 'Альтернатива: C# код для збірки на ПК'}
              </span>
            </button>
          </div>
        </section>

        {/* Key Capabilities */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 bg-[#16202D] border border-[#2A475E] rounded-lg space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#66C0F4]">
              <Monitor className="w-4 h-4" aria-hidden="true" />
              <span>Стилізований інтерфейс Steam</span>
            </div>
            <p className="text-xs text-[#ACB2B8] leading-relaxed">
              Зліва — поле для вставки списку або переліку через кому та налаштування кроку нумерації (число, слово, літери). Справа — вибір диска, попередній перегляд із редагуванням і кнопка «Створити».
            </p>
          </div>

          <div className="p-4 bg-[#16202D] border border-[#2A475E] rounded-lg space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#66C0F4]">
              <HardDrive className="w-4 h-4" aria-hidden="true" />
              <span>Реальні диски Windows</span>
            </div>
            <p className="text-xs text-[#ACB2B8] leading-relaxed">
              Програма автоматично знаходить усі підключені диски (<code className="font-mono text-[#F3F4F6]">C:\</code>, <code className="font-mono text-[#F3F4F6]">D:\</code>, флешки), дозволяє обрати шлях через «Огляд...» та миттєво створює папки через Win32 API.
            </p>
          </div>

          <div className="p-4 bg-[#16202D] border border-[#2A475E] rounded-lg space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#66C0F4]">
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>100% Portable</span>
            </div>
            <p className="text-xs text-[#ACB2B8] leading-relaxed">
              Використовує лише вбудовані системні DLL Windows (<code className="font-mono text-[#F3F4F6]">user32</code>, <code className="font-mono text-[#F3F4F6]">shell32</code>, <code className="font-mono text-[#F3F4F6]">comctl32</code>). Якщо запускаєте з мережевого чи віртуального диска — скопіюйте на локальний диск.
            </p>
          </div>
        </section>

        {/* Optional Source Code Inspector */}
        <section className="bg-[#16202D] border border-[#2A475E] rounded-lg overflow-hidden">
          <div className="px-4 py-3 bg-[#171A21] border-b border-[#2A475E] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-[#0E141B] border border-[#2A475E] rounded">
              <button
                type="button"
                onClick={() => setActiveCodeTab('bat')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 ${
                  activeCodeTab === 'bat'
                    ? 'bg-[#2A475E] text-[#66C0F4]'
                    : 'text-[#8F98A0] hover:text-[#F3F4F6]'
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
                    ? 'bg-[#2A475E] text-[#66C0F4]'
                    : 'text-[#8F98A0] hover:text-[#F3F4F6]'
                }`}
              >
                <FileCode2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>FolderCreator.cs (альтернативна збірка)</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#ACB2B8] hover:text-white bg-[#202F42] hover:bg-[#2A475E] rounded transition-colors whitespace-nowrap shrink-0"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#6CBE35]" aria-hidden="true" />
                    <span>Скопійовано</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Копіювати код</span>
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
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#66C0F4] bg-[#202F42] hover:bg-[#2A475E] rounded transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Завантажити файл</span>
              </button>
            </div>
          </div>

          <pre className="p-4 bg-[#0E141B] text-[#E5E7EB] font-mono text-xs leading-relaxed overflow-auto max-h-[360px]">
            <code>{activeCodeTab === 'bat' ? BUILD_PORTABLE_BAT : CSHARP_PORTABLE_SOURCE}</code>
          </pre>
        </section>
      </div>
    </main>
  );
}
