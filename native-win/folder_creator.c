#ifndef UNICODE
#define UNICODE
#endif
#ifndef _UNICODE
#define _UNICODE
#endif
#define WIN32_LEAN_AND_MEAN
#define _WIN32_WINNT 0x0601

#include <windows.h>
#include <commctrl.h>
#include <shlobj.h>
#include <shellapi.h>
#include <wchar.h>
#include <wctype.h>
#include <stdlib.h>
#include <stdio.h>
#include <stdbool.h>

// Steam Desktop Palette
#define COL_SHELL   RGB(23, 26, 33)
#define COL_CANVAS  RGB(27, 40, 56)
#define COL_PANEL   RGB(22, 32, 45)
#define COL_SURFACE RGB(32, 47, 66)
#define COL_WELL    RGB(14, 20, 27)
#define COL_BORDER  RGB(42, 71, 94)
#define COL_CYAN    RGB(102, 192, 244)
#define COL_BLUE    RGB(26, 159, 255)
#define COL_GREEN   RGB(91, 163, 43)
#define COL_GREEN_H RGB(108, 190, 53)
#define COL_TEXT    RGB(243, 244, 246)
#define COL_MUTED   RGB(172, 178, 184)
#define COL_SUB     RGB(143, 152, 160)

// Control IDs
enum {
    IDC_CMB_DELIM = 101,
    IDC_BTN_SAMPLE_LIST,
    IDC_BTN_SAMPLE_COMMA,
    IDC_BTN_CLEAR,
    IDC_EDIT_INPUT,

    IDC_CMB_NUM_MODE,
    IDC_EDIT_START,
    IDC_EDIT_STEP,
    IDC_CMB_DIGITS,
    IDC_EDIT_WORD,
    IDC_CMB_POS,
    IDC_CMB_SEP,

    IDC_CMB_DRIVE,
    IDC_EDIT_SUBPATH,
    IDC_BTN_BROWSE,

    IDC_LIST_PREVIEW,
    IDC_EDIT_ROW_NAME,
    IDC_BTN_ADD_ROW,
    IDC_BTN_DEL_ROW,
    IDC_BTN_RESET_EDITS,

    IDC_BTN_OPEN_DIR,
    IDC_BTN_CREATE
};

typedef struct {
    wchar_t *raw;
    wchar_t *finalName;
    bool isEdited;
    bool isExtra;
} FolderRow;

// Global State
static HWND g_hwndMain = NULL;
static HFONT g_fontUi = NULL;
static HFONT g_fontBold = NULL;
static HFONT g_fontTitle = NULL;
static HFONT g_fontMono = NULL;

static HBRUSH g_brShell = NULL;
static HBRUSH g_brCanvas = NULL;
static HBRUSH g_brPanel = NULL;
static HBRUSH g_brWell = NULL;
static HBRUSH g_brBorder = NULL;

// Left controls
static HWND g_lblLeftHdr, g_cmbDelim, g_btnSampleList, g_btnSampleComma, g_btnClear, g_editInput;
static HWND g_lblNumHdr, g_lblNumMode, g_cmbNumMode;
static HWND g_lblStart, g_editStart, g_lblStep, g_editStep, g_lblDigits, g_cmbDigits;
static HWND g_lblWord, g_editWord, g_lblPos, g_cmbPos, g_lblSep, g_cmbSep;
static HWND g_lblNumPreview;

// Right controls
static HWND g_lblRightHdr, g_lblDrive, g_cmbDrive, g_lblSubPath, g_editSubPath, g_btnBrowse;
static HWND g_lblTargetPath, g_lblPreviewHdr, g_listPreview;
static HWND g_lblEditSel, g_editRowName, g_btnAddRow, g_btnDelRow, g_btnResetEdits;
static HWND g_lblStatus, g_btnOpenDir, g_btnCreate;

// Data model
static FolderRow *g_rows = NULL;
static int g_rowCount = 0;
static int g_rowCap = 0;

static wchar_t **g_extraNames = NULL;
static int g_extraCount = 0;

static wchar_t **g_manualOverrides = NULL;
static int g_manualOverrideCount = 0;
static bool *g_removedParsed = NULL;
static int g_removedParsedCap = 0;

static wchar_t g_driveRoots[32][8];
static int g_driveCount = 0;

static wchar_t g_lastCreatedPath[MAX_PATH * 2] = L"";
static bool g_suppressEvents = false;
static int g_selectedRow = -1;

// Helpers for dynamic memory
static wchar_t *wdup(const wchar_t *s) {
    if (!s) s = L"";
    size_t len = wcslen(s);
    wchar_t *out = (wchar_t *)malloc((len + 1) * sizeof(wchar_t));
    if (out) memcpy(out, s, (len + 1) * sizeof(wchar_t));
    return out;
}

static wchar_t *trim_ws(wchar_t *s) {
    while (*s && iswspace(*s)) s++;
    size_t len = wcslen(s);
    while (len > 0 && iswspace(s[len - 1])) {
        s[--len] = L'\0';
    }
    return s;
}

static wchar_t *next_token(wchar_t **cursor, const wchar_t *delims) {
    if (!cursor || !*cursor) return NULL;
    wchar_t *start = *cursor;
    while (*start && wcschr(delims, *start)) start++;
    if (*start == L'\0') {
        *cursor = NULL;
        return NULL;
    }
    wchar_t *end = start;
    while (*end && !wcschr(delims, *end)) end++;
    if (*end) {
        *end = L'\0';
        *cursor = end + 1;
    } else {
        *cursor = NULL;
    }
    return start;
}

static void free_rows(void) {
    for (int i = 0; i < g_rowCount; i++) {
        free(g_rows[i].raw);
        free(g_rows[i].finalName);
    }
    free(g_rows);
    g_rows = NULL;
    g_rowCount = 0;
    g_rowCap = 0;
}

static void clear_manual_state(void) {
    for (int i = 0; i < g_manualOverrideCount; i++) {
        free(g_manualOverrides[i]);
    }
    free(g_manualOverrides);
    g_manualOverrides = NULL;
    g_manualOverrideCount = 0;

    free(g_removedParsed);
    g_removedParsed = NULL;
    g_removedParsedCap = 0;

    for (int i = 0; i < g_extraCount; i++) {
        free(g_extraNames[i]);
    }
    free(g_extraNames);
    g_extraNames = NULL;
    g_extraCount = 0;
}

static void set_manual_override(int idx, const wchar_t *val) {
    if (idx < 0) return;
    if (idx >= g_manualOverrideCount) {
        int nextCap = idx + 16;
        wchar_t **next = (wchar_t **)realloc(g_manualOverrides, nextCap * sizeof(wchar_t *));
        if (!next) return;
        for (int i = g_manualOverrideCount; i < nextCap; i++) next[i] = NULL;
        g_manualOverrides = next;
        g_manualOverrideCount = nextCap;
    }
    free(g_manualOverrides[idx]);
    g_manualOverrides[idx] = val ? wdup(val) : NULL;
}

static void set_removed_parsed(int idx, bool rem) {
    if (idx < 0) return;
    if (idx >= g_removedParsedCap) {
        int nextCap = idx + 16;
        bool *next = (bool *)realloc(g_removedParsed, nextCap * sizeof(bool));
        if (!next) return;
        for (int i = g_removedParsedCap; i < nextCap; i++) next[i] = false;
        g_removedParsed = next;
        g_removedParsedCap = nextCap;
    }
    g_removedParsed[idx] = rem;
}

static void add_row(const wchar_t *raw, const wchar_t *finalName, bool isEdited, bool isExtra) {
    if (g_rowCount >= g_rowCap) {
        int nextCap = g_rowCap == 0 ? 32 : g_rowCap * 2;
        FolderRow *next = (FolderRow *)realloc(g_rows, nextCap * sizeof(FolderRow));
        if (!next) return;
        g_rows = next;
        g_rowCap = nextCap;
    }
    g_rows[g_rowCount].raw = wdup(raw);
    g_rows[g_rowCount].finalName = wdup(finalName);
    g_rows[g_rowCount].isEdited = isEdited;
    g_rows[g_rowCount].isExtra = isExtra;
    g_rowCount++;
}

static wchar_t *get_window_text_alloc(HWND hwnd) {
    int len = GetWindowTextLengthW(hwnd);
    wchar_t *buf = (wchar_t *)malloc((len + 1) * sizeof(wchar_t));
    if (!buf) return wdup(L"");
    GetWindowTextW(hwnd, buf, len + 1);
    buf[len] = L'\0';
    return buf;
}

static int parse_int_from_edit(HWND hwnd, int fallback) {
    wchar_t buf[64] = L"";
    GetWindowTextW(hwnd, buf, 63);
    if (wcslen(buf) == 0) return fallback;
    return _wtoi(buf);
}

static bool is_reserved_win_name(const wchar_t *seg) {
    static const wchar_t *reserved[] = {
        L"CON", L"PRN", L"AUX", L"NUL",
        L"COM1", L"COM2", L"COM3", L"COM4", L"COM5", L"COM6", L"COM7", L"COM8", L"COM9",
        L"LPT1", L"LPT2", L"LPT3", L"LPT4", L"LPT5", L"LPT6", L"LPT7", L"LPT8", L"LPT9"
    };
    for (int i = 0; i < (int)(sizeof(reserved) / sizeof(reserved[0])); i++) {
        if (_wcsicmp(seg, reserved[i]) == 0) return true;
    }
    return false;
}

static void sanitize_relative_path(const wchar_t *input, wchar_t *out, size_t outCap) {
    out[0] = L'\0';
    if (!input || !*input) {
        wcsncpy(out, L"Нова_папка", outCap - 1);
        out[outCap - 1] = L'\0';
        return;
    }

    wchar_t *copy = wdup(input);
    wchar_t *ctx = copy;
    wchar_t *tok = next_token(&ctx, L"/\\");
    bool firstSeg = true;

    while (tok) {
        wchar_t cleaned[260];
        size_t p = 0;
        for (size_t i = 0; tok[i] != L'\0' && p < 250; i++) {
            wchar_t c = tok[i];
            if (c < 32 || c == L'<' || c == L'>' || c == L':' || c == L'"' ||
                c == L'|' || c == L'?' || c == L'*') {
                continue;
            }
            cleaned[p++] = c;
        }
        cleaned[p] = L'\0';

        // Trim spaces and trailing dots
        wchar_t *t = trim_ws(cleaned);
        size_t tl = wcslen(t);
        while (tl > 0 && (t[tl - 1] == L'.' || iswspace(t[tl - 1]))) {
            t[--tl] = L'\0';
        }

        if (tl > 0) {
            wchar_t finalSeg[265];
            if (is_reserved_win_name(t)) {
                _snwprintf(finalSeg, 264, L"_%ls", t);
            } else {
                wcsncpy(finalSeg, t, 264);
                finalSeg[264] = L'\0';
            }

            if (!firstSeg && wcslen(out) + 1 < outCap) {
                wcscat(out, L"\\");
            }
            if (wcslen(out) + wcslen(finalSeg) + 1 < outCap) {
                wcscat(out, finalSeg);
            }
            firstSeg = false;
        }

        tok = next_token(&ctx, L"/\\");
    }

    free(copy);
    if (wcslen(out) == 0) {
        wcsncpy(out, L"Нова_папка", outCap - 1);
        out[outCap - 1] = L'\0';
    }
}

static void get_base_path(wchar_t *out, size_t outCap) {
    int drvIdx = (int)SendMessageW(g_cmbDrive, CB_GETCURSEL, 0, 0);
    const wchar_t *drv = (drvIdx >= 0 && drvIdx < g_driveCount) ? g_driveRoots[drvIdx] : L"C:\\";

    wchar_t subRaw[512] = L"";
    GetWindowTextW(g_editSubPath, subRaw, 511);

    wchar_t subClean[512] = L"";
    // Strip accidental leading drive prefix if user pasted full path
    wchar_t *p = subRaw;
    if (iswalpha(p[0]) && p[1] == L':' && (p[2] == L'\\' || p[2] == L'/')) {
        p += 3;
    }
    while (*p == L'\\' || *p == L'/') p++;

    sanitize_relative_path(p, subClean, 512);
    // If original subRaw was empty, sanitize_relative_path returns "Нова_папка" — check trimmed p
    wchar_t pCopy[512];
    wcsncpy(pCopy, p, 511);
    pCopy[511] = L'\0';
    wchar_t *trimmedP = trim_ws(pCopy);

    if (wcslen(trimmedP) == 0) {
        wcsncpy(out, drv, outCap - 1);
        out[outCap - 1] = L'\0';
    } else {
        _snwprintf(out, outCap - 1, L"%ls%ls", drv, subClean);
        out[outCap - 1] = L'\0';
    }
}

static void index_to_alphabet(int index, const wchar_t *alphabet, wchar_t *out, size_t outCap) {
    int len = (int)wcslen(alphabet);
    int n = index < 0 ? 0 : index;
    wchar_t rev[64];
    int pos = 0;

    do {
        if (pos < 62) {
            rev[pos++] = alphabet[n % len];
        }
        n = (n / len) - 1;
    } while (n >= 0);

    size_t k = 0;
    for (int i = pos - 1; i >= 0 && k + 1 < outCap; i--) {
        out[k++] = rev[i];
    }
    out[k] = L'\0';
}

static void format_numbering_token(int index, wchar_t *out, size_t outCap) {
    out[0] = L'\0';
    int mode = (int)SendMessageW(g_cmbNumMode, CB_GETCURSEL, 0, 0);
    if (mode <= 0) return;

    int start = parse_int_from_edit(g_editStart, 1);
    int step = parse_int_from_edit(g_editStep, 1);
    if (step < 1) step = 1;

    int digitsIdx = (int)SendMessageW(g_cmbDigits, CB_GETCURSEL, 0, 0);
    int digits = (digitsIdx >= 0 && digitsIdx <= 3) ? (digitsIdx + 1) : 2;

    int numVal = start + index * step;
    wchar_t numBuf[64];
    wchar_t fmt[16];
    _snwprintf(fmt, 15, L"%%0%dd", digits);
    _snwprintf(numBuf, 63, fmt, numVal);

    if (mode == 1) {
        wcsncpy(out, numBuf, outCap - 1);
        out[outCap - 1] = L'\0';
        return;
    }

    wchar_t *wordRaw = get_window_text_alloc(g_editWord);
    wchar_t *wordTrim = trim_ws(wordRaw);

    if (mode == 2) {
        const wchar_t *label = wcslen(wordTrim) > 0 ? wordTrim : L"Етап";
        _snwprintf(out, outCap - 1, L"%ls %ls", label, numBuf);
        out[outCap - 1] = L'\0';
        free(wordRaw);
        return;
    }

    if (mode == 3) {
        // Comma-separated word list with step
        wchar_t *words[128];
        int wCount = 0;
        wchar_t *ctx = wordTrim;
        wchar_t *tok = next_token(&ctx, L",");
        while (tok && wCount < 128) {
            wchar_t *wt = trim_ws(tok);
            if (wcslen(wt) > 0) words[wCount++] = wt;
            tok = next_token(&ctx, L",");
        }
        if (wCount == 0) {
            wcsncpy(out, numBuf, outCap - 1);
        } else {
            int stepped = index * step;
            const wchar_t *chosen = words[stepped % wCount];
            int cycle = stepped / wCount;
            if (cycle > 0) {
                _snwprintf(out, outCap - 1, L"%ls %d", chosen, cycle + 1);
            } else {
                wcsncpy(out, chosen, outCap - 1);
            }
        }
        out[outCap - 1] = L'\0';
        free(wordRaw);
        return;
    }

    free(wordRaw);

    if (mode == 4) {
        index_to_alphabet(index * step, L"ABCDEFGHIJKLMNOPQRSTUVWXYZ", out, outCap);
        return;
    }

    if (mode == 5) {
        index_to_alphabet(index * step, L"АБВГҐДЕЄЖЗИІЇЙКЛМНОПРСТУФХЦЧШЩЬЮЯ", out, outCap);
        return;
    }
}

static void apply_numbering_to_name(const wchar_t *rawName, int seqIndex, wchar_t *out, size_t outCap) {
    wchar_t token[256];
    format_numbering_token(seqIndex, token, 256);
    if (wcslen(token) == 0) {
        wcsncpy(out, rawName, outCap - 1);
        out[outCap - 1] = L'\0';
        return;
    }

    int posIdx = (int)SendMessageW(g_cmbPos, CB_GETCURSEL, 0, 0);
    bool isPrefix = (posIdx <= 0);

    int sepIdx = (int)SendMessageW(g_cmbSep, CB_GETCURSEL, 0, 0);
    const wchar_t *sep = L"_";
    if (sepIdx == 1) sep = L"-";
    else if (sepIdx == 2) sep = L" ";
    else if (sepIdx == 3) sep = L". ";

    if (isPrefix) {
        _snwprintf(out, outCap - 1, L"%ls%ls%ls", token, sep, rawName);
    } else {
        _snwprintf(out, outCap - 1, L"%ls%ls%ls", rawName, sep, token);
    }
    out[outCap - 1] = L'\0';
}

static void update_target_path_label(void) {
    wchar_t base[512];
    get_base_path(base, 512);
    wchar_t label[600];
    _snwprintf(label, 599, L"Цільовий шлях: %ls%ls", base, base[wcslen(base) - 1] == L'\\' ? L"" : L"\\");
    SetWindowTextW(g_lblTargetPath, label);

    // Update numbering example hint
    wchar_t ex1[128], ex2[128], hint[300];
    apply_numbering_to_name(L"Папка", 0, ex1, 128);
    apply_numbering_to_name(L"Папка", 1, ex2, 128);
    _snwprintf(hint, 299, L"Приклад: %ls  ·  %ls", ex1, ex2);
    SetWindowTextW(g_lblNumPreview, hint);
}

static void refresh_listview_paths_only(void) {
    update_target_path_label();
    wchar_t base[512];
    get_base_path(base, 512);

    for (int i = 0; i < g_rowCount; i++) {
        wchar_t rel[512], full[1024];
        sanitize_relative_path(g_rows[i].finalName, rel, 512);
        if (base[wcslen(base) - 1] == L'\\') {
            _snwprintf(full, 1023, L"%ls%ls", base, rel);
        } else {
            _snwprintf(full, 1023, L"%ls\\%ls", base, rel);
        }
        full[1023] = L'\0';
        ListView_SetItemText(g_listPreview, i, 2, full);
    }
}

static void rebuild_preview(void) {
    g_suppressEvents = true;
    free_rows();

    wchar_t *rawAll = get_window_text_alloc(g_editInput);
    wchar_t *trimmed = trim_ws(rawAll);

    int delimIdx = (int)SendMessageW(g_cmbDelim, CB_GETCURSEL, 0, 0);
    bool useComma = false;
    if (delimIdx == 2) {
        useComma = true;
    } else if (delimIdx == 0 && wcslen(trimmed) > 0) {
        bool hasComma = wcschr(trimmed, L',') != NULL;
        int lineCount = 0;
        int commaLines = 0;
        wchar_t *scan = wdup(trimmed);
        wchar_t *ctx = scan;
        wchar_t *line = next_token(&ctx, L"\r\n");
        while (line) {
            wchar_t *lt = trim_ws(line);
            if (wcslen(lt) > 0) {
                lineCount++;
                if (wcschr(lt, L',') != NULL) commaLines++;
            }
            line = next_token(&ctx, L"\r\n");
        }
        free(scan);
        if (hasComma && (lineCount <= 2 || commaLines == lineCount)) {
            useComma = true;
        }
    }

    int parsedIdx = 0;
    int visibleSeq = 0;

    if (wcslen(trimmed) > 0) {
        wchar_t *ctx = trimmed;
        const wchar_t *seps = useComma ? L",\r\n" : L"\r\n";
        wchar_t *tok = next_token(&ctx, seps);
        while (tok) {
            wchar_t *t = trim_ws(tok);
            size_t len = wcslen(t);
            if (len >= 2 && ((t[0] == L'"' && t[len - 1] == L'"') || (t[0] == L'\'' && t[len - 1] == L'\''))) {
                t[len - 1] = L'\0';
                t++;
                t = trim_ws(t);
            }
            if (wcslen(t) > 0) {
                bool isRemoved = (parsedIdx < g_removedParsedCap) ? g_removedParsed[parsedIdx] : false;
                if (!isRemoved) {
                    wchar_t autoName[512];
                    apply_numbering_to_name(t, visibleSeq, autoName, 512);
                    const wchar_t *overrideVal = (parsedIdx < g_manualOverrideCount) ? g_manualOverrides[parsedIdx] : NULL;
                    const wchar_t *finalName = overrideVal ? overrideVal : autoName;
                    add_row(t, finalName, overrideVal != NULL, false);
                    visibleSeq++;
                }
                parsedIdx++;
            }
            tok = next_token(&ctx, seps);
        }
    }
    free(rawAll);

    for (int i = 0; i < g_extraCount; i++) {
        add_row(g_extraNames[i], g_extraNames[i], true, true);
    }

    // Populate ListView
    SendMessageW(g_listPreview, WM_SETREDRAW, FALSE, 0);
    ListView_DeleteAllItems(g_listPreview);

    wchar_t base[512];
    get_base_path(base, 512);

    for (int i = 0; i < g_rowCount; i++) {
        wchar_t numCol[16];
        _snwprintf(numCol, 15, L"%02d", i + 1);

        LVITEMW item = {0};
        item.mask = LVIF_TEXT;
        item.iItem = i;
        item.iSubItem = 0;
        item.pszText = numCol;
        ListView_InsertItem(g_listPreview, &item);

        ListView_SetItemText(g_listPreview, i, 1, g_rows[i].finalName);

        wchar_t rel[512], full[1024];
        sanitize_relative_path(g_rows[i].finalName, rel, 512);
        if (base[wcslen(base) - 1] == L'\\') {
            _snwprintf(full, 1023, L"%ls%ls", base, rel);
        } else {
            _snwprintf(full, 1023, L"%ls\\%ls", base, rel);
        }
        full[1023] = L'\0';
        ListView_SetItemText(g_listPreview, i, 2, full);
    }

    SendMessageW(g_listPreview, WM_SETREDRAW, TRUE, 0);
    InvalidateRect(g_listPreview, NULL, TRUE);

    if (g_selectedRow >= g_rowCount) g_selectedRow = g_rowCount - 1;
    if (g_selectedRow >= 0 && g_selectedRow < g_rowCount) {
        ListView_SetItemState(g_listPreview, g_selectedRow, LVIS_SELECTED | LVIS_FOCUSED, LVIS_SELECTED | LVIS_FOCUSED);
        SetWindowTextW(g_editRowName, g_rows[g_selectedRow].finalName);
        EnableWindow(g_editRowName, TRUE);
        EnableWindow(g_btnDelRow, TRUE);
    } else {
        SetWindowTextW(g_editRowName, L"");
        EnableWindow(g_editRowName, FALSE);
        EnableWindow(g_btnDelRow, FALSE);
    }

    wchar_t btnText[64];
    _snwprintf(btnText, 63, L"Створити (%d)", g_rowCount);
    SetWindowTextW(g_btnCreate, btnText);

    wchar_t statusText[128];
    _snwprintf(statusText, 127, L"Готово до створення: %d папок", g_rowCount);
    SetWindowTextW(g_lblStatus, statusText);

    update_target_path_label();
    g_suppressEvents = false;
}

static void populate_windows_drives(void) {
    SendMessageW(g_cmbDrive, CB_RESETCONTENT, 0, 0);
    g_driveCount = 0;

    wchar_t buf[512] = L"";
    DWORD len = GetLogicalDriveStringsW(511, buf);
    int preferredIdx = 0;

    if (len > 0) {
        wchar_t *p = buf;
        while (*p && g_driveCount < 32) {
            UINT type = GetDriveTypeW(p);
            const wchar_t *typeLabel = L"Диск";
            if (type == DRIVE_FIXED) typeLabel = L"Локальний";
            else if (type == DRIVE_REMOVABLE) typeLabel = L"Знімний";
            else if (type == DRIVE_REMOTE) typeLabel = L"Мережевий";
            else if (type == DRIVE_CDROM) typeLabel = L"Оптичний";

            wcsncpy(g_driveRoots[g_driveCount], p, 7);
            g_driveRoots[g_driveCount][7] = L'\0';

            wchar_t label[64];
            _snwprintf(label, 63, L"%ls (%ls)", p, typeLabel);
            SendMessageW(g_cmbDrive, CB_ADDSTRING, 0, (LPARAM)label);

            if (towupper(p[0]) == L'D' && type == DRIVE_FIXED) {
                preferredIdx = g_driveCount;
            }
            g_driveCount++;
            p += wcslen(p) + 1;
        }
    }

    if (g_driveCount == 0) {
        wcscpy(g_driveRoots[0], L"C:\\");
        g_driveCount = 1;
        SendMessageW(g_cmbDrive, CB_ADDSTRING, 0, (LPARAM)L"C:\\ (Локальний)");
    }
    SendMessageW(g_cmbDrive, CB_SETCURSEL, preferredIdx, 0);
}

static bool create_dir_recursive(const wchar_t *fullPath) {
    int res = SHCreateDirectoryExW(NULL, fullPath, NULL);
    return (res == ERROR_SUCCESS || res == ERROR_ALREADY_EXISTS || res == ERROR_FILE_EXISTS);
}

static void on_browse_folder(void) {
    BROWSEINFOW bi = {0};
    bi.hwndOwner = g_hwndMain;
    bi.lpszTitle = L"Оберіть папку на диску Windows, у якій буде створено масив папок:";
    bi.ulFlags = BIF_RETURNONLYFSDIRS | BIF_NEWDIALOGSTYLE | BIF_EDITBOX;

    PIDLIST_ABSOLUTE pidl = SHBrowseForFolderW(&bi);
    if (pidl) {
        wchar_t chosen[MAX_PATH] = L"";
        if (SHGetPathFromIDListW(pidl, chosen)) {
            if (wcslen(chosen) >= 3 && chosen[1] == L':') {
                wchar_t root[4] = { towupper(chosen[0]), L':', L'\\', L'\0' };
                for (int i = 0; i < g_driveCount; i++) {
                    if (_wcsicmp(g_driveRoots[i], root) == 0) {
                        SendMessageW(g_cmbDrive, CB_SETCURSEL, i, 0);
                        break;
                    }
                }
                const wchar_t *rel = chosen + 3;
                SetWindowTextW(g_editSubPath, rel);
                refresh_listview_paths_only();
            }
        }
        CoTaskMemFree(pidl);
    }
}

static void on_create_folders(void) {
    if (g_rowCount == 0) {
        MessageBoxW(g_hwndMain, L"Додайте хоча б одну папку до списку зліва.", L"FolderCreator", MB_OK | MB_ICONINFORMATION);
        return;
    }

    wchar_t base[512];
    get_base_path(base, 512);

    if (!create_dir_recursive(base)) {
        MessageBoxW(g_hwndMain, L"Не вдалося створити базову теку. Перевірте права доступу або обраний диск.", L"Помилка", MB_OK | MB_ICONERROR);
        return;
    }

    int created = 0;
    int failed = 0;

    for (int i = 0; i < g_rowCount; i++) {
        wchar_t rel[512], full[1024];
        sanitize_relative_path(g_rows[i].finalName, rel, 512);
        if (base[wcslen(base) - 1] == L'\\') {
            _snwprintf(full, 1023, L"%ls%ls", base, rel);
        } else {
            _snwprintf(full, 1023, L"%ls\\%ls", base, rel);
        }
        full[1023] = L'\0';

        if (create_dir_recursive(full)) {
            created++;
        } else {
            failed++;
        }
    }

    wcsncpy(g_lastCreatedPath, base, MAX_PATH * 2 - 1);
    g_lastCreatedPath[MAX_PATH * 2 - 1] = L'\0';
    EnableWindow(g_btnOpenDir, TRUE);

    wchar_t status[256];
    if (failed == 0) {
        _snwprintf(status, 255, L"Успішно створено %d папок у %ls", created, base);
        SetWindowTextW(g_lblStatus, status);
        wchar_t msg[700];
        _snwprintf(msg, 699, L"Успішно створено %d папок у:\n%ls", created, base);
        MessageBoxW(g_hwndMain, msg, L"FolderCreator — Готово", MB_OK | MB_ICONINFORMATION);
    } else {
        _snwprintf(status, 255, L"Створено %d папок, помилок: %d", created, failed);
        SetWindowTextW(g_lblStatus, status);
        wchar_t msg[700];
        _snwprintf(msg, 699, L"Створено %d папок, але %d не вдалося створити.\nШлях: %ls", created, failed, base);
        MessageBoxW(g_hwndMain, msg, L"FolderCreator — Завершено з попередженнями", MB_OK | MB_ICONWARNING);
    }
}

static void apply_edited_row_name(int rowIdx, const wchar_t *newName) {
    if (rowIdx < 0 || rowIdx >= g_rowCount) return;

    // Map rowIdx back to parsedIdx or extraIdx
    int extraStart = g_rowCount - g_extraCount;
    if (rowIdx >= extraStart) {
        int eIdx = rowIdx - extraStart;
        free(g_extraNames[eIdx]);
        g_extraNames[eIdx] = wdup(newName);
    } else {
        // Walk parsed items to find original index
        wchar_t *rawAll = get_window_text_alloc(g_editInput);
        wchar_t *trimmed = trim_ws(rawAll);
        int delimIdx = (int)SendMessageW(g_cmbDelim, CB_GETCURSEL, 0, 0);
        bool useComma = (delimIdx == 2);
        if (delimIdx == 0 && wcschr(trimmed, L',') != NULL) {
            int lineCount = 0, commaLines = 0;
            wchar_t *scan = wdup(trimmed), *ctx2 = scan, *ln = next_token(&ctx2, L"\r\n");
            while (ln) {
                wchar_t *lt = trim_ws(ln);
                if (wcslen(lt) > 0) {
                    lineCount++;
                    if (wcschr(lt, L',')) commaLines++;
                }
                ln = next_token(&ctx2, L"\r\n");
            }
            free(scan);
            if (lineCount <= 2 || commaLines == lineCount) useComma = true;
        }
        int parsedIdx = 0, visibleIdx = 0;
        wchar_t *ctx = trimmed;
        wchar_t *tok = next_token(&ctx, useComma ? L",\r\n" : L"\r\n");
        while (tok) {
            wchar_t *t = trim_ws(tok);
            if (wcslen(t) > 0) {
                bool isRem = (parsedIdx < g_removedParsedCap) ? g_removedParsed[parsedIdx] : false;
                if (!isRem) {
                    if (visibleIdx == rowIdx) {
                        set_manual_override(parsedIdx, newName);
                        break;
                    }
                    visibleIdx++;
                }
                parsedIdx++;
            }
            tok = next_token(&ctx, useComma ? L",\r\n" : L"\r\n");
        }
        free(rawAll);
    }

    free(g_rows[rowIdx].finalName);
    g_rows[rowIdx].finalName = wdup(newName);
    g_rows[rowIdx].isEdited = true;

    ListView_SetItemText(g_listPreview, rowIdx, 1, g_rows[rowIdx].finalName);

    wchar_t base[512], rel[512], full[1024];
    get_base_path(base, 512);
    sanitize_relative_path(g_rows[rowIdx].finalName, rel, 512);
    if (base[wcslen(base) - 1] == L'\\') {
        _snwprintf(full, 1023, L"%ls%ls", base, rel);
    } else {
        _snwprintf(full, 1023, L"%ls\\%ls", base, rel);
    }
    full[1023] = L'\0';
    ListView_SetItemText(g_listPreview, rowIdx, 2, full);
}

static void delete_selected_row(void) {
    if (g_selectedRow < 0 || g_selectedRow >= g_rowCount) return;
    int extraStart = g_rowCount - g_extraCount;
    if (g_selectedRow >= extraStart) {
        int eIdx = g_selectedRow - extraStart;
        free(g_extraNames[eIdx]);
        for (int i = eIdx; i < g_extraCount - 1; i++) {
            g_extraNames[i] = g_extraNames[i + 1];
        }
        g_extraCount--;
    } else {
        // Find original parsedIdx for g_selectedRow
        wchar_t *rawAll = get_window_text_alloc(g_editInput);
        wchar_t *trimmed = trim_ws(rawAll);
        int delimIdx = (int)SendMessageW(g_cmbDelim, CB_GETCURSEL, 0, 0);
        bool useComma = (delimIdx == 2);
        if (delimIdx == 0 && wcschr(trimmed, L',') != NULL) {
            int lineCount = 0, commaLines = 0;
            wchar_t *scan = wdup(trimmed), *ctx2 = scan, *ln = next_token(&ctx2, L"\r\n");
            while (ln) {
                wchar_t *lt = trim_ws(ln);
                if (wcslen(lt) > 0) {
                    lineCount++;
                    if (wcschr(lt, L',')) commaLines++;
                }
                ln = next_token(&ctx2, L"\r\n");
            }
            free(scan);
            if (lineCount <= 2 || commaLines == lineCount) useComma = true;
        }
        int parsedIdx = 0, visibleIdx = 0;
        wchar_t *ctx = trimmed;
        wchar_t *tok = next_token(&ctx, useComma ? L",\r\n" : L"\r\n");
        while (tok) {
            wchar_t *t = trim_ws(tok);
            if (wcslen(t) > 0) {
                bool isRem = (parsedIdx < g_removedParsedCap) ? g_removedParsed[parsedIdx] : false;
                if (!isRem) {
                    if (visibleIdx == g_selectedRow) {
                        set_removed_parsed(parsedIdx, true);
                        break;
                    }
                    visibleIdx++;
                }
                parsedIdx++;
            }
            tok = next_token(&ctx, useComma ? L",\r\n" : L"\r\n");
        }
        free(rawAll);
    }
    rebuild_preview();
}

static void layout_controls(int W, int H) {
    if (W < 640 || H < 460) return;

    int headerH = 52;
    int margin = 12;
    int gap = 12;
    int leftW = (int)(W * 0.39);
    if (leftW < 360) leftW = 360;
    if (leftW > 480) leftW = 480;

    int contentY = headerH + margin;
    int contentH = H - headerH - margin * 2;
    int rightX = margin + leftW + gap;
    int rightW = W - rightX - margin;

    int pad = 14;
    int lx = margin + pad;
    int lw = leftW - pad * 2;

    // Left Panel Controls
    MoveWindow(g_lblLeftHdr, lx, contentY + 12, lw, 20, TRUE);
    MoveWindow(g_cmbDelim, lx, contentY + 38, 145, 220, TRUE);
    MoveWindow(g_btnSampleList, lx + 152, contentY + 38, 72, 25, TRUE);
    MoveWindow(g_btnSampleComma, lx + 230, contentY + 38, 78, 25, TRUE);
    MoveWindow(g_btnClear, lx + lw - 74, contentY + 38, 74, 25, TRUE);

    int numSectionH = 258;
    int inputY = contentY + 72;
    int inputH = contentH - 72 - numSectionH - 14;
    if (inputH < 100) inputH = 100;
    MoveWindow(g_editInput, lx, inputY, lw, inputH, TRUE);

    int ny = inputY + inputH + 14;
    MoveWindow(g_lblNumHdr, lx, ny, lw, 20, TRUE);
    MoveWindow(g_lblNumPreview, lx, ny + 22, lw, 18, TRUE);

    MoveWindow(g_lblNumMode, lx, ny + 44, lw, 16, TRUE);
    MoveWindow(g_cmbNumMode, lx, ny + 62, lw, 220, TRUE);

    int thirdW = (lw - 16) / 3;
    MoveWindow(g_lblStart, lx, ny + 94, thirdW, 16, TRUE);
    MoveWindow(g_editStart, lx, ny + 112, thirdW, 24, TRUE);

    MoveWindow(g_lblStep, lx + thirdW + 8, ny + 94, thirdW, 16, TRUE);
    MoveWindow(g_editStep, lx + thirdW + 8, ny + 112, thirdW, 24, TRUE);

    MoveWindow(g_lblDigits, lx + (thirdW + 8) * 2, ny + 94, thirdW, 16, TRUE);
    MoveWindow(g_cmbDigits, lx + (thirdW + 8) * 2, ny + 112, thirdW, 200, TRUE);

    MoveWindow(g_lblWord, lx, ny + 144, lw, 16, TRUE);
    MoveWindow(g_editWord, lx, ny + 162, lw, 24, TRUE);

    int halfW = (lw - 10) / 2;
    MoveWindow(g_lblPos, lx, ny + 194, halfW, 16, TRUE);
    MoveWindow(g_cmbPos, lx, ny + 212, halfW, 200, TRUE);

    MoveWindow(g_lblSep, lx + halfW + 10, ny + 194, halfW, 16, TRUE);
    MoveWindow(g_cmbSep, lx + halfW + 10, ny + 212, halfW, 200, TRUE);

    // Right Panel Controls
    int rx = rightX + pad;
    int rw = rightW - pad * 2;

    MoveWindow(g_lblRightHdr, rx, contentY + 12, rw, 20, TRUE);
    MoveWindow(g_lblDrive, rx, contentY + 38, 150, 16, TRUE);
    MoveWindow(g_cmbDrive, rx, contentY + 56, 150, 220, TRUE);

    int browseW = 92;
    int subX = rx + 160;
    int subW = rw - 160 - browseW - 8;
    if (subW < 100) subW = 100;
    MoveWindow(g_lblSubPath, subX, contentY + 38, subW, 16, TRUE);
    MoveWindow(g_editSubPath, subX, contentY + 56, subW, 24, TRUE);
    MoveWindow(g_btnBrowse, rx + rw - browseW, contentY + 55, browseW, 26, TRUE);

    MoveWindow(g_lblTargetPath, rx, contentY + 88, rw, 18, TRUE);
    MoveWindow(g_lblPreviewHdr, rx, contentY + 112, rw - 290, 20, TRUE);
    MoveWindow(g_btnAddRow, rx + rw - 284, contentY + 108, 90, 25, TRUE);
    MoveWindow(g_btnDelRow, rx + rw - 188, contentY + 108, 86, 25, TRUE);
    MoveWindow(g_btnResetEdits, rx + rw - 96, contentY + 108, 96, 25, TRUE);

    int bottomBarH = 56;
    int editBarH = 34;
    int listY = contentY + 140;
    int listH = contentH - 140 - editBarH - bottomBarH - 14;
    if (listH < 120) listH = 120;

    MoveWindow(g_listPreview, rx, listY, rw, listH, TRUE);

    // Resize ListView columns cleanly
    ListView_SetColumnWidth(g_listPreview, 0, 42);
    int nameColW = rw > 520 ? 220 : 160;
    ListView_SetColumnWidth(g_listPreview, 1, nameColW);
    ListView_SetColumnWidth(g_listPreview, 2, rw - 42 - nameColW - 22);

    int editBarY = listY + listH + 8;
    MoveWindow(g_lblEditSel, rx, editBarY + 4, 155, 20, TRUE);
    MoveWindow(g_editRowName, rx + 158, editBarY, rw - 158, 24, TRUE);

    int botY = contentY + contentH - bottomBarH + 8;
    int createW = 154;
    int openW = 126;
    MoveWindow(g_lblStatus, rx, botY + 10, rw - createW - openW - 20, 22, TRUE);
    MoveWindow(g_btnOpenDir, rx + rw - createW - openW - 10, botY + 2, openW, 36, TRUE);
    MoveWindow(g_btnCreate, rx + rw - createW, botY + 2, createW, 36, TRUE);
}

static void draw_steam_button(LPDRAWITEMSTRUCT dis) {
    bool isCreate = (dis->CtlID == IDC_BTN_CREATE);
    bool isDisabled = (dis->itemState & ODS_DISABLED) != 0;
    bool isPressed = (dis->itemState & ODS_SELECTED) != 0;

    COLORREF bg = isCreate ? COL_GREEN : COL_SURFACE;
    if (isPressed) bg = isCreate ? RGB(78, 142, 36) : COL_BORDER;
    if (isDisabled) bg = RGB(28, 38, 50);

    COLORREF fg = isCreate ? RGB(255, 255, 255) : COL_CYAN;
    if (dis->CtlID == IDC_BTN_CLEAR || dis->CtlID == IDC_BTN_RESET_EDITS || dis->CtlID == IDC_BTN_DEL_ROW) {
        fg = COL_MUTED;
    }
    if (isDisabled) fg = RGB(95, 105, 118);

    HBRUSH hbr = CreateSolidBrush(bg);
    FillRect(dis->hDC, &dis->rcItem, hbr);
    DeleteObject(hbr);

    HPEN pen = CreatePen(PS_SOLID, 1, isCreate ? RGB(108, 190, 53) : COL_BORDER);
    HPEN oldPen = (HPEN)SelectObject(dis->hDC, pen);
    HBRUSH oldBr = (HBRUSH)SelectObject(dis->hDC, GetStockObject(NULL_BRUSH));
    Rectangle(dis->hDC, dis->rcItem.left, dis->rcItem.top, dis->rcItem.right, dis->rcItem.bottom);
    SelectObject(dis->hDC, oldBr);
    SelectObject(dis->hDC, oldPen);
    DeleteObject(pen);

    wchar_t text[128] = L"";
    GetWindowTextW(dis->hwndItem, text, 127);

    SetBkMode(dis->hDC, TRANSPARENT);
    SetTextColor(dis->hDC, fg);
    HFONT oldFont = (HFONT)SelectObject(dis->hDC, isCreate ? g_fontBold : g_fontUi);
    DrawTextW(dis->hDC, text, -1, &dis->rcItem, DT_CENTER | DT_VCENTER | DT_SINGLELINE);
    SelectObject(dis->hDC, oldFont);
}

static void enable_dark_titlebar(HWND hwnd) {
    HMODULE dwm = LoadLibraryW(L"dwmapi.dll");
    if (dwm) {
        typedef HRESULT (WINAPI *PFN_DwmSetWindowAttribute)(HWND, DWORD, LPCVOID, DWORD);
        PFN_DwmSetWindowAttribute fn = (PFN_DwmSetWindowAttribute)(void *)GetProcAddress(dwm, "DwmSetWindowAttribute");
        if (fn) {
            BOOL useDark = TRUE;
            // 20 = DWMWA_USE_IMMERSIVE_DARK_MODE (Win 10 2004+ / Win 11), fallback 19
            if (FAILED(fn(hwnd, 20, &useDark, sizeof(useDark)))) {
                fn(hwnd, 19, &useDark, sizeof(useDark));
            }
        }
        FreeLibrary(dwm);
    }
}

static HWND make_label(HWND parent, const wchar_t *text, HFONT font) {
    HWND h = CreateWindowExW(0, L"STATIC", text, WS_CHILD | WS_VISIBLE | SS_LEFT | SS_NOPREFIX,
        0, 0, 100, 20, parent, NULL, GetModuleHandle(NULL), NULL);
    SendMessageW(h, WM_SETFONT, (WPARAM)font, TRUE);
    return h;
}

static HWND make_button(HWND parent, const wchar_t *text, int id) {
    HWND h = CreateWindowExW(0, L"BUTTON", text, WS_CHILD | WS_VISIBLE | BS_OWNERDRAW | WS_TABSTOP,
        0, 0, 100, 28, parent, (HMENU)(INT_PTR)id, GetModuleHandle(NULL), NULL);
    SendMessageW(h, WM_SETFONT, (WPARAM)g_fontUi, TRUE);
    return h;
}

static LRESULT CALLBACK WndProc(HWND hwnd, UINT msg, WPARAM wParam, LPARAM lParam) {
    switch (msg) {
        case WM_CREATE: {
            g_hwndMain = hwnd;
            enable_dark_titlebar(hwnd);

            g_brShell = CreateSolidBrush(COL_SHELL);
            g_brCanvas = CreateSolidBrush(COL_CANVAS);
            g_brPanel = CreateSolidBrush(COL_PANEL);
            g_brWell = CreateSolidBrush(COL_WELL);
            g_brBorder = CreateSolidBrush(COL_BORDER);

            g_fontUi = CreateFontW(-14, 0, 0, 0, FW_NORMAL, FALSE, FALSE, FALSE,
                DEFAULT_CHARSET, OUT_DEFAULT_PRECIS, CLIP_DEFAULT_PRECIS, CLEARTYPE_QUALITY, DEFAULT_PITCH, L"Segoe UI");
            g_fontBold = CreateFontW(-14, 0, 0, 0, FW_BOLD, FALSE, FALSE, FALSE,
                DEFAULT_CHARSET, OUT_DEFAULT_PRECIS, CLIP_DEFAULT_PRECIS, CLEARTYPE_QUALITY, DEFAULT_PITCH, L"Segoe UI");
            g_fontTitle = CreateFontW(-19, 0, 0, 0, FW_BOLD, FALSE, FALSE, FALSE,
                DEFAULT_CHARSET, OUT_DEFAULT_PRECIS, CLIP_DEFAULT_PRECIS, CLEARTYPE_QUALITY, DEFAULT_PITCH, L"Segoe UI");
            g_fontMono = CreateFontW(-14, 0, 0, 0, FW_NORMAL, FALSE, FALSE, FALSE,
                DEFAULT_CHARSET, OUT_DEFAULT_PRECIS, CLIP_DEFAULT_PRECIS, CLEARTYPE_QUALITY, FIXED_PITCH, L"Consolas");

            HINSTANCE hInst = GetModuleHandle(NULL);

            // Left Controls
            g_lblLeftHdr = make_label(hwnd, L"1. Вхідний список папок (стовпцем або через кому)", g_fontBold);
            g_cmbDelim = CreateWindowExW(0, L"COMBOBOX", NULL, WS_CHILD | WS_VISIBLE | CBS_DROPDOWNLIST | WS_TABSTOP,
                0, 0, 140, 200, hwnd, (HMENU)IDC_CMB_DELIM, hInst, NULL);
            SendMessageW(g_cmbDelim, WM_SETFONT, (WPARAM)g_fontUi, TRUE);
            SendMessageW(g_cmbDelim, CB_ADDSTRING, 0, (LPARAM)L"Авто-режим");
            SendMessageW(g_cmbDelim, CB_ADDSTRING, 0, (LPARAM)L"Список (рядки)");
            SendMessageW(g_cmbDelim, CB_ADDSTRING, 0, (LPARAM)L"Через кому");
            SendMessageW(g_cmbDelim, CB_SETCURSEL, 0, 0);

            g_btnSampleList = make_button(hwnd, L"Список", IDC_BTN_SAMPLE_LIST);
            g_btnSampleComma = make_button(hwnd, L"Через кому", IDC_BTN_SAMPLE_COMMA);
            g_btnClear = make_button(hwnd, L"Очистити", IDC_BTN_CLEAR);

            g_editInput = CreateWindowExW(WS_EX_CLIENTEDGE, L"EDIT", NULL,
                WS_CHILD | WS_VISIBLE | WS_VSCROLL | ES_MULTILINE | ES_AUTOVSCROLL | ES_WANTRETURN | WS_TABSTOP,
                0, 0, 300, 200, hwnd, (HMENU)IDC_EDIT_INPUT, hInst, NULL);
            SendMessageW(g_editInput, WM_SETFONT, (WPARAM)g_fontMono, TRUE);

            g_lblNumHdr = make_label(hwnd, L"2. Нумерація та вибір кроку", g_fontBold);
            g_lblNumPreview = make_label(hwnd, L"Приклад: 01_Папка · 02_Папка", g_fontMono);

            g_lblNumMode = make_label(hwnd, L"Тип нумерації:", g_fontUi);
            g_cmbNumMode = CreateWindowExW(0, L"COMBOBOX", NULL, WS_CHILD | WS_VISIBLE | CBS_DROPDOWNLIST | WS_TABSTOP,
                0, 0, 300, 220, hwnd, (HMENU)IDC_CMB_NUM_MODE, hInst, NULL);
            SendMessageW(g_cmbNumMode, WM_SETFONT, (WPARAM)g_fontUi, TRUE);
            SendMessageW(g_cmbNumMode, CB_ADDSTRING, 0, (LPARAM)L"Без нумерації");
            SendMessageW(g_cmbNumMode, CB_ADDSTRING, 0, (LPARAM)L"Число з кроком (01, 02, 03...)");
            SendMessageW(g_cmbNumMode, CB_ADDSTRING, 0, (LPARAM)L"Слово + число з кроком (Етап 01...)");
            SendMessageW(g_cmbNumMode, CB_ADDSTRING, 0, (LPARAM)L"Перелік слів через кому з кроком");
            SendMessageW(g_cmbNumMode, CB_ADDSTRING, 0, (LPARAM)L"Латинські літери (A, B, C...) з кроком");
            SendMessageW(g_cmbNumMode, CB_ADDSTRING, 0, (LPARAM)L"Українські літери (А, Б, В...) з кроком");
            SendMessageW(g_cmbNumMode, CB_SETCURSEL, 1, 0);

            g_lblStart = make_label(hwnd, L"Початок:", g_fontUi);
            g_editStart = CreateWindowExW(WS_EX_CLIENTEDGE, L"EDIT", L"1",
                WS_CHILD | WS_VISIBLE | ES_NUMBER | WS_TABSTOP, 0, 0, 80, 24, hwnd, (HMENU)IDC_EDIT_START, hInst, NULL);
            SendMessageW(g_editStart, WM_SETFONT, (WPARAM)g_fontMono, TRUE);

            g_lblStep = make_label(hwnd, L"Крок:", g_fontUi);
            g_editStep = CreateWindowExW(WS_EX_CLIENTEDGE, L"EDIT", L"1",
                WS_CHILD | WS_VISIBLE | ES_NUMBER | WS_TABSTOP, 0, 0, 80, 24, hwnd, (HMENU)IDC_EDIT_STEP, hInst, NULL);
            SendMessageW(g_editStep, WM_SETFONT, (WPARAM)g_fontMono, TRUE);

            g_lblDigits = make_label(hwnd, L"Цифр:", g_fontUi);
            g_cmbDigits = CreateWindowExW(0, L"COMBOBOX", NULL, WS_CHILD | WS_VISIBLE | CBS_DROPDOWNLIST | WS_TABSTOP,
                0, 0, 80, 200, hwnd, (HMENU)IDC_CMB_DIGITS, hInst, NULL);
            SendMessageW(g_cmbDigits, WM_SETFONT, (WPARAM)g_fontMono, TRUE);
            SendMessageW(g_cmbDigits, CB_ADDSTRING, 0, (LPARAM)L"1 (1, 2)");
            SendMessageW(g_cmbDigits, CB_ADDSTRING, 0, (LPARAM)L"2 (01, 02)");
            SendMessageW(g_cmbDigits, CB_ADDSTRING, 0, (LPARAM)L"3 (001)");
            SendMessageW(g_cmbDigits, CB_ADDSTRING, 0, (LPARAM)L"4 (0001)");
            SendMessageW(g_cmbDigits, CB_SETCURSEL, 1, 0);

            g_lblWord = make_label(hwnd, L"Слово або слова через кому:", g_fontUi);
            g_editWord = CreateWindowExW(WS_EX_CLIENTEDGE, L"EDIT", L"Етап",
                WS_CHILD | WS_VISIBLE | ES_AUTOHSCROLL | WS_TABSTOP, 0, 0, 300, 24, hwnd, (HMENU)IDC_EDIT_WORD, hInst, NULL);
            SendMessageW(g_editWord, WM_SETFONT, (WPARAM)g_fontUi, TRUE);

            g_lblPos = make_label(hwnd, L"Позиція:", g_fontUi);
            g_cmbPos = CreateWindowExW(0, L"COMBOBOX", NULL, WS_CHILD | WS_VISIBLE | CBS_DROPDOWNLIST | WS_TABSTOP,
                0, 0, 140, 200, hwnd, (HMENU)IDC_CMB_POS, hInst, NULL);
            SendMessageW(g_cmbPos, WM_SETFONT, (WPARAM)g_fontUi, TRUE);
            SendMessageW(g_cmbPos, CB_ADDSTRING, 0, (LPARAM)L"На початку (Префікс)");
            SendMessageW(g_cmbPos, CB_ADDSTRING, 0, (LPARAM)L"В кінці (Суфікс)");
            SendMessageW(g_cmbPos, CB_SETCURSEL, 0, 0);

            g_lblSep = make_label(hwnd, L"Розділювач:", g_fontUi);
            g_cmbSep = CreateWindowExW(0, L"COMBOBOX", NULL, WS_CHILD | WS_VISIBLE | CBS_DROPDOWNLIST | WS_TABSTOP,
                0, 0, 140, 200, hwnd, (HMENU)IDC_CMB_SEP, hInst, NULL);
            SendMessageW(g_cmbSep, WM_SETFONT, (WPARAM)g_fontMono, TRUE);
            SendMessageW(g_cmbSep, CB_ADDSTRING, 0, (LPARAM)L"_ (підкреслення)");
            SendMessageW(g_cmbSep, CB_ADDSTRING, 0, (LPARAM)L"- (дефіс)");
            SendMessageW(g_cmbSep, CB_ADDSTRING, 0, (LPARAM)L"пробіл");
            SendMessageW(g_cmbSep, CB_ADDSTRING, 0, (LPARAM)L". (крапка)");
            SendMessageW(g_cmbSep, CB_SETCURSEL, 0, 0);

            // Right Controls
            g_lblRightHdr = make_label(hwnd, L"3. Вибір диска Windows та попередній перегляд", g_fontBold);
            g_lblDrive = make_label(hwnd, L"Диск Windows:", g_fontUi);
            g_cmbDrive = CreateWindowExW(0, L"COMBOBOX", NULL, WS_CHILD | WS_VISIBLE | CBS_DROPDOWNLIST | WS_TABSTOP,
                0, 0, 150, 220, hwnd, (HMENU)IDC_CMB_DRIVE, hInst, NULL);
            SendMessageW(g_cmbDrive, WM_SETFONT, (WPARAM)g_fontMono, TRUE);

            g_lblSubPath = make_label(hwnd, L"Тека на диску (шлях):", g_fontUi);
            g_editSubPath = CreateWindowExW(WS_EX_CLIENTEDGE, L"EDIT", L"Projects\\2026",
                WS_CHILD | WS_VISIBLE | ES_AUTOHSCROLL | WS_TABSTOP, 0, 0, 280, 24, hwnd, (HMENU)IDC_EDIT_SUBPATH, hInst, NULL);
            SendMessageW(g_editSubPath, WM_SETFONT, (WPARAM)g_fontMono, TRUE);

            g_btnBrowse = make_button(hwnd, L"Огляд...", IDC_BTN_BROWSE);
            g_lblTargetPath = make_label(hwnd, L"Цільовий шлях:", g_fontMono);

            g_lblPreviewHdr = make_label(hwnd, L"Попередній перегляд (клікніть для редагування назви)", g_fontBold);
            g_btnAddRow = make_button(hwnd, L"+ Додати", IDC_BTN_ADD_ROW);
            g_btnDelRow = make_button(hwnd, L"Видалити", IDC_BTN_DEL_ROW);
            g_btnResetEdits = make_button(hwnd, L"Скинути", IDC_BTN_RESET_EDITS);

            g_listPreview = CreateWindowExW(WS_EX_CLIENTEDGE, WC_LISTVIEWW, NULL,
                WS_CHILD | WS_VISIBLE | LVS_REPORT | LVS_SINGLESEL | LVS_SHOWSELALWAYS | LVS_EDITLABELS | WS_TABSTOP,
                0, 0, 500, 300, hwnd, (HMENU)IDC_LIST_PREVIEW, hInst, NULL);
            SendMessageW(g_listPreview, WM_SETFONT, (WPARAM)g_fontMono, TRUE);
            ListView_SetExtendedListViewStyle(g_listPreview, LVS_EX_FULLROWSELECT | LVS_EX_GRIDLINES | LVS_EX_DOUBLEBUFFER);
            ListView_SetBkColor(g_listPreview, COL_WELL);
            ListView_SetTextBkColor(g_listPreview, COL_WELL);
            ListView_SetTextColor(g_listPreview, COL_TEXT);

            LVCOLUMNW col = {0};
            col.mask = LVCF_TEXT | LVCF_WIDTH;
            col.pszText = L"#";
            col.cx = 42;
            ListView_InsertColumn(g_listPreview, 0, &col);
            col.pszText = L"Назва папки";
            col.cx = 210;
            ListView_InsertColumn(g_listPreview, 1, &col);
            col.pszText = L"Повний шлях на диску";
            col.cx = 360;
            ListView_InsertColumn(g_listPreview, 2, &col);

            g_lblEditSel = make_label(hwnd, L"Редагувати вибрану:", g_fontUi);
            g_editRowName = CreateWindowExW(WS_EX_CLIENTEDGE, L"EDIT", L"",
                WS_CHILD | WS_VISIBLE | ES_AUTOHSCROLL | WS_TABSTOP, 0, 0, 300, 24, hwnd, (HMENU)IDC_EDIT_ROW_NAME, hInst, NULL);
            SendMessageW(g_editRowName, WM_SETFONT, (WPARAM)g_fontMono, TRUE);
            EnableWindow(g_editRowName, FALSE);

            g_lblStatus = make_label(hwnd, L"Готово до створення", g_fontUi);
            g_btnOpenDir = make_button(hwnd, L"Відкрити теку", IDC_BTN_OPEN_DIR);
            EnableWindow(g_btnOpenDir, FALSE);
            g_btnCreate = make_button(hwnd, L"Створити", IDC_BTN_CREATE);

            populate_windows_drives();

            g_suppressEvents = true;
            SetWindowTextW(g_editInput,
                L"Документи\r\nФото_зйомка\r\nВідео_оригінали\r\nМонтаж\r\nГрафіка_і_титри\r\nАудіо_доріжки\r\nФінальний_рендер");
            g_suppressEvents = false;

            rebuild_preview();

            RECT rc;
            GetClientRect(hwnd, &rc);
            layout_controls(rc.right - rc.left, rc.bottom - rc.top);
            return 0;
        }

        case WM_SIZE: {
            layout_controls(LOWORD(lParam), HIWORD(lParam));
            InvalidateRect(hwnd, NULL, FALSE);
            return 0;
        }

        case WM_ERASEBKGND: {
            HDC hdc = (HDC)wParam;
            RECT rc;
            GetClientRect(hwnd, &rc);
            FillRect(hdc, &rc, g_brCanvas);
            return 1;
        }

        case WM_PAINT: {
            PAINTSTRUCT ps;
            HDC hdc = BeginPaint(hwnd, &ps);
            RECT rc;
            GetClientRect(hwnd, &rc);
            int W = rc.right - rc.left;
            int H = rc.bottom - rc.top;

            // Top Steam Shell Bar
            RECT hdr = {0, 0, W, 52};
            FillRect(hdc, &hdr, g_brShell);

            RECT hdrLine = {0, 51, W, 52};
            FillRect(hdc, &hdrLine, g_brBorder);

            SetBkMode(hdc, TRANSPARENT);
            HFONT oldF = (HFONT)SelectObject(hdc, g_fontTitle);
            SetTextColor(hdc, COL_TEXT);
            RECT rBrand = {16, 12, 220, 40};
            DrawTextW(hdc, L"FOLDERCREATOR", -1, &rBrand, DT_LEFT | DT_VCENTER | DT_SINGLELINE);

            SelectObject(hdc, g_fontUi);
            SetTextColor(hdc, COL_CYAN);
            RECT rSub = {190, 14, 460, 40};
            DrawTextW(hdc, L"Portable Windows Edition", -1, &rSub, DT_LEFT | DT_VCENTER | DT_SINGLELINE);
            SelectObject(hdc, oldF);

            // Left and Right Steam Panels
            int margin = 12, gap = 12, headerH = 52;
            int leftW = (int)(W * 0.39);
            if (leftW < 360) leftW = 360;
            if (leftW > 480) leftW = 480;

            int contentY = headerH + margin;
            int contentH = H - headerH - margin * 2;
            int rightX = margin + leftW + gap;
            int rightW = W - rightX - margin;

            RECT rLeft = {margin, contentY, margin + leftW, contentY + contentH};
            RECT rRight = {rightX, contentY, rightX + rightW, contentY + contentH};

            FillRect(hdc, &rLeft, g_brPanel);
            FrameRect(hdc, &rLeft, g_brBorder);

            FillRect(hdc, &rRight, g_brPanel);
            FrameRect(hdc, &rRight, g_brBorder);

            // Bottom Action Bar inside Right Panel
            RECT rBot = {rightX + 1, contentY + contentH - 56, rightX + rightW - 1, contentY + contentH - 1};
            FillRect(hdc, &rBot, g_brShell);

            EndPaint(hwnd, &ps);
            return 0;
        }

        case WM_DRAWITEM: {
            LPDRAWITEMSTRUCT dis = (LPDRAWITEMSTRUCT)lParam;
            if (dis->CtlType == ODT_BUTTON) {
                draw_steam_button(dis);
                return TRUE;
            }
            break;
        }

        case WM_CTLCOLORSTATIC: {
            HDC hdc = (HDC)wParam;
            HWND ctl = (HWND)lParam;
            SetBkMode(hdc, TRANSPARENT);
            if (ctl == g_lblLeftHdr || ctl == g_lblNumHdr || ctl == g_lblRightHdr || ctl == g_lblPreviewHdr) {
                SetTextColor(hdc, COL_TEXT);
                return (LRESULT)g_brPanel;
            }
            if (ctl == g_lblNumPreview || ctl == g_lblTargetPath) {
                SetTextColor(hdc, COL_CYAN);
                return (LRESULT)g_brPanel;
            }
            if (ctl == g_lblStatus) {
                SetTextColor(hdc, COL_CYAN);
                return (LRESULT)g_brShell;
            }
            SetTextColor(hdc, COL_MUTED);
            return (LRESULT)g_brPanel;
        }

        case WM_CTLCOLOREDIT:
        case WM_CTLCOLORLISTBOX: {
            HDC hdc = (HDC)wParam;
            SetTextColor(hdc, COL_TEXT);
            SetBkColor(hdc, COL_WELL);
            return (LRESULT)g_brWell;
        }

        case WM_NOTIFY: {
            LPNMHDR nm = (LPNMHDR)lParam;
            if (nm->idFrom == IDC_LIST_PREVIEW) {
                if (nm->code == LVN_ITEMCHANGED) {
                    LPNMLISTVIEW pnmv = (LPNMLISTVIEW)lParam;
                    if ((pnmv->uNewState & LVIS_SELECTED) && pnmv->iItem >= 0 && pnmv->iItem < g_rowCount) {
                        g_selectedRow = pnmv->iItem;
                        g_suppressEvents = true;
                        SetWindowTextW(g_editRowName, g_rows[g_selectedRow].finalName);
                        EnableWindow(g_editRowName, TRUE);
                        EnableWindow(g_btnDelRow, TRUE);
                        g_suppressEvents = false;
                    }
                } else if (nm->code == NM_DBLCLK) {
                    LPNMITEMACTIVATE pia = (LPNMITEMACTIVATE)lParam;
                    if (pia->iItem >= 0) {
                        g_selectedRow = pia->iItem;
                        SetFocus(g_editRowName);
                        SendMessageW(g_editRowName, EM_SETSEL, 0, -1);
                    }
                } else if (nm->code == LVN_ENDLABELEDITW) {
                    NMLVDISPINFOW *di = (NMLVDISPINFOW *)lParam;
                    if (di->item.pszText && wcslen(trim_ws(di->item.pszText)) > 0) {
                        apply_edited_row_name(di->item.iItem, trim_ws(di->item.pszText));
                        g_suppressEvents = true;
                        SetWindowTextW(g_editRowName, g_rows[di->item.iItem].finalName);
                        g_suppressEvents = false;
                        return TRUE;
                    }
                    return FALSE;
                }
            }
            break;
        }

        case WM_COMMAND: {
            int id = LOWORD(wParam);
            int code = HIWORD(wParam);
            if (g_suppressEvents) break;

            if (id == IDC_EDIT_INPUT && code == EN_CHANGE) {
                clear_manual_state();
                rebuild_preview();
            } else if ((id == IDC_CMB_DELIM || id == IDC_CMB_NUM_MODE || id == IDC_CMB_DIGITS ||
                        id == IDC_CMB_POS || id == IDC_CMB_SEP) && code == CBN_SELCHANGE) {
                if (id == IDC_CMB_NUM_MODE) {
                    int m = (int)SendMessageW(g_cmbNumMode, CB_GETCURSEL, 0, 0);
                    wchar_t *curr = get_window_text_alloc(g_editWord);
                    if (m == 3 && wcschr(curr, L',') == NULL) {
                        g_suppressEvents = true;
                        SetWindowTextW(g_editWord, L"Січень, Лютий, Березень, Квітень, Травень, Червень");
                        g_suppressEvents = false;
                    } else if (m == 2 && wcschr(curr, L',') != NULL) {
                        g_suppressEvents = true;
                        SetWindowTextW(g_editWord, L"Етап");
                        g_suppressEvents = false;
                    }
                    free(curr);
                }
                rebuild_preview();
            } else if ((id == IDC_EDIT_START || id == IDC_EDIT_STEP || id == IDC_EDIT_WORD) && code == EN_CHANGE) {
                rebuild_preview();
            } else if (id == IDC_CMB_DRIVE && code == CBN_SELCHANGE) {
                refresh_listview_paths_only();
            } else if (id == IDC_EDIT_SUBPATH && code == EN_CHANGE) {
                refresh_listview_paths_only();
            } else if (id == IDC_EDIT_ROW_NAME && code == EN_CHANGE) {
                if (g_selectedRow >= 0 && g_selectedRow < g_rowCount) {
                    wchar_t *txt = get_window_text_alloc(g_editRowName);
                    apply_edited_row_name(g_selectedRow, txt);
                    free(txt);
                }
            } else if (id == IDC_BTN_SAMPLE_LIST) {
                clear_manual_state();
                g_suppressEvents = true;
                SendMessageW(g_cmbDelim, CB_SETCURSEL, 0, 0);
                SetWindowTextW(g_editInput,
                    L"Документи\r\nФото_зйомка\r\nВідео_оригінали\r\nМонтаж\r\nГрафіка_і_титри\r\nАудіо_доріжки\r\nФінальний_рендер");
                g_suppressEvents = false;
                rebuild_preview();
            } else if (id == IDC_BTN_SAMPLE_COMMA) {
                clear_manual_state();
                g_suppressEvents = true;
                SendMessageW(g_cmbDelim, CB_SETCURSEL, 0, 0);
                SetWindowTextW(g_editInput,
                    L"Бриф, Дослідження, Концепти, Дизайн_Головної, Типографіка, Брендбук, Файли_друку, Веб_експорт");
                g_suppressEvents = false;
                rebuild_preview();
            } else if (id == IDC_BTN_CLEAR) {
                clear_manual_state();
                g_suppressEvents = true;
                SetWindowTextW(g_editInput, L"");
                g_suppressEvents = false;
                rebuild_preview();
            } else if (id == IDC_BTN_BROWSE) {
                on_browse_folder();
            } else if (id == IDC_BTN_ADD_ROW) {
                wchar_t **next = (wchar_t **)realloc(g_extraNames, (g_extraCount + 1) * sizeof(wchar_t *));
                if (next) {
                    g_extraNames = next;
                    wchar_t defName[64];
                    _snwprintf(defName, 63, L"Нова_папка_%02d", g_rowCount + 1);
                    g_extraNames[g_extraCount++] = wdup(defName);
                    g_selectedRow = g_rowCount;
                    rebuild_preview();
                    SetFocus(g_editRowName);
                    SendMessageW(g_editRowName, EM_SETSEL, 0, -1);
                }
            } else if (id == IDC_BTN_DEL_ROW) {
                delete_selected_row();
            } else if (id == IDC_BTN_RESET_EDITS) {
                clear_manual_state();
                rebuild_preview();
            } else if (id == IDC_BTN_OPEN_DIR) {
                if (wcslen(g_lastCreatedPath) > 0) {
                    ShellExecuteW(hwnd, L"open", g_lastCreatedPath, NULL, NULL, SW_SHOWNORMAL);
                }
            } else if (id == IDC_BTN_CREATE) {
                on_create_folders();
            }
            break;
        }

        case WM_DESTROY: {
            free_rows();
            clear_manual_state();
            DeleteObject(g_brShell);
            DeleteObject(g_brCanvas);
            DeleteObject(g_brPanel);
            DeleteObject(g_brWell);
            DeleteObject(g_brBorder);
            DeleteObject(g_fontUi);
            DeleteObject(g_fontBold);
            DeleteObject(g_fontTitle);
            DeleteObject(g_fontMono);
            PostQuitMessage(0);
            return 0;
        }
    }
    return DefWindowProcW(hwnd, msg, wParam, lParam);
}

int WINAPI wWinMain(HINSTANCE hInstance, HINSTANCE hPrevInstance, LPWSTR lpCmdLine, int nCmdShow) {
    (void)hPrevInstance;
    (void)lpCmdLine;

    CoInitializeEx(NULL, COINIT_APARTMENTTHREADED);

    INITCOMMONCONTROLSEX icc = { sizeof(icc), ICC_LISTVIEW_CLASSES | ICC_STANDARD_CLASSES };
    InitCommonControlsEx(&icc);

    WNDCLASSEXW wc = {0};
    wc.cbSize = sizeof(wc);
    wc.lpfnWndProc = WndProc;
    wc.hInstance = hInstance;
    wc.hIcon = LoadIconW(hInstance, MAKEINTRESOURCEW(1));
    wc.hIconSm = LoadIconW(hInstance, MAKEINTRESOURCEW(1));
    wc.hCursor = LoadCursorW(NULL, IDC_ARROW);
    wc.hbrBackground = NULL;
    wc.lpszClassName = L"FolderCreatorSteamWin32";
    RegisterClassExW(&wc);

    HWND hwnd = CreateWindowExW(
        0,
        L"FolderCreatorSteamWin32",
        L"FolderCreator Portable — Масове створення папок у Windows",
        WS_OVERLAPPEDWINDOW | WS_CLIPCHILDREN,
        CW_USEDEFAULT, CW_USEDEFAULT, 1140, 720,
        NULL, NULL, hInstance, NULL
    );

    ShowWindow(hwnd, nCmdShow);
    UpdateWindow(hwnd);

    MSG msg;
    while (GetMessageW(&msg, NULL, 0, 0)) {
        if (!IsDialogMessageW(hwnd, &msg)) {
            TranslateMessage(&msg);
            DispatchMessageW(&msg);
        }
    }

    CoUninitialize();
    return (int)msg.wParam;
}
