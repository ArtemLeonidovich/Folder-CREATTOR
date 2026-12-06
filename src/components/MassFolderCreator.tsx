import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Eraser,
  Folder,
  FolderOpen,
  FolderPlus,
  GripVertical,
  HardDrive,
  Info,
  ListFilter,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  Terminal,
  Trash2,
  X,
} from 'lucide-react';
import {
  APP_LAST_UPDATED,
  APP_RELEASE_CHANNEL,
  APP_VERSION,
  AppLanguage,
} from '../config/appMeta';
import { downloadDirectPortableExe } from '../utils/portableExeBuilder';
import {
  CreateMethod,
  DRAFT_SEGMENT_ID,
  FOLDER_SEGMENT_ID,
  InputDelimiterMode,
  NumberingConfig,
  NumberingLayer,
  NumberingPosition,
  WordNumberingStyle,
  buildFullWindowsBasePath,
  composeFolderNameFromOrder,
  createFoldersOnLocalHandle,
  downloadFoldersZip,
  formatTokenForIndex,
  generateOneLineCmd,
  generateWindowsBatScript,
  generateWindowsPs1Script,
  getLayerColumnLabel,
  hasInvalidWindowsChars,
  parseFolderList,
  sanitizeWindowsPath,
  triggerTextDownload,
} from '../utils/windowsFolderOps';

const COMMON_DRIVES = ['C', 'D', 'E', 'F', 'G', 'H'];

const SAMPLE_LIST_TEXT = `Документи
Фото_зйомка
Відео_оригінали
Монтаж
Графіка_і_титри
Аудіо_доріжки
Фінальний_рендер
Резервні_копії`;

const SAMPLE_LIST_TEXT_EN = `Documents
Photo_Shoot
Raw_Video
Editing
Graphics_Titles
Audio_Tracks
Final_Render
Backups`;

const SAMPLE_COMMA_TEXT =
  'Бриф, Дослідження, Концепти, Макет_Головної, Типографіка, Брендбук, Файли_для_друку, Веб_експорт';

const SAMPLE_COMMA_TEXT_EN =
  'Brief, Research, Concepts, Homepage_Layout, Typography, Brandbook, Print_Files, Web_Export';

interface MassFolderCreatorProps {
  language?: AppLanguage;
  onNotify: (msg: string) => void;
  onSyncExternalFolders?: (drive: string, subPath: string, folderNames: string[]) => void;
}

interface EditableRow {
  key: string;
  rawName: string;
  folderName: string;
  seqIndex: number | null;
}

type UnifiedNumType =
  | 'none'
  | 'number'
  | 'static_word'
  | 'word_plus_num'
  | 'word_list'
  | 'latin_letters'
  | 'ukrainian_letters';

function createDefaultNumberingConfig(): NumberingConfig {
  return {
    mode: 'none',
    startNumber: 1,
    step: 1,
    padDigits: 2,
    wordStyle: 'word_plus_num',
    wordText: 'Етап',
    wordStep: 1,
    position: 'prefix',
    separator: '_',
  };
}

function getUnifiedTypeFromConfig(cfg: NumberingConfig): UnifiedNumType {
  if (cfg.mode === 'none') return 'none';
  if (cfg.mode === 'number') return 'number';
  return cfg.wordStyle;
}

function applyUnifiedTypeToConfig(
  prev: NumberingConfig,
  nextType: UnifiedNumType
): NumberingConfig {
  if (nextType === 'none') {
    return { ...prev, mode: 'none' };
  }
  if (nextType === 'number') {
    return { ...prev, mode: 'number' };
  }
  const style = nextType as WordNumberingStyle;
  let nextWord = prev.wordText;
  if (style === 'word_list' && !nextWord.includes(',')) {
    nextWord = 'Січень, Лютий, Березень, Квітень, Травень, Червень';
  } else if (
    (style === 'static_word' || style === 'word_plus_num') &&
    nextWord.includes(',')
  ) {
    nextWord = 'Етап';
  }
  return {
    ...prev,
    mode: 'word',
    wordStyle: style,
    wordText: nextWord,
  };
}

export function MassFolderCreator({
  language = 'uk',
  onNotify,
  onSyncExternalFolders,
}: MassFolderCreatorProps) {
  const isEn = language === 'en';
  // Left Panel State
  const [rawInput, setRawInput] = useState<string>(SAMPLE_LIST_TEXT);
  const [delimiterMode, setDelimiterMode] = useState<InputDelimiterMode>('auto');
  const [draftConfig, setDraftConfig] = useState<NumberingConfig>(
    createDefaultNumberingConfig
  );
  const [layers, setLayers] = useState<NumberingLayer[]>([]);
  const [editingLayerId, setEditingLayerId] = useState<string | null>(null);
  const [segmentOrder, setSegmentOrder] = useState<string[]>([FOLDER_SEGMENT_ID]);

  // Column Dragging State
  const [draggingSegId, setDraggingSegId] = useState<string | null>(null);
  const headerRefs = useRef<Record<string, HTMLTableCellElement | null>>({});

  // Right Panel State: Drive & Path
  const [driveLetter, setDriveLetter] = useState<string>('D');
  const [subPath, setSubPath] = useState<string>('Projects\\2026');
  const [localDirHandle, setLocalDirHandle] = useState<FileSystemDirectoryHandle | null>(null);

  // Preview Edits & Manual Additions
  const [manualEdits, setManualEdits] = useState<Record<number, string>>({});
  const [removedIndices, setRemovedIndices] = useState<Record<number, boolean>>({});
  const [extraFolders, setExtraFolders] = useState<{ id: string; name: string }[]>([]);
  const [previewSearch, setPreviewSearch] = useState<string>('');

  // Create Method & Script Preview
  const [createMethod, setCreateMethod] = useState<CreateMethod>('bat');
  const [showScriptPreview, setShowScriptPreview] = useState<boolean>(false);
  const [copiedCmd, setCopiedCmd] = useState<boolean>(false);
  const [isCreating, setIsCreating] = useState<boolean>(false);
  const [actionResult, setActionResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  // Screenshot OCR State (Beta)
  const isBetaBuild = (APP_RELEASE_CHANNEL as string) === 'beta';
  const screenshotInputRef = useRef<HTMLInputElement | null>(null);
  const dragCounterRef = useRef<number>(0);
  const handleRecognizeScreenshotRef = useRef<(file: File) => Promise<void>>(async () => {});
  const [isOcrLoading, setIsOcrLoading] = useState<boolean>(false);
  const [ocrError, setOcrError] = useState<string | null>(null);
  const [screenshotThumbUrl, setScreenshotThumbUrl] = useState<string | null>(null);
  const [ocrRecognizedFolders, setOcrRecognizedFolders] = useState<string[] | null>(null);
  const [isDraggingImage, setIsDraggingImage] = useState<boolean>(false);

  const activeLayer = useMemo(() => {
    if (editingLayerId) {
      return layers.find((l) => l.id === editingLayerId) ?? draftConfig;
    }
    return draftConfig;
  }, [editingLayerId, layers, draftConfig]);

  const activeUnifiedType = useMemo(
    () => getUnifiedTypeFromConfig(activeLayer),
    [activeLayer]
  );

  const isDefaultSampleInput = (val: string) => {
    const t = val.trim();
    return (
      !t ||
      t === SAMPLE_LIST_TEXT.trim() ||
      t === SAMPLE_LIST_TEXT_EN.trim() ||
      t === SAMPLE_COMMA_TEXT.trim() ||
      t === SAMPLE_COMMA_TEXT_EN.trim()
    );
  };

  const applyRecognizedFolders = (folders: string[], mode: 'replace' | 'append') => {
    if (!folders.length) return;
    if (mode === 'replace') {
      setRawInput(folders.join('\n'));
    } else {
      setRawInput((prev) => {
        const trimmed = prev.trim();
        return trimmed ? `${trimmed}\n${folders.join('\n')}` : folders.join('\n');
      });
    }
    setDelimiterMode('lines');
    setManualEdits({});
    setRemovedIndices({});
    setOcrRecognizedFolders(null);
    onNotify(
      isEn
        ? `Added ${folders.length} folder names from screenshot`
        : `Додано ${folders.length} назв папок зі скріншоту`
    );
  };

  const getImageMimeType = (file: File): string | null => {
    if (file.type && file.type.startsWith('image/')) {
      return file.type === 'image/jpg' ? 'image/jpeg' : file.type;
    }
    const lower = file.name.toLowerCase();
    if (lower.endsWith('.png')) return 'image/png';
    if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
    if (lower.endsWith('.webp')) return 'image/webp';
    if (lower.endsWith('.bmp')) return 'image/bmp';
    if (lower.endsWith('.gif')) return 'image/gif';
    return null;
  };

  const handleRecognizeScreenshot = async (file: File) => {
    const resolvedMime = getImageMimeType(file);
    if (!resolvedMime) {
      setOcrError(
        isEn
          ? 'Please select an image file (PNG, JPG, WEBP, BMP).'
          : 'Будь ласка, оберіть зображення (PNG, JPG, WEBP, BMP).'
      );
      return;
    }

    setOcrError(null);
    setOcrRecognizedFolders(null);
    setIsOcrLoading(true);

    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read image file.'));
        reader.readAsDataURL(file);
      });

      setScreenshotThumbUrl(dataUrl);

      const resp = await fetch('/api/ocr-screenshot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: dataUrl,
          mimeType: resolvedMime,
        }),
      });

      const payload = (await resp.json().catch(() => ({}))) as {
        folders?: string[];
        error?: string;
      };

      if (!resp.ok) {
        throw new Error(
          payload.error ||
            (isEn ? 'Failed to recognize text from screenshot.' : 'Не вдалося розпізнати текст зі скріншоту.')
        );
      }

      const folders = Array.isArray(payload.folders) ? payload.folders : [];
      if (folders.length === 0) {
        setOcrError(
          isEn
            ? 'No folder or list names were detected in this screenshot.'
            : 'На скріншоті не знайдено рядків із назвами папок.'
        );
        return;
      }

      if (isDefaultSampleInput(rawInput)) {
        setRawInput(folders.join('\n'));
        setDelimiterMode('lines');
        setManualEdits({});
        setRemovedIndices({});
        onNotify(
          isEn
            ? `Recognized ${folders.length} folder names from screenshot`
            : `Розпізнано ${folders.length} назв папок зі скріншоту`
        );
      } else {
        setOcrRecognizedFolders(folders);
        onNotify(
          isEn
            ? `Recognized ${folders.length} lines — choose Replace or Append`
            : `Розпізнано ${folders.length} рядків — оберіть Замінити або Додати`
        );
      }
    } catch (err) {
      setOcrError(
        err instanceof Error
          ? err.message
          : isEn
          ? 'Screenshot OCR failed.'
          : 'Помилка розпізнавання скріншоту.'
      );
    } finally {
      setIsOcrLoading(false);
    }
  };

  handleRecognizeScreenshotRef.current = handleRecognizeScreenshot;

  // Global Ctrl+V screenshot paste support anywhere in Beta workspace (even if textarea isn't focused)
  useEffect(() => {
    if (!isBetaBuild) return;

    const extractClipboardImage = (cd: DataTransfer | null): File | null => {
      if (!cd) return null;
      if (cd.items) {
        for (let i = 0; i < cd.items.length; i++) {
          const item = cd.items[i];
          if (item.kind === 'file' && item.type.startsWith('image/')) {
            const f = item.getAsFile();
            if (f) return f;
          }
        }
      }
      if (cd.files && cd.files.length > 0) {
        for (let i = 0; i < cd.files.length; i++) {
          const f = cd.files[i];
          if (f.type.startsWith('image/') || /\.(png|jpe?g|webp|bmp|gif)$/i.test(f.name)) {
            return f;
          }
        }
      }
      return null;
    };

    const onWindowPaste = (e: ClipboardEvent) => {
      if (document.querySelector('[role="dialog"]')) return;
      const imgFile = extractClipboardImage(e.clipboardData);
      if (imgFile) {
        e.preventDefault();
        void handleRecognizeScreenshotRef.current(imgFile);
      }
    };

    window.addEventListener('paste', onWindowPaste);
    return () => {
      window.removeEventListener('paste', onWindowPaste);
    };
  }, [isBetaBuild]);

  const layersById = useMemo(() => {
    const map: Record<string, NumberingConfig> = {};
    for (const l of layers) {
      map[l.id] = l;
    }
    if (draftConfig.mode !== 'none') {
      map[DRAFT_SEGMENT_ID] = draftConfig;
    }
    return map;
  }, [layers, draftConfig]);

  const activeSegmentOrder = useMemo(() => {
    const validIds = new Set<string>([
      FOLDER_SEGMENT_ID,
      ...layers.map((l) => l.id),
      ...(draftConfig.mode !== 'none' ? [DRAFT_SEGMENT_ID] : []),
    ]);
    const filtered = segmentOrder.filter((id) => validIds.has(id));
    if (!filtered.includes(FOLDER_SEGMENT_ID)) {
      filtered.push(FOLDER_SEGMENT_ID);
    }
    for (const id of validIds) {
      if (!filtered.includes(id)) {
        const folderIdx = filtered.indexOf(FOLDER_SEGMENT_ID);
        filtered.splice(Math.max(0, folderIdx), 0, id);
      }
    }
    return filtered;
  }, [segmentOrder, layers, draftConfig.mode]);

  const hasTokenColumns = activeSegmentOrder.length > 1;

  const updateActiveConfig = (updater: (prev: NumberingConfig) => NumberingConfig) => {
    if (editingLayerId) {
      setLayers((prev) =>
        prev.map((item) => {
          if (item.id !== editingLayerId) return item;
          const updated = updater(item);
          if (updated.mode === 'none') {
            return { ...item };
          }
          return { ...updated, id: item.id };
        })
      );
      return;
    }

    setDraftConfig((prev) => {
      const next = updater(prev);
      if (prev.mode === 'none' && next.mode !== 'none') {
        setSegmentOrder((ord) => {
          if (ord.includes(DRAFT_SEGMENT_ID)) return ord;
          const copy = [...ord];
          const folderIdx = copy.indexOf(FOLDER_SEGMENT_ID);
          if (folderIdx === -1) return [DRAFT_SEGMENT_ID, FOLDER_SEGMENT_ID];
          if (next.position === 'suffix') {
            copy.splice(folderIdx + 1, 0, DRAFT_SEGMENT_ID);
          } else {
            copy.splice(folderIdx, 0, DRAFT_SEGMENT_ID);
          }
          return copy;
        });
      } else if (prev.mode !== 'none' && next.mode === 'none') {
        setSegmentOrder((ord) => ord.filter((id) => id !== DRAFT_SEGMENT_ID));
      } else if (prev.position !== next.position && next.mode !== 'none') {
        setSegmentOrder((ord) => {
          const without = ord.filter((id) => id !== DRAFT_SEGMENT_ID);
          const folderIdx = without.indexOf(FOLDER_SEGMENT_ID);
          if (folderIdx === -1) return ord;
          if (next.position === 'suffix') {
            without.splice(folderIdx + 1, 0, DRAFT_SEGMENT_ID);
          } else {
            without.splice(folderIdx, 0, DRAFT_SEGMENT_ID);
          }
          return without;
        });
      }
      return next;
    });
  };

  const handlePositionChange = (nextPos: NumberingPosition) => {
    const targetSegId = editingLayerId ?? DRAFT_SEGMENT_ID;
    updateActiveConfig((p) => ({ ...p, position: nextPos }));
    setSegmentOrder((ord) => {
      if (!ord.includes(targetSegId)) return ord;
      const without = ord.filter((id) => id !== targetSegId);
      const folderIdx = without.indexOf(FOLDER_SEGMENT_ID);
      if (folderIdx === -1) return ord;
      if (nextPos === 'suffix') {
        without.splice(folderIdx + 1, 0, targetSegId);
      } else {
        without.splice(folderIdx, 0, targetSegId);
      }
      return without;
    });
  };

  const handleAddNumberingLayer = () => {
    if (editingLayerId) {
      setEditingLayerId(null);
      const hasNumber = layers.some((l) => l.mode === 'number');
      const nextType: UnifiedNumType = hasNumber ? 'static_word' : 'number';
      setDraftConfig((prev) => applyUnifiedTypeToConfig(prev, nextType));
      setSegmentOrder((ord) => {
        if (ord.includes(DRAFT_SEGMENT_ID)) return ord;
        const copy = [...ord];
        const folderIdx = copy.indexOf(FOLDER_SEGMENT_ID);
        copy.splice(Math.max(0, folderIdx), 0, DRAFT_SEGMENT_ID);
        return copy;
      });
      return;
    }

    if (draftConfig.mode === 'none') {
      const hasNumber = layers.some((l) => l.mode === 'number');
      const nextType: UnifiedNumType = hasNumber ? 'static_word' : 'number';
      updateActiveConfig((prev) => applyUnifiedTypeToConfig(prev, nextType));
      return;
    }

    const newId = `layer-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const committed: NumberingLayer = { ...draftConfig, id: newId };
    setLayers((prev) => [...prev, committed]);
    setSegmentOrder((ord) => {
      if (ord.includes(DRAFT_SEGMENT_ID)) {
        return ord.map((id) => (id === DRAFT_SEGMENT_ID ? newId : id));
      }
      const copy = [...ord];
      const folderIdx = copy.indexOf(FOLDER_SEGMENT_ID);
      copy.splice(Math.max(0, folderIdx), 0, newId);
      return copy;
    });
    setDraftConfig((prev) => ({ ...prev, mode: 'none' }));
  };

  const handleRemoveSegment = (segId: string) => {
    if (segId === DRAFT_SEGMENT_ID) {
      setDraftConfig((prev) => ({ ...prev, mode: 'none' }));
      setSegmentOrder((ord) => ord.filter((id) => id !== DRAFT_SEGMENT_ID));
      return;
    }
    if (segId === FOLDER_SEGMENT_ID) return;
    setLayers((prev) => prev.filter((l) => l.id !== segId));
    setSegmentOrder((ord) => ord.filter((id) => id !== segId));
    if (editingLayerId === segId) {
      setEditingLayerId(null);
    }
  };

  const handleClearAllLayers = () => {
    setLayers([]);
    setEditingLayerId(null);
    setDraftConfig((prev) => ({ ...prev, mode: 'none' }));
    setSegmentOrder([FOLDER_SEGMENT_ID]);
  };

  // Smooth cursor drag-to-reorder for preview columns
  useEffect(() => {
    if (!draggingSegId) return;
    const prevCursor = document.body.style.cursor;
    const prevSelect = document.body.style.userSelect;
    document.body.style.cursor = 'grabbing';
    document.body.style.userSelect = 'none';

    const onPointerMove = (ev: PointerEvent) => {
      setSegmentOrder((currentOrder) => {
        const idx = currentOrder.indexOf(draggingSegId);
        if (idx === -1) return currentOrder;

        // Check left neighbor
        if (idx > 0) {
          const leftId = currentOrder[idx - 1];
          const leftEl = headerRefs.current[leftId];
          if (leftEl) {
            const rect = leftEl.getBoundingClientRect();
            if (ev.clientX < rect.left + rect.width * 0.55) {
              const next = [...currentOrder];
              [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
              return next;
            }
          }
        }

        // Check right neighbor
        if (idx < currentOrder.length - 1) {
          const rightId = currentOrder[idx + 1];
          const rightEl = headerRefs.current[rightId];
          if (rightEl) {
            const rect = rightEl.getBoundingClientRect();
            if (ev.clientX > rect.left + rect.width * 0.45) {
              const next = [...currentOrder];
              [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
              return next;
            }
          }
        }

        return currentOrder;
      });
    };

    const onPointerUp = () => {
      setDraggingSegId(null);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    return () => {
      document.body.style.cursor = prevCursor;
      document.body.style.userSelect = prevSelect;
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, [draggingSegId]);

  const parsedNames = useMemo(
    () => parseFolderList(rawInput, delimiterMode),
    [rawInput, delimiterMode]
  );

  const fullBasePath = useMemo(
    () => buildFullWindowsBasePath(driveLetter, subPath),
    [driveLetter, subPath]
  );

  // Compute preview items + sanitized paths in a single pass
  const previewRows = useMemo(() => {
    const baseItems: (EditableRow & {
      index: number;
      isExtra: boolean;
      finalName: string;
      hasBadChars: boolean;
      sanitizedName: string;
      fullPreviewPath: string;
    })[] = [];
    let visibleSequence = 0;

    const pushRow = (
      key: string,
      index: number,
      rawName: string,
      folderName: string,
      seqIndex: number | null,
      isExtra: boolean
    ) => {
      const finalName =
        seqIndex !== null && hasTokenColumns
          ? composeFolderNameFromOrder(folderName, seqIndex, activeSegmentOrder, layersById)
          : folderName;
      const targetName = finalName || (isEn ? 'New_Folder' : 'Нова_папка');
      const hasBadChars = hasInvalidWindowsChars(finalName);
      const sanitizedName = sanitizeWindowsPath(targetName);
      const fullPreviewPath = fullBasePath.endsWith('\\')
        ? `${fullBasePath}${sanitizedName}`
        : `${fullBasePath}\\${sanitizedName}`;
      baseItems.push({
        key,
        index,
        rawName,
        folderName,
        seqIndex,
        isExtra,
        finalName,
        hasBadChars,
        sanitizedName,
        fullPreviewPath,
      });
    };

    parsedNames.forEach((raw, idx) => {
      if (removedIndices[idx]) return;
      const custom = manualEdits[idx];
      const folderName = custom !== undefined ? custom : raw;
      pushRow(`parsed-${idx}`, idx, raw, folderName, visibleSequence, false);
      visibleSequence += 1;
    });

    extraFolders.forEach((extra, eIdx) => {
      pushRow(
        extra.id,
        parsedNames.length + eIdx,
        extra.name,
        extra.name,
        null,
        true
      );
    });

    return baseItems;
  }, [
    parsedNames,
    removedIndices,
    manualEdits,
    extraFolders,
    fullBasePath,
    hasTokenColumns,
    activeSegmentOrder,
    layersById,
    isEn,
  ]);

  const activeFolderNames = useMemo(() => {
    const names: string[] = [];
    for (const r of previewRows) {
      const trimmed = r.finalName.trim();
      if (trimmed.length > 0) names.push(trimmed);
    }
    return names;
  }, [previewRows]);

  const invalidCount = useMemo(
    () =>
      previewRows.reduce(
        (acc, r) => (r.finalName.trim() && r.hasBadChars ? acc + 1 : acc),
        0
      ),
    [previewRows]
  );

  // Sync resolved folder list up to parent for TopBar ZIP button
  useEffect(() => {
    onSyncExternalFolders?.(driveLetter, subPath, activeFolderNames);
  }, [driveLetter, subPath, activeFolderNames, onSyncExternalFolders]);

  const filteredPreviewRows = useMemo(() => {
    const q = previewSearch.trim().toLowerCase();
    if (!q) return previewRows;
    return previewRows.filter(
      (r) =>
        r.finalName.toLowerCase().includes(q) ||
        r.folderName.toLowerCase().includes(q)
    );
  }, [previewRows, previewSearch]);

  const exampleTokenPreview = useMemo(() => {
    if (!hasTokenColumns) return isEn ? 'Folder_Name' : 'Назва_папки';
    const sampleBase = isEn ? 'Folder' : 'Папка';
    const first = composeFolderNameFromOrder(sampleBase, 0, activeSegmentOrder, layersById);
    const second = composeFolderNameFromOrder(sampleBase, 1, activeSegmentOrder, layersById);
    return `${first}  ·  ${second}`;
  }, [hasTokenColumns, activeSegmentOrder, layersById, isEn]);

  const hasManualEdits =
    Object.keys(manualEdits).length > 0 ||
    Object.keys(removedIndices).length > 0 ||
    extraFolders.length > 0;

  const handleDeduplicate = () => {
    const seen = new Set<string>();
    const unique = parsedNames.filter((item) => {
      const key = item.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    setRawInput(unique.join('\n'));
    setManualEdits({});
    setRemovedIndices({});
    onNotify(isEn ? `Kept ${unique.length} unique names` : `Залишено ${unique.length} унікальних назв`);
  };

  const handleResetManualEdits = () => {
    setManualEdits({});
    setRemovedIndices({});
    setExtraFolders([]);
    onNotify(isEn ? 'Manual preview edits reset' : 'Ручні зміни у попередньому перегляді скинуто');
  };

  const handleAddManualFolder = () => {
    const idx = previewRows.length + 1;
    setExtraFolders((prev) => [
      ...prev,
      {
        id: `extra-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: `${isEn ? 'New_Folder_' : 'Нова_папка_'}${String(idx).padStart(2, '0')}`,
      },
    ]);
  };

  const handleRowNameChange = (
    row: { key: string; index: number; isExtra: boolean },
    nextValue: string
  ) => {
    if (row.isExtra) {
      setExtraFolders((prev) =>
        prev.map((item) => (item.id === row.key ? { ...item, name: nextValue } : item))
      );
    } else {
      setManualEdits((prev) => ({ ...prev, [row.index]: nextValue }));
    }
  };

  const handleRowRemove = (row: { key: string; index: number; isExtra: boolean }) => {
    if (row.isExtra) {
      setExtraFolders((prev) => prev.filter((item) => item.id !== row.key));
    } else {
      setRemovedIndices((prev) => ({ ...prev, [row.index]: true }));
    }
  };

  const handlePickDirectory = async () => {
    if (typeof window === 'undefined' || !('showDirectoryPicker' in window)) {
      setActionResult({
        ok: false,
        message: isEn
          ? 'Direct folder picker is available in Chrome / Edge outside embedded frames. Use Windows .BAT or .ZIP instead.'
          : 'Прямий вибір диска доступний у Chrome / Edge поза вбудованими фреймами. Використовуйте створення через Windows .BAT або .ZIP.',
      });
      return;
    }
    try {
      const picker = (
        window as unknown as {
          showDirectoryPicker: (opts?: { mode?: string }) => Promise<FileSystemDirectoryHandle>;
        }
      ).showDirectoryPicker;
      const handle = await picker({ mode: 'readwrite' });
      setLocalDirHandle(handle);
      setCreateMethod('disk');
      setActionResult({
        ok: true,
        message: isEn
          ? `Connected local folder "${handle.name}". Click "Create" to write folders directly inside it.`
          : `Підключено локальну теку "${handle.name}". Натисніть «Створити», щоб записати папки прямо туди.`,
      });
    } catch (err) {
      const domErr = err as DOMException;
      if (domErr?.name === 'SecurityError') {
        setActionResult({
          ok: false,
          message: isEn
            ? 'Embedded preview blocks the directory picker. Select "Windows .BAT" to create folders on your chosen drive.'
            : 'Вбудоване вікно перегляду блокує вікно вибору диска. Оберіть метод «Windows .BAT» — скрипт створить папки саме на обраному диску.',
        });
      } else if (domErr?.name !== 'AbortError') {
        setActionResult({
          ok: false,
          message: domErr?.message || (isEn ? 'Failed to open directory picker.' : 'Не вдалося відкрити вибір теки.'),
        });
      }
    }
  };

  const generatedScript = useMemo(() => {
    if (!showScriptPreview) return '';
    if (createMethod === 'ps1') {
      return generateWindowsPs1Script(driveLetter, subPath, activeFolderNames);
    }
    return generateWindowsBatScript(driveLetter, subPath, activeFolderNames);
  }, [showScriptPreview, createMethod, driveLetter, subPath, activeFolderNames]);

  const handleCopyOneLine = async () => {
    const cmd = generateOneLineCmd(driveLetter, subPath, activeFolderNames);
    if (!cmd) return;
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedCmd(true);
      setTimeout(() => setCopiedCmd(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleExecuteCreate = async () => {
    if (activeFolderNames.length === 0) {
      setActionResult({
        ok: false,
        message: isEn
          ? 'Add at least one folder name to the list on the left before creating.'
          : 'Додайте хоча б одну назву папки у список зліва перед створенням.',
      });
      return;
    }

    setIsCreating(true);
    setActionResult(null);

    try {
      if (createMethod === 'disk') {
        const { outcome, handle } = await createFoldersOnLocalHandle(
          activeFolderNames,
          localDirHandle
        );
        if (handle) setLocalDirHandle(handle);
        setActionResult({ ok: outcome.ok, message: outcome.message });
        if (outcome.ok) onNotify(outcome.message);
      } else if (createMethod === 'bat') {
        const bat = generateWindowsBatScript(driveLetter, subPath, activeFolderNames);
        triggerTextDownload(`create-folders-${driveLetter.toUpperCase()}.bat`, bat, false);
        const msg = isEn
          ? `Downloaded Windows script for ${fullBasePath} (${activeFolderNames.length} folders). Double-click to run.`
          : `Завантажено Windows-скрипт для диска ${fullBasePath} (${activeFolderNames.length} папок). Запустіть файл подвійним кліком.`;
        setActionResult({ ok: true, message: msg });
        onNotify(msg);
      } else if (createMethod === 'ps1') {
        const ps1 = generateWindowsPs1Script(driveLetter, subPath, activeFolderNames);
        triggerTextDownload(`create-folders-${driveLetter.toUpperCase()}.ps1`, ps1, true);
        const msg = isEn
          ? `Downloaded PowerShell script for ${fullBasePath} (${activeFolderNames.length} folders).`
          : `Завантажено PowerShell-скрипт для ${fullBasePath} (${activeFolderNames.length} папок).`;
        setActionResult({ ok: true, message: msg });
        onNotify(msg);
      } else {
        const count = await downloadFoldersZip(driveLetter, subPath, activeFolderNames);
        const msg = isEn
          ? `Downloaded ZIP archive with ${count} folders.`
          : `Завантажено ZIP-архів із ${count} папками.`;
        setActionResult({ ok: true, message: msg });
        onNotify(msg);
      }
    } finally {
      setIsCreating(false);
    }
  };



  return (
    <main
      style={{ backgroundColor: 'var(--fc-canvas)' }}
      className="flex-1 min-h-0 overflow-y-auto"
    >
      <div className="max-w-[1440px] mx-auto px-4 lg:px-6 py-5 space-y-5">
        {/* Main 2-Column Workbench */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* LEFT PANEL: Input List / Comma-Separated + Numbering */}
          <section
            style={{
              backgroundColor: 'var(--fc-left-panel)',
              borderColor: 'var(--fc-border)',
            }}
            className="lg:col-span-5 flex flex-col border rounded-lg overflow-hidden"
          >
            {/* Panel Header */}
            <div
              style={{
                backgroundColor: 'var(--fc-header-band)',
                borderColor: 'var(--fc-border)',
              }}
              className="px-4 py-3 border-b flex flex-wrap items-center justify-between gap-2"
            >
              <div>
                <h1 className="font-display text-sm font-semibold text-[var(--fc-text)]">
                  {isEn ? '1. Input Folder List' : '1. Вхідний список папок'}
                </h1>
                <p className="text-xs text-[var(--fc-subtle)]">
                  {isEn ? 'Paste folder names line by line or comma-separated' : 'Вставте назви стовпцем або через кому'}
                </p>
              </div>

              {/* Delimiter Segmented Control */}
              <div
                role="group"
                aria-label={isEn ? 'Text split mode' : 'Режим розбиття тексту'}
                className="flex items-center p-0.5 bg-[var(--fc-well)] border border-[var(--fc-border)] rounded"
              >
                {(
                  [
                    { id: 'auto', label: isEn ? 'Auto' : 'Авто' },
                    { id: 'lines', label: isEn ? 'List' : 'Список' },
                    { id: 'comma', label: isEn ? 'Comma' : 'Через кому' },
                  ] as { id: InputDelimiterMode; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDelimiterMode(opt.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 ${
                      delimiterMode === opt.id
                        ? 'bg-[var(--fc-surface-hover)] text-[var(--fc-accent)]'
                        : 'text-[var(--fc-subtle)] hover:text-[var(--fc-text)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Textarea Well (Supports Ctrl+V & Drag-and-Drop Image OCR in Beta) */}
            <div
              onDragEnter={(e) => {
                if (!isBetaBuild) return;
                if (e.dataTransfer?.types?.includes('Files')) {
                  e.preventDefault();
                  dragCounterRef.current += 1;
                  setIsDraggingImage(true);
                }
              }}
              onDragOver={(e) => {
                if (!isBetaBuild) return;
                if (e.dataTransfer?.types?.includes('Files')) {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'copy';
                  if (!isDraggingImage) setIsDraggingImage(true);
                }
              }}
              onDragLeave={(e) => {
                if (!isBetaBuild) return;
                if (e.dataTransfer?.types?.includes('Files')) {
                  dragCounterRef.current = Math.max(0, dragCounterRef.current - 1);
                  if (dragCounterRef.current === 0) {
                    setIsDraggingImage(false);
                  }
                }
              }}
              onDrop={(e) => {
                dragCounterRef.current = 0;
                setIsDraggingImage(false);
                if (!isBetaBuild) return;
                const file = e.dataTransfer?.files?.[0];
                if (file) {
                  e.preventDefault();
                  void handleRecognizeScreenshot(file);
                }
              }}
              className="p-4 space-y-3 relative"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-[var(--fc-muted)] tabular-nums">
                  {isEn ? 'Detected items:' : 'Розпізнано елементів:'}{' '}
                  <strong className="text-[var(--fc-accent)]">{parsedNames.length}</strong>
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {isBetaBuild && (
                    <>
                      <input
                        ref={screenshotInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/bmp,image/gif"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            void handleRecognizeScreenshot(file);
                          }
                          e.target.value = '';
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => screenshotInputRef.current?.click()}
                        disabled={isOcrLoading}
                        title={
                          isEn
                            ? 'Recognize folder names from screenshot (Ctrl+V or drag & drop image)'
                            : 'Розпізнати назви папок зі скріншоту (Ctrl+V або перетягніть зображення)'
                        }
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-amber-300 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 rounded transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
                      >
                        {isOcrLoading ? (
                          <Loader2 className="w-3 h-3 animate-spin shrink-0" aria-hidden="true" />
                        ) : (
                          <Camera className="w-3 h-3 shrink-0" aria-hidden="true" />
                        )}
                        <span>
                          {isOcrLoading
                            ? isEn
                              ? 'Scanning...'
                              : 'Розпізнавання...'
                            : isEn
                            ? 'From screenshot'
                            : 'Зі скріншоту'}
                        </span>
                        <span className="px-1 py-0 text-[9px] font-mono uppercase bg-amber-500/25 rounded-sm">
                          beta
                        </span>
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setRawInput(isEn ? SAMPLE_LIST_TEXT_EN : SAMPLE_LIST_TEXT);
                      setDelimiterMode('auto');
                      setManualEdits({});
                      setRemovedIndices({});
                    }}
                    className="px-2 py-1 text-xs text-[var(--fc-accent)] hover:bg-[var(--fc-surface)] rounded transition-colors whitespace-nowrap shrink-0"
                  >
                    {isEn ? 'Sample list' : 'Приклад списком'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRawInput(isEn ? SAMPLE_COMMA_TEXT_EN : SAMPLE_COMMA_TEXT);
                      setDelimiterMode('auto');
                      setManualEdits({});
                      setRemovedIndices({});
                    }}
                    className="px-2 py-1 text-xs text-[var(--fc-accent)] hover:bg-[var(--fc-surface)] rounded transition-colors whitespace-nowrap shrink-0"
                  >
                    {isEn ? 'Comma list' : 'Через кому'}
                  </button>
                  <button
                    type="button"
                    onClick={handleDeduplicate}
                    title={isEn ? 'Remove duplicates' : 'Видалити дублікати'}
                    className="inline-flex items-center gap-1 px-2 py-1 text-xs text-[var(--fc-muted)] hover:text-[var(--fc-text)] hover:bg-[var(--fc-surface)] rounded transition-colors whitespace-nowrap shrink-0"
                  >
                    <ListFilter className="w-3 h-3" aria-hidden="true" />
                    <span>{isEn ? 'Dedupe' : 'Дублікати'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRawInput('');
                      setManualEdits({});
                      setRemovedIndices({});
                      setOcrRecognizedFolders(null);
                      setOcrError(null);
                      setScreenshotThumbUrl(null);
                    }}
                    title={isEn ? 'Clear input' : 'Очистити поле'}
                    className="inline-flex items-center gap-1 px-2 py-1 text-xs text-[var(--fc-muted)] hover:text-red-500 hover:bg-[var(--fc-surface)] rounded transition-colors whitespace-nowrap shrink-0"
                  >
                    <Eraser className="w-3 h-3" aria-hidden="true" />
                    <span>{isEn ? 'Clear' : 'Очистити'}</span>
                  </button>
                </div>
              </div>

              {/* Screenshot Preview / Pending Replace-Append / Error Banner */}
              {(screenshotThumbUrl || ocrError || isOcrLoading) && (
                <div className="p-2.5 bg-[var(--fc-well)] border border-[var(--fc-border)] rounded flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {screenshotThumbUrl && (
                      <img
                        src={screenshotThumbUrl}
                        alt={isEn ? 'Screenshot preview' : 'Попередній перегляд скріншоту'}
                        className="w-11 h-11 object-cover rounded border border-[var(--fc-border)] shrink-0"
                      />
                    )}
                    <div className="min-w-0 text-xs">
                      {isOcrLoading ? (
                        <div className="flex items-center gap-1.5 text-[var(--fc-accent)] font-medium">
                          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
                          <span>
                            {isEn ? 'Reading folder names from screenshot...' : 'Зчитування назв папок зі скріншоту...'}
                          </span>
                        </div>
                      ) : ocrError ? (
                        <div className="text-amber-400 leading-snug">{ocrError}</div>
                      ) : ocrRecognizedFolders ? (
                        <div className="text-[var(--fc-text)] font-medium">
                          {isEn
                            ? `Recognized ${ocrRecognizedFolders.length} folder lines`
                            : `Розпізнано ${ocrRecognizedFolders.length} рядків із назвами папок`}
                        </div>
                      ) : (
                        <div className="text-[var(--fc-muted)]">
                          {isEn ? 'Screenshot scanned into folder list' : 'Скріншот розпізнано у список папок'}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {ocrRecognizedFolders && (
                      <>
                        <button
                          type="button"
                          onClick={() => applyRecognizedFolders(ocrRecognizedFolders, 'replace')}
                          style={{ backgroundColor: 'var(--fc-primary-btn)' }}
                          className="px-2.5 py-1 text-xs font-semibold text-white rounded hover:brightness-110 transition-all"
                        >
                          {isEn ? 'Replace list' : 'Замінити'}
                        </button>
                        <button
                          type="button"
                          onClick={() => applyRecognizedFolders(ocrRecognizedFolders, 'append')}
                          style={{ backgroundColor: 'var(--fc-create-btn)' }}
                          className="px-2.5 py-1 text-xs font-semibold text-white rounded hover:brightness-110 transition-all"
                        >
                          {isEn ? 'Append' : 'Додати'}
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setScreenshotThumbUrl(null);
                        setOcrRecognizedFolders(null);
                        setOcrError(null);
                      }}
                      title={isEn ? 'Dismiss' : 'Прибрати'}
                      aria-label={isEn ? 'Dismiss screenshot banner' : 'Прибрати панель скріншоту'}
                      className="p-1 text-[var(--fc-subtle)] hover:text-[var(--fc-text)] rounded"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}

              <div className="relative">
                <textarea
                  value={rawInput}
                  onChange={(e) => {
                    setRawInput(e.target.value);
                    setManualEdits({});
                    setRemovedIndices({});
                  }}
                  rows={9}
                  aria-label={isEn ? 'Folder names list' : 'Список назв папок'}
                  placeholder={
                    isBetaBuild
                      ? isEn
                        ? `Paste folder names:\nDocuments\nPhotos\nVideos\n\nor press Ctrl+V / drop a screenshot here`
                        : `Вставте назви папок:\nДокументи\nФотографії\nВідео\n\nабо натисніть Ctrl+V / перетягніть скріншот сюди`
                      : isEn
                      ? `Paste folder names:\nDocuments\nPhotos\nVideos`
                      : `Вставте назви папок:\nДокументи\nФотографії\nВідео`
                  }
                  style={{
                    backgroundColor: 'var(--fc-well)',
                    borderColor: isDraggingImage ? 'var(--fc-accent)' : 'var(--fc-border)',
                    color: 'var(--fc-text)',
                  }}
                  className="w-full p-3.5 text-sm font-mono leading-relaxed border focus:border-[var(--fc-accent)] rounded placeholder:text-[var(--fc-placeholder)] focus:outline-none resize-y min-h-[190px]"
                />

                {isBetaBuild && isDraggingImage && (
                  <div
                    style={{
                      backgroundColor: 'var(--fc-well)',
                      borderColor: 'var(--fc-accent)',
                    }}
                    className="pointer-events-none absolute inset-0 z-20 rounded border-2 border-dashed flex flex-col items-center justify-center gap-2 text-center p-4 bg-opacity-95"
                  >
                    <Camera className="w-7 h-7 text-[var(--fc-accent)]" aria-hidden="true" />
                    <div className="text-sm font-semibold text-[var(--fc-text)]">
                      {isEn
                        ? 'Drop screenshot here to recognize text'
                        : 'Відпустіть скріншот для розпізнавання тексту'}
                    </div>
                    <div className="text-xs text-[var(--fc-subtle)]">
                      PNG, JPG, WEBP, BMP, GIF
                    </div>
                  </div>
                )}
              </div>

              {isBetaBuild ? (
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--fc-subtle)]">
                  <span>
                    {isEn
                      ? 'Nested subfolders via slash (e.g. Project/Layout)'
                      : 'Підпапки через скісну риску (Проєкт/Макет)'}
                  </span>
                  <span className="text-[var(--fc-accent)]">
                    {isEn
                      ? 'Ctrl+V or drag & drop image here'
                      : 'Ctrl+V або перетягніть зображення в цю область'}
                  </span>
                </div>
              ) : (
                <p className="text-xs text-[var(--fc-subtle)]">
                  {isEn
                    ? 'Nested subfolders via slash (e.g. Project/Layout)'
                    : 'Підпапки через скісну риску (Проєкт/Макет)'}
                </p>
              )}
            </div>

            {/* Numbering Configuration Section */}
            <div className="p-4 border-t border-[var(--fc-border)] bg-[var(--fc-subpanel)] space-y-3.5 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-sm font-semibold text-[var(--fc-text)]">
                  {isEn ? '2. Numbering & Step' : '2. Нумерація та крок'}
                </h2>
                <span className="text-xs font-mono text-[var(--fc-accent)] truncate max-w-[230px]">
                  {exampleTokenPreview}
                </span>
              </div>

              {/* Unified Numbering Type Dropdown + '+' Add Button */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label
                    htmlFor="num-type-select"
                    className="block text-xs text-[var(--fc-muted)]"
                  >
                    {editingLayerId
                      ? isEn
                        ? 'Editing layer:'
                        : 'Редагування шару:'
                      : isEn
                      ? 'Numbering type:'
                      : 'Тип нумерації:'}
                  </label>
                  {editingLayerId && (
                    <button
                      type="button"
                      onClick={() => setEditingLayerId(null)}
                      className="text-xs text-[var(--fc-accent)] hover:underline"
                    >
                      {isEn ? 'Done' : 'Готово'}
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <select
                    id="num-type-select"
                    value={activeUnifiedType}
                    onChange={(e) => {
                      const val = e.target.value as UnifiedNumType;
                      if (editingLayerId && val === 'none') {
                        handleRemoveSegment(editingLayerId);
                        return;
                      }
                      updateActiveConfig((prev) => applyUnifiedTypeToConfig(prev, val));
                    }}
                    className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-[var(--fc-well)] border border-[var(--fc-border)] focus:border-[var(--fc-accent)] rounded text-[var(--fc-text)] focus:outline-none"
                  >
                    <option value="none">{isEn ? 'No numbering' : 'Без нумерації'}</option>
                    <option value="number">{isEn ? 'Number with step (01, 02, 03...)' : 'Число з кроком (01, 02, 03...)'}</option>
                    <option value="static_word">{isEn ? 'Word (static text without number)' : 'Слово (текст без числа)'}</option>
                    <option value="word_plus_num">{isEn ? 'Word + number with step (Stage 01...)' : 'Слово + число з кроком (Етап 01...)'}</option>
                    <option value="word_list">{isEn ? 'Comma-separated word list with step' : 'Перелік слів через кому з кроком'}</option>
                    <option value="latin_letters">{isEn ? 'Latin letters (A, B, C...) with step' : 'Латинські літери (A, B, C...) з кроком'}</option>
                    <option value="ukrainian_letters">{isEn ? 'Ukrainian letters (А, Б, В...) with step' : 'Українські літери (А, Б, В...) з кроком'}</option>
                  </select>

                  <button
                    type="button"
                    onClick={handleAddNumberingLayer}
                    title={isEn ? 'Add another numbering or word layer' : 'Додати ще одну нумерацію або слово'}
                    aria-label={isEn ? 'Add another numbering or word layer' : 'Додати ще одну нумерацію або слово'}
                    style={{ backgroundColor: 'var(--fc-primary-btn)' }}
                    className="inline-flex items-center justify-center w-8 h-8 rounded text-white hover:brightness-110 active:brightness-95 transition-all shrink-0"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Added Layers List */}
              {layers.length > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-[var(--fc-subtle)]">
                    <span>{isEn ? `Added layers (${layers.length}):` : `Додані шари (${layers.length}):`}</span>
                    <button
                      type="button"
                      onClick={handleClearAllLayers}
                      className="text-[var(--fc-muted)] hover:text-red-500 transition-colors"
                    >
                      {isEn ? 'Clear all' : 'Очистити всі'}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {layers.map((layer, lIdx) => {
                      const isEditing = editingLayerId === layer.id;
                      const lbl = getLayerColumnLabel(layer, language);
                      return (
                        <div
                          key={layer.id}
                          className={`inline-flex items-center gap-1 pl-2 pr-1 py-1 text-xs rounded border transition-colors ${
                            isEditing
                              ? 'bg-[var(--fc-surface-hover)] border-[var(--fc-accent)] text-[var(--fc-accent)]'
                              : 'bg-[var(--fc-well)] border-[var(--fc-border)] text-[var(--fc-text)]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setEditingLayerId((cur) => (cur === layer.id ? null : layer.id))
                            }
                            title={isEn ? 'Click to edit layer parameters' : 'Натисніть, щоб змінити параметри шару'}
                            className="font-mono text-[11px] hover:underline truncate max-w-[150px]"
                          >
                            {lIdx + 1}. {lbl}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveSegment(layer.id)}
                            title={isEn ? 'Remove layer' : 'Видалити шар'}
                            aria-label={`${isEn ? 'Remove' : 'Видалити'} ${lbl}`}
                            className="p-0.5 text-[var(--fc-subtle)] hover:text-red-500 rounded transition-colors"
                          >
                            <X className="w-3 h-3" aria-hidden="true" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeLayer.mode === 'number' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <label
                        htmlFor="num-start"
                        className="block text-xs text-[var(--fc-muted)] mb-1"
                      >
                        {isEn ? 'Start' : 'Початок'}
                      </label>
                      <input
                        id="num-start"
                        type="number"
                        value={activeLayer.startNumber}
                        onChange={(e) =>
                          updateActiveConfig((p) => ({
                            ...p,
                            startNumber: Number(e.target.value) || 0,
                          }))
                        }
                        className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-[var(--fc-well)] border border-[var(--fc-border)] focus:border-[var(--fc-accent)] rounded text-[var(--fc-text)] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="num-step"
                        className="block text-xs text-[var(--fc-muted)] mb-1"
                      >
                        {isEn ? 'Step' : 'Крок числа'}
                      </label>
                      <input
                        id="num-step"
                        type="number"
                        min={1}
                        value={activeLayer.step}
                        onChange={(e) =>
                          updateActiveConfig((p) => ({
                            ...p,
                            step: Math.max(1, Number(e.target.value) || 1),
                          }))
                        }
                        className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-[var(--fc-well)] border border-[var(--fc-border)] focus:border-[var(--fc-accent)] rounded text-[var(--fc-text)] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="num-digits"
                        className="block text-xs text-[var(--fc-muted)] mb-1"
                      >
                        {isEn ? 'Digits' : 'Формат цифр'}
                      </label>
                      <select
                        id="num-digits"
                        value={activeLayer.padDigits}
                        onChange={(e) =>
                          updateActiveConfig((p) => ({
                            ...p,
                            padDigits: Number(e.target.value) as 1 | 2 | 3 | 4,
                          }))
                        }
                        className="w-full px-2 py-1.5 text-sm font-mono bg-[var(--fc-well)] border border-[var(--fc-border)] focus:border-[var(--fc-accent)] rounded text-[var(--fc-text)] focus:outline-none"
                      >
                        <option value={1}>1, 2, 3</option>
                        <option value={2}>01, 02, 03</option>
                        <option value={3}>001, 002</option>
                        <option value={4}>0001, 0002</option>
                      </select>
                    </div>
                  </div>

                  {/* Quick Step Presets */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs text-[var(--fc-subtle)] mr-1">{isEn ? 'Quick step:' : 'Швидкий крок:'}</span>
                    {[1, 2, 5, 10, 100].map((presetStep) => (
                      <button
                        key={presetStep}
                        type="button"
                        onClick={() => updateActiveConfig((p) => ({ ...p, step: presetStep }))}
                        className={`px-2 py-0.5 text-xs font-mono tabular-nums rounded border transition-colors ${
                          activeLayer.step === presetStep
                            ? 'bg-[var(--fc-surface-hover)] border-[var(--fc-accent)] text-[var(--fc-accent)]'
                            : 'bg-[var(--fc-well)] border-[var(--fc-border)] text-[var(--fc-muted)] hover:text-[var(--fc-text)]'
                        }`}
                      >
                        +{presetStep}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {activeLayer.mode === 'word' && (
                <div className="space-y-3">
                  {(activeLayer.wordStyle === 'static_word' ||
                    activeLayer.wordStyle === 'word_plus_num' ||
                    activeLayer.wordStyle === 'word_list') && (
                    <div>
                      <label
                        htmlFor="word-text-input"
                        className="block text-xs text-[var(--fc-muted)] mb-1"
                      >
                        {activeLayer.wordStyle === 'static_word'
                          ? isEn
                            ? 'Word or text (added to every folder)'
                            : 'Слово або текст (додається до кожної папки)'
                          : activeLayer.wordStyle === 'word_plus_num'
                          ? isEn
                            ? 'Word for numbering (e.g. Stage, Vol, Part)'
                            : 'Слово для нумерації (напр. Етап, Том, Частина)'
                          : isEn
                          ? 'Comma-separated words (stepped sequentially)'
                          : 'Слова через кому (використовуються з обраним кроком)'}
                      </label>
                      <input
                        id="word-text-input"
                        type="text"
                        value={activeLayer.wordText}
                        onChange={(e) =>
                          updateActiveConfig((p) => ({ ...p, wordText: e.target.value }))
                        }
                        placeholder={
                          activeLayer.wordStyle === 'word_list'
                            ? isEn
                              ? 'First, Second, Third, Fourth'
                              : 'Перший, Другий, Третій, Четвертий'
                            : isEn
                            ? 'Stage'
                            : 'Етап'
                        }
                        className="w-full px-3 py-1.5 text-sm bg-[var(--fc-well)] border border-[var(--fc-border)] focus:border-[var(--fc-accent)] rounded text-[var(--fc-text)] focus:outline-none"
                      />
                    </div>
                  )}

                  {activeLayer.wordStyle !== 'static_word' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label
                          htmlFor="word-step"
                          className="block text-xs text-[var(--fc-muted)] mb-1"
                        >
                          {activeLayer.wordStyle === 'word_plus_num'
                            ? isEn
                              ? 'Number step'
                              : 'Крок числа'
                            : isEn
                            ? 'Word / letter step'
                            : 'Крок слова / літери'}
                        </label>
                        <div className="flex items-center gap-1.5">
                          <input
                            id="word-step"
                            type="number"
                            min={1}
                            value={
                              activeLayer.wordStyle === 'word_plus_num'
                                ? activeLayer.step
                                : activeLayer.wordStep
                            }
                            onChange={(e) => {
                              const val = Math.max(1, Number(e.target.value) || 1);
                              updateActiveConfig((p) =>
                                p.wordStyle === 'word_plus_num'
                                  ? { ...p, step: val }
                                  : { ...p, wordStep: val }
                              );
                            }}
                            className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-[var(--fc-well)] border border-[var(--fc-border)] focus:border-[var(--fc-accent)] rounded text-[var(--fc-text)] focus:outline-none"
                          />
                          {[1, 2, 3].map((s) => {
                            const current =
                              activeLayer.wordStyle === 'word_plus_num'
                                ? activeLayer.step
                                : activeLayer.wordStep;
                            return (
                              <button
                                key={s}
                                type="button"
                                onClick={() =>
                                  updateActiveConfig((p) =>
                                    p.wordStyle === 'word_plus_num'
                                      ? { ...p, step: s }
                                      : { ...p, wordStep: s }
                                  )
                                }
                                className={`px-2 py-1.5 text-xs font-mono rounded border transition-colors ${
                                  current === s
                                    ? 'bg-[var(--fc-surface-hover)] border-[var(--fc-accent)] text-[var(--fc-accent)]'
                                    : 'bg-[var(--fc-well)] border-[var(--fc-border)] text-[var(--fc-muted)]'
                                }`}
                              >
                                {s}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {activeLayer.wordStyle === 'word_plus_num' && (
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label htmlFor="wpn-start" className="block text-xs text-[var(--fc-muted)] mb-1">
                              {isEn ? 'Start' : 'Початок'}
                            </label>
                            <input
                              id="wpn-start"
                              type="number"
                              value={activeLayer.startNumber}
                              onChange={(e) =>
                                updateActiveConfig((p) => ({
                                  ...p,
                                  startNumber: Number(e.target.value) || 0,
                                }))
                              }
                              className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-[var(--fc-well)] border border-[var(--fc-border)] focus:border-[var(--fc-accent)] rounded text-[var(--fc-text)] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label htmlFor="wpn-pad" className="block text-xs text-[var(--fc-muted)] mb-1">
                              {isEn ? 'Digits' : 'Цифр'}
                            </label>
                            <select
                              id="wpn-pad"
                              value={activeLayer.padDigits}
                              onChange={(e) =>
                                updateActiveConfig((p) => ({
                                  ...p,
                                  padDigits: Number(e.target.value) as 1 | 2 | 3 | 4,
                                }))
                              }
                              className="w-full px-2 py-1.5 text-sm font-mono bg-[var(--fc-well)] border border-[var(--fc-border)] focus:border-[var(--fc-accent)] rounded text-[var(--fc-text)] focus:outline-none"
                            >
                              <option value={1}>1, 2</option>
                              <option value={2}>01, 02</option>
                              <option value={3}>001</option>
                            </select>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {activeLayer.mode !== 'none' && (
                <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-[var(--fc-border)]">
                  <div>
                    <label htmlFor="num-pos" className="block text-xs text-[var(--fc-muted)] mb-1">
                      {isEn ? 'Position' : 'Позиція'}
                    </label>
                    <select
                      id="num-pos"
                      value={activeLayer.position}
                      onChange={(e) =>
                        handlePositionChange(e.target.value as NumberingPosition)
                      }
                      className="w-full px-2.5 py-1.5 text-xs bg-[var(--fc-well)] border border-[var(--fc-border)] focus:border-[var(--fc-accent)] rounded text-[var(--fc-text)] focus:outline-none"
                    >
                      <option value="prefix">{isEn ? 'At start (Prefix)' : 'На початку (Префікс)'}</option>
                      <option value="suffix">{isEn ? 'At end (Suffix)' : 'В кінці (Суфікс)'}</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="num-sep" className="block text-xs text-[var(--fc-muted)] mb-1">
                      {isEn ? 'Separator' : 'Розділювач'}
                    </label>
                    <select
                      id="num-sep"
                      value={activeLayer.separator}
                      onChange={(e) =>
                        updateActiveConfig((p) => ({
                          ...p,
                          separator: e.target.value as '_' | '-' | ' ' | '. ',
                        }))
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-[var(--fc-well)] border border-[var(--fc-border)] focus:border-[var(--fc-accent)] rounded text-[var(--fc-text)] focus:outline-none"
                    >
                      <option value="_">{isEn ? '_ (underscore)' : '_ (підкреслення)'}</option>
                      <option value="-">{isEn ? '- (hyphen)' : '- (дефіс)'}</option>
                      <option value=" ">{isEn ? 'space' : 'пробіл'}</option>
                      <option value=". ">{isEn ? '. (dot + space)' : '. (крапка з пробілом)'}</option>
                    </select>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* RIGHT PANEL: Drive Selection + Editable Preview + Create Button */}
          <section
            style={{
              backgroundColor: 'var(--fc-right-panel)',
              borderColor: 'var(--fc-border)',
            }}
            className="lg:col-span-7 flex flex-col border rounded-lg overflow-hidden"
          >
            {/* Windows Drive & Target Path Header */}
            <div
              style={{
                backgroundColor: 'var(--fc-header-band)',
                borderColor: 'var(--fc-border)',
              }}
              className="p-4 border-b space-y-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-sm font-semibold text-[var(--fc-text)]">
                    {isEn ? '3. Windows Drive & Target Path' : '3. Вибір диска Windows та цільового шляху'}
                  </h2>
                  <p className="text-xs text-[var(--fc-subtle)]">
                    {isEn
                      ? 'Choose a local drive or connect a real folder on your computer'
                      : "Оберіть локальний диск або підключіть реальну теку на комп'ютері"}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handlePickDirectory}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[var(--fc-accent)] bg-[var(--fc-surface)] hover:bg-[var(--fc-surface-hover)] border border-[var(--fc-border)] rounded transition-colors whitespace-nowrap shrink-0"
                >
                  <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {localDirHandle
                      ? `${isEn ? 'Selected:' : 'Обрано:'} ${localDirHandle.name}`
                      : isEn
                      ? 'Choose folder on drive...'
                      : 'Обрати папку на диску...'}
                  </span>
                </button>
              </div>

              {/* Drive Letter Grid + Base Subpath */}
              <div className="grid grid-cols-1 md:grid-cols-[auto_1fr] gap-3 items-end">
                <div>
                  <span className="block text-xs text-[var(--fc-muted)] mb-1.5">
                    {isEn ? 'Windows Drive' : 'Диск Windows'}
                  </span>
                  <div className="flex items-center gap-1 flex-wrap">
                    {COMMON_DRIVES.map((drv) => {
                      const active = driveLetter.toUpperCase() === drv;
                      return (
                        <button
                          key={drv}
                          type="button"
                          onClick={() => setDriveLetter(drv)}
                          style={active ? { backgroundColor: 'var(--fc-primary-btn)' } : undefined}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-mono font-semibold rounded border transition-colors whitespace-nowrap shrink-0 ${
                            active
                              ? 'border-[var(--fc-accent)] text-white'
                              : 'bg-[var(--fc-well)] border-[var(--fc-border)] text-[var(--fc-muted)] hover:text-[var(--fc-text)] hover:border-[var(--fc-accent)]'
                          }`}
                        >
                          <HardDrive className="w-3 h-3" aria-hidden="true" />
                          <span>{drv}:\</span>
                        </button>
                      );
                    })}
                    <input
                      type="text"
                      maxLength={1}
                      value={driveLetter}
                      onChange={(e) =>
                        setDriveLetter(e.target.value.toUpperCase().replace(/[^A-Z]/g, '') || 'D')
                      }
                      aria-label={isEn ? 'Custom drive letter' : 'Власна літера диска'}
                      title={isEn ? 'Custom drive letter (A-Z)' : 'Власна літера диска (A-Z)'}
                      className="w-10 py-1.5 text-center text-xs font-mono font-semibold uppercase bg-[var(--fc-well)] border border-[var(--fc-border)] focus:border-[var(--fc-accent)] rounded text-[var(--fc-accent)] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="win-subpath"
                    className="block text-xs text-[var(--fc-muted)] mb-1.5"
                  >
                    {isEn ? 'Target folder path on drive (optional)' : "Тека призначення на диску (необов'язково)"}
                  </label>
                  <input
                    id="win-subpath"
                    type="text"
                    value={subPath}
                    onChange={(e) => setSubPath(e.target.value)}
                    placeholder={isEn ? 'e.g. Projects\\2026 or Work\\Clients' : 'Напр.: Projects\\2026 або Work\\Clients'}
                    className="w-full px-3 py-1.5 text-sm font-mono bg-[var(--fc-well)] border border-[var(--fc-border)] focus:border-[var(--fc-accent)] rounded text-[var(--fc-text)] placeholder:text-[var(--fc-placeholder)] focus:outline-none"
                  />
                </div>
              </div>

              <div className="px-3 py-2 bg-[var(--fc-well)] border border-[var(--fc-border)] rounded flex items-center justify-between gap-2 text-xs">
                <span className="text-[var(--fc-subtle)] shrink-0">
                  {isEn ? 'Target path:' : 'Цільовий шлях:'}
                </span>
                <code className="font-mono text-[var(--fc-accent)] truncate">
                  {localDirHandle
                    ? `[${isEn ? 'Local folder' : 'Локальна тека'}] ${localDirHandle.name}\\`
                    : `${fullBasePath}\\`}
                </code>
              </div>
            </div>

            {/* Editable Preview Header */}
            <div className="px-4 py-2.5 border-b border-[var(--fc-border)] bg-[var(--fc-subpanel)] flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--fc-muted)] tabular-nums">
                <span className="font-semibold text-[var(--fc-text)]">
                  {isEn ? 'Preview' : 'Попередній перегляд'}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {activeFolderNames.length} {isEn ? 'folders' : 'папок'}
                </span>
                {hasTokenColumns && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[var(--fc-accent)]">
                      {isEn
                        ? 'Drag columns with cursor to reorder'
                        : 'Перетягуйте стовпці мишкою для зміни порядку'}
                    </span>
                  </>
                )}
                {invalidCount > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-amber-500 inline-flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                      {isEn
                        ? `${invalidCount} names contain special Windows characters (will be cleaned)`
                        : `${invalidCount} назв містять спецсимволи Windows (будуть очищені)`}
                    </span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search
                    className="w-3.5 h-3.5 text-[var(--fc-subtle)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={previewSearch}
                    onChange={(e) => setPreviewSearch(e.target.value)}
                    placeholder={isEn ? 'Search preview...' : 'Пошук у перегляді...'}
                    aria-label={isEn ? 'Search preview' : 'Пошук у попередньому перегляді'}
                    className="w-36 sm:w-44 pl-8 pr-2.5 py-1 text-xs bg-[var(--fc-well)] border border-[var(--fc-border)] focus:border-[var(--fc-accent)] rounded text-[var(--fc-text)] placeholder:text-[var(--fc-placeholder)] focus:outline-none"
                  />
                </div>

                {hasManualEdits && (
                  <button
                    type="button"
                    onClick={handleResetManualEdits}
                    title={isEn ? 'Reset manual name edits' : 'Скинути ручні редагування назв'}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[var(--fc-muted)] hover:text-[var(--fc-text)] bg-[var(--fc-surface)] hover:bg-[var(--fc-surface-hover)] rounded transition-colors whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="w-3 h-3" aria-hidden="true" />
                    <span>{isEn ? 'Reset' : 'Скинути'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleAddManualFolder}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[var(--fc-accent)] bg-[var(--fc-surface)] hover:bg-[var(--fc-surface-hover)] rounded transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isEn ? 'Add' : 'Додати'}</span>
                </button>
              </div>
            </div>

            {/* Editable Multi-Column Draggable Folder Preview Table */}
            <div className="flex-1 overflow-auto max-h-[360px] min-h-[240px] bg-[var(--fc-well)]">
              {filteredPreviewRows.length === 0 ? (
                <div className="p-10 text-center space-y-2">
                  <p className="text-sm text-[var(--fc-muted)]">
                    {previewRows.length === 0
                      ? isEn
                        ? 'No folders to create. Paste folder names on the left.'
                        : 'Немає папок для створення. Вставте назви у поле зліва.'
                      : isEn
                      ? 'No folders match the search query.'
                      : 'Жодна папка не відповідає пошуковому запиту.'}
                  </p>
                </div>
              ) : (
                <table className="w-full border-collapse text-left">
                  <thead
                    style={{ backgroundColor: 'var(--fc-header-band)' }}
                    className="sticky top-0 z-10 border-b border-[var(--fc-border)]"
                  >
                    <tr className="text-[11px] font-semibold text-[var(--fc-muted)]">
                      <th className="w-10 px-2.5 py-2 text-right font-mono select-none">#</th>
                      {activeSegmentOrder.map((segId) => {
                        const isFolder = segId === FOLDER_SEGMENT_ID;
                        const cfg = isFolder ? null : layersById[segId];
                        const isDragging = draggingSegId === segId;
                        const label = isFolder
                          ? isEn
                            ? 'Folder name'
                            : 'Назва папки'
                          : cfg
                          ? getLayerColumnLabel(cfg, language)
                          : '';

                        return (
                          <th
                            key={segId}
                            ref={(el) => {
                              headerRefs.current[segId] = el;
                            }}
                            onPointerDown={(e) => {
                              if (e.button !== 0 || !hasTokenColumns) return;
                              if ((e.target as HTMLElement).closest('button')) return;
                              e.preventDefault();
                              setDraggingSegId(segId);
                            }}
                            title={
                              hasTokenColumns
                                ? isEn
                                  ? 'Drag column to change order'
                                  : 'Перетягніть мишкою, щоб змінити порядок стовпця'
                                : undefined
                            }
                            className={`px-2 py-2 border-l border-[var(--fc-border)]/60 select-none whitespace-nowrap transition-colors ${
                              hasTokenColumns ? 'cursor-grab active:cursor-grabbing' : ''
                            } ${
                              isDragging
                                ? 'bg-[var(--fc-surface-hover)] text-[var(--fc-accent)]'
                                : !isFolder
                                ? 'text-[var(--fc-accent)] hover:bg-[var(--fc-surface)]'
                                : 'text-[var(--fc-text)] hover:bg-[var(--fc-surface)]'
                            }`}
                          >
                            <div className="inline-flex items-center gap-1">
                              {hasTokenColumns && (
                                <GripVertical
                                  className="w-3 h-3 text-[var(--fc-subtle)] shrink-0"
                                  aria-hidden="true"
                                />
                              )}
                              <span>{label}</span>
                              {!isFolder && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveSegment(segId)}
                                  title={isEn ? 'Remove column' : 'Прибрати стовпець'}
                                  aria-label={`${isEn ? 'Remove column' : 'Прибрати стовпець'} ${label}`}
                                  className="ml-0.5 p-0.5 text-[var(--fc-subtle)] hover:text-red-500 rounded transition-colors"
                                >
                                  <X className="w-3 h-3" aria-hidden="true" />
                                </button>
                              )}
                            </div>
                          </th>
                        );
                      })}
                      <th className="px-3 py-2 border-l border-[var(--fc-border)]/60 select-none whitespace-nowrap">
                        {isEn ? 'Full path on drive' : 'Повний шлях на диску'}
                      </th>
                      <th className="w-16 px-2 py-2 text-right select-none" aria-label={isEn ? 'Actions' : 'Дії'} />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--fc-border)]/40">
                    {filteredPreviewRows.map((row, displayIdx) => {
                      const isModified = !row.isExtra && manualEdits[row.index] !== undefined;
                      const indexLabel = String(displayIdx + 1).padStart(2, '0');

                      return (
                        <tr
                          key={row.key}
                          className="group hover:bg-[var(--fc-surface)] transition-colors"
                        >
                          <td className="px-2.5 py-1.5 text-right text-[11px] font-mono tabular-nums text-[var(--fc-subtle)]">
                            {indexLabel}
                          </td>

                          {activeSegmentOrder.map((segId) => {
                            const isDragging = draggingSegId === segId;
                            if (segId === FOLDER_SEGMENT_ID) {
                              return (
                                <td
                                  key={segId}
                                  className={`px-1.5 py-1 border-l border-[var(--fc-border)]/40 min-w-[160px] ${
                                    isDragging ? 'bg-[var(--fc-surface-hover)]/40' : ''
                                  }`}
                                >
                                  <div className="flex items-center gap-1.5">
                                    <Folder
                                      className={`w-3.5 h-3.5 shrink-0 ${
                                        row.hasBadChars ? 'text-amber-500' : 'text-[var(--fc-accent)]'
                                      }`}
                                      aria-hidden="true"
                                    />
                                    <input
                                      type="text"
                                      value={row.folderName}
                                      onChange={(e) => handleRowNameChange(row, e.target.value)}
                                      aria-label={`${isEn ? 'Edit folder name' : 'Редагувати назву папки'} ${displayIdx + 1}`}
                                      className="w-full min-w-[120px] px-1.5 py-1 text-xs font-mono bg-transparent hover:bg-[var(--fc-well)] focus:bg-[var(--fc-well)] border border-transparent hover:border-[var(--fc-border)] focus:border-[var(--fc-accent)] rounded text-[var(--fc-text)] focus:outline-none transition-colors"
                                    />
                                  </div>
                                </td>
                              );
                            }

                            const cfg = layersById[segId];
                            const tokVal =
                              row.seqIndex !== null && cfg
                                ? formatTokenForIndex(row.seqIndex, cfg)
                                : '—';

                            return (
                              <td
                                key={segId}
                                className={`px-2.5 py-1.5 border-l border-[var(--fc-border)]/40 text-xs font-mono whitespace-nowrap ${
                                  isDragging
                                    ? 'bg-[var(--fc-surface-hover)]/40 text-[var(--fc-accent)]'
                                    : 'text-[var(--fc-accent)]'
                                }`}
                              >
                                {tokVal || '—'}
                              </td>
                            );
                          })}

                          <td className="px-3 py-1.5 border-l border-[var(--fc-border)]/40 text-[11px] font-mono text-[var(--fc-subtle)] max-w-[280px]">
                            <div className="truncate" title={row.fullPreviewPath}>
                              {row.fullPreviewPath}
                              {row.hasBadChars && (
                                <span className="text-amber-500 ml-1.5">
                                  → {row.sanitizedName}
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="px-2 py-1 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-0.5">
                              {isModified && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setManualEdits((prev) => {
                                      const copy = { ...prev };
                                      delete copy[row.index];
                                      return copy;
                                    })
                                  }
                                  title={isEn ? 'Restore automatic name' : 'Повернути автоматичну назву'}
                                  className="p-1 text-[var(--fc-accent)] hover:bg-[var(--fc-surface-hover)] rounded transition-colors"
                                >
                                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleRowRemove(row)}
                                title={isEn ? 'Remove folder from list' : 'Вилучити папку зі списку'}
                                aria-label={`${isEn ? 'Remove' : 'Вилучити'} ${row.finalName}`}
                                className="p-1 text-[var(--fc-subtle)] hover:text-red-500 hover:bg-[var(--fc-surface-hover)] rounded transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>

            {/* Bottom Action Bar with Create CTA */}
            <div
              style={{
                backgroundColor: 'var(--fc-shell)',
                borderColor: 'var(--fc-border)',
              }}
              className="p-4 border-t space-y-3"
            >
              {/* Method selector + Primary Create CTA */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1 flex-1 min-w-0">
                  <label
                    htmlFor="create-method-select"
                    className="block text-xs text-[var(--fc-muted)]"
                  >
                    {isEn ? 'Folder creation method' : 'Спосіб створення масиву папок'}
                  </label>
                  <select
                    id="create-method-select"
                    value={createMethod}
                    onChange={(e) => setCreateMethod(e.target.value as CreateMethod)}
                    className="w-full sm:max-w-xs px-3 py-2 text-xs font-medium bg-[var(--fc-well)] border border-[var(--fc-border)] focus:border-[var(--fc-accent)] rounded text-[var(--fc-text)] focus:outline-none"
                  >
                    <option value="bat">
                      {isEn
                        ? `Windows .BAT script (creates on drive ${driveLetter}:\\)`
                        : `Windows .BAT скрипт (створить на диску ${driveLetter}:\\)`}
                    </option>
                    <option value="disk">
                      {isEn
                        ? 'Directly on disk via browser dialog'
                        : 'Прямо на диск через діалог браузера'}
                    </option>
                    <option value="ps1">
                      {isEn
                        ? `PowerShell .PS1 script (for drive ${driveLetter}:\\)`
                        : `PowerShell .PS1 скрипт (для диска ${driveLetter}:\\)`}
                    </option>
                    <option value="zip">
                      {isEn ? '.ZIP archive with all folders' : 'Архів .ZIP з усіма папками'}
                    </option>
                  </select>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleCopyOneLine}
                    disabled={activeFolderNames.length === 0}
                    title={isEn ? 'Copy one-line CMD mkdir command' : 'Копіювати однорядкову команду mkdir для CMD'}
                    className="inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium text-[var(--fc-muted)] hover:text-[var(--fc-text)] bg-[var(--fc-surface)] hover:bg-[var(--fc-surface-hover)] border border-[var(--fc-border)] disabled:opacity-40 rounded transition-colors whitespace-nowrap shrink-0"
                  >
                    {copiedCmd ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#5BA32B]" aria-hidden="true" />
                        <span>{isEn ? 'Copied' : 'Скопійовано'}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{isEn ? 'Copy CMD' : 'Копіювати CMD'}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleExecuteCreate}
                    disabled={isCreating || activeFolderNames.length === 0}
                    style={{ backgroundColor: 'var(--fc-create-btn)' }}
                    className="inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-semibold text-white hover:brightness-110 active:brightness-95 disabled:opacity-50 rounded shadow-sm transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--fc-create-btn)]"
                  >
                    <FolderPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>
                      {isCreating
                        ? isEn
                          ? 'Creating...'
                          : 'Створення...'
                        : `${isEn ? 'Create' : 'Створити'} (${activeFolderNames.length})`}
                    </span>
                  </button>
                </div>
              </div>

              {/* Outcome Banner */}
              {actionResult && (
                <div
                  style={
                    actionResult.ok
                      ? { color: 'var(--fc-status-ok-text)' }
                      : {
                          backgroundColor: 'var(--fc-status-err-bg)',
                          borderColor: 'var(--fc-status-err-border)',
                          color: 'var(--fc-status-err-text)',
                        }
                  }
                  className={`p-3 rounded border text-xs flex items-start gap-2 ${
                    actionResult.ok
                      ? 'bg-[#5BA32B]/15 border-[#5BA32B]/50'
                      : ''
                  }`}
                >
                  {actionResult.ok ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#5BA32B]" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" aria-hidden="true" />
                  )}
                  <span>{actionResult.message}</span>
                </div>
              )}

              {/* Toggleable Live Script Preview */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowScriptPreview((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs text-[var(--fc-accent)] hover:underline"
                >
                  <Terminal className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {showScriptPreview
                      ? isEn
                        ? 'Hide generated Windows script'
                        : 'Сховати згенерований Windows-скрипт'
                      : isEn
                      ? 'Show generated Windows script'
                      : 'Показати згенерований Windows-скрипт'}
                  </span>
                  {showScriptPreview ? (
                    <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </button>

                {showScriptPreview && (
                  <pre className="mt-2.5 p-3.5 rounded bg-[var(--fc-well)] border border-[var(--fc-border)] text-[var(--fc-text)] font-mono text-xs leading-relaxed overflow-x-auto max-h-48">
                    <code>{generatedScript}</code>
                  </pre>
                )}
              </div>
            </div>
          </section>
        </div>

        {/* Helpful Quick Guide Strip */}
        <section
          style={{
            backgroundColor: 'var(--fc-shell)',
            borderColor: 'var(--fc-border)',
          }}
          className="px-4 py-3 border rounded-lg flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--fc-subtle)]"
        >
          <div className="flex items-center gap-2">
            <Info className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--fc-accent)' }} aria-hidden="true" />
            <span>
              {isEn ? (
                <>
                  To create instantly on your selected Windows drive (<code className="font-mono" style={{ color: 'var(--fc-accent)' }}>{driveLetter}:\</code>), click <strong className="text-[var(--fc-text)]">Create</strong> and run <code className="font-mono" style={{ color: 'var(--fc-accent)' }}>.bat</code>, or download{' '}
                </>
              ) : (
                <>
                  Для миттєвого створення на вибраному диску Windows (<code className="font-mono" style={{ color: 'var(--fc-accent)' }}>{driveLetter}:\</code>) натисніть <strong className="text-[var(--fc-text)]">Створити</strong> та запустіть <code className="font-mono" style={{ color: 'var(--fc-accent)' }}>.bat</code> або завантажте{' '}
                </>
              )}
              <button
                type="button"
                onClick={() => {
                  downloadDirectPortableExe();
                  onNotify(isEn ? 'Downloaded verified FolderCreator.exe' : 'Завантажено перевірений FolderCreator.exe');
                }}
                style={{ color: 'var(--fc-create-btn)' }}
                className="font-mono hover:underline font-semibold"
              >
                FolderCreator.exe
              </button>
              .
            </span>
          </div>
          <span className="font-mono text-[var(--fc-muted)] tabular-nums shrink-0">
            v{APP_VERSION} ({APP_RELEASE_CHANNEL === 'beta' ? (isEn ? 'Beta' : 'Бета') : isEn ? 'Stable' : 'Стабільна'}) · {APP_LAST_UPDATED}
          </span>
        </section>
      </div>
    </main>
  );
}
