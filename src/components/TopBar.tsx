import { Download } from 'lucide-react';

export type AppViewMode = 'mass' | 'tree' | 'blueprints' | 'portable';

interface TopBarProps {
  activeView: AppViewMode;
  onSelectView: (view: AppViewMode) => void;
  onDownloadZip: () => void;
  isExportingZip: boolean;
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
}: TopBarProps) {
  return (
    <header className="h-14 shrink-0 border-b border-[#2A475E]/70 bg-[#171A21] px-4 lg:px-6 flex items-center justify-between gap-8">
      {/* Zone 1: Brand Wordmark */}
      <button
        type="button"
        onClick={() => onSelectView('mass')}
        className="font-display text-lg font-bold tracking-tight text-[#F3F4F6] hover:text-[#66C0F4] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#66C0F4] rounded"
      >
        FolderCreator
      </button>

      {/* Zone 2: Clean Workspace Navigation */}
      <nav aria-label="Режими роботи" className="flex items-center gap-6 overflow-x-auto">
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              className={`relative py-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#66C0F4] ${
                isActive
                  ? 'text-[#66C0F4]'
                  : 'text-[#ACB2B8] hover:text-[#F3F4F6]'
              }`}
            >
              {item.label}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-0.5 bg-[#1A9FFF]"
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Primary Top-Bar Export Action */}
      <div className="shrink-0">
        <button
          type="button"
          onClick={onDownloadZip}
          disabled={isExportingZip}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1A9FFF] hover:bg-[#32ABFF] active:bg-[#1486D9] disabled:opacity-50 rounded transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#66C0F4]"
        >
          <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{isExportingZip ? 'Архівація...' : 'Завантажити ZIP'}</span>
        </button>
      </div>
    </header>
  );
}
