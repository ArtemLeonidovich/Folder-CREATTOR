import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Download,
  Info,
  Monitor,
  Moon,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Sun,
  X,
} from 'lucide-react';
import {
  APP_DEVELOPER,
  APP_LAST_UPDATED,
  APP_LOGO_PATH,
  APP_RELEASE_CHANNEL,
  APP_THEMES,
  APP_THEME_LIST,
  APP_VERSION,
  AppSettings,
  AppThemeMode,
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
  onNotify?: (msg: string) => void;
  onClose: () => void;
}

const SCALE_PRESETS = [85, 90, 100, 110, 125, 140];

const COLOR_FIELDS: { key: keyof PanelColors; labelUk: string; labelEn: string }[] = [
  { key: 'shell', labelUk: 'Верхня та нижня шапки', labelEn: 'Top & bottom headers' },
  { key: 'canvas', labelUk: 'Основний фон вікна', labelEn: 'Main window background' },
  { key: 'leftPanel', labelUk: 'Ліва панель (список і нумерація)', labelEn: 'Left panel (list & numbering)' },
  { key: 'rightPanel', labelUk: 'Права панель (диск і перегляд)', labelEn: 'Right panel (drive & preview)' },
  { key: 'well', labelUk: 'Поля вводу та таблиця', labelEn: 'Input wells & table' },
  { key: 'border', labelUk: 'Рамки та розділювачі', labelEn: 'Borders & dividers' },
  { key: 'accent', labelUk: 'Акцентний колір', labelEn: 'Accent color' },
  { key: 'createBtn', labelUk: 'Кнопка «Створити»', labelEn: '"Create" button' },
];

function ThemeIcon({ mode }: { mode: AppThemeMode }) {
  if (mode === 'light') return <Sun className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
  if (mode === 'windows') return <Monitor className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
  return <Moon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
}

export function SettingsModal({
  isOpen,
  settings,
  onChangeSettings,
  initialReleaseInfo = null,
  onNotify,
  onClose,
}: SettingsModalProps) {
  const [interfaceOpen, setInterfaceOpen] = useState(false);
  const [updateOpen, setUpdateOpen] = useState(false);

  const [checking, setChecking] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [releaseInfo, setReleaseInfo] = useState<GithubReleaseInfo | null>(initialReleaseInfo);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [logoFailed, setLogoFailed] = useState(false);
  const manualCheckedRef = useRef(false);

  useEffect(() => {
    if (isOpen) {
      setInterfaceOpen(false);
      setUpdateOpen(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (initialReleaseInfo && !manualCheckedRef.current) {
      setReleaseInfo(initialReleaseInfo);
    }
  }, [initialReleaseInfo]);

  if (!isOpen) return null;
  const isEn = settings.language === 'en';

  const isBetaBuild = APP_RELEASE_CHANNEL === 'beta';
  const channelLabel = isBetaBuild ? (isEn ? 'Beta' : 'Бета') : isEn ? 'Stable' : 'Стабільна';

  const updateColor = (key: keyof PanelColors, value: string) => {
    onChangeSettings({
      ...settings,
      colors: {
        ...settings.colors,
        [key]: value,
      },
    });
  };

  const handleSelectTheme = (mode: AppThemeMode) => {
    onChangeSettings({
      ...settings,
      themeMode: mode,
      colors: { ...APP_THEMES[mode].colors },
    });
  };

  const handleCheckUpdates = async (betaOverride?: boolean) => {
    manualCheckedRef.current = true;
    setChecking(true);
    setErrorMsg(null);
    const useBeta = betaOverride ?? settings.useBetaChannel;
    const res = await checkOfficialGithubRelease(useBeta);
    if (res.ok && res.releaseInfo) {
      setReleaseInfo(res.releaseInfo);
    } else {
      setReleaseInfo(null);
      setErrorMsg(
        res.errorMsg ||
          (isEn ? 'Failed to check for updates.' : 'Не вдалося перевірити оновлення.')
      );
    }
    setChecking(false);
  };

  const handleSwitchBetaChannel = (nextBeta: boolean) => {
    if (settings.useBetaChannel === nextBeta) return;
    onChangeSettings({
      ...settings,
      useBetaChannel: nextBeta,
    });
    if (updateOpen) {
      void handleCheckUpdates(nextBeta);
    }
  };

  const handleToggleUpdateSection = () => {
    const nextOpen = !updateOpen;
    setUpdateOpen(nextOpen);
    if (nextOpen && !releaseInfo && !checking) {
      void handleCheckUpdates();
    }
  };

  const handleApplyUpdate = async () => {
    setUpdating(true);
    setErrorMsg(null);
    try {
      let info = releaseInfo;
      if (!info) {
        const res = await checkOfficialGithubRelease(settings.useBetaChannel);
        if (res.ok && res.releaseInfo) {
          info = res.releaseInfo;
          setReleaseInfo(info);
        } else {
          setErrorMsg(
            res.errorMsg ||
              (isEn ? 'Failed to check for updates.' : 'Не вдалося перевірити оновлення.')
          );
          return;
        }
      }
      if (info.exeDownloadUrl && (info.isNewer || info.isChannelSwitch)) {
        try {
          const resp = await fetch(info.exeDownloadUrl, { cache: 'no-store' });
          if (resp.ok) {
            const blob = await resp.blob();
            const blobUrl = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = blobUrl;
            a.download = 'FolderCreator.exe';
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
            onNotify?.(
              info.isChannelSwitch
                ? isEn
                  ? `Downloaded ${info.channel === 'stable' ? 'Stable' : 'Beta'} FolderCreator.exe (${info.tag})`
                  : `Завантажено ${info.channel === 'stable' ? 'стабільну' : 'бета'} версію FolderCreator.exe (${info.tag})`
                : isEn
                ? `Downloaded update FolderCreator.exe (${info.tag})`
                : `Завантажено оновлення FolderCreator.exe (${info.tag})`
            );
            return;
          }
        } catch {
          // Fall back to direct/ZIP download
        }
        await downloadPortableExeZip();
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
        className="w-full max-w-2xl bg-[var(--fc-left-panel)] border border-[var(--fc-border)] rounded-lg shadow-2xl overflow-hidden text-[var(--fc-text)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 bg-[var(--fc-shell)] border-b border-[var(--fc-border)] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="w-4 h-4 text-[var(--fc-accent)]" aria-hidden="true" />
            <h2 id="settings-modal-title" className="font-display text-base font-semibold text-[var(--fc-text)]">
              {isEn ? 'Application Settings' : 'Налаштування програми'}
            </h2>
            <span className="font-mono text-xs text-[var(--fc-accent)]">v{APP_VERSION}</span>
            <span
              style={
                isBetaBuild
                  ? { color: '#FDE68A', borderColor: 'rgba(245, 158, 11, 0.7)' }
                  : { color: 'var(--fc-status-ok-text)', borderColor: 'var(--fc-create-btn)' }
              }
              className={`px-1.5 py-0.5 text-[11px] font-semibold border rounded ${
                isBetaBuild ? 'bg-amber-500/15' : 'bg-[#5BA32B]/15'
              }`}
            >
              {channelLabel}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close settings' : 'Закрити налаштування'}
            className="p-1.5 rounded text-[var(--fc-subtle)] hover:text-[var(--fc-text)] hover:bg-[var(--fc-surface)] transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-3.5 max-h-[80vh] overflow-y-auto">
          {/* Smooth Collapsible Section 1: Інтерфейс / Interface */}
          <div className="bg-[var(--fc-well)] border border-[var(--fc-border)] rounded-lg overflow-hidden">
            <button
              type="button"
              onClick={() => setInterfaceOpen((prev) => !prev)}
              aria-expanded={interfaceOpen}
              className="w-full px-4 py-3 bg-[var(--fc-shell)] hover:bg-[var(--fc-surface)] flex items-center justify-between gap-3 text-left transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <SlidersHorizontal className="w-4 h-4 text-[var(--fc-accent)] shrink-0" aria-hidden="true" />
                <div>
                  <div className="text-sm font-semibold text-[var(--fc-text)]">
                    {isEn ? 'Interface' : 'Інтерфейс'}
                  </div>
                  <div className="text-[11px] text-[var(--fc-subtle)]">
                    {isEn
                      ? `Theme: ${APP_THEMES[settings.themeMode].nameEn} · Scale (${settings.uiScale}%) · Panel colors`
                      : `Тема: ${APP_THEMES[settings.themeMode].name} · Масштаб (${settings.uiScale}%) · Кольори панелей`}
                  </div>
                </div>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-[var(--fc-subtle)] shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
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
                <div className="p-4 border-t border-[var(--fc-border)] space-y-5">
                  {/* UI Scale */}
                  <section className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor="ui-scale-range" className="text-xs font-semibold text-[var(--fc-text)]">
                        {isEn ? 'Interface scale' : 'Масштаб інтерфейсу'}
                      </label>
                      <span className="text-xs font-mono tabular-nums text-[var(--fc-accent)]">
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
                      style={{ accentColor: 'var(--fc-primary-btn)' }}
                      className="w-full cursor-pointer"
                    />

                    <div className="flex flex-wrap items-center gap-1.5">
                      {SCALE_PRESETS.map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => onChangeSettings({ ...settings, uiScale: pct })}
                          className={`px-2.5 py-1 text-xs font-mono tabular-nums rounded border transition-colors ${
                            settings.uiScale === pct
                              ? 'bg-[var(--fc-primary-btn)] border-[var(--fc-accent)] text-white'
                              : 'bg-[var(--fc-left-panel)] border-[var(--fc-border)] text-[var(--fc-muted)] hover:text-[var(--fc-text)]'
                          }`}
                        >
                          {pct}%
                        </button>
                      ))}
                    </div>
                  </section>

                  <hr className="border-[var(--fc-border)] opacity-60" />

                  {/* Theme Selector (Dark default / Light / Windows) + Color Presets */}
                  <section className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-semibold text-[var(--fc-text)]">
                        {isEn ? 'Appearance theme' : 'Вибір теми оформлення'}
                      </h3>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeSettings({
                            ...settings,
                            uiScale: 100,
                            themeMode: 'dark',
                            colors: { ...DEFAULT_PANEL_COLORS },
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs text-[var(--fc-muted)] hover:text-[var(--fc-text)] bg-[var(--fc-surface)] hover:bg-[var(--fc-surface-hover)] rounded transition-colors"
                      >
                        <RotateCcw className="w-3 h-3" aria-hidden="true" />
                        <span>{isEn ? 'Reset all' : 'Скинути все'}</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5" role="radiogroup" aria-label={isEn ? 'Appearance theme' : 'Тема оформлення'}>
                      {APP_THEME_LIST.map((themeDef) => {
                        const isActive = settings.themeMode === themeDef.id;
                        return (
                          <button
                            key={themeDef.id}
                            type="button"
                            role="radio"
                            aria-checked={isActive}
                            onClick={() => handleSelectTheme(themeDef.id)}
                            className={`p-3 text-left rounded-md border transition-all space-y-2 ${
                              isActive
                                ? 'bg-[var(--fc-surface)] border-[var(--fc-accent)] ring-1 ring-[var(--fc-accent)]'
                                : 'bg-[var(--fc-left-panel)] hover:bg-[var(--fc-surface)] border-[var(--fc-border)]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--fc-text)]">
                                <span className={isActive ? 'text-[var(--fc-accent)]' : 'text-[var(--fc-muted)]'}>
                                  <ThemeIcon mode={themeDef.id} />
                                </span>
                                <span>{isEn ? themeDef.nameEn : themeDef.name}</span>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <span
                                  className="w-3 h-3 rounded-sm border border-black/20"
                                  style={{ backgroundColor: themeDef.colors.canvas }}
                                />
                                <span
                                  className="w-3 h-3 rounded-sm border border-black/20"
                                  style={{ backgroundColor: themeDef.colors.leftPanel }}
                                />
                                <span
                                  className="w-3 h-3 rounded-sm border border-black/20"
                                  style={{ backgroundColor: themeDef.colors.accent }}
                                />
                              </div>
                            </div>
                            <div className="text-[11px] text-[var(--fc-subtle)] truncate">
                              {(isEn ? themeDef.badgeEn : themeDef.badge) ||
                                (themeDef.id === 'light'
                                  ? isEn
                                    ? 'Bright daylight palette'
                                    : 'Світла палітра для дня'
                                  : isEn
                                  ? 'Classic Windows style'
                                  : 'Класичний стиль Windows')}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <div className="pt-1 space-y-2">
                      <div className="text-[11px] font-medium text-[var(--fc-muted)]">
                        {isEn ? 'Additional dark palettes' : 'Додаткові темні палітри'}
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {THEME_PRESETS.map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() =>
                              onChangeSettings({
                                ...settings,
                                themeMode: preset.themeMode,
                                colors: { ...preset.colors },
                              })
                            }
                            className="p-2.5 text-left bg-[var(--fc-left-panel)] hover:bg-[var(--fc-surface)] border border-[var(--fc-border)] rounded transition-colors space-y-1.5"
                          >
                            <div className="flex items-center gap-1">
                              <span
                                className="w-3.5 h-3.5 rounded-sm border border-black/20"
                                style={{ backgroundColor: preset.colors.canvas }}
                              />
                              <span
                                className="w-3.5 h-3.5 rounded-sm border border-black/20"
                                style={{ backgroundColor: preset.colors.leftPanel }}
                              />
                              <span
                                className="w-3.5 h-3.5 rounded-sm border border-black/20"
                                style={{ backgroundColor: preset.colors.accent }}
                              />
                              <span
                                className="w-3.5 h-3.5 rounded-sm border border-black/20"
                                style={{ backgroundColor: preset.colors.createBtn }}
                              />
                            </div>
                            <div className="text-xs font-medium text-[var(--fc-text)] truncate">
                              {isEn ? preset.nameEn : preset.name}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  </section>

                  <hr className="border-[var(--fc-border)] opacity-60" />

                  {/* Per-panel Color Pickers */}
                  <section className="space-y-2.5">
                    <h3 className="text-xs font-semibold text-[var(--fc-text)]">
                      {isEn ? 'Individual panel colors' : 'Колір окремих панелей'}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {COLOR_FIELDS.map((field) => (
                        <div
                          key={field.key}
                          className="flex items-center justify-between gap-3 px-3 py-2 bg-[var(--fc-left-panel)] border border-[var(--fc-border)] rounded"
                        >
                          <label
                            htmlFor={`color-${field.key}`}
                            className="text-xs text-[var(--fc-muted)] truncate"
                          >
                            {isEn ? field.labelEn : field.labelUk}
                          </label>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-[11px] font-mono text-[var(--fc-subtle)] uppercase">
                              {settings.colors[field.key]}
                            </span>
                            <input
                              id={`color-${field.key}`}
                              type="color"
                              value={settings.colors[field.key]}
                              onChange={(e) => updateColor(field.key, e.target.value)}
                              className="w-7 h-7 p-0 border border-[var(--fc-border)] rounded bg-transparent cursor-pointer"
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
          <div className="bg-[var(--fc-well)] border border-[var(--fc-border)] rounded-lg overflow-hidden">
            <button
              type="button"
              onClick={handleToggleUpdateSection}
              aria-expanded={updateOpen}
              className="w-full px-4 py-3 bg-[var(--fc-shell)] hover:bg-[var(--fc-surface)] flex items-center justify-between gap-3 text-left transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <RefreshCw className="w-4 h-4 text-[var(--fc-accent)] shrink-0" aria-hidden="true" />
                <div>
                  <div className="text-sm font-semibold text-[var(--fc-text)]">
                    {isEn ? 'Updates' : 'Оновлення'}
                  </div>
                  <div className="text-[11px] text-[var(--fc-subtle)]">
                    {isEn
                      ? `Version v${APP_VERSION} (${channelLabel}) · ${settings.useBetaChannel ? 'Beta channel' : 'Stable channel'} · Auto-update ${settings.autoCheckUpdates ? 'on' : 'off'}`
                      : `Версія v${APP_VERSION} (${channelLabel}) · Канал: ${settings.useBetaChannel ? 'Бета' : 'Стабільна'} · Автооновлення ${settings.autoCheckUpdates ? 'увімкнено' : 'вимкнено'}`}
                  </div>
                </div>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-[var(--fc-subtle)] shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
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
                <div className="p-4 border-t border-[var(--fc-border)] space-y-4">
                  {/* Auto-update toggle (no repo picker/editor) */}
                  <div className="p-3 bg-[var(--fc-left-panel)] border border-[var(--fc-border)] rounded flex items-center justify-between gap-4">
                    <div>
                      <div className="text-xs font-semibold text-[var(--fc-text)]">
                        {isEn ? 'Automatic updates' : 'Автоматичне оновлення'}
                      </div>
                      <div className="text-[11px] text-[var(--fc-subtle)] mt-0.5">
                        {isEn
                          ? 'Automatically check GitHub for a new release on startup'
                          : 'Автоматично перевіряти наявність нової версії на GitHub при кожному запуску'}
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={settings.autoCheckUpdates}
                      aria-label={isEn ? 'Automatic updates' : 'Автоматичне оновлення'}
                      onClick={() =>
                        onChangeSettings({
                          ...settings,
                          autoCheckUpdates: !settings.autoCheckUpdates,
                        })
                      }
                      style={
                        settings.autoCheckUpdates
                          ? { backgroundColor: 'var(--fc-create-btn)', borderColor: 'var(--fc-create-btn)' }
                          : undefined
                      }
                      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors ${
                        settings.autoCheckUpdates
                          ? ''
                          : 'bg-[var(--fc-surface)] border-[var(--fc-border)]'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform duration-200 ${
                          settings.autoCheckUpdates ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>

                  {/* Use Beta Version / Channel Switcher */}
                  <div className="p-3 bg-[var(--fc-left-panel)] border border-[var(--fc-border)] rounded space-y-2.5">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--fc-text)]">
                          <span>{isEn ? 'Use beta version' : 'Використовувати бета версію'}</span>
                          <span className="px-1.5 py-0.5 text-[10px] font-mono font-semibold bg-amber-500/15 border border-amber-500/50 text-amber-300 rounded">
                            beta
                          </span>
                        </div>
                        <div className="text-[11px] text-[var(--fc-subtle)] mt-0.5">
                          {isEn
                            ? 'Switch update channel between Stable and Beta branches anytime'
                            : 'Перемикайте канал оновлень між стабільною та бета версіями у будь-який момент'}
                        </div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={settings.useBetaChannel}
                        aria-label={isEn ? 'Use beta version' : 'Використовувати бета версію'}
                        onClick={() => handleSwitchBetaChannel(!settings.useBetaChannel)}
                        style={
                          settings.useBetaChannel
                            ? { backgroundColor: '#D97706', borderColor: '#F59E0B' }
                            : undefined
                        }
                        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors ${
                          settings.useBetaChannel
                            ? ''
                            : 'bg-[var(--fc-surface)] border-[var(--fc-border)]'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform duration-200 ${
                            settings.useBetaChannel ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--fc-border)]/60">
                      <span className="text-[11px] text-[var(--fc-muted)]">
                        {isEn ? 'Target update channel:' : 'Цільовий канал оновлень:'}
                      </span>
                      <div
                        role="group"
                        aria-label={isEn ? 'Target update channel' : 'Цільовий канал оновлень'}
                        className="inline-flex items-center p-0.5 bg-[var(--fc-well)] border border-[var(--fc-border)] rounded"
                      >
                        <button
                          type="button"
                          onClick={() => handleSwitchBetaChannel(false)}
                          className={`px-2.5 py-1 text-[11px] font-semibold rounded-sm transition-colors ${
                            !settings.useBetaChannel
                              ? 'bg-[#5BA32B] text-white'
                              : 'text-[var(--fc-subtle)] hover:text-[var(--fc-text)]'
                          }`}
                        >
                          {isEn ? 'Stable' : 'Стабільна'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSwitchBetaChannel(true)}
                          className={`px-2.5 py-1 text-[11px] font-semibold rounded-sm transition-colors ${
                            settings.useBetaChannel
                              ? 'bg-amber-600 text-white'
                              : 'text-[var(--fc-subtle)] hover:text-[var(--fc-text)]'
                          }`}
                        >
                          {isEn ? 'Beta' : 'Бета'}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Version and Check button */}
                  <div className="p-3.5 bg-[var(--fc-left-panel)] border border-[var(--fc-border)] rounded flex flex-wrap items-center justify-between gap-4">
                    <div className="space-y-0.5">
                      <div className="text-[11px] text-[var(--fc-subtle)]">
                        {isEn ? 'Current version' : 'Поточна версія програми'}
                      </div>
                      <div className="font-mono text-sm font-bold text-[var(--fc-text)] flex flex-wrap items-center gap-2">
                        <span>v{APP_VERSION}</span>
                        <span
                          style={
                            isBetaBuild
                              ? { color: '#FDE68A', borderColor: 'rgba(245, 158, 11, 0.7)' }
                              : { color: 'var(--fc-status-ok-text)', borderColor: 'var(--fc-create-btn)' }
                          }
                          className={`font-sans px-1.5 py-0.5 text-[11px] font-semibold border rounded ${
                            isBetaBuild ? 'bg-amber-500/15' : 'bg-[#5BA32B]/15'
                          }`}
                        >
                          {channelLabel}
                        </span>
                        <span className="text-xs font-normal text-[var(--fc-subtle)]">
                          · {isEn ? 'updated' : 'апдейт'} {APP_LAST_UPDATED}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          void handleCheckUpdates();
                        }}
                        disabled={checking || updating}
                        style={{ backgroundColor: 'var(--fc-primary-btn)' }}
                        className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white hover:brightness-110 disabled:opacity-60 rounded transition-all whitespace-nowrap shrink-0"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 ${checking ? 'animate-spin' : ''}`}
                          aria-hidden="true"
                        />
                        <span>
                          {checking
                            ? isEn
                              ? 'Checking...'
                              : 'Перевірка...'
                            : isEn
                            ? 'Check for updates'
                            : 'Перевірити оновлення'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          void handleApplyUpdate();
                        }}
                        disabled={checking || updating}
                        style={{ backgroundColor: 'var(--fc-create-btn)' }}
                        className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white hover:brightness-110 disabled:opacity-60 rounded transition-all whitespace-nowrap shrink-0"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {updating
                            ? isEn
                              ? 'Updating...'
                              : 'Оновлення...'
                            : releaseInfo?.isChannelSwitch
                            ? releaseInfo.channel === 'stable'
                              ? isEn
                                ? 'Switch to Stable'
                                : 'Перейти на стабільну'
                              : isEn
                              ? 'Switch to Beta'
                              : 'Перейти на бета'
                            : isEn
                            ? 'Update'
                            : 'Оновити'}
                        </span>
                      </button>
                    </div>
                  </div>

                  {errorMsg && (
                    <div
                      style={{
                        backgroundColor: 'var(--fc-status-err-bg)',
                        borderColor: 'var(--fc-status-err-border)',
                        color: 'var(--fc-status-err-text)',
                      }}
                      className="p-3 rounded border text-xs flex items-start gap-2"
                    >
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" aria-hidden="true" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  {releaseInfo && (
                    <div
                      className={`p-3.5 rounded border space-y-2 ${
                        releaseInfo.isNewer || releaseInfo.isChannelSwitch
                          ? 'bg-[#5BA32B]/15 border-[#5BA32B]/60'
                          : 'bg-[var(--fc-left-panel)] border-[var(--fc-border)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--fc-text)]">
                          <CheckCircle2
                            className={`w-4 h-4 ${
                              releaseInfo.isNewer || releaseInfo.isChannelSwitch
                                ? 'text-[#5BA32B]'
                                : 'text-[var(--fc-accent)]'
                            }`}
                            aria-hidden="true"
                          />
                          <span>
                            {releaseInfo.isChannelSwitch
                              ? releaseInfo.channel === 'stable'
                                ? isEn
                                  ? `Stable channel ready: ${releaseInfo.tag} (switch from beta)`
                                  : `Готово до переходу на стабільну версію: ${releaseInfo.tag}`
                                : isEn
                                ? `Beta channel ready: ${releaseInfo.tag} (switch from stable)`
                                : `Готово до переходу на бета-версію: ${releaseInfo.tag}`
                              : releaseInfo.isNewer
                              ? isEn
                                ? `Update available: ${releaseInfo.tag}`
                                : `Доступне оновлення: ${releaseInfo.tag}`
                              : isEn
                              ? `You are up to date (${releaseInfo.tag})`
                              : `У вас актуальна версія (${releaseInfo.tag})`}
                          </span>
                        </div>
                        {releaseInfo.publishedAt && (
                          <span className="text-[11px] font-mono text-[var(--fc-subtle)]">
                            {releaseInfo.publishedAt}
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-[var(--fc-muted)] whitespace-pre-line leading-relaxed max-h-28 overflow-y-auto">
                        {releaseInfo.notes}
                      </p>

                      {releaseInfo.warningMsg && (
                        <div
                          style={{
                            backgroundColor: 'var(--fc-status-err-bg)',
                            borderColor: 'var(--fc-status-err-border)',
                            color: 'var(--fc-status-err-text)',
                          }}
                          className="p-2.5 rounded border text-[11px] flex items-start gap-2"
                        >
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-500" aria-hidden="true" />
                          <span>{releaseInfo.warningMsg}</span>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          void handleApplyUpdate();
                        }}
                        disabled={checking || updating}
                        style={{ backgroundColor: 'var(--fc-create-btn)' }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white hover:brightness-110 disabled:opacity-60 rounded transition-all"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {releaseInfo.isChannelSwitch
                            ? releaseInfo.channel === 'stable'
                              ? isEn
                                ? 'Switch to Stable'
                                : 'Перейти на стабільну'
                              : isEn
                              ? 'Switch to Beta'
                              : 'Перейти на бета'
                            : isEn
                            ? 'Update'
                            : 'Оновити'}
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Про програму / About (inside Settings) */}
          <section className="p-4 bg-[var(--fc-well)] border border-[var(--fc-border)] rounded-lg space-y-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--fc-accent)]">
              <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{isEn ? 'About' : 'Про програму'}</span>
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
                  <span className="font-display font-bold text-lg text-[var(--fc-text)]">
                    FolderCreator
                  </span>
                )}
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-display text-sm font-bold text-[var(--fc-text)]">
                    FolderCreator Portable
                  </span>
                  <span className="font-mono text-xs text-[var(--fc-accent)]">
                    {isEn ? `Version ${APP_VERSION} · ${channelLabel}` : `Версія ${APP_VERSION} · ${channelLabel}`}
                  </span>
                </div>
                <p className="text-[var(--fc-muted)] leading-relaxed">
                  {isEn
                    ? 'Portable Windows utility for batch folder creation from lists or comma-separated text with multi-layer numbering, drive picker, live preview, and UI customization.'
                    : 'Портативна утиліта для Windows для масового створення папок зі списку або переліку через кому з гнучкою нумерацією, вибором диска, попереднім переглядом та налаштуванням інтерфейсу.'}
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-[var(--fc-border)] flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="text-[var(--fc-muted)]">
                <span className="text-[var(--fc-subtle)]">
                  {isEn ? 'Last updated: ' : 'Останній апдейт: '}
                </span>
                <span className="font-mono text-[var(--fc-text)]">{APP_LAST_UPDATED}</span>
              </div>
              <div className="font-semibold text-[var(--fc-text)]">{APP_DEVELOPER}</div>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-[var(--fc-shell)] border-t border-[var(--fc-border)] flex items-center justify-between gap-3">
          <span className="text-xs text-[var(--fc-subtle)]">
            {APP_DEVELOPER} · v{APP_VERSION} ({channelLabel})
          </span>
          <button
            type="button"
            onClick={onClose}
            style={{ backgroundColor: 'var(--fc-primary-btn)' }}
            className="px-5 py-2 text-xs font-semibold text-white hover:brightness-110 rounded transition-all"
          >
            {isEn ? 'Done' : 'Готово'}
          </button>
        </div>
      </div>
    </div>
  );
}
