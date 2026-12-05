import { NamingCase, NodeType, TemplateVariable, TreeNode, TreeStats } from '../types/folder';

export function makeNodeId(type: NodeType): string {
  return `${type === 'folder' ? 'dir' : 'file'}-${Math.random().toString(36).slice(2, 9)}`;
}

export function sanitizeFileName(raw: string): string {
  return raw.replace(/[<>:"/\\|?*\x00-\x1F]/g, '').trim() || 'untitled';
}

export function substituteVariables(text: string, variables: TemplateVariable[]): string {
  let result = text;
  for (const v of variables) {
    if (!v.key.trim()) continue;
    const escapedKey = v.key.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`\\{\\{\\s*${escapedKey}\\s*\\}\\}`, 'g');
    result = result.replace(regex, v.value);
  }
  return result;
}

function splitWords(input: string): string[] {
  return input
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[-_\s]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

export function applyNamingCase(name: string, namingCase: NamingCase, isFile: boolean): string {
  if (namingCase === 'preserve') return name;

  // Preserve leading dot files like .gitignore or .env
  if (name.startsWith('.') && !name.slice(1).includes('.')) {
    return namingCase === 'lower' ? name.toLowerCase() : name;
  }

  let stem = name;
  let ext = '';
  if (isFile) {
    const lastDot = name.lastIndexOf('.');
    if (lastDot > 0) {
      stem = name.slice(0, lastDot);
      ext = name.slice(lastDot);
    }
  }

  if (namingCase === 'lower') {
    return stem.toLowerCase() + ext.toLowerCase();
  }

  const words = splitWords(stem);
  if (words.length === 0) return name;

  let transformed = stem;
  switch (namingCase) {
    case 'kebab':
      transformed = words.map((w) => w.toLowerCase()).join('-');
      break;
    case 'snake':
      transformed = words.map((w) => w.toLowerCase()).join('_');
      break;
    case 'camel':
      transformed = words
        .map((w, i) =>
          i === 0 ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()
        )
        .join('');
      break;
    case 'pascal':
      transformed = words
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join('');
      break;
  }

  return transformed + ext;
}

export function resolveTree(
  node: TreeNode,
  variables: TemplateVariable[],
  namingCase: NamingCase,
  autoNumberFolders: boolean,
  isRoot = true,
  siblingFolderIndex = 0
): TreeNode {
  const substitutedName = sanitizeFileName(substituteVariables(node.name, variables));
  const casedName = applyNamingCase(substitutedName, namingCase, node.type === 'file');

  let finalName = casedName;
  if (!isRoot && node.type === 'folder' && autoNumberFolders) {
    // Avoid double-prefixing if user already started with 01_ / 01-
    const hasNumericPrefix = /^\d{2}[_-]/.test(casedName);
    if (!hasNumericPrefix) {
      const prefix = String(siblingFolderIndex + 1).padStart(2, '0');
      const sep = namingCase === 'kebab' ? '-' : '_';
      finalName = `${prefix}${sep}${casedName}`;
    }
  }

  let resolvedChildren: TreeNode[] | undefined = undefined;
  if (node.type === 'folder') {
    let folderIdx = 0;
    resolvedChildren = (node.children || []).map((child) => {
      const currentFolderIdx = child.type === 'folder' ? folderIdx++ : 0;
      return resolveTree(child, variables, namingCase, autoNumberFolders, false, currentFolderIdx);
    });
  }

  return {
    ...node,
    name: finalName,
    content: node.content !== undefined ? substituteVariables(node.content, variables) : undefined,
    children: resolvedChildren,
  };
}

export function countTreeStats(root: TreeNode): TreeStats {
  let folders = 0;
  let files = 0;
  let emptyFolders = 0;
  let maxDepth = 0;

  function walk(node: TreeNode, depth: number) {
    if (depth > maxDepth) maxDepth = depth;
    if (node.type === 'folder') {
      folders += 1;
      const children = node.children || [];
      if (children.length === 0) {
        emptyFolders += 1;
      }
      for (const child of children) {
        walk(child, depth + 1);
      }
    } else {
      files += 1;
    }
  }

  walk(root, 0);
  return { folders, files, emptyFolders, maxDepth };
}

export function findNodeById(root: TreeNode, targetId: string): TreeNode | null {
  if (root.id === targetId) return root;
  if (!root.children) return null;
  for (const child of root.children) {
    const found = findNodeById(child, targetId);
    if (found) return found;
  }
  return null;
}

export function findParentId(root: TreeNode, targetId: string): string | null {
  if (!root.children) return null;
  for (const child of root.children) {
    if (child.id === targetId) return root.id;
    const nested = findParentId(child, targetId);
    if (nested) return nested;
  }
  return null;
}

export function getNodePath(root: TreeNode, targetId: string): string[] | null {
  if (root.id === targetId) return [root.name];
  if (!root.children) return null;
  for (const child of root.children) {
    const sub = getNodePath(child, targetId);
    if (sub) return [root.name, ...sub];
  }
  return null;
}

export function isDescendant(root: TreeNode, ancestorId: string, candidateId: string): boolean {
  const ancestor = findNodeById(root, ancestorId);
  if (!ancestor || ancestor.id === candidateId) return ancestorId === candidateId;
  return Boolean(findNodeById(ancestor, candidateId));
}

export function insertChildNode(
  root: TreeNode,
  parentId: string,
  newNode: TreeNode
): TreeNode {
  if (root.id === parentId && root.type === 'folder') {
    const children = [...(root.children || []), newNode];
    return { ...root, isOpen: true, children };
  }
  if (!root.children) return root;
  return {
    ...root,
    children: root.children.map((c) => insertChildNode(c, parentId, newNode)),
  };
}

export function renameNodeById(root: TreeNode, targetId: string, newName: string): TreeNode {
  if (root.id === targetId) {
    return { ...root, name: newName.trim() || root.name };
  }
  if (!root.children) return root;
  return {
    ...root,
    children: root.children.map((c) => renameNodeById(c, targetId, newName)),
  };
}

export function updateFileContentById(
  root: TreeNode,
  targetId: string,
  content: string
): TreeNode {
  if (root.id === targetId && root.type === 'file') {
    return { ...root, content };
  }
  if (!root.children) return root;
  return {
    ...root,
    children: root.children.map((c) => updateFileContentById(c, targetId, content)),
  };
}

export function deleteNodeById(root: TreeNode, targetId: string): TreeNode {
  if (!root.children) return root;
  return {
    ...root,
    children: root.children
      .filter((c) => c.id !== targetId)
      .map((c) => deleteNodeById(c, targetId)),
  };
}

export function duplicateNodeById(root: TreeNode, targetId: string): TreeNode {
  if (!root.children) return root;

  const cloneDeep = (node: TreeNode, isTop: boolean): TreeNode => ({
    ...node,
    id: makeNodeId(node.type),
    name: isTop ? `${node.name}_copy` : node.name,
    children: node.children ? node.children.map((c) => cloneDeep(c, false)) : undefined,
  });

  const nextChildren: TreeNode[] = [];
  for (const child of root.children) {
    nextChildren.push(duplicateNodeById(child, targetId));
    if (child.id === targetId) {
      nextChildren.push(cloneDeep(child, true));
    }
  }
  return { ...root, children: nextChildren };
}

export function reorderSiblingNode(
  root: TreeNode,
  targetId: string,
  direction: 'up' | 'down'
): TreeNode {
  if (!root.children) return root;
  const idx = root.children.findIndex((c) => c.id === targetId);
  if (idx !== -1) {
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= root.children.length) return root;
    const copy = [...root.children];
    const [item] = copy.splice(idx, 1);
    copy.splice(swapIdx, 0, item);
    return { ...root, children: copy };
  }
  return {
    ...root,
    children: root.children.map((c) => reorderSiblingNode(c, targetId, direction)),
  };
}

export function moveNodeToFolder(
  root: TreeNode,
  nodeId: string,
  targetFolderId: string
): TreeNode {
  if (nodeId === root.id) return root;
  if (isDescendant(root, nodeId, targetFolderId)) return root;
  const targetFolder = findNodeById(root, targetFolderId);
  if (!targetFolder || targetFolder.type !== 'folder') return root;
  const nodeToMove = findNodeById(root, nodeId);
  if (!nodeToMove) return root;

  const withoutNode = deleteNodeById(root, nodeId);
  return insertChildNode(withoutNode, targetFolderId, nodeToMove);
}

export function toggleFolderOpenById(root: TreeNode, targetId: string): TreeNode {
  if (root.id === targetId && root.type === 'folder') {
    return { ...root, isOpen: !(root.isOpen ?? true) };
  }
  if (!root.children) return root;
  return {
    ...root,
    children: root.children.map((c) => toggleFolderOpenById(c, targetId)),
  };
}

export function setAllFoldersOpen(root: TreeNode, isOpen: boolean): TreeNode {
  if (root.type !== 'folder') return root;
  return {
    ...root,
    isOpen: root.id.startsWith('root') ? true : isOpen,
    children: (root.children || []).map((c) => setAllFoldersOpen(c, isOpen)),
  };
}

export function sortFolderChildren(root: TreeNode): TreeNode {
  if (root.type !== 'folder' || !root.children) return root;
  const sorted = [...root.children]
    .map(sortFolderChildren)
    .sort((a, b) => {
      if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
      return a.name.localeCompare(b.name, undefined, { numeric: true });
    });
  return { ...root, children: sorted };
}

export function filterTreeByQuery(node: TreeNode, query: string): TreeNode | null {
  const q = query.trim().toLowerCase();
  if (!q) return node;

  const selfMatches = node.name.toLowerCase().includes(q);
  if (node.type === 'file') {
    return selfMatches ? node : null;
  }

  const matchingChildren = (node.children || [])
    .map((c) => filterTreeByQuery(c, q))
    .filter((c): c is TreeNode => c !== null);

  if (selfMatches || matchingChildren.length > 0) {
    return {
      ...node,
      isOpen: true,
      children: matchingChildren,
    };
  }
  return null;
}

/**
 * Smart parser that handles:
 * 1) Slash-separated paths: `src/components/Button.tsx` or `01_Assets/Fonts/`
 * 2) Indented lines (2/4 spaces or tabs)
 * 3) ASCII tree diagrams (`├── src/`, `│   └── index.ts`)
 */
export function parseTextToNodes(rawInput: string): TreeNode[] {
  const lines = rawInput
    .split(/\r?\n/)
    .map((l) => l.replace(/\r/g, ''))
    .filter((l) => l.trim().length > 0);

  if (lines.length === 0) return [];

  // Detect if lines primarily use slash paths without tree indentation
  const looksLikeSlashList = lines.some((l) => l.includes('/')) && !lines.some((l) => /[├└│]/.test(l));

  if (looksLikeSlashList) {
    const rootBucket: TreeNode = {
      id: 'tmp-root',
      name: 'root',
      type: 'folder',
      isOpen: true,
      children: [],
    };

    for (const rawLine of lines) {
      const cleaned = rawLine.trim().replace(/^\/+/, '');
      const hasTrailingSlash = cleaned.endsWith('/');
      const segments = cleaned.split('/').filter(Boolean);
      if (segments.length === 0) continue;

      let cursor = rootBucket;
      segments.forEach((seg, idx) => {
        const isLast = idx === segments.length - 1;
        const looksLikeFile =
          isLast && !hasTrailingSlash && (seg.includes('.') && !seg.endsWith('.'));
        const type: NodeType = looksLikeFile ? 'file' : 'folder';

        if (!cursor.children) cursor.children = [];
        let existing = cursor.children.find((c) => c.name === seg && c.type === type);
        if (!existing) {
          existing = {
            id: makeNodeId(type),
            name: seg,
            type,
            isOpen: true,
            children: type === 'folder' ? [] : undefined,
            content: type === 'file' ? '' : undefined,
          };
          cursor.children.push(existing);
        }
        if (existing.type === 'folder') {
          cursor = existing;
        }
      });
    }

    return rootBucket.children || [];
  }

  // Indented / ASCII tree parser
  interface StackEntry {
    depth: number;
    node: TreeNode;
  }

  const topLevel: TreeNode[] = [];
  const stack: StackEntry[] = [];

  for (const rawLine of lines) {
    // Strip ASCII tree glyphs to compute indentation depth + clean name
    const normalized = rawLine
      .replace(/│/g, ' ')
      .replace(/[├└]──\s?/g, '    ')
      .replace(/[├└]─\s?/g, '   ')
      .replace(/\t/g, '  ');

    const leadingSpaces = normalized.match(/^ */)?.[0].length ?? 0;
    let name = normalized.trim();
    if (!name || name === '.' || name === './') continue;

    // Strip inline comments like `src/ # source files`
    name = name.replace(/\s+#.*$/, '').trim();
    const explicitFolder = name.endsWith('/');
    if (explicitFolder) {
      name = name.slice(0, -1).trim();
    }
    if (!name) continue;

    const looksLikeFile = !explicitFolder && /\.[a-zA-Z0-9]{1,10}$/.test(name);
    const type: NodeType = looksLikeFile ? 'file' : 'folder';

    const node: TreeNode = {
      id: makeNodeId(type),
      name,
      type,
      isOpen: true,
      children: type === 'folder' ? [] : undefined,
      content: type === 'file' ? '' : undefined,
    };

    while (stack.length > 0 && stack[stack.length - 1].depth >= leadingSpaces) {
      stack.pop();
    }

    if (stack.length === 0) {
      topLevel.push(node);
    } else {
      const parent = stack[stack.length - 1].node;
      if (parent.type === 'folder') {
        parent.children = parent.children || [];
        parent.children.push(node);
      } else {
        topLevel.push(node);
      }
    }

    if (type === 'folder') {
      stack.push({ depth: leadingSpaces, node });
    }
  }

  return topLevel;
}

export function mergeChildrenIntoNode(
  root: TreeNode,
  targetFolderId: string,
  incoming: TreeNode[]
): TreeNode {
  if (root.id === targetFolderId && root.type === 'folder') {
    const existing = [...(root.children || [])];
    for (const item of incoming) {
      const matchIdx = existing.findIndex(
        (c) => c.name === item.name && c.type === item.type
      );
      if (matchIdx !== -1 && item.type === 'folder' && existing[matchIdx].type === 'folder') {
        existing[matchIdx] = mergeChildrenIntoNode(
          existing[matchIdx],
          existing[matchIdx].id,
          item.children || []
        );
      } else if (matchIdx === -1) {
        existing.push(item);
      }
    }
    return { ...root, isOpen: true, children: existing };
  }
  if (!root.children) return root;
  return {
    ...root,
    children: root.children.map((c) => mergeChildrenIntoNode(c, targetFolderId, incoming)),
  };
}
