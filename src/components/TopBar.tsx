import { useEffect, useState } from 'react';
import { Download, Settings } from 'lucide-react';
import { APP_LOGO_PATH } from '../config/appMeta';

export type AppViewMode = 'mass' | 'tree' | 'blueprints' | 'portable';

interface TopBarProps {
  activeView: AppViewMode;
  onSelectView: (view: AppViewMode) => void;
  onDownloadZip: () => void;
  isExportingZip: boolean;
  onOpenSettings: () => void;
}

const NAV_ITEMS: { id: AppViewMode; label: string }[] = [
  { id: 'mass', label: 'Масове створення' },
  { id: 'tree', label: 'Дерево проєкту' },
  { id: 'blueprints', label: 'Шаблони' },
  { id: 'portable', label: 'Portable .EXE' },
];

export function TopBar({
  activeView,
  onSelectView,
  onDownloadZip,
  isExportingZip,
  onOpenSettings,
}: TopBarProps) {
  const [logoFailed, setLogoFailed] = useState(false);
  const [showUkrainianTitle, setShowUkrainianTitle] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setShowUkrainianTitle((prev) => !prev);
    }, 3000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <header
      style={{
        backgroundColor: 'var(--fc-shell)',
        borderColor: 'var(--fc-border)',
      }}
      className="h-[68px] shrink-0 border-b px-4 lg:px-6 flex items-center justify-between gap-6"
    >
      {/* Zone 1: Transparent Brand Logo + smooth 3s alternating title */}
      <button
        type="button"
        onClick={() => onSelectView('mass')}
        className="flex items-center hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--fc-accent)] rounded"
      >
        {!logoFailed && (
          <img
            src={APP_LOGO_PATH}
            alt="FolderCreator"
            referrerPolicy="no-referrer"
            onError={() => setLogoFailed(true)}
            className="h-[58px] w-auto object-contain select-none shrink-0"
          />
        )}
        <span className={`${logoFailed ? 'inline-grid' : 'hidden md:inline-grid ml-3'} grid-cols-1 grid-rows-1 items-center text-left`}>
          <span
            className={`col-start-1 row-start-1 font-display text-base font-bold tracking-wider text-[var(--fc-text)] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              showUkrainianTitle ? 'opacity-0 -translate-y-1.5 pointer-events-none' : 'opacity-100 translate-y-0'
            }`}
          >
            FOLDERCREATOR
          </span>
          <span
            className={`col-start-1 row-start-1 font-display text-base font-bold tracking-wider text-[var(--fc-text)] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              showUkrainianTitle ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1.5 pointer-events-none'
            }`}
          >
            ПАПКОСТВОРЮВАЧ
          </span>
        </span>
      </button>

      {/* Zone 2: Clean Workspace Navigation */}
      <nav aria-label="Режими роботи" className="flex items-center gap-5 lg:gap-6 overflow-x-auto">
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              style={isActive ? { color: 'var(--fc-accent)' } : undefined}
              className={`relative py-5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--fc-accent)] ${
                isActive ? '' : 'text-[var(--fc-muted)] hover:text-[var(--fc-text)]'
              }`}
            >
              {item.label}
              {isActive && (
                <span
                  aria-hidden="true"
                  style={{ backgroundColor: 'var(--fc-accent)' }}
                  className="absolute inset-x-0 bottom-0 h-0.5"
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Settings (without version text) + ZIP Export */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenSettings}
          title="Налаштування, оновлення та відомості про програму"
          aria-label="Налаштування"
          style={{ borderColor: 'var(--fc-border)' }}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[var(--fc-muted)] hover:text-[var(--fc-text)] bg-[var(--fc-surface)] hover:bg-[var(--fc-surface-hover)] border rounded transition-colors whitespace-nowrap shrink-0"
        >
          <Settings className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="hidden md:inline">Налаштування</span>
        </button>

        <button
          type="button"
          onClick={onDownloadZip}
          disabled={isExportingZip}
          style={{ backgroundColor: 'var(--fc-primary-btn)' }}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white hover:brightness-110 active:brightness-95 disabled:opacity-50 rounded transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--fc-accent)]"
        >
          <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">
            {isExportingZip ? 'Архівація...' : 'Завантажити ZIP'}
          </span>
        </button>
      </div>
    </header>
  );
}
