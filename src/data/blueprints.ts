import { Blueprint, TreeNode } from '../types/folder';

const id = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 9)}`;

export function cloneTreeWithFreshIds(node: TreeNode): TreeNode {
  return {
    ...node,
    id: id(node.type === 'folder' ? 'dir' : 'file'),
    isOpen: node.isOpen ?? true,
    children: node.children ? node.children.map(cloneTreeWithFreshIds) : undefined,
  };
}

export const BUILTIN_BLUEPRINTS: Blueprint[] = [
  {
    id: 'bp-web-app',
    name: 'React TypeScript Workspace',
    description: 'Modular frontend architecture with components, hooks, services, tests, and starter configuration.',
    category: 'software',
    root: {
      id: 'root-webapp',
      name: '{{project_name}}',
      type: 'folder',
      isOpen: true,
      children: [
        {
          id: 'wa-src',
          name: 'src',
          type: 'folder',
          isOpen: true,
          children: [
            {
              id: 'wa-comp',
              name: 'components',
              type: 'folder',
              isOpen: true,
              children: [
                { id: 'wa-ui', name: 'ui', type: 'folder', isOpen: false, children: [] },
                { id: 'wa-layout', name: 'layout', type: 'folder', isOpen: false, children: [] },
              ],
            },
            { id: 'wa-hooks', name: 'hooks', type: 'folder', isOpen: false, children: [] },
            { id: 'wa-services', name: 'services', type: 'folder', isOpen: false, children: [] },
            { id: 'wa-types', name: 'types', type: 'folder', isOpen: false, children: [] },
            { id: 'wa-utils', name: 'utils', type: 'folder', isOpen: false, children: [] },
            {
              id: 'wa-app',
              name: 'App.tsx',
              type: 'file',
              content: `export function App() {\n  return <main>{{project_name}}</main>;\n}\n`,
            },
            {
              id: 'wa-main',
              name: 'main.tsx',
              type: 'file',
              content: `import { App } from './App';\n`,
            },
          ],
        },
        { id: 'wa-public', name: 'public', type: 'folder', isOpen: false, children: [] },
        { id: 'wa-tests', name: 'tests', type: 'folder', isOpen: false, children: [] },
        { id: 'wa-docs', name: 'docs', type: 'folder', isOpen: false, children: [] },
        {
          id: 'wa-gitignore',
          name: '.gitignore',
          type: 'file',
          content: `node_modules/\ndist/\n.env\n.DS_Store\n`,
        },
        {
          id: 'wa-readme',
          name: 'README.md',
          type: 'file',
          content: `# {{project_name}}\n\nPrepared by {{author}} ({{year}}).\n`,
        },
      ],
    },
  },
  {
    id: 'bp-video-prod',
    name: 'Video & Film Production',
    description: 'Post-production directory tree for multi-camera footage, audio stems, motion graphics, and master deliverables.',
    category: 'creative',
    root: {
      id: 'root-video',
      name: '{{year}}_{{project_name}}_Production',
      type: 'folder',
      isOpen: true,
      children: [
        {
          id: 'vp-proj',
          name: 'Project_Files',
          type: 'folder',
          isOpen: true,
          children: [
            { id: 'vp-edit', name: 'Edit_Timelines', type: 'folder', isOpen: false, children: [] },
            { id: 'vp-color', name: 'Color_Grade', type: 'folder', isOpen: false, children: [] },
          ],
        },
        {
          id: 'vp-footage',
          name: 'Footage',
          type: 'folder',
          isOpen: true,
          children: [
            { id: 'vp-acam', name: 'A_Cam_RAW', type: 'folder', isOpen: false, children: [] },
            { id: 'vp-bcam', name: 'B_Cam_RAW', type: 'folder', isOpen: false, children: [] },
            { id: 'vp-proxies', name: 'Proxies', type: 'folder', isOpen: false, children: [] },
          ],
        },
        {
          id: 'vp-audio',
          name: 'Audio',
          type: 'folder',
          isOpen: false,
          children: [
            { id: 'vp-dialogue', name: 'Dialogue', type: 'folder', isOpen: false, children: [] },
            { id: 'vp-music', name: 'Music_Licensed', type: 'folder', isOpen: false, children: [] },
            { id: 'vp-sfx', name: 'SFX', type: 'folder', isOpen: false, children: [] },
          ],
        },
        { id: 'vp-gfx', name: 'Graphics_and_Titles', type: 'folder', isOpen: false, children: [] },
        {
          id: 'vp-exports',
          name: 'Exports',
          type: 'folder',
          isOpen: true,
          children: [
            { id: 'vp-drafts', name: 'Review_Drafts', type: 'folder', isOpen: false, children: [] },
            { id: 'vp-masters', name: 'Final_Masters', type: 'folder', isOpen: false, children: [] },
          ],
        },
        {
          id: 'vp-notes',
          name: 'Shot_List.md',
          type: 'file',
          content: `# {{project_name}} — Shot List\n\nClient: {{client}}\nYear: {{year}}\n`,
        },
      ],
    },
  },
  {
    id: 'bp-brand-studio',
    name: 'Client Brand & Design Studio',
    description: 'Agency deliverable hierarchy separating strategy briefs, visual exploration, guidelines, and print/digital handoff.',
    category: 'creative',
    root: {
      id: 'root-brand',
      name: '{{client}}_{{project_name}}',
      type: 'folder',
      isOpen: true,
      children: [
        { id: 'bs-admin', name: 'Admin_and_Contracts', type: 'folder', isOpen: false, children: [] },
        { id: 'bs-brief', name: 'Discovery_and_Strategy', type: 'folder', isOpen: false, children: [] },
        {
          id: 'bs-design',
          name: 'Design_Exploration',
          type: 'folder',
          isOpen: true,
          children: [
            { id: 'bs-mood', name: 'Moodboards', type: 'folder', isOpen: false, children: [] },
            { id: 'bs-logo', name: 'Logomarks', type: 'folder', isOpen: false, children: [] },
            { id: 'bs-type', name: 'Typography_and_Color', type: 'folder', isOpen: false, children: [] },
          ],
        },
        { id: 'bs-guidelines', name: 'Brand_Guidelines', type: 'folder', isOpen: false, children: [] },
        {
          id: 'bs-handoff',
          name: 'Client_Deliverables',
          type: 'folder',
          isOpen: true,
          children: [
            { id: 'bs-print', name: 'Print_CMYK', type: 'folder', isOpen: false, children: [] },
            { id: 'bs-digital', name: 'Digital_SVG_PNG', type: 'folder', isOpen: false, children: [] },
          ],
        },
        {
          id: 'bs-handoff-readme',
          name: 'HANDOFF_NOTES.md',
          type: 'file',
          content: `# {{client}} — {{project_name}}\n\nPrepared by {{author}} in {{year}}.\n`,
        },
      ],
    },
  },
  {
    id: 'bp-photo-archive',
    name: 'Photography Shoot Archive',
    description: 'Clean RAW-to-export workflow for editorial, commercial, or architectural photography sessions.',
    category: 'creative',
    root: {
      id: 'root-photo',
      name: '{{year}}-{{project_name}}',
      type: 'folder',
      isOpen: true,
      children: [
        { id: 'ph-raw', name: 'RAW_Originals', type: 'folder', isOpen: false, children: [] },
        { id: 'ph-selects', name: 'Selects', type: 'folder', isOpen: false, children: [] },
        { id: 'ph-edits', name: 'Retouch_PSD_TIF', type: 'folder', isOpen: false, children: [] },
        { id: 'ph-web', name: 'Exports_Web_sRGB', type: 'folder', isOpen: false, children: [] },
        { id: 'ph-print', name: 'Exports_Print_300DPI', type: 'folder', isOpen: false, children: [] },
      ],
    },
  },
  {
    id: 'bp-python-ml',
    name: 'Python Data Science & ML',
    description: 'Reproducible data pipeline layout following Cookiecutter conventions for datasets, notebooks, and models.',
    category: 'software',
    root: {
      id: 'root-pyml',
      name: '{{project_name}}',
      type: 'folder',
      isOpen: true,
      children: [
        {
          id: 'ml-data',
          name: 'data',
          type: 'folder',
          isOpen: true,
          children: [
            { id: 'ml-raw', name: 'raw', type: 'folder', isOpen: false, children: [] },
            { id: 'ml-interim', name: 'interim', type: 'folder', isOpen: false, children: [] },
            { id: 'ml-proc', name: 'processed', type: 'folder', isOpen: false, children: [] },
          ],
        },
        { id: 'ml-notebooks', name: 'notebooks', type: 'folder', isOpen: false, children: [] },
        {
          id: 'ml-src',
          name: 'src',
          type: 'folder',
          isOpen: true,
          children: [
            { id: 'ml-features', name: 'features', type: 'folder', isOpen: false, children: [] },
            { id: 'ml-models', name: 'models', type: 'folder', isOpen: false, children: [] },
            { id: 'ml-viz', name: 'visualization', type: 'folder', isOpen: false, children: [] },
            { id: 'ml-init', name: '__init__.py', type: 'file', content: '' },
          ],
        },
        {
          id: 'ml-reports',
          name: 'reports',
          type: 'folder',
          isOpen: false,
          children: [{ id: 'ml-figs', name: 'figures', type: 'folder', isOpen: false, children: [] }],
        },
        {
          id: 'ml-reqs',
          name: 'requirements.txt',
          type: 'file',
          content: `numpy>=1.26.0\npandas>=2.2.0\nscikit-learn>=1.5.0\n`,
        },
        {
          id: 'ml-readme',
          name: 'README.md',
          type: 'file',
          content: `# {{project_name}}\n\nData science workspace by {{author}}.\n`,
        },
      ],
    },
  },
  {
    id: 'bp-research',
    name: 'Academic Research & Thesis',
    description: 'Structured archive for literature reviews, datasets, statistical scripts, manuscript drafts, and journal submission.',
    category: 'business',
    root: {
      id: 'root-research',
      name: '{{project_name}}_Research',
      type: 'folder',
      isOpen: true,
      children: [
        { id: 'ar-lit', name: 'Literature_and_PDFs', type: 'folder', isOpen: false, children: [] },
        { id: 'ar-ethics', name: 'IRB_and_Protocols', type: 'folder', isOpen: false, children: [] },
        { id: 'ar-data', name: 'Datasets_and_Codebooks', type: 'folder', isOpen: false, children: [] },
        { id: 'ar-analysis', name: 'Analysis_Scripts', type: 'folder', isOpen: false, children: [] },
        { id: 'ar-drafts', name: 'Manuscript_Drafts', type: 'folder', isOpen: false, children: [] },
        { id: 'ar-figs', name: 'Figures_and_Tables', type: 'folder', isOpen: false, children: [] },
        { id: 'ar-sub', name: 'Journal_Submission', type: 'folder', isOpen: false, children: [] },
      ],
    },
  },
  {
    id: 'bp-blank',
    name: 'Blank Root Folder',
    description: 'Start from an empty root directory and build your custom hierarchy node by node.',
    category: 'business',
    root: {
      id: 'root-blank',
      name: '{{project_name}}',
      type: 'folder',
      isOpen: true,
      children: [],
    },
  },
];
