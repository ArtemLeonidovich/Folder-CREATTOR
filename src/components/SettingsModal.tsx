import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Download,
  Info,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  APP_DEVELOPER,
  APP_LAST_UPDATED,
  APP_LOGO_PATH,
  APP_VERSION,
  AppSettings,
  DEFAULT_PANEL_COLORS,
  PanelColors,
  THEME_PRESETS,
} from '../config/appMeta';
import { checkOfficialGithubRelease, GithubReleaseInfo } from '../utils/githubUpdate';
import { downloadPortableExeZip } from '../utils/portableExeBuilder';

interface SettingsModalProps {
  isOpen: boolean;
  settings: AppSettings;
  onChangeSettings: (next: AppSettings) => void;
  initialReleaseInfo?: GithubReleaseInfo | null;
  onClose: () => void;
}

const SCALE_PRESETS = [85, 90, 100, 110, 125, 140];

const COLOR_FIELDS: { key: keyof PanelColors; label: string }[] = [
  { key: 'shell', label: 'Верхня та нижня шапки' },
  { key: 'canvas', label: 'Основний фон вікна' },
  { key: 'leftPanel', label: 'Ліва панель (список і нумерація)' },
  { key: 'rightPanel', label: 'Права панель (диск і перегляд)' },
  { key: 'well', label: 'Поля вводу та таблиця' },
  { key: 'border', label: 'Рамки та розділювачі' },
  { key: 'accent', label: 'Акцентний колір' },
  { key: 'createBtn', label: 'Кнопка «Створити»' },
];

export function SettingsModal({
  isOpen,
  settings,
  onChangeSettings,
  initialReleaseInfo = null,
  onClose,
}: SettingsModalProps) {
  const [interfaceOpen, setInterfaceOpen] = useState(true);
  const [updateOpen, setUpdateOpen] = useState(false);

  const [checking, setChecking] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [releaseInfo, setReleaseInfo] = useState<GithubReleaseInfo | null>(initialReleaseInfo);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [logoFailed, setLogoFailed] = useState(false);

  if (!isOpen) return null;

  const updateColor = (key: keyof PanelColors, value: string) => {
    onChangeSettings({
      ...settings,
      colors: {
        ...settings.colors,
        [key]: value,
      },
    });
  };

  const handleCheckUpdates = async () => {
    setChecking(true);
    setErrorMsg(null);
    const res = await checkOfficialGithubRelease();
    if (res.ok && res.releaseInfo) {
      setReleaseInfo(res.releaseInfo);
    } else {
      setReleaseInfo(null);
      setErrorMsg(res.errorMsg || 'Не вдалося перевірити оновлення.');
    }
    setChecking(false);
  };

  const handleApplyUpdate = async () => {
    setUpdating(true);
    setErrorMsg(null);
    try {
      let info = releaseInfo;
      if (!info) {
        const res = await checkOfficialGithubRelease();
        if (res.ok && res.releaseInfo) {
          info = res.releaseInfo;
          setReleaseInfo(info);
        } else {
          setErrorMsg(res.errorMsg || 'Не вдалося перевірити оновлення.');
          return;
        }
      }
      if (info.exeDownloadUrl && info.isNewer) {
        const a = document.createElement('a');
        a.href = info.exeDownloadUrl;
        a.download = 'FolderCreator.exe';
        document.body.appendChild(a);
        a.click();
        a.remove();
      } else {
        await downloadPortableExeZip();
      }
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-[#16202D] border border-[#2A475E] rounded-lg shadow-2xl overflow-hidden text-[#E5E7EB]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 bg-[#171A21] border-b border-[#2A475E] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="w-4 h-4 text-[#66C0F4]" aria-hidden="true" />
            <h2 id="settings-modal-title" className="font-display text-base font-semibold text-[#F3F4F6]">
              Налаштування програми
            </h2>
            <span className="font-mono text-xs text-[#66C0F4]">v{APP_VERSION}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрити налаштування"
            className="p-1.5 rounded text-[#8F98A0] hover:text-white hover:bg-[#202F42] transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-3.5 max-h-[80vh] overflow-y-auto">
          {/* Smooth Collapsible Section 1: Інтерфейс */}
          <div className="bg-[#0E141B]/70 border border-[#2A475E] rounded-lg overflow-hidden">
            <button
              type="button"
              onClick={() => setInterfaceOpen((prev) => !prev)}
              aria-expanded={interfaceOpen}
              className="w-full px-4 py-3 bg-[#171A21]/80 hover:bg-[#202F42]/70 flex items-center justify-between gap-3 text-left transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <SlidersHorizontal className="w-4 h-4 text-[#66C0F4] shrink-0" aria-hidden="true" />
                <div>
                  <div className="text-sm font-semibold text-[#F3F4F6]">Інтерфейс</div>
                  <div className="text-[11px] text-[#8F98A0]">
                    Масштаб ({settings.uiScale}%), палітри оформлення та кольори панелей
                  </div>
                </div>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-[#8F98A0] shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                  interfaceOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            <div
              className={`grid transition-[grid-template-rows,opacity] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                interfaceOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
              }`}
            >
              <div className="overflow-hidden">
                <div className="p-4 border-t border-[#2A475E]/70 space-y-5">
                  {/* UI Scale */}
                  <section className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor="ui-scale-range" className="text-xs font-semibold text-[#F3F4F6]">
                        Масштаб інтерфейсу
                      </label>
                      <span className="text-xs font-mono tabular-nums text-[#66C0F4]">
                        {settings.uiScale}%
                      </span>
                    </div>

                    <input
                      id="ui-scale-range"
                      type="range"
                      min={80}
                      max={145}
                      step={5}
                      value={settings.uiScale}
                      onChange={(e) =>
                        onChangeSettings({
                          ...settings,
                          uiScale: Number(e.target.value),
                        })
                      }
                      className="w-full accent-[#1A9FFF] cursor-pointer"
                    />

                    <div className="flex flex-wrap items-center gap-1.5">
                      {SCALE_PRESETS.map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => onChangeSettings({ ...settings, uiScale: pct })}
                          className={`px-2.5 py-1 text-xs font-mono tabular-nums rounded border transition-colors ${
                            settings.uiScale === pct
                              ? 'bg-[#1A9FFF] border-[#66C0F4] text-white'
                              : 'bg-[#0E141B] border-[#2A475E] text-[#ACB2B8] hover:text-white'
                          }`}
                        >
                          {pct}%
                        </button>
                      ))}
                    </div>
                  </section>

                  <hr className="border-[#2A475E]/60" />

                  {/* Theme Presets */}
                  <section className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-semibold text-[#F3F4F6]">
                        Готові палітри оформлення
                      </h3>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeSettings({
                            ...settings,
                            uiScale: 100,
                            colors: { ...DEFAULT_PANEL_COLORS },
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs text-[#ACB2B8] hover:text-white bg-[#202F42] hover:bg-[#2A475E] rounded transition-colors"
                      >
                        <RotateCcw className="w-3 h-3" aria-hidden="true" />
                        <span>Скинути все</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {THEME_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() =>
                            onChangeSettings({
                              ...settings,
                              colors: { ...preset.colors },
                            })
                          }
                          className="p-2.5 text-left bg-[#0E141B] hover:bg-[#202F42] border border-[#2A475E] rounded transition-colors space-y-1.5"
                        >
                          <div className="flex items-center gap-1">
                            <span
                              className="w-3.5 h-3.5 rounded-sm border border-white/15"
                              style={{ backgroundColor: preset.colors.canvas }}
                            />
                            <span
                              className="w-3.5 h-3.5 rounded-sm border border-white/15"
                              style={{ backgroundColor: preset.colors.leftPanel }}
                            />
                            <span
                              className="w-3.5 h-3.5 rounded-sm border border-white/15"
                              style={{ backgroundColor: preset.colors.accent }}
                            />
                            <span
                              className="w-3.5 h-3.5 rounded-sm border border-white/15"
                              style={{ backgroundColor: preset.colors.createBtn }}
                            />
                          </div>
                          <div className="text-xs font-medium text-[#F3F4F6] truncate">
                            {preset.name}
                          </div>
                        </button>
                      ))}
                    </div>
                  </section>

                  <hr className="border-[#2A475E]/60" />

                  {/* Per-panel Color Pickers */}
                  <section className="space-y-2.5">
                    <h3 className="text-xs font-semibold text-[#F3F4F6]">
                      Колір окремих панелей
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {COLOR_FIELDS.map((field) => (
                        <div
                          key={field.key}
                          className="flex items-center justify-between gap-3 px-3 py-2 bg-[#0E141B] border border-[#2A475E] rounded"
                        >
                          <label
                            htmlFor={`color-${field.key}`}
                            className="text-xs text-[#ACB2B8] truncate"
                          >
                            {field.label}
                          </label>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-[11px] font-mono text-[#8F98A0] uppercase">
                              {settings.colors[field.key]}
                            </span>
                            <input
                              id={`color-${field.key}`}
                              type="color"
                              value={settings.colors[field.key]}
                              onChange={(e) => updateColor(field.key, e.target.value)}
                              className="w-7 h-7 p-0 border border-[#2A475E] rounded bg-transparent cursor-pointer"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>
              </div>
            </div>
          </div>

          {/* Smooth Collapsible Section 2: Оновлення */}
          <div className="bg-[#0E141B]/70 border border-[#2A475E] rounded-lg overflow-hidden">
            <button
              type="button"
              onClick={() => setUpdateOpen((prev) => !prev)}
              aria-expanded={updateOpen}
              className="w-full px-4 py-3 bg-[#171A21]/80 hover:bg-[#202F42]/70 flex items-center justify-between gap-3 text-left transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <RefreshCw className="w-4 h-4 text-[#66C0F4] shrink-0" aria-hidden="true" />
                <div>
                  <div className="text-sm font-semibold text-[#F3F4F6]">Оновлення</div>
                  <div className="text-[11px] text-[#8F98A0]">
                    Версія v{APP_VERSION} · Автоматичне оновлення {settings.autoCheckUpdates ? 'увімкнено' : 'вимкнено'}
                  </div>
                </div>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-[#8F98A0] shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                  updateOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            <div
              className={`grid transition-[grid-template-rows,opacity] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                updateOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
              }`}
            >
              <div className="overflow-hidden">
                <div className="p-4 border-t border-[#2A475E]/70 space-y-4">
                  {/* Auto-update toggle (no repo picker/editor) */}
                  <div className="p-3 bg-[#0E141B] border border-[#2A475E] rounded flex items-center justify-between gap-4">
                    <div>
                      <div className="text-xs font-semibold text-[#F3F4F6]">
                        Автоматичне оновлення
                      </div>
                      <div className="text-[11px] text-[#8F98A0] mt-0.5">
                        Автоматично перевіряти наявність нової версії на GitHub при кожному запуску
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={settings.autoCheckUpdates}
                      aria-label="Автоматичне оновлення"
                      onClick={() =>
                        onChangeSettings({
                          ...settings,
                          autoCheckUpdates: !settings.autoCheckUpdates,
                        })
                      }
                      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors ${
                        settings.autoCheckUpdates
                          ? 'bg-[#5BA32B] border-[#6CBE35]'
                          : 'bg-[#202F42] border-[#2A475E]'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 rounded-full bg-white transition-transform duration-200 ${
                          settings.autoCheckUpdates ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>

                  {/* Version and Check button */}
                  <div className="p-3.5 bg-[#0E141B] border border-[#2A475E] rounded flex flex-wrap items-center justify-between gap-4">
                    <div className="space-y-0.5">
                      <div className="text-[11px] text-[#8F98A0]">Поточна версія програми</div>
                      <div className="font-mono text-sm font-bold text-[#F3F4F6]">
                        v{APP_VERSION}{' '}
                        <span className="text-xs font-normal text-[#8F98A0]">
                          · апдейт {APP_LAST_UPDATED}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleCheckUpdates}
                        disabled={checking || updating}
                        className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-[#1A9FFF] hover:bg-[#32ABFF] disabled:opacity-60 rounded transition-colors whitespace-nowrap shrink-0"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 ${checking ? 'animate-spin' : ''}`}
                          aria-hidden="true"
                        />
                        <span>{checking ? 'Перевірка...' : 'Перевірити оновлення'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          void handleApplyUpdate();
                        }}
                        disabled={checking || updating}
                        className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#5BA32B] hover:bg-[#6CBE35] disabled:opacity-60 rounded transition-colors whitespace-nowrap shrink-0"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{updating ? 'Оновлення...' : 'Оновити'}</span>
                      </button>
                    </div>
                  </div>

                  {errorMsg && (
                    <div className="p-3 rounded border border-amber-700/60 bg-amber-950/40 text-xs text-amber-200 flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" aria-hidden="true" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  {releaseInfo && (
                    <div
                      className={`p-3.5 rounded border space-y-2 ${
                        releaseInfo.isNewer
                          ? 'bg-[#5BA32B]/15 border-[#5BA32B]/60'
                          : 'bg-[#0E141B] border-[#2A475E]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs font-semibold text-[#F3F4F6]">
                          <CheckCircle2
                            className={`w-4 h-4 ${
                              releaseInfo.isNewer ? 'text-[#6CBE35]' : 'text-[#66C0F4]'
                            }`}
                            aria-hidden="true"
                          />
                          <span>
                            {releaseInfo.isNewer
                              ? `Доступне оновлення: ${releaseInfo.tag}`
                              : `У вас актуальна версія (${releaseInfo.tag})`}
                          </span>
                        </div>
                        {releaseInfo.publishedAt && (
                          <span className="text-[11px] font-mono text-[#8F98A0]">
                            {releaseInfo.publishedAt}
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-[#ACB2B8] whitespace-pre-line leading-relaxed max-h-28 overflow-y-auto">
                        {releaseInfo.notes}
                      </p>

                      <button
                        type="button"
                        onClick={() => {
                          void handleApplyUpdate();
                        }}
                        disabled={checking || updating}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#5BA32B] hover:bg-[#6CBE35] disabled:opacity-60 rounded transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Оновити</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Про програму (inside Settings) */}
          <section className="p-4 bg-[#0E141B] border border-[#2A475E] rounded-lg space-y-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#66C0F4]">
              <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Про програму</span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-5">
              {/* Program Logo directly on interface background */}
              <div className="shrink-0 flex items-center justify-center">
                {!logoFailed ? (
                  <img
                    src={APP_LOGO_PATH}
                    alt="FolderCreator logo"
                    referrerPolicy="no-referrer"
                    onError={() => setLogoFailed(true)}
                    className="w-52 h-auto object-contain select-none"
                  />
                ) : (
                  <span className="font-display font-bold text-lg text-[#F3F4F6]">
                    FolderCreator
                  </span>
                )}
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-display text-sm font-bold text-[#F3F4F6]">
                    FolderCreator Portable
                  </span>
                  <span className="font-mono text-xs text-[#66C0F4]">
                    Версія {APP_VERSION}
                  </span>
                </div>
                <p className="text-[#ACB2B8] leading-relaxed">
                  Портативна утиліта для Windows у стилі Steam для масового створення папок зі списку або переліку через кому з гнучкою нумерацією, вибором диска, попереднім переглядом та налаштуванням інтерфейсу.
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-[#2A475E]/60 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="text-[#ACB2B8]">
                <span className="text-[#8F98A0]">Останній апдейт: </span>
                <span className="font-mono text-[#F3F4F6]">{APP_LAST_UPDATED}</span>
              </div>
              <div className="font-semibold text-[#F3F4F6]">{APP_DEVELOPER}</div>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-[#171A21] border-t border-[#2A475E] flex items-center justify-between gap-3">
          <span className="text-xs text-[#8F98A0]">
            {APP_DEVELOPER} · v{APP_VERSION}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-xs font-semibold text-white bg-[#1A9FFF] hover:bg-[#32ABFF] rounded transition-colors"
          >
            Готово
          </button>
        </div>
      </div>
    </div>
  );
}
