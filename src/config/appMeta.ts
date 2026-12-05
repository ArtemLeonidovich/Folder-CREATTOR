export const APP_VERSION = '1.0.1';
export const APP_LAST_UPDATED = '05.12.2026, 00:27';
export const APP_DEVELOPER = 'Developed by Artem Leonidovych';
export const OFFICIAL_GITHUB_REPO = 'ArtemLeonidovych/FolderCreator';

export const APP_LOGO_PATH = '/assets/aistudio/FolderCreator_logo_transparent_84d660c6.png';
export const APP_ICON_PATH = '/assets/aistudio/FolderCreator_app_icon_transparent_ee7785ca.png';

export interface PanelColors {
  shell: string;
  canvas: string;
  leftPanel: string;
  rightPanel: string;
  well: string;
  border: string;
  accent: string;
  createBtn: string;
}

export interface AppSettings {
  uiScale: number; // 80..145 percent
  autoCheckUpdates: boolean;
  colors: PanelColors;
}

export const DEFAULT_PANEL_COLORS: PanelColors = {
  shell: '#171A21',
  canvas: '#1B2838',
  leftPanel: '#16202D',
  rightPanel: '#16202D',
  well: '#0E141B',
  border: '#2A475E',
  accent: '#66C0F4',
  createBtn: '#5BA32B',
};

export const THEME_PRESETS: { id: string; name: string; colors: PanelColors }[] = [
  {
    id: 'steam-classic',
    name: 'Steam Класичний',
    colors: { ...DEFAULT_PANEL_COLORS },
  },
  {
    id: 'steam-library',
    name: 'Steam Синій',
    colors: {
      shell: '#101822',
      canvas: '#152232',
      leftPanel: '#182A3E',
      rightPanel: '#142334',
      well: '#0B131C',
      border: '#2D5275',
      accent: '#1A9FFF',
      createBtn: '#5BA32B',
    },
  },
  {
    id: 'dark-carbon',
    name: 'Темний графіт',
    colors: {
      shell: '#111317',
      canvas: '#181B20',
      leftPanel: '#1E2229',
      rightPanel: '#1B1E24',
      well: '#0F1115',
      border: '#323844',
      accent: '#60A5FA',
      createBtn: '#16A34A',
    },
  },
  {
    id: 'tactical-olive',
    name: 'Оливковий',
    colors: {
      shell: '#131915',
      canvas: '#1A241E',
      leftPanel: '#1D2922',
      rightPanel: '#19231D',
      well: '#0E1410',
      border: '#2F4A39',
      accent: '#7CD992',
      createBtn: '#4C9A2A',
    },
  },
];

export const DEFAULT_APP_SETTINGS: AppSettings = {
  uiScale: 100,
  autoCheckUpdates: true,
  colors: { ...DEFAULT_PANEL_COLORS },
};
