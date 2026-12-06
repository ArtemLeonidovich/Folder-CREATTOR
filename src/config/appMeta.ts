export const APP_VERSION = '1.0.18-beta.2';
export const APP_RELEASE_CHANNEL = 'beta' as const;
export const APP_STABLE_VERSION = '1.0.17';
export const APP_LAST_UPDATED = '06.12.2026, 02:26';
export const APP_DEVELOPER = 'Developed by Artem Leonidovych';
export const OFFICIAL_GITHUB_REPO = 'ArtemLeonidovich/Folder-CREATTOR';
export const OFFICIAL_GITHUB_REPOS = [
  'ArtemLeonidovich/Folder-CREATTOR',
] as const;

export const APP_LOGO_PATH = '/assets/aistudio/FolderCreator_logo_transparent_70d389ec.png';
export const APP_ICON_PATH = '/assets/aistudio/FolderCreator_app_icon_transparent_ee7785ca.png';

export type AppThemeMode = 'dark' | 'light' | 'windows';

export type AppLanguage = 'uk' | 'en';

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

export interface ThemeTokens {
  surface: string;
  surfaceHover: string;
  subpanel: string;
  headerBand: string;
  text: string;
  muted: string;
  subtle: string;
  placeholder: string;
  primaryBtn: string;
  primaryBtnHover: string;
  statusOkText: string;
  statusErrBg: string;
  statusErrText: string;
  statusErrBorder: string;
}

export interface ThemeDefinition {
  id: AppThemeMode;
  name: string;
  nameEn: string;
  badge?: string;
  badgeEn?: string;
  colors: PanelColors;
  tokens: ThemeTokens;
}

export interface AppSettings {
  uiScale: number; // 80..145 percent
  themeMode: AppThemeMode;
  language: AppLanguage;
  autoCheckUpdates: boolean;
  useBetaChannel: boolean;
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

export const APP_THEMES: Record<AppThemeMode, ThemeDefinition> = {
  dark: {
    id: 'dark',
    name: 'Темна',
    nameEn: 'Dark',
    badge: 'За замовчуванням',
    badgeEn: 'Default',
    colors: { ...DEFAULT_PANEL_COLORS },
    tokens: {
      surface: '#202F42',
      surfaceHover: '#2A475E',
      subpanel: '#141D29',
      headerBand: '#121A24',
      text: '#F3F4F6',
      muted: '#ACB2B8',
      subtle: '#8F98A0',
      placeholder: '#5B6B7C',
      primaryBtn: '#1A9FFF',
      primaryBtnHover: '#32ABFF',
      statusOkText: '#C5F29E',
      statusErrBg: 'rgba(69, 26, 3, 0.45)',
      statusErrText: '#FDE68A',
      statusErrBorder: 'rgba(180, 83, 9, 0.6)',
    },
  },
  light: {
    id: 'light',
    name: 'Світла',
    nameEn: 'Light',
    colors: {
      shell: '#E8EEF5',
      canvas: '#F4F7FB',
      leftPanel: '#FFFFFF',
      rightPanel: '#FFFFFF',
      well: '#F8FAFC',
      border: '#CBD5E1',
      accent: '#0284C7',
      createBtn: '#16A34A',
    },
    tokens: {
      surface: '#E2E8F0',
      surfaceHover: '#CBD5E1',
      subpanel: '#F1F5F9',
      headerBand: '#F1F5F9',
      text: '#0F172A',
      muted: '#475569',
      subtle: '#64748B',
      placeholder: '#94A3B8',
      primaryBtn: '#0284C7',
      primaryBtnHover: '#0369A1',
      statusOkText: '#166534',
      statusErrBg: '#FEF3C7',
      statusErrText: '#92400E',
      statusErrBorder: '#F59E0B',
    },
  },
  windows: {
    id: 'windows',
    name: 'Тема Windows',
    nameEn: 'Windows Theme',
    colors: {
      shell: '#E6E9EE',
      canvas: '#F3F3F3',
      leftPanel: '#FFFFFF',
      rightPanel: '#FFFFFF',
      well: '#F9FAFB',
      border: '#C7CDD6',
      accent: '#0067C0',
      createBtn: '#107C10',
    },
    tokens: {
      surface: '#E5E7EB',
      surfaceHover: '#D1D5DB',
      subpanel: '#F3F4F6',
      headerBand: '#F5F6F8',
      text: '#111827',
      muted: '#374151',
      subtle: '#6B7280',
      placeholder: '#9CA3AF',
      primaryBtn: '#0067C0',
      primaryBtnHover: '#005A9E',
      statusOkText: '#14532D',
      statusErrBg: '#FEF3C7',
      statusErrText: '#92400E',
      statusErrBorder: '#F59E0B',
    },
  },
};

export const APP_THEME_LIST: ThemeDefinition[] = [
  APP_THEMES.dark,
  APP_THEMES.light,
  APP_THEMES.windows,
];

export const THEME_PRESETS: {
  id: string;
  name: string;
  nameEn: string;
  themeMode: AppThemeMode;
  colors: PanelColors;
}[] = [
  {
    id: 'steam-classic',
    name: 'Steam Класичний',
    nameEn: 'Steam Classic',
    themeMode: 'dark',
    colors: { ...DEFAULT_PANEL_COLORS },
  },
  {
    id: 'steam-library',
    name: 'Steam Синій',
    nameEn: 'Steam Blue',
    themeMode: 'dark',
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
    nameEn: 'Dark Graphite',
    themeMode: 'dark',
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
    nameEn: 'Tactical Olive',
    themeMode: 'dark',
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
  themeMode: 'dark',
  language: 'uk',
  autoCheckUpdates: true,
  useBetaChannel: true,
  colors: { ...DEFAULT_PANEL_COLORS },
};
