import { useState } from 'react';
import { Download, Settings } from 'lucide-react';
import { APP_LOGO_PATH, APP_VERSION } from '../config/appMeta';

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

  return (
    <header
      style={{
        backgroundColor: 'var(--fc-shell)',
        borderColor: 'var(--fc-border)',
      }}
      className="h-14 shrink-0 border-b px-4 lg:px-6 flex items-center justify-between gap-6"
    >
      {/* Zone 1: Brand Logo */}
      <button
        type="button"
        onClick={() => onSelectView('mass')}
        className="flex items-center gap-2.5 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#66C0F4] rounded"
      >
        {!logoFailed && (
          <span className="inline-flex items-center justify-center bg-[#F3F4F6] rounded px-1.5 py-0.5 shrink-0">
            <img
              src={APP_LOGO_PATH}
              alt="FolderCreator"
              referrerPolicy="no-referrer"
              onError={() => setLogoFailed(true)}
              className="h-8 w-auto object-contain"
            />
          </span>
        )}
        <span className="font-display text-lg font-bold tracking-tight text-[#F3F4F6]">
          FolderCreator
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
              className={`relative py-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#66C0F4] ${
                isActive ? '' : 'text-[#ACB2B8] hover:text-[#F3F4F6]'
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

      {/* Zone 3: Settings (with Updates & About inside) + ZIP Export */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenSettings}
          title="Налаштування, оновлення та відомості про програму"
          aria-label={`Налаштування (версія ${APP_VERSION})`}
          style={{ borderColor: 'var(--fc-border)' }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#ACB2B8] hover:text-white bg-[#202F42]/80 hover:bg-[#2A475E] border rounded transition-colors whitespace-nowrap shrink-0"
        >
          <Settings className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="hidden md:inline">Налаштування</span>
          <span
            style={{ color: 'var(--fc-accent)' }}
            className="font-mono text-[11px]"
          >
            v{APP_VERSION}
          </span>
        </button>

        <button
          type="button"
          onClick={onDownloadZip}
          disabled={isExportingZip}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-[#1A9FFF] hover:bg-[#32ABFF] active:bg-[#1486D9] disabled:opacity-50 rounded transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#66C0F4]"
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
