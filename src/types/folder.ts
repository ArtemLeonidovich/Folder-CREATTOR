export type NodeType = 'folder' | 'file';

export interface TreeNode {
  id: string;
  name: string;
  type: NodeType;
  content?: string;
  children?: TreeNode[];
  isOpen?: boolean;
}

export interface TemplateVariable {
  id: string;
  key: string;
  value: string;
}

export type NamingCase = 'preserve' | 'kebab' | 'snake' | 'camel' | 'pascal' | 'lower';

export type ExportFormat = 'bash' | 'powershell' | 'cmd' | 'ascii' | 'json';

export type WorkspaceTab = 'builder' | 'blueprints' | 'import' | 'scripts';

export type BlueprintCategory = 'software' | 'creative' | 'business' | 'saved';

export interface Blueprint {
  id: string;
  name: string;
  description: string;
  category: BlueprintCategory;
  root: TreeNode;
  variables?: TemplateVariable[];
  isCustom?: boolean;
}

export interface TreeStats {
  folders: number;
  files: number;
  emptyFolders: number;
  maxDepth: number;
}

export interface ExportOptions {
  includeGitkeep: boolean;
  includeRootFolder: boolean;
}
