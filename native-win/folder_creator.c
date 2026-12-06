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
#include <commdlg.h>
#include <shlobj.h>
#include <shellapi.h>
#include <winhttp.h>
#include <ctype.h>
#include <wchar.h>
#include <wctype.h>
#include <stdlib.h>
#include <stdio.h>
#include <stdbool.h>

#define APP_VERSION             L"1.0.18-beta.2"
#define APP_IS_BETA             true
#define APP_CHANNEL_UK          L"Бета"
#define APP_CHANNEL_EN          L"Beta"
#define APP_LAST_UPDATED        L"06.12.2026, 02:26"
#define APP_DEVELOPER           L"Developed by Artem Leonidovych"
#define OFFICIAL_GH_REPO        L"ArtemLeonidovich/Folder-CREATTOR"
#define SHARED_APP_HOST         L"ais-pre-jffvusxiawrt6tpswe5lg4-683879644881.europe-west1.run.app"
#define WM_APP_UPD_DONE         (WM_APP + 1)
#define WM_APP_MANUAL_UPD_DONE  (WM_APP + 2)
#define WM_APP_APPLY_UPD_DONE   (WM_APP + 3)
#define WM_APP_COL_REORDER      (WM_APP + 4)
#define WM_APP_OCR_DONE         (WM_APP + 5)

#define MAX_NUM_LAYERS          12
#define SEG_FOLDER              0
#define SEG_DRAFT               (-1)

#define LOGO_SM_W         72
#define LOGO_SM_H         62
#define LOGO_CARD_W       176
#define LOGO_CARD_H       152

// Dynamic Theme Palette (0 = Темна [default], 1 = Світла, 2 = Тема Windows)
static int      g_themeMode     = 0;
static COLORREF g_colShell      = RGB(23, 26, 33);
static COLORREF g_colCanvas     = RGB(27, 40, 56);
static COLORREF g_colLeftPanel  = RGB(22, 32, 45);
static COLORREF g_colRightPanel = RGB(22, 32, 45);
static COLORREF g_colSurface    = RGB(32, 47, 66);
static COLORREF g_colWell       = RGB(14, 20, 27);
static COLORREF g_colBorder     = RGB(42, 71, 94);
static COLORREF g_colCyan       = RGB(102, 192, 244);
static COLORREF g_colBlue       = RGB(26, 159, 255);
static COLORREF g_colGreen      = RGB(91, 163, 43);
static COLORREF g_colText       = RGB(243, 244, 246);
static COLORREF g_colMuted      = RGB(172, 178, 184);

static int g_uiScale = 100; // 85, 100, 115, 130
static int g_lang = 0;      // 0 = UA, 1 = EN
static bool g_autoUpdate = true;
static bool g_useBeta = true;
static wchar_t g_iniPath[MAX_PATH] = L"";
static HBITMAP g_bmpLogoSm = NULL;
static HBITMAP g_bmpLogoCard = NULL;
static HWND s_hwndSettings = NULL;

#define LSTR(uk, en) (g_lang == 1 ? (en) : (uk))

#define IDT_BRAND_HOLD 10
#define IDT_BRAND_ANIM 11
static int g_brandIdx = 0;      // 0 = FolderCreator, 1 = ПапкоСтворювач
static int g_brandAlpha = 255;  // 0..255
static int g_brandPhase = 0;    // 0 = idle, 1 = fading out, 2 = fading in

// Control IDs
enum {
    IDC_BTN_LANG_UK = 88,
    IDC_BTN_LANG_EN = 89,
    IDC_BTN_SETTINGS = 90,

    IDC_CMB_DELIM = 101,
    IDC_BTN_SAMPLE_LIST,
    IDC_BTN_SAMPLE_COMMA,
    IDC_BTN_CLEAR,
    IDC_BTN_OCR_IMG,
    IDC_EDIT_INPUT,

    IDC_CMB_NUM_MODE,
    IDC_BTN_ADD_LAYER,
    IDC_CMB_LAYERS,
    IDC_BTN_DEL_LAYER,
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
    IDC_BTN_CREATE,

    // Settings Dialog IDs
    IDC_ACC_INTERFACE = 301,
    IDC_ACC_UPDATE,
    IDC_SET_SCALE,
    IDC_SET_THEME,
    IDC_SET_COL_SHELL,
    IDC_SET_COL_CANVAS,
    IDC_SET_COL_LEFT,
    IDC_SET_COL_RIGHT,
    IDC_SET_COL_WELL,
    IDC_SET_COL_CYAN,
    IDC_SET_COL_GREEN,
    IDC_SET_RESET,
    IDC_SET_AUTO_UPD,
    IDC_SET_USE_BETA,
    IDC_UPD_CHECK,
    IDC_UPD_STATUS,
    IDC_UPD_APPLY,
    IDC_SET_OK
};

typedef struct {
    wchar_t *raw;
    wchar_t *folderName;
    wchar_t *finalName;
    int parsedIdx;
    int seqIndex;
    bool isEdited;
    bool isExtra;
} FolderRow;

typedef struct {
    int id;
    int mode;       // 1..6 (1=num, 2=static_word, 3=word+num, 4=word_list, 5=latin, 6=ukr)
    int startNum;
    int step;
    int digits;     // 1..4
    wchar_t word[256];
    int pos;        // 0=prefix, 1=suffix
    int sepIdx;     // 0="_", 1="-", 2=" ", 3=". "
} NumLayer;

// Global State
static HWND g_hwndMain = NULL;
static HFONT g_fontUi = NULL;
static HFONT g_fontBold = NULL;
static HFONT g_fontTitle = NULL;
static HFONT g_fontMono = NULL;

static HBRUSH g_brShell = NULL;
static HBRUSH g_brCanvas = NULL;
static HBRUSH g_brLeftPanel = NULL;
static HBRUSH g_brRightPanel = NULL;
static HBRUSH g_brWell = NULL;
static HBRUSH g_brBorder = NULL;

// Top Bar Buttons
static HWND g_btnLangUk, g_btnLangEn, g_btnSettings;

// Left controls
static HWND g_lblLeftHdr, g_cmbDelim, g_btnSampleList, g_btnSampleComma, g_btnClear, g_btnOcrImg, g_editInput;
static HWND g_lblNumHdr, g_lblNumMode, g_cmbNumMode, g_btnAddLayer;
static HWND g_lblLayers, g_cmbLayers, g_btnDelLayer;
static HWND g_lblStart, g_editStart, g_lblStep, g_editStep, g_lblDigits, g_cmbDigits;
static HWND g_lblWord, g_editWord, g_lblPos, g_cmbPos, g_lblSep, g_cmbSep;
static HWND g_lblNumPreview;

// Multi-layer numbering state & column ordering
static NumLayer g_layers[MAX_NUM_LAYERS];
static int g_layerCount = 0;
static int g_nextLayerId = 1;
static int g_segOrder[MAX_NUM_LAYERS + 2] = { SEG_FOLDER };
static int g_segOrderCount = 1;
static int g_lastColOrder[MAX_NUM_LAYERS + 2];
static int g_lastColOrderCount = -1;
static WNDPROC g_origListProc = NULL;
static WNDPROC g_origEditInputProc = NULL;
static bool g_ocrRunning = false;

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

// Cached offscreen DC/bitmap for zero-allocation brand animation repaints
static HDC g_brandMemDc = NULL;
static HBITMAP g_brandMemBmp = NULL;
static int g_brandBmpW = 0;
static int g_brandBmpH = 0;

// Forward declarations
static void layout_controls(int W, int H);
static void rebuild_fonts_and_brushes(void);
static void apply_fonts_to_all(void);
static void rebuild_preview(void);
static void apply_language_to_ui(void);

static int sc(int px) {
    return (px * g_uiScale + 50) / 100;
}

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

// INI Portable Config Persistence
static void init_ini_path(void) {
    GetModuleFileNameW(NULL, g_iniPath, MAX_PATH - 1);
    wchar_t *dot = wcsrchr(g_iniPath, L'.');
    if (dot) {
        wcscpy(dot, L".ini");
    } else {
        wcscat(g_iniPath, L".ini");
    }
}

static void apply_theme_preset(int mode) {
    if (mode < 0 || mode > 2) mode = 0;
    g_themeMode = mode;
    if (mode == 1) {
        // Світла тема
        g_colShell      = RGB(232, 238, 245);
        g_colCanvas     = RGB(244, 247, 251);
        g_colLeftPanel  = RGB(255, 255, 255);
        g_colRightPanel = RGB(255, 255, 255);
        g_colSurface    = RGB(226, 232, 240);
        g_colWell       = RGB(248, 250, 252);
        g_colBorder     = RGB(203, 213, 225);
        g_colCyan       = RGB(2, 132, 199);
        g_colBlue       = RGB(2, 132, 199);
        g_colGreen      = RGB(22, 163, 74);
        g_colText       = RGB(15, 23, 42);
        g_colMuted      = RGB(71, 85, 105);
    } else if (mode == 2) {
        // Тема Windows
        g_colShell      = RGB(230, 233, 238);
        g_colCanvas     = RGB(243, 243, 243);
        g_colLeftPanel  = RGB(255, 255, 255);
        g_colRightPanel = RGB(255, 255, 255);
        g_colSurface    = RGB(229, 231, 235);
        g_colWell       = RGB(249, 250, 251);
        g_colBorder     = RGB(199, 205, 214);
        g_colCyan       = RGB(0, 103, 192);
        g_colBlue       = RGB(0, 103, 192);
        g_colGreen      = RGB(16, 124, 16);
        g_colText       = RGB(17, 24, 39);
        g_colMuted      = RGB(55, 65, 81);
    } else {
        // Темна тема (за замовчуванням)
        g_colShell      = RGB(23, 26, 33);
        g_colCanvas     = RGB(27, 40, 56);
        g_colLeftPanel  = RGB(22, 32, 45);
        g_colRightPanel = RGB(22, 32, 45);
        g_colSurface    = RGB(32, 47, 66);
        g_colWell       = RGB(14, 20, 27);
        g_colBorder     = RGB(42, 71, 94);
        g_colCyan       = RGB(102, 192, 244);
        g_colBlue       = RGB(26, 159, 255);
        g_colGreen      = RGB(91, 163, 43);
        g_colText       = RGB(243, 244, 246);
        g_colMuted      = RGB(172, 178, 184);
    }
}

static void save_ini_settings(void) {
    if (!g_iniPath[0]) return;
    wchar_t buf[64];
    _snwprintf(buf, 63, L"%d", g_themeMode);
    WritePrivateProfileStringW(L"Settings", L"ThemeMode", buf, g_iniPath);
    _snwprintf(buf, 63, L"%d", g_uiScale);
    WritePrivateProfileStringW(L"Settings", L"Scale", buf, g_iniPath);
    _snwprintf(buf, 63, L"%d", g_lang);
    WritePrivateProfileStringW(L"Settings", L"Language", buf, g_iniPath);
    WritePrivateProfileStringW(L"Settings", L"AutoUpdate", g_autoUpdate ? L"1" : L"0", g_iniPath);
    WritePrivateProfileStringW(L"Settings", L"UseBeta", g_useBeta ? L"1" : L"0", g_iniPath);

    struct { const wchar_t *k; COLORREF c; } cols[] = {
        { L"ColShell", g_colShell },
        { L"ColCanvas", g_colCanvas },
        { L"ColLeftPanel", g_colLeftPanel },
        { L"ColRightPanel", g_colRightPanel },
        { L"ColSurface", g_colSurface },
        { L"ColWell", g_colWell },
        { L"ColBorder", g_colBorder },
        { L"ColCyan", g_colCyan },
        { L"ColBlue", g_colBlue },
        { L"ColGreen", g_colGreen },
        { L"ColText", g_colText },
        { L"ColMuted", g_colMuted },
    };
    for (int i = 0; i < (int)(sizeof(cols) / sizeof(cols[0])); i++) {
        _snwprintf(buf, 63, L"%u", (unsigned int)cols[i].c);
        WritePrivateProfileStringW(L"Settings", cols[i].k, buf, g_iniPath);
    }
}

static void load_ini_settings(void) {
    if (!g_iniPath[0]) return;
    int tm = GetPrivateProfileIntW(L"Settings", L"ThemeMode", 0, g_iniPath);
    apply_theme_preset(tm);

    int s = GetPrivateProfileIntW(L"Settings", L"Scale", 100, g_iniPath);
    if (s >= 80 && s <= 150) g_uiScale = s;

    int lang = GetPrivateProfileIntW(L"Settings", L"Language", 0, g_iniPath);
    g_lang = (lang == 1) ? 1 : 0;

    g_autoUpdate = GetPrivateProfileIntW(L"Settings", L"AutoUpdate", 1, g_iniPath) != 0;
    g_useBeta = GetPrivateProfileIntW(L"Settings", L"UseBeta", 1, g_iniPath) != 0;

    g_colShell      = (COLORREF)GetPrivateProfileIntW(L"Settings", L"ColShell",      (int)g_colShell,      g_iniPath);
    g_colCanvas     = (COLORREF)GetPrivateProfileIntW(L"Settings", L"ColCanvas",     (int)g_colCanvas,     g_iniPath);
    g_colLeftPanel  = (COLORREF)GetPrivateProfileIntW(L"Settings", L"ColLeftPanel",  (int)g_colLeftPanel,  g_iniPath);
    g_colRightPanel = (COLORREF)GetPrivateProfileIntW(L"Settings", L"ColRightPanel", (int)g_colRightPanel, g_iniPath);
    g_colSurface    = (COLORREF)GetPrivateProfileIntW(L"Settings", L"ColSurface",    (int)g_colSurface,    g_iniPath);
    g_colWell       = (COLORREF)GetPrivateProfileIntW(L"Settings", L"ColWell",       (int)g_colWell,       g_iniPath);
    g_colBorder     = (COLORREF)GetPrivateProfileIntW(L"Settings", L"ColBorder",     (int)g_colBorder,     g_iniPath);
    g_colCyan       = (COLORREF)GetPrivateProfileIntW(L"Settings", L"ColCyan",       (int)g_colCyan,       g_iniPath);
    g_colBlue       = (COLORREF)GetPrivateProfileIntW(L"Settings", L"ColBlue",       (int)g_colBlue,       g_iniPath);
    g_colGreen      = (COLORREF)GetPrivateProfileIntW(L"Settings", L"ColGreen",      (int)g_colGreen,      g_iniPath);
    g_colText       = (COLORREF)GetPrivateProfileIntW(L"Settings", L"ColText",       (int)g_colText,       g_iniPath);
    g_colMuted      = (COLORREF)GetPrivateProfileIntW(L"Settings", L"ColMuted",      (int)g_colMuted,      g_iniPath);
}

static void free_rows(void) {
    for (int i = 0; i < g_rowCount; i++) {
        free(g_rows[i].raw);
        free(g_rows[i].folderName);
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

static void add_row(const wchar_t *raw, const wchar_t *folderName, const wchar_t *finalName,
                    int parsedIdx, int seqIndex, bool isEdited, bool isExtra) {
    if (g_rowCount >= g_rowCap) {
        int nextCap = g_rowCap == 0 ? 32 : g_rowCap * 2;
        FolderRow *next = (FolderRow *)realloc(g_rows, nextCap * sizeof(FolderRow));
        if (!next) return;
        g_rows = next;
        g_rowCap = nextCap;
    }
    g_rows[g_rowCount].raw = wdup(raw);
    g_rows[g_rowCount].folderName = wdup(folderName);
    g_rows[g_rowCount].finalName = wdup(finalName);
    g_rows[g_rowCount].parsedIdx = parsedIdx;
    g_rows[g_rowCount].seqIndex = seqIndex;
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
        wcsncpy(out, LSTR(L"Нова_папка", L"New_Folder"), outCap - 1);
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
        wcsncpy(out, LSTR(L"Нова_папка", L"New_Folder"), outCap - 1);
        out[outCap - 1] = L'\0';
    }
}

static void get_base_path(wchar_t *out, size_t outCap) {
    int drvIdx = (int)SendMessageW(g_cmbDrive, CB_GETCURSEL, 0, 0);
    const wchar_t *drv = (drvIdx >= 0 && drvIdx < g_driveCount) ? g_driveRoots[drvIdx] : L"C:\\";

    wchar_t subRaw[512] = L"";
    GetWindowTextW(g_editSubPath, subRaw, 511);

    wchar_t subClean[512] = L"";
    wchar_t *p = subRaw;
    if (iswalpha(p[0]) && p[1] == L':' && (p[2] == L'\\' || p[2] == L'/')) {
        p += 3;
    }
    while (*p == L'\\' || *p == L'/') p++;

    sanitize_relative_path(p, subClean, 512);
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

static void read_draft_layer(NumLayer *out) {
    memset(out, 0, sizeof(*out));
    out->id = SEG_DRAFT;
    out->mode = (int)SendMessageW(g_cmbNumMode, CB_GETCURSEL, 0, 0);
    out->startNum = parse_int_from_edit(g_editStart, 1);
    out->step = parse_int_from_edit(g_editStep, 1);
    if (out->step < 1) out->step = 1;
    int digitsIdx = (int)SendMessageW(g_cmbDigits, CB_GETCURSEL, 0, 0);
    out->digits = (digitsIdx >= 0 && digitsIdx <= 3) ? (digitsIdx + 1) : 2;
    wchar_t *wordRaw = get_window_text_alloc(g_editWord);
    wchar_t *wt = trim_ws(wordRaw);
    wcsncpy(out->word, wt, 255);
    out->word[255] = L'\0';
    free(wordRaw);
    out->pos = (int)SendMessageW(g_cmbPos, CB_GETCURSEL, 0, 0);
    if (out->pos < 0 || out->pos > 1) out->pos = 0;
    out->sepIdx = (int)SendMessageW(g_cmbSep, CB_GETCURSEL, 0, 0);
    if (out->sepIdx < 0 || out->sepIdx > 3) out->sepIdx = 0;
}

static const NumLayer *find_layer_by_id(int segId, const NumLayer *draft) {
    if (segId == SEG_DRAFT) {
        return (draft && draft->mode > 0) ? draft : NULL;
    }
    for (int i = 0; i < g_layerCount; i++) {
        if (g_layers[i].id == segId) return &g_layers[i];
    }
    return NULL;
}

static const wchar_t *get_sep_str(int sepIdx) {
    if (sepIdx == 1) return L"-";
    if (sepIdx == 2) return L" ";
    if (sepIdx == 3) return L". ";
    return L"_";
}

static void format_layer_token(const NumLayer *L, int index, wchar_t *out, size_t outCap) {
    out[0] = L'\0';
    if (!L || L->mode <= 0) return;

    int start = L->startNum;
    int step = L->step < 1 ? 1 : L->step;
    int digits = (L->digits >= 1 && L->digits <= 4) ? L->digits : 2;

    int numVal = start + index * step;
    wchar_t numBuf[64];
    wchar_t fmt[16];
    _snwprintf(fmt, 15, L"%%0%dd", digits);
    _snwprintf(numBuf, 63, fmt, numVal);
    numBuf[63] = L'\0';

    if (L->mode == 1) {
        wcsncpy(out, numBuf, outCap - 1);
        out[outCap - 1] = L'\0';
        return;
    }

    if (L->mode == 2) {
        const wchar_t *label = wcslen(L->word) > 0 ? L->word : LSTR(L"Етап", L"Stage");
        wcsncpy(out, label, outCap - 1);
        out[outCap - 1] = L'\0';
        return;
    }

    if (L->mode == 3) {
        const wchar_t *label = wcslen(L->word) > 0 ? L->word : LSTR(L"Етап", L"Stage");
        _snwprintf(out, outCap - 1, L"%ls %ls", label, numBuf);
        out[outCap - 1] = L'\0';
        return;
    }

    if (L->mode == 4) {
        wchar_t wordCopy[256];
        wcsncpy(wordCopy, L->word, 255);
        wordCopy[255] = L'\0';
        wchar_t *words[128];
        int wCount = 0;
        wchar_t *ctx = trim_ws(wordCopy);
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
        return;
    }

    if (L->mode == 5) {
        index_to_alphabet(index * step, L"ABCDEFGHIJKLMNOPQRSTUVWXYZ", out, outCap);
        return;
    }

    if (L->mode == 6) {
        index_to_alphabet(index * step, L"АБВГҐДЕЄЖЗИІЇЙКЛМНОПРСТУФХЦЧШЩЬЮЯ", out, outCap);
        return;
    }
}

static void get_layer_col_title(const NumLayer *L, wchar_t *out, size_t outCap) {
    out[0] = L'\0';
    if (!L || L->mode <= 0) return;
    if (L->mode == 1) {
        wchar_t tok[64];
        format_layer_token(L, 0, tok, 64);
        _snwprintf(out, outCap - 1, LSTR(L"Число (%ls)", L"Num (%ls)"), tok);
    } else if (L->mode == 2) {
        const wchar_t *w = wcslen(L->word) > 0 ? L->word : LSTR(L"Етап", L"Stage");
        _snwprintf(out, outCap - 1, LSTR(L"Слово: %.14ls", L"Word: %.14ls"), w);
    } else if (L->mode == 3) {
        wchar_t tok[64];
        format_layer_token(L, 0, tok, 64);
        _snwprintf(out, outCap - 1, L"%.18ls", tok);
    } else if (L->mode == 4) {
        wcsncpy(out, LSTR(L"Слова", L"Words"), outCap - 1);
    } else if (L->mode == 5) {
        wcsncpy(out, LSTR(L"Літери (A)", L"Letters (A)"), outCap - 1);
    } else if (L->mode == 6) {
        wcsncpy(out, LSTR(L"Літери (А)", L"Letters (А)"), outCap - 1);
    }
    out[outCap - 1] = L'\0';
}

static void sync_seg_order_with_draft(bool draftActive, int draftPos) {
    int draftIdx = -1;
    int folderIdx = -1;
    for (int i = 0; i < g_segOrderCount; i++) {
        if (g_segOrder[i] == SEG_DRAFT) draftIdx = i;
        if (g_segOrder[i] == SEG_FOLDER) folderIdx = i;
    }
    if (folderIdx == -1) {
        g_segOrder[0] = SEG_FOLDER;
        g_segOrderCount = 1;
        folderIdx = 0;
        draftIdx = -1;
    }

    if (!draftActive) {
        if (draftIdx != -1) {
            for (int i = draftIdx; i < g_segOrderCount - 1; i++) {
                g_segOrder[i] = g_segOrder[i + 1];
            }
            g_segOrderCount--;
        }
        return;
    }

    if (draftIdx == -1) {
        if (g_segOrderCount >= MAX_NUM_LAYERS + 2) return;
        int insertAt = (draftPos == 1) ? (folderIdx + 1) : folderIdx;
        for (int i = g_segOrderCount; i > insertAt; i--) {
            g_segOrder[i] = g_segOrder[i - 1];
        }
        g_segOrder[insertAt] = SEG_DRAFT;
        g_segOrderCount++;
    }
}

static void refresh_layers_combo(void) {
    if (!g_cmbLayers) return;
    int prevSel = (int)SendMessageW(g_cmbLayers, CB_GETCURSEL, 0, 0);
    SendMessageW(g_cmbLayers, CB_RESETCONTENT, 0, 0);
    wchar_t lbl[64];
    _snwprintf(lbl, 63, LSTR(L"Шари (%d):", L"Layers (%d):"), g_layerCount);
    lbl[63] = L'\0';
    SetWindowTextW(g_lblLayers, lbl);

    if (g_layerCount == 0) {
        SendMessageW(g_cmbLayers, CB_ADDSTRING, 0, (LPARAM)LSTR(L"(немає доданих шарів)", L"(no layers added)"));
        SendMessageW(g_cmbLayers, CB_SETCURSEL, 0, 0);
        EnableWindow(g_cmbLayers, FALSE);
        EnableWindow(g_btnDelLayer, FALSE);
    } else {
        for (int i = 0; i < g_layerCount; i++) {
            wchar_t title[64], itemTxt[80];
            get_layer_col_title(&g_layers[i], title, 64);
            _snwprintf(itemTxt, 79, L"%d. %ls", i + 1, title);
            itemTxt[79] = L'\0';
            SendMessageW(g_cmbLayers, CB_ADDSTRING, 0, (LPARAM)itemTxt);
        }
        int nextSel = (prevSel >= 0 && prevSel < g_layerCount) ? prevSel : (g_layerCount - 1);
        SendMessageW(g_cmbLayers, CB_SETCURSEL, nextSel, 0);
        EnableWindow(g_cmbLayers, TRUE);
        EnableWindow(g_btnDelLayer, TRUE);
    }
}

static void compose_folder_name(const wchar_t *rawFolder, int seqIndex, const NumLayer *draft,
                                wchar_t *out, size_t outCap) {
    if (!rawFolder || !*rawFolder) {
        out[0] = L'\0';
        return;
    }
    if (seqIndex < 0 || (g_layerCount == 0 && (!draft || draft->mode <= 0))) {
        wcsncpy(out, rawFolder, outCap - 1);
        out[outCap - 1] = L'\0';
        return;
    }

    const wchar_t *slash = wcspbrk(rawFolder, L"/\\");
    wchar_t baseSeg[512];
    const wchar_t *restSeg = NULL;
    if (slash && slash > rawFolder) {
        size_t blen = (size_t)(slash - rawFolder);
        if (blen >= 512) blen = 511;
        wcsncpy(baseSeg, rawFolder, blen);
        baseSeg[blen] = L'\0';
        restSeg = slash + 1;
    } else {
        wcsncpy(baseSeg, rawFolder, 511);
        baseSeg[511] = L'\0';
    }

    typedef struct {
        wchar_t text[256];
        const wchar_t *sep;
        bool isFolder;
    } SegPart;

    SegPart parts[MAX_NUM_LAYERS + 2];
    int pCount = 0;

    for (int i = 0; i < g_segOrderCount && pCount < MAX_NUM_LAYERS + 2; i++) {
        int segId = g_segOrder[i];
        if (segId == SEG_FOLDER) {
            wcsncpy(parts[pCount].text, baseSeg, 255);
            parts[pCount].text[255] = L'\0';
            parts[pCount].sep = L"";
            parts[pCount].isFolder = true;
            pCount++;
        } else {
            const NumLayer *L = find_layer_by_id(segId, draft);
            if (L) {
                wchar_t tok[256];
                format_layer_token(L, seqIndex, tok, 256);
                if (wcslen(tok) > 0) {
                    wcsncpy(parts[pCount].text, tok, 255);
                    parts[pCount].text[255] = L'\0';
                    parts[pCount].sep = get_sep_str(L->sepIdx);
                    parts[pCount].isFolder = false;
                    pCount++;
                }
            }
        }
    }

    if (pCount == 0) {
        wcsncpy(out, rawFolder, outCap - 1);
        out[outCap - 1] = L'\0';
        return;
    }

    wchar_t composed[512] = L"";
    wcsncpy(composed, parts[0].text, 511);
    composed[511] = L'\0';
    for (int i = 0; i < pCount - 1; i++) {
        const wchar_t *sep = !parts[i].isFolder ? parts[i].sep : parts[i + 1].sep;
        size_t curLen = wcslen(composed);
        if (curLen + wcslen(sep) + wcslen(parts[i + 1].text) < 511) {
            wcscat(composed, sep);
            wcscat(composed, parts[i + 1].text);
        }
    }

    if (restSeg && *restSeg) {
        _snwprintf(out, outCap - 1, L"%ls/%ls", composed, restSeg);
    } else {
        wcsncpy(out, composed, outCap - 1);
    }
    out[outCap - 1] = L'\0';
}

static int get_folder_col_index(void) {
    for (int i = 0; i < g_segOrderCount; i++) {
        if (g_segOrder[i] == SEG_FOLDER) return i + 1;
    }
    return 1;
}

static int get_path_col_index(void) {
    return g_segOrderCount + 1;
}

static void update_listview_column_widths(int listW) {
    if (!g_listPreview || listW <= 80) return;
    int totalCols = g_segOrderCount + 2;
    int col0 = sc(38);
    int tokCols = g_segOrderCount - 1;
    int tokW = (tokCols > 2) ? sc(86) : sc(98);
    int folderW = (listW > sc(560)) ? sc(185) : sc(145);
    int used = col0 + tokCols * tokW + folderW + sc(22);
    int pathW = listW - used;
    if (pathW < sc(160)) {
        int deficit = sc(160) - pathW;
        folderW = folderW - deficit / 2;
        if (folderW < sc(115)) folderW = sc(115);
        pathW = listW - (col0 + tokCols * tokW + folderW + sc(22));
        if (pathW < sc(120)) pathW = sc(120);
    }

    ListView_SetColumnWidth(g_listPreview, 0, col0);
    for (int i = 0; i < g_segOrderCount; i++) {
        ListView_SetColumnWidth(g_listPreview, i + 1, (g_segOrder[i] == SEG_FOLDER) ? folderW : tokW);
    }
    ListView_SetColumnWidth(g_listPreview, totalCols - 1, pathW);
}

static void ensure_listview_columns(const NumLayer *draft) {
    if (!g_listPreview) return;

    bool changed = (g_lastColOrderCount != g_segOrderCount);
    if (!changed) {
        for (int i = 0; i < g_segOrderCount; i++) {
            if (g_lastColOrder[i] != g_segOrder[i]) {
                changed = true;
                break;
            }
        }
    }
    // Also refresh token column header labels when draft/layer parameters change
    HWND hdr = ListView_GetHeader(g_listPreview);
    if (!changed && hdr) {
        for (int i = 0; i < g_segOrderCount; i++) {
            if (g_segOrder[i] != SEG_FOLDER) {
                const NumLayer *L = find_layer_by_id(g_segOrder[i], draft);
                wchar_t title[64] = L"";
                get_layer_col_title(L, title, 64);
                LVCOLUMNW lvc = {0};
                lvc.mask = LVCF_TEXT;
                lvc.pszText = title;
                ListView_SetColumn(g_listPreview, i + 1, &lvc);
            }
        }
        return;
    }

    int oldCount = Header_GetItemCount(hdr);
    for (int c = oldCount - 1; c >= 0; c--) {
        ListView_DeleteColumn(g_listPreview, c);
    }

    LVCOLUMNW col = {0};
    col.mask = LVCF_TEXT | LVCF_WIDTH;
    col.pszText = L"#";
    col.cx = sc(38);
    ListView_InsertColumn(g_listPreview, 0, &col);

    for (int i = 0; i < g_segOrderCount; i++) {
        wchar_t title[64];
        wcsncpy(title, LSTR(L"Назва папки", L"Folder name"), 63);
        title[63] = L'\0';
        if (g_segOrder[i] != SEG_FOLDER) {
            const NumLayer *L = find_layer_by_id(g_segOrder[i], draft);
            get_layer_col_title(L, title, 64);
        }
        col.pszText = title;
        col.cx = (g_segOrder[i] == SEG_FOLDER) ? sc(185) : sc(98);
        ListView_InsertColumn(g_listPreview, i + 1, &col);
    }

    col.pszText = (LPWSTR)LSTR(L"Повний шлях на диску", L"Full path on drive");
    col.cx = sc(280);
    ListView_InsertColumn(g_listPreview, g_segOrderCount + 1, &col);

    g_lastColOrderCount = g_segOrderCount;
    for (int i = 0; i < g_segOrderCount; i++) {
        g_lastColOrder[i] = g_segOrder[i];
    }

    RECT rList;
    GetClientRect(g_listPreview, &rList);
    update_listview_column_widths(rList.right - rList.left + sc(22));
}

static void update_target_path_label(void) {
    wchar_t base[512];
    get_base_path(base, 512);
    wchar_t label[600];
    _snwprintf(label, 599, LSTR(L"Цільовий шлях: %ls%ls", L"Target path: %ls%ls"),
               base, base[wcslen(base) - 1] == L'\\' ? L"" : L"\\");
    SetWindowTextW(g_lblTargetPath, label);

    NumLayer draft;
    read_draft_layer(&draft);
    wchar_t ex1[256], ex2[256], hint[540];
    const wchar_t *sampleFolder = LSTR(L"Папка", L"Folder");
    compose_folder_name(sampleFolder, 0, &draft, ex1, 256);
    compose_folder_name(sampleFolder, 1, &draft, ex2, 256);
    _snwprintf(hint, 539, LSTR(L"Приклад: %ls  ·  %ls", L"Example: %ls  ·  %ls"), ex1, ex2);
    hint[539] = L'\0';
    SetWindowTextW(g_lblNumPreview, hint);
}

static void join_base_and_rel(const wchar_t *base, size_t baseLen, const wchar_t *rel,
                              wchar_t *out, size_t outCap) {
    if (baseLen > 0 && base[baseLen - 1] == L'\\') {
        _snwprintf(out, outCap - 1, L"%ls%ls", base, rel);
    } else {
        _snwprintf(out, outCap - 1, L"%ls\\%ls", base, rel);
    }
    out[outCap - 1] = L'\0';
}

static bool detect_use_comma(const wchar_t *trimmed, int delimIdx) {
    if (delimIdx == 2) return true;
    if (delimIdx != 0 || !trimmed || !*trimmed) return false;
    if (!wcschr(trimmed, L',')) return false;

    int lineCount = 0;
    int commaLines = 0;
    wchar_t *scan = wdup(trimmed);
    if (!scan) return false;
    wchar_t *ctx = scan;
    wchar_t *line = next_token(&ctx, L"\r\n");
    while (line) {
        wchar_t *lt = trim_ws(line);
        if (*lt) {
            lineCount++;
            if (wcschr(lt, L',') != NULL) commaLines++;
        }
        line = next_token(&ctx, L"\r\n");
    }
    free(scan);
    return (lineCount <= 2 || commaLines == lineCount);
}

static void refresh_listview_paths_only(void) {
    update_target_path_label();
    wchar_t base[512];
    get_base_path(base, 512);
    size_t baseLen = wcslen(base);
    int pathCol = get_path_col_index();

    SendMessageW(g_listPreview, WM_SETREDRAW, FALSE, 0);
    for (int i = 0; i < g_rowCount; i++) {
        wchar_t rel[512], full[1024];
        sanitize_relative_path(g_rows[i].finalName, rel, 512);
        join_base_and_rel(base, baseLen, rel, full, 1024);
        ListView_SetItemText(g_listPreview, i, pathCol, full);
    }
    SendMessageW(g_listPreview, WM_SETREDRAW, TRUE, 0);
    InvalidateRect(g_listPreview, NULL, FALSE);
}

static void rebuild_preview(void) {
    g_suppressEvents = true;
    free_rows();

    NumLayer draft;
    read_draft_layer(&draft);
    sync_seg_order_with_draft(draft.mode > 0, draft.pos);

    wchar_t *rawAll = get_window_text_alloc(g_editInput);
    wchar_t *trimmed = trim_ws(rawAll);
    int delimIdx = (int)SendMessageW(g_cmbDelim, CB_GETCURSEL, 0, 0);
    bool useComma = detect_use_comma(trimmed, delimIdx);

    int parsedIdx = 0;
    int visibleSeq = 0;

    if (*trimmed) {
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
            if (*t) {
                bool isRemoved = (parsedIdx < g_removedParsedCap) ? g_removedParsed[parsedIdx] : false;
                if (!isRemoved) {
                    const wchar_t *overrideVal = (parsedIdx < g_manualOverrideCount) ? g_manualOverrides[parsedIdx] : NULL;
                    const wchar_t *folderName = overrideVal ? overrideVal : t;
                    wchar_t finalName[512];
                    compose_folder_name(folderName, visibleSeq, &draft, finalName, 512);
                    add_row(t, folderName, finalName, parsedIdx, visibleSeq, overrideVal != NULL, false);
                    visibleSeq++;
                }
                parsedIdx++;
            }
            tok = next_token(&ctx, seps);
        }
    }
    free(rawAll);

    for (int i = 0; i < g_extraCount; i++) {
        add_row(g_extraNames[i], g_extraNames[i], g_extraNames[i], i, -1, true, true);
    }

    SendMessageW(g_listPreview, WM_SETREDRAW, FALSE, 0);
    ensure_listview_columns(&draft);
    ListView_DeleteAllItems(g_listPreview);
    if (g_rowCount > 0) {
        ListView_SetItemCount(g_listPreview, g_rowCount);
    }

    wchar_t base[512];
    get_base_path(base, 512);
    size_t baseLen = wcslen(base);
    int pathCol = get_path_col_index();

    for (int i = 0; i < g_rowCount; i++) {
        wchar_t numCol[16];
        _snwprintf(numCol, 15, L"%02d", i + 1);
        numCol[15] = L'\0';

        LVITEMW item = {0};
        item.mask = LVIF_TEXT;
        item.iItem = i;
        item.iSubItem = 0;
        item.pszText = numCol;
        ListView_InsertItem(g_listPreview, &item);

        for (int s = 0; s < g_segOrderCount; s++) {
            int segId = g_segOrder[s];
            if (segId == SEG_FOLDER) {
                ListView_SetItemText(g_listPreview, i, s + 1, g_rows[i].folderName);
            } else if (g_rows[i].seqIndex >= 0) {
                const NumLayer *L = find_layer_by_id(segId, &draft);
                wchar_t tokBuf[256] = L"—";
                if (L) {
                    format_layer_token(L, g_rows[i].seqIndex, tokBuf, 256);
                }
                ListView_SetItemText(g_listPreview, i, s + 1, tokBuf);
            } else {
                ListView_SetItemText(g_listPreview, i, s + 1, L"—");
            }
        }

        wchar_t rel[512], full[1024];
        sanitize_relative_path(g_rows[i].finalName, rel, 512);
        join_base_and_rel(base, baseLen, rel, full, 1024);
        ListView_SetItemText(g_listPreview, i, pathCol, full);
    }

    SendMessageW(g_listPreview, WM_SETREDRAW, TRUE, 0);
    InvalidateRect(g_listPreview, NULL, TRUE);

    if (g_selectedRow >= g_rowCount) g_selectedRow = g_rowCount - 1;
    if (g_selectedRow >= 0 && g_selectedRow < g_rowCount) {
        ListView_SetItemState(g_listPreview, g_selectedRow, LVIS_SELECTED | LVIS_FOCUSED, LVIS_SELECTED | LVIS_FOCUSED);
        SetWindowTextW(g_editRowName, g_rows[g_selectedRow].folderName);
        EnableWindow(g_editRowName, TRUE);
        EnableWindow(g_btnDelRow, TRUE);
    } else {
        SetWindowTextW(g_editRowName, L"");
        EnableWindow(g_editRowName, FALSE);
        EnableWindow(g_btnDelRow, FALSE);
    }

    wchar_t btnText[64];
    _snwprintf(btnText, 63, LSTR(L"Створити (%d)", L"Create (%d)"), g_rowCount);
    btnText[63] = L'\0';
    SetWindowTextW(g_btnCreate, btnText);

    wchar_t statusText[128];
    _snwprintf(statusText, 127, LSTR(L"Готово до створення: %d папок", L"Ready to create: %d folders"), g_rowCount);
    statusText[127] = L'\0';
    SetWindowTextW(g_lblStatus, statusText);

    update_target_path_label();
    g_suppressEvents = false;
}

static void populate_windows_drives(void) {
    int prevSel = (int)SendMessageW(g_cmbDrive, CB_GETCURSEL, 0, 0);
    wchar_t prevRoot[8] = L"";
    if (prevSel >= 0 && prevSel < g_driveCount) {
        wcsncpy(prevRoot, g_driveRoots[prevSel], 7);
        prevRoot[7] = L'\0';
    }

    SendMessageW(g_cmbDrive, CB_RESETCONTENT, 0, 0);
    g_driveCount = 0;

    wchar_t buf[512] = L"";
    DWORD len = GetLogicalDriveStringsW(511, buf);
    int preferredIdx = 0;

    if (len > 0) {
        wchar_t *p = buf;
        while (*p && g_driveCount < 32) {
            UINT type = GetDriveTypeW(p);
            const wchar_t *typeLabel = LSTR(L"Диск", L"Drive");
            if (type == DRIVE_FIXED) typeLabel = LSTR(L"Локальний", L"Local");
            else if (type == DRIVE_REMOVABLE) typeLabel = LSTR(L"Знімний", L"Removable");
            else if (type == DRIVE_REMOTE) typeLabel = LSTR(L"Мережевий", L"Network");
            else if (type == DRIVE_CDROM) typeLabel = LSTR(L"Оптичний", L"Optical");

            wcsncpy(g_driveRoots[g_driveCount], p, 7);
            g_driveRoots[g_driveCount][7] = L'\0';

            wchar_t label[64];
            _snwprintf(label, 63, L"%ls (%ls)", p, typeLabel);
            SendMessageW(g_cmbDrive, CB_ADDSTRING, 0, (LPARAM)label);

            if (prevRoot[0] && _wcsicmp(p, prevRoot) == 0) {
                preferredIdx = g_driveCount;
            } else if (!prevRoot[0] && towupper(p[0]) == L'D' && type == DRIVE_FIXED) {
                preferredIdx = g_driveCount;
            }
            g_driveCount++;
            p += wcslen(p) + 1;
        }
    }

    if (g_driveCount == 0) {
        wcscpy(g_driveRoots[0], L"C:\\");
        g_driveCount = 1;
        SendMessageW(g_cmbDrive, CB_ADDSTRING, 0, (LPARAM)LSTR(L"C:\\ (Локальний)", L"C:\\ (Local)"));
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
    bi.lpszTitle = LSTR(
        L"Оберіть папку на диску Windows, у якій буде створено масив папок:",
        L"Select a Windows drive folder where the batch folders will be created:");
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
        MessageBoxW(g_hwndMain,
            LSTR(L"Додайте хоча б одну папку до списку зліва.", L"Add at least one folder to the list on the left."),
            L"FolderCreator", MB_OK | MB_ICONINFORMATION);
        return;
    }

    wchar_t base[512];
    get_base_path(base, 512);
    size_t baseLen = wcslen(base);

    if (!create_dir_recursive(base)) {
        MessageBoxW(g_hwndMain,
            LSTR(L"Не вдалося створити базову теку. Перевірте права доступу або обраний диск.",
                 L"Failed to create target base folder. Check permissions or selected drive."),
            LSTR(L"Помилка", L"Error"), MB_OK | MB_ICONERROR);
        return;
    }

    int created = 0;
    int failed = 0;

    for (int i = 0; i < g_rowCount; i++) {
        wchar_t rel[512], full[1024];
        sanitize_relative_path(g_rows[i].finalName, rel, 512);
        join_base_and_rel(base, baseLen, rel, full, 1024);

        bool dirOk = false;
        if (wcschr(rel, L'\\') == NULL) {
            if (CreateDirectoryW(full, NULL) || GetLastError() == ERROR_ALREADY_EXISTS) {
                dirOk = true;
            }
        } else {
            dirOk = create_dir_recursive(full);
        }

        if (dirOk) {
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
        _snwprintf(status, 255, LSTR(L"Успішно створено %d папок у %ls", L"Successfully created %d folders in %ls"), created, base);
        status[255] = L'\0';
        SetWindowTextW(g_lblStatus, status);
        wchar_t msg[700];
        _snwprintf(msg, 699, LSTR(L"Успішно створено %d папок у:\n%ls", L"Successfully created %d folders in:\n%ls"), created, base);
        msg[699] = L'\0';
        MessageBoxW(g_hwndMain, msg, LSTR(L"FolderCreator — Готово", L"FolderCreator — Done"), MB_OK | MB_ICONINFORMATION);
    } else {
        _snwprintf(status, 255, LSTR(L"Створено %d папок, помилок: %d", L"Created %d folders, errors: %d"), created, failed);
        status[255] = L'\0';
        SetWindowTextW(g_lblStatus, status);
        wchar_t msg[700];
        _snwprintf(msg, 699, LSTR(L"Створено %d папок, але %d не вдалося створити.\nШлях: %ls", L"Created %d folders, but %d failed.\nPath: %ls"), created, failed, base);
        msg[699] = L'\0';
        MessageBoxW(g_hwndMain, msg, LSTR(L"FolderCreator — Завершено з попередженнями", L"FolderCreator — Completed with warnings"), MB_OK | MB_ICONWARNING);
    }
}

static void apply_edited_row_name(int rowIdx, const wchar_t *newName) {
    if (rowIdx < 0 || rowIdx >= g_rowCount) return;

    if (g_rows[rowIdx].isExtra) {
        int eIdx = g_rows[rowIdx].parsedIdx;
        if (eIdx >= 0 && eIdx < g_extraCount) {
            free(g_extraNames[eIdx]);
            g_extraNames[eIdx] = wdup(newName);
        }
    } else {
        set_manual_override(g_rows[rowIdx].parsedIdx, newName);
    }

    free(g_rows[rowIdx].folderName);
    g_rows[rowIdx].folderName = wdup(newName);

    NumLayer draft;
    read_draft_layer(&draft);
    wchar_t composed[512];
    compose_folder_name(newName, g_rows[rowIdx].seqIndex, &draft, composed, 512);
    free(g_rows[rowIdx].finalName);
    g_rows[rowIdx].finalName = wdup(composed);
    g_rows[rowIdx].isEdited = true;

    ListView_SetItemText(g_listPreview, rowIdx, get_folder_col_index(), g_rows[rowIdx].folderName);

    wchar_t base[512], rel[512], full[1024];
    get_base_path(base, 512);
    sanitize_relative_path(g_rows[rowIdx].finalName, rel, 512);
    join_base_and_rel(base, wcslen(base), rel, full, 1024);
    ListView_SetItemText(g_listPreview, rowIdx, get_path_col_index(), full);
}

static void delete_selected_row(void) {
    if (g_selectedRow < 0 || g_selectedRow >= g_rowCount) return;
    if (g_rows[g_selectedRow].isExtra) {
        int eIdx = g_rows[g_selectedRow].parsedIdx;
        if (eIdx >= 0 && eIdx < g_extraCount) {
            free(g_extraNames[eIdx]);
            for (int i = eIdx; i < g_extraCount - 1; i++) {
                g_extraNames[i] = g_extraNames[i + 1];
            }
            g_extraCount--;
        }
    } else {
        set_removed_parsed(g_rows[g_selectedRow].parsedIdx, true);
    }
    rebuild_preview();
}

static void layout_controls(int W, int H) {
    if (W < 640 || H < 460) return;

    int headerH = sc(68);
    int margin = sc(12);
    int gap = sc(12);

    // Top bar Language Switcher (UA / EN with flags) + Settings button
    int btnH = sc(30);
    int btnY = (headerH - btnH) / 2;
    int setW = sc(124);
    int langW = sc(54);
    int langGap = sc(6);
    int setX = W - margin - setW;
    int enX = setX - sc(10) - langW;
    int ukX = enX - langGap - langW;
    MoveWindow(g_btnLangUk, ukX, btnY, langW, btnH, TRUE);
    MoveWindow(g_btnLangEn, enX, btnY, langW, btnH, TRUE);
    MoveWindow(g_btnSettings, setX, btnY, setW, btnH, TRUE);

    int leftW = (int)(W * 0.40);
    if (leftW < sc(350)) leftW = sc(350);
    if (leftW > sc(520)) leftW = sc(520);

    int contentY = headerH + margin;
    int contentH = H - headerH - margin * 2;
    int rightX = margin + leftW + gap;
    int rightW = W - rightX - margin;

    int pad = sc(14);
    int lx = margin + pad;
    int lw = leftW - pad * 2;

    // Left Panel Controls
    int ocrW = sc(96);
    MoveWindow(g_lblLeftHdr, lx, contentY + sc(10), lw - ocrW - sc(8), sc(20), TRUE);
    MoveWindow(g_btnOcrImg, lx + lw - ocrW, contentY + sc(7), ocrW, sc(24), TRUE);
    int row1Y = contentY + sc(36);
    int clearW = sc(72);
    int commaW = sc(78);
    int listW = sc(64);
    int delimW = lw - clearW - commaW - listW - sc(18);
    if (delimW < 90) delimW = 90;
    MoveWindow(g_cmbDelim, lx, row1Y, delimW, sc(220), TRUE);
    MoveWindow(g_btnSampleList, lx + delimW + sc(6), row1Y, listW, sc(25), TRUE);
    MoveWindow(g_btnSampleComma, lx + delimW + sc(6) + listW + sc(6), row1Y, commaW, sc(25), TRUE);
    MoveWindow(g_btnClear, lx + lw - clearW, row1Y, clearW, sc(25), TRUE);

    int numSectionH = sc(292);
    int inputY = contentY + sc(70);
    int inputH = contentH - sc(70) - numSectionH - sc(14);
    if (inputH < sc(90)) inputH = sc(90);
    MoveWindow(g_editInput, lx, inputY, lw, inputH, TRUE);

    int ny = inputY + inputH + sc(12);
    MoveWindow(g_lblNumHdr, lx, ny, lw, sc(20), TRUE);
    MoveWindow(g_lblNumPreview, lx, ny + sc(22), lw, sc(18), TRUE);

    MoveWindow(g_lblNumMode, lx, ny + sc(44), lw, sc(16), TRUE);
    int addLayerW = sc(28);
    MoveWindow(g_cmbNumMode, lx, ny + sc(62), lw - addLayerW - sc(6), sc(220), TRUE);
    MoveWindow(g_btnAddLayer, lx + lw - addLayerW, ny + sc(61), addLayerW, sc(25), TRUE);

    int lblLayW = sc(74);
    int delLayW = sc(76);
    int cmbLayW = lw - lblLayW - delLayW - sc(12);
    if (cmbLayW < 80) cmbLayW = 80;
    MoveWindow(g_lblLayers, lx, ny + sc(96), lblLayW, sc(18), TRUE);
    MoveWindow(g_cmbLayers, lx + lblLayW + sc(4), ny + sc(92), cmbLayW, sc(200), TRUE);
    MoveWindow(g_btnDelLayer, lx + lw - delLayW, ny + sc(92), delLayW, sc(24), TRUE);

    int thirdW = (lw - sc(16)) / 3;
    MoveWindow(g_lblStart, lx, ny + sc(124), thirdW, sc(16), TRUE);
    MoveWindow(g_editStart, lx, ny + sc(142), thirdW, sc(24), TRUE);

    MoveWindow(g_lblStep, lx + thirdW + sc(8), ny + sc(124), thirdW, sc(16), TRUE);
    MoveWindow(g_editStep, lx + thirdW + sc(8), ny + sc(142), thirdW, sc(24), TRUE);

    MoveWindow(g_lblDigits, lx + (thirdW + sc(8)) * 2, ny + sc(124), thirdW, sc(16), TRUE);
    MoveWindow(g_cmbDigits, lx + (thirdW + sc(8)) * 2, ny + sc(142), thirdW, sc(200), TRUE);

    MoveWindow(g_lblWord, lx, ny + sc(174), lw, sc(16), TRUE);
    MoveWindow(g_editWord, lx, ny + sc(192), lw, sc(24), TRUE);

    int halfW = (lw - sc(10)) / 2;
    MoveWindow(g_lblPos, lx, ny + sc(224), halfW, sc(16), TRUE);
    MoveWindow(g_cmbPos, lx, ny + sc(242), halfW, sc(200), TRUE);

    MoveWindow(g_lblSep, lx + halfW + sc(10), ny + sc(224), halfW, sc(16), TRUE);
    MoveWindow(g_cmbSep, lx + halfW + sc(10), ny + sc(242), halfW, sc(200), TRUE);

    // Right Panel Controls
    int rx = rightX + pad;
    int rw = rightW - pad * 2;

    MoveWindow(g_lblRightHdr, rx, contentY + sc(10), rw, sc(20), TRUE);
    int drvW = sc(148);
    MoveWindow(g_lblDrive, rx, contentY + sc(36), drvW, sc(16), TRUE);
    MoveWindow(g_cmbDrive, rx, contentY + sc(54), drvW, sc(220), TRUE);

    int browseW = sc(92);
    int subX = rx + drvW + sc(10);
    int subW = rw - drvW - sc(10) - browseW - sc(8);
    if (subW < 100) subW = 100;
    MoveWindow(g_lblSubPath, subX, contentY + sc(36), subW, sc(16), TRUE);
    MoveWindow(g_editSubPath, subX, contentY + sc(54), subW, sc(24), TRUE);
    MoveWindow(g_btnBrowse, rx + rw - browseW, contentY + sc(53), browseW, sc(26), TRUE);

    MoveWindow(g_lblTargetPath, rx, contentY + sc(86), rw, sc(18), TRUE);
    int actW = sc(284);
    MoveWindow(g_lblPreviewHdr, rx, contentY + sc(110), rw - actW - sc(8), sc(20), TRUE);
    MoveWindow(g_btnAddRow, rx + rw - sc(278), contentY + sc(106), sc(88), sc(25), TRUE);
    MoveWindow(g_btnDelRow, rx + rw - sc(184), contentY + sc(106), sc(86), sc(25), TRUE);
    MoveWindow(g_btnResetEdits, rx + rw - sc(92), contentY + sc(106), sc(92), sc(25), TRUE);

    int bottomBarH = sc(56);
    int editBarH = sc(34);
    int listY = contentY + sc(138);
    int listH = contentH - sc(138) - editBarH - bottomBarH - sc(14);
    if (listH < sc(110)) listH = sc(110);

    MoveWindow(g_listPreview, rx, listY, rw, listH, TRUE);
    update_listview_column_widths(rw);

    int editBarY = listY + listH + sc(8);
    int lblEditW = sc(155);
    MoveWindow(g_lblEditSel, rx, editBarY + sc(4), lblEditW, sc(20), TRUE);
    MoveWindow(g_editRowName, rx + lblEditW + sc(4), editBarY, rw - lblEditW - sc(4), sc(24), TRUE);

    int botY = contentY + contentH - bottomBarH + sc(8);
    int createW = sc(154);
    int openW = sc(126);
    MoveWindow(g_lblStatus, rx, botY + sc(10), rw - createW - openW - sc(20), sc(22), TRUE);
    MoveWindow(g_btnOpenDir, rx + rw - createW - openW - sc(10), botY + sc(2), openW, sc(36), TRUE);
    MoveWindow(g_btnCreate, rx + rw - createW, botY + sc(2), createW, sc(36), TRUE);
}

static void draw_flag_ua(HDC hdc, int x, int y, int w, int h) {
    int mid = y + h / 2;
    RECT topRc = { x, y, x + w, mid };
    RECT botRc = { x, mid, x + w, y + h };
    HBRUSH brBlue = CreateSolidBrush(RGB(0, 87, 183));
    HBRUSH brYellow = CreateSolidBrush(RGB(255, 215, 0));
    FillRect(hdc, &topRc, brBlue);
    FillRect(hdc, &botRc, brYellow);
    DeleteObject(brBlue);
    DeleteObject(brYellow);

    RECT brdRc = { x, y, x + w, y + h };
    HBRUSH brBrd = CreateSolidBrush(RGB(20, 24, 30));
    FrameRect(hdc, &brdRc, brBrd);
    DeleteObject(brBrd);
}

static void draw_flag_en(HDC hdc, int x, int y, int w, int h) {
    int saved = SaveDC(hdc);
    IntersectClipRect(hdc, x, y, x + w, y + h);

    RECT bgRc = { x, y, x + w, y + h };
    HBRUSH brNavy = CreateSolidBrush(RGB(1, 33, 105));
    FillRect(hdc, &bgRc, brNavy);
    DeleteObject(brNavy);

    // Diagonal white saltire
    HPEN penW = CreatePen(PS_SOLID, sc(2) > 1 ? sc(2) : 2, RGB(255, 255, 255));
    HPEN oldPen = (HPEN)SelectObject(hdc, penW);
    MoveToEx(hdc, x, y, NULL); LineTo(hdc, x + w, y + h);
    MoveToEx(hdc, x + w - 1, y, NULL); LineTo(hdc, x - 1, y + h);
    SelectObject(hdc, oldPen);
    DeleteObject(penW);

    // Diagonal red saltire
    HPEN penR = CreatePen(PS_SOLID, 1, RGB(200, 16, 46));
    oldPen = (HPEN)SelectObject(hdc, penR);
    MoveToEx(hdc, x, y, NULL); LineTo(hdc, x + w, y + h);
    MoveToEx(hdc, x + w - 1, y, NULL); LineTo(hdc, x - 1, y + h);
    SelectObject(hdc, oldPen);
    DeleteObject(penR);

    // Center white cross
    int cx = x + w / 2;
    int cy = y + h / 2;
    HBRUSH brWhite = CreateSolidBrush(RGB(255, 255, 255));
    RECT wH = { x, cy - 2, x + w, cy + 2 };
    RECT wV = { cx - 2, y, cx + 2, y + h };
    FillRect(hdc, &wH, brWhite);
    FillRect(hdc, &wV, brWhite);
    DeleteObject(brWhite);

    // Center red cross
    HBRUSH brRed = CreateSolidBrush(RGB(200, 16, 46));
    RECT rH = { x, cy - 1, x + w, cy + 1 };
    RECT rV = { cx - 1, y, cx + 1, y + h };
    FillRect(hdc, &rH, brRed);
    FillRect(hdc, &rV, brRed);
    DeleteObject(brRed);

    RestoreDC(hdc, saved);

    RECT brdRc = { x, y, x + w, y + h };
    HBRUSH brBrd = CreateSolidBrush(RGB(20, 24, 30));
    FrameRect(hdc, &brdRc, brBrd);
    DeleteObject(brBrd);
}

static void draw_steam_button(LPDRAWITEMSTRUCT dis) {
    bool isLangUk = (dis->CtlID == IDC_BTN_LANG_UK);
    bool isLangEn = (dis->CtlID == IDC_BTN_LANG_EN);
    bool isLangBtn = (isLangUk || isLangEn);
    bool isLangActive = (isLangUk && g_lang == 0) || (isLangEn && g_lang == 1);

    bool isCreate = (dis->CtlID == IDC_BTN_CREATE);
    bool isOcrBtn = (dis->CtlID == IDC_BTN_OCR_IMG);
    bool isDisabled = (dis->itemState & ODS_DISABLED) != 0;
    bool isPressed = (dis->itemState & ODS_SELECTED) != 0;

    COLORREF bg = isCreate ? g_colGreen : (isOcrBtn ? (g_themeMode == 0 ? RGB(58, 42, 16) : RGB(254, 243, 199)) : (isLangBtn ? (isLangActive ? g_colSurface : g_colWell) : g_colSurface));
    if (isPressed) bg = isCreate ? (g_themeMode == 0 ? RGB(78, 142, 36) : RGB(13, 104, 48)) : g_colBorder;
    if (isDisabled) bg = (g_themeMode == 0) ? RGB(28, 38, 50) : RGB(229, 231, 235);

    COLORREF fg = isCreate ? RGB(255, 255, 255) : (isOcrBtn ? (g_themeMode == 0 ? RGB(253, 230, 138) : RGB(146, 64, 14)) : g_colCyan);
    if (isLangBtn) {
        fg = isLangActive ? g_colCyan : g_colMuted;
    } else if (dis->CtlID == IDC_BTN_CLEAR || dis->CtlID == IDC_BTN_RESET_EDITS || dis->CtlID == IDC_BTN_DEL_ROW) {
        fg = g_colMuted;
    } else if (dis->CtlID == IDC_BTN_SETTINGS) {
        fg = g_colText;
    }
    if (isDisabled) fg = (g_themeMode == 0) ? RGB(95, 105, 118) : RGB(148, 163, 184);

    HBRUSH hbr = CreateSolidBrush(bg);
    FillRect(dis->hDC, &dis->rcItem, hbr);
    DeleteObject(hbr);

    COLORREF brdCol = isCreate ? g_colGreen : (isOcrBtn ? RGB(217, 119, 6) : ((isLangBtn && isLangActive) ? g_colCyan : g_colBorder));
    HPEN pen = CreatePen(PS_SOLID, 1, brdCol);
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

    if (isLangBtn) {
        int fw = sc(16);
        int fh = sc(11);
        int fx = dis->rcItem.left + sc(6);
        int fy = dis->rcItem.top + ((dis->rcItem.bottom - dis->rcItem.top) - fh) / 2;
        if (isLangUk) {
            draw_flag_ua(dis->hDC, fx, fy, fw, fh);
        } else {
            draw_flag_en(dis->hDC, fx, fy, fw, fh);
        }
        RECT txtRc = { fx + fw + sc(3), dis->rcItem.top, dis->rcItem.right - sc(4), dis->rcItem.bottom };
        HFONT oldFont = (HFONT)SelectObject(dis->hDC, isLangActive ? g_fontBold : g_fontUi);
        DrawTextW(dis->hDC, text, -1, &txtRc, DT_CENTER | DT_VCENTER | DT_SINGLELINE);
        SelectObject(dis->hDC, oldFont);
    } else {
        HFONT oldFont = (HFONT)SelectObject(dis->hDC, isCreate ? g_fontBold : g_fontUi);
        DrawTextW(dis->hDC, text, -1, &dis->rcItem, DT_CENTER | DT_VCENTER | DT_SINGLELINE);
        SelectObject(dis->hDC, oldFont);
    }
}

static void enable_dark_titlebar(HWND hwnd, BOOL useDark) {
    if (!hwnd || !IsWindow(hwnd)) return;
    HMODULE dwm = LoadLibraryW(L"dwmapi.dll");
    if (dwm) {
        typedef HRESULT (WINAPI *PFN_DwmSetWindowAttribute)(HWND, DWORD, LPCVOID, DWORD);
        PFN_DwmSetWindowAttribute fn = (PFN_DwmSetWindowAttribute)(void *)GetProcAddress(dwm, "DwmSetWindowAttribute");
        if (fn) {
            if (FAILED(fn(hwnd, 20, &useDark, sizeof(useDark)))) {
                fn(hwnd, 19, &useDark, sizeof(useDark));
            }
        }
        FreeLibrary(dwm);
    }
}

static void rebuild_fonts_and_brushes(void) {
    if (g_brShell) DeleteObject(g_brShell);
    if (g_brCanvas) DeleteObject(g_brCanvas);
    if (g_brLeftPanel) DeleteObject(g_brLeftPanel);
    if (g_brRightPanel) DeleteObject(g_brRightPanel);
    if (g_brWell) DeleteObject(g_brWell);
    if (g_brBorder) DeleteObject(g_brBorder);

    g_brShell = CreateSolidBrush(g_colShell);
    g_brCanvas = CreateSolidBrush(g_colCanvas);
    g_brLeftPanel = CreateSolidBrush(g_colLeftPanel);
    g_brRightPanel = CreateSolidBrush(g_colRightPanel);
    g_brWell = CreateSolidBrush(g_colWell);
    g_brBorder = CreateSolidBrush(g_colBorder);

    if (g_fontUi) DeleteObject(g_fontUi);
    if (g_fontBold) DeleteObject(g_fontBold);
    if (g_fontTitle) DeleteObject(g_fontTitle);
    if (g_fontMono) DeleteObject(g_fontMono);

    g_fontUi = CreateFontW(-sc(14), 0, 0, 0, FW_NORMAL, FALSE, FALSE, FALSE,
        DEFAULT_CHARSET, OUT_DEFAULT_PRECIS, CLIP_DEFAULT_PRECIS, CLEARTYPE_QUALITY, DEFAULT_PITCH, L"Segoe UI");
    g_fontBold = CreateFontW(-sc(14), 0, 0, 0, FW_BOLD, FALSE, FALSE, FALSE,
        DEFAULT_CHARSET, OUT_DEFAULT_PRECIS, CLIP_DEFAULT_PRECIS, CLEARTYPE_QUALITY, DEFAULT_PITCH, L"Segoe UI");
    g_fontTitle = CreateFontW(-sc(18), 0, 0, 0, FW_BOLD, FALSE, FALSE, FALSE,
        DEFAULT_CHARSET, OUT_DEFAULT_PRECIS, CLIP_DEFAULT_PRECIS, CLEARTYPE_QUALITY, DEFAULT_PITCH, L"Segoe UI");
    g_fontMono = CreateFontW(-sc(14), 0, 0, 0, FW_NORMAL, FALSE, FALSE, FALSE,
        DEFAULT_CHARSET, OUT_DEFAULT_PRECIS, CLIP_DEFAULT_PRECIS, CLEARTYPE_QUALITY, FIXED_PITCH, L"Consolas");
}

static void apply_fonts_to_all(void) {
    HWND uiCtls[] = {
        g_btnLangUk, g_btnLangEn, g_btnSettings,
        g_cmbDelim, g_btnSampleList, g_btnSampleComma, g_btnClear, g_btnOcrImg,
        g_lblNumMode, g_cmbNumMode, g_btnAddLayer, g_lblLayers, g_cmbLayers, g_btnDelLayer,
        g_lblStart, g_lblStep, g_lblDigits,
        g_lblWord, g_editWord, g_lblPos, g_cmbPos, g_lblSep,
        g_lblDrive, g_lblSubPath, g_btnBrowse, g_btnAddRow, g_btnDelRow,
        g_btnResetEdits, g_lblEditSel, g_lblStatus, g_btnOpenDir
    };
    for (int i = 0; i < (int)(sizeof(uiCtls) / sizeof(uiCtls[0])); i++) {
        if (uiCtls[i]) SendMessageW(uiCtls[i], WM_SETFONT, (WPARAM)g_fontUi, TRUE);
    }

    HWND boldCtls[] = { g_lblLeftHdr, g_lblNumHdr, g_lblRightHdr, g_lblPreviewHdr, g_btnCreate };
    for (int i = 0; i < (int)(sizeof(boldCtls) / sizeof(boldCtls[0])); i++) {
        if (boldCtls[i]) SendMessageW(boldCtls[i], WM_SETFONT, (WPARAM)g_fontBold, TRUE);
    }

    HWND monoCtls[] = {
        g_editInput, g_lblNumPreview, g_editStart, g_editStep, g_cmbDigits,
        g_cmbSep, g_cmbDrive, g_editSubPath, g_lblTargetPath, g_listPreview, g_editRowName
    };
    for (int i = 0; i < (int)(sizeof(monoCtls) / sizeof(monoCtls[0])); i++) {
        if (monoCtls[i]) SendMessageW(monoCtls[i], WM_SETFONT, (WPARAM)g_fontMono, TRUE);
    }

    if (g_listPreview) {
        ListView_SetBkColor(g_listPreview, g_colWell);
        ListView_SetTextBkColor(g_listPreview, g_colWell);
        ListView_SetTextColor(g_listPreview, g_colText);
    }
}

static void apply_theme_and_relayout(void) {
    rebuild_fonts_and_brushes();
    apply_fonts_to_all();
    BOOL useDarkTitle = (g_themeMode == 0) ? TRUE : FALSE;
    enable_dark_titlebar(g_hwndMain, useDarkTitle);
    RECT rc;
    GetClientRect(g_hwndMain, &rc);
    layout_controls(rc.right - rc.left, rc.bottom - rc.top);
    RedrawWindow(g_hwndMain, NULL, NULL, RDW_INVALIDATE | RDW_ERASE | RDW_ALLCHILDREN);
    if (s_hwndSettings && IsWindow(s_hwndSettings)) {
        enable_dark_titlebar(s_hwndSettings, useDarkTitle);
        RedrawWindow(s_hwndSettings, NULL, NULL, RDW_INVALIDATE | RDW_ERASE | RDW_ALLCHILDREN);
    }
}

// Color Picker helper for Settings Modal
static COLORREF g_customColors[16] = {
    RGB(23,26,33), RGB(27,40,56), RGB(22,32,45), RGB(14,20,27),
    RGB(42,71,94), RGB(102,192,244), RGB(26,159,255), RGB(91,163,43)
};

static bool pick_color_dialog(HWND owner, COLORREF *col) {
    CHOOSECOLORW cc = {0};
    cc.lStructSize = sizeof(cc);
    cc.hwndOwner = owner;
    cc.rgbResult = *col;
    cc.lpCustColors = g_customColors;
    cc.Flags = CC_FULLOPEN | CC_RGBINIT;
    if (ChooseColorW(&cc)) {
        *col = cc.rgbResult;
        return true;
    }
    return false;
}

// =========================================================================
// GITHUB UPDATE ENGINE (LOCKED TO OFFICIAL REPOS - NO USER REPO SELECTION)
// =========================================================================
#ifndef WINHTTP_ACCESS_TYPE_AUTOMATIC_PROXY
#define WINHTTP_ACCESS_TYPE_AUTOMATIC_PROXY 4
#endif
#ifndef WINHTTP_OPTION_SECURE_PROTOCOLS
#define WINHTTP_OPTION_SECURE_PROTOCOLS 84
#endif
#ifndef WINHTTP_FLAG_SECURE_PROTOCOL_TLS1_2
#define WINHTTP_FLAG_SECURE_PROTOCOL_TLS1_2 0x00000800
#endif
#ifndef WINHTTP_FLAG_SECURE_PROTOCOL_TLS1_3
#define WINHTTP_FLAG_SECURE_PROTOCOL_TLS1_3 0x00002000
#endif
#ifndef WINHTTP_OPTION_REDIRECT_POLICY
#define WINHTTP_OPTION_REDIRECT_POLICY 88
#endif
#ifndef WINHTTP_OPTION_REDIRECT_POLICY_NEVER
#define WINHTTP_OPTION_REDIRECT_POLICY_NEVER 0
#endif
#ifndef WINHTTP_OPTION_REDIRECT_POLICY_ALWAYS
#define WINHTTP_OPTION_REDIRECT_POLICY_ALWAYS 2
#endif

static const wchar_t *kOfficialGhRepos[] = {
    OFFICIAL_GH_REPO
};

static wchar_t g_remoteReleaseUrl[512] = L"";
static wchar_t g_remoteExeUrl[512] = L"";
static wchar_t g_remoteFallbackExeUrl[512] = L"";
static bool    g_hasNewerUpdate = false;
static bool    g_isChannelSwitch = false;
static wchar_t g_startupUpdateBanner[256] = L"";

typedef struct {
    bool ok;
    bool hasNewer;
    bool isChannelSwitch;
    bool autoApply;
    wchar_t status[512];
    wchar_t releaseUrl[512];
    wchar_t exeUrl[512];
    wchar_t fallbackExeUrl[512];
} ManualUpdateResult;

typedef struct {
    HWND settingsHwnd;
    bool autoApply;
} ManualThreadParam;

typedef struct {
    HWND settingsHwnd;
    wchar_t exeUrl[512];
    wchar_t fallbackExeUrl[512];
} ApplyThreadParam;

static bool winhttp_fetch_once(DWORD accessType, const wchar_t *host, INTERNET_PORT port,
                               const wchar_t *path, bool useSsl, const wchar_t *acceptHdr,
                               bool followRedirects, DWORD *outStatusCode,
                               char **outBuf, DWORD *outLen,
                               wchar_t *outLocation, size_t locCap) {
    *outStatusCode = 0;
    *outBuf = NULL;
    *outLen = 0;
    if (outLocation && locCap > 0) outLocation[0] = L'\0';

    HINTERNET hSession = WinHttpOpen(L"Mozilla/5.0 (Windows NT 10.0; Win64; x64) FolderCreator/" APP_VERSION,
                                     accessType, WINHTTP_NO_PROXY_NAME, WINHTTP_NO_PROXY_BYPASS, 0);
    if (!hSession) return false;

    WinHttpSetTimeouts(hSession, 5000, 6000, 6000, 18000);

    DWORD protos = WINHTTP_FLAG_SECURE_PROTOCOL_TLS1_2 | WINHTTP_FLAG_SECURE_PROTOCOL_TLS1_3;
    if (!WinHttpSetOption(hSession, WINHTTP_OPTION_SECURE_PROTOCOLS, &protos, sizeof(protos))) {
        protos = WINHTTP_FLAG_SECURE_PROTOCOL_TLS1_2;
        WinHttpSetOption(hSession, WINHTTP_OPTION_SECURE_PROTOCOLS, &protos, sizeof(protos));
    }

    HINTERNET hConnect = WinHttpConnect(hSession, host, port, 0);
    if (!hConnect) {
        WinHttpCloseHandle(hSession);
        return false;
    }

    HINTERNET hRequest = WinHttpOpenRequest(hConnect, L"GET", path, NULL,
                                            WINHTTP_NO_REFERER, WINHTTP_DEFAULT_ACCEPT_TYPES,
                                            WINHTTP_FLAG_REFRESH | (useSsl ? WINHTTP_FLAG_SECURE : 0));
    if (!hRequest) {
        WinHttpCloseHandle(hConnect);
        WinHttpCloseHandle(hSession);
        return false;
    }

    DWORD redir = followRedirects ? WINHTTP_OPTION_REDIRECT_POLICY_ALWAYS : WINHTTP_OPTION_REDIRECT_POLICY_NEVER;
    WinHttpSetOption(hRequest, WINHTTP_OPTION_REDIRECT_POLICY, &redir, sizeof(redir));

    {
        wchar_t hdr[320];
        if (acceptHdr && acceptHdr[0]) {
            _snwprintf(hdr, 319,
                L"Accept: %ls\r\nCache-Control: no-cache, no-store, must-revalidate\r\nPragma: no-cache\r\n",
                acceptHdr);
        } else {
            _snwprintf(hdr, 319,
                L"Cache-Control: no-cache, no-store, must-revalidate\r\nPragma: no-cache\r\n");
        }
        hdr[319] = L'\0';
        WinHttpAddRequestHeaders(hRequest, hdr, -1L, WINHTTP_ADDREQ_FLAG_ADD);
    }

    BOOL ok = WinHttpSendRequest(hRequest, WINHTTP_NO_ADDITIONAL_HEADERS, 0,
                                 WINHTTP_NO_REQUEST_DATA, 0, 0, 0) &&
              WinHttpReceiveResponse(hRequest, NULL);
    if (!ok) {
        WinHttpCloseHandle(hRequest);
        WinHttpCloseHandle(hConnect);
        WinHttpCloseHandle(hSession);
        return false;
    }

    DWORD statusCode = 0, sz = sizeof(statusCode);
    WinHttpQueryHeaders(hRequest, WINHTTP_QUERY_STATUS_CODE | WINHTTP_QUERY_FLAG_NUMBER,
                        WINHTTP_HEADER_NAME_BY_INDEX, &statusCode, &sz, WINHTTP_NO_HEADER_INDEX);
    *outStatusCode = statusCode;

    if (outLocation && locCap > 1) {
        DWORD locBytes = (DWORD)((locCap - 1) * sizeof(wchar_t));
        if (!WinHttpQueryHeaders(hRequest, WINHTTP_QUERY_LOCATION,
                                 WINHTTP_HEADER_NAME_BY_INDEX, outLocation, &locBytes, WINHTTP_NO_HEADER_INDEX)) {
            outLocation[0] = L'\0';
        } else {
            outLocation[locCap - 1] = L'\0';
        }
    }

    DWORD cap = 16384;
    DWORD total = 0;
    char *buf = (char *)malloc(cap);
    if (!buf) {
        WinHttpCloseHandle(hRequest);
        WinHttpCloseHandle(hConnect);
        WinHttpCloseHandle(hSession);
        return false;
    }

    const DWORD maxAllowed = 16u * 1024u * 1024u;
    DWORD avail = 0;
    while (WinHttpQueryDataAvailable(hRequest, &avail) && avail > 0) {
        if (total + avail + 1 > maxAllowed) break;
        if (total + avail + 1 > cap) {
            DWORD nextCap = cap * 2;
            while (nextCap < total + avail + 1) nextCap *= 2;
            if (nextCap > maxAllowed) nextCap = maxAllowed;
            char *nb = (char *)realloc(buf, nextCap);
            if (!nb) break;
            buf = nb;
            cap = nextCap;
        }
        DWORD readBytes = 0;
        if (!WinHttpReadData(hRequest, buf + total, avail, &readBytes) || readBytes == 0) break;
        total += readBytes;
    }
    buf[total] = '\0';

    WinHttpCloseHandle(hRequest);
    WinHttpCloseHandle(hConnect);
    WinHttpCloseHandle(hSession);

    *outBuf = buf;
    *outLen = total;
    return true;
}

static bool winhttp_get_buf(const wchar_t *host, INTERNET_PORT port, const wchar_t *path,
                            bool useSsl, const wchar_t *acceptHdr,
                            bool followRedirects, DWORD *outStatusCode,
                            char **outBuf, DWORD *outLen,
                            wchar_t *outLocation, size_t locCap) {
    if (winhttp_fetch_once(WINHTTP_ACCESS_TYPE_AUTOMATIC_PROXY, host, port, path, useSsl, acceptHdr,
                           followRedirects, outStatusCode, outBuf, outLen, outLocation, locCap)) {
        return true;
    }
    if (winhttp_fetch_once(WINHTTP_ACCESS_TYPE_DEFAULT_PROXY, host, port, path, useSsl, acceptHdr,
                           followRedirects, outStatusCode, outBuf, outLen, outLocation, locCap)) {
        return true;
    }
    return winhttp_fetch_once(WINHTTP_ACCESS_TYPE_NO_PROXY, host, port, path, useSsl, acceptHdr,
                              followRedirects, outStatusCode, outBuf, outLen, outLocation, locCap);
}

static bool winhttp_get_url(const wchar_t *fullUrl, const wchar_t *acceptHdr,
                            DWORD *outStatusCode, char **outBuf, DWORD *outLen) {
    URL_COMPONENTS uc;
    ZeroMemory(&uc, sizeof(uc));
    uc.dwStructSize = sizeof(uc);
    wchar_t host[256] = L"";
    wchar_t path[1024] = L"";
    uc.lpszHostName = host;
    uc.dwHostNameLength = 255;
    uc.lpszUrlPath = path;
    uc.dwUrlPathLength = 1023;
    if (!WinHttpCrackUrl(fullUrl, 0, 0, &uc)) return false;
    bool useSsl = (uc.nScheme == INTERNET_SCHEME_HTTPS);
    if (path[0] == L'\0') wcscpy(path, L"/");
    return winhttp_get_buf(host, uc.nPort, path, useSsl, acceptHdr, true,
                           outStatusCode, outBuf, outLen, NULL, 0);
}

static int compare_pre_str_ascii(const char *pa, const char *pb) {
    bool aPre = (pa && pa[0] != '\0');
    bool bPre = (pb && pb[0] != '\0');
    if (!aPre && !bPre) return 0;
    if (!aPre && bPre) return 1;  // stable > prerelease
    if (aPre && !bPre) return -1;

    while (*pa && *pb) {
        const char *da = strchr(pa, '.');
        const char *db = strchr(pb, '.');
        size_t la = da ? (size_t)(da - pa) : strlen(pa);
        size_t lb = db ? (size_t)(db - pb) : strlen(pb);

        bool aNum = la > 0, bNum = lb > 0;
        for (size_t i = 0; i < la; i++) if (pa[i] < '0' || pa[i] > '9') { aNum = false; break; }
        for (size_t i = 0; i < lb; i++) if (pb[i] < '0' || pb[i] > '9') { bNum = false; break; }

        if (aNum && bNum) {
            long va = strtol(pa, NULL, 10);
            long vb = strtol(pb, NULL, 10);
            if (va != vb) return (va > vb) ? 1 : -1;
        } else if (aNum && !bNum) {
            return -1;
        } else if (!aNum && bNum) {
            return 1;
        } else {
            size_t minL = la < lb ? la : lb;
            int cmp = _strnicmp(pa, pb, minL);
            if (cmp != 0) return (cmp > 0) ? 1 : -1;
            if (la != lb) return (la > lb) ? 1 : -1;
        }
        pa = da ? (da + 1) : "";
        pb = db ? (db + 1) : "";
    }
    if (*pa) return 1;
    if (*pb) return -1;
    return 0;
}

static void parse_semver_w(const wchar_t *s, int *maj, int *min, int *pat, char *preOut, size_t preCap) {
    *maj = 0; *min = 0; *pat = 0;
    if (preOut && preCap > 0) preOut[0] = '\0';
    if (!s) return;
    while (*s == L'v' || *s == L'V' || iswspace(*s)) s++;
    const wchar_t *p = s;
    *maj = (int)wcstol(p, (wchar_t **)&p, 10);
    if (*p == L'.') {
        p++;
        *min = (int)wcstol(p, (wchar_t **)&p, 10);
    }
    if (*p == L'.') {
        p++;
        *pat = (int)wcstol(p, (wchar_t **)&p, 10);
    }
    if (*p == L'-' && preOut && preCap > 1) {
        p++;
        size_t i = 0;
        while (p[i] && p[i] != L'+' && !iswspace(p[i]) && i + 1 < preCap) {
            preOut[i] = (char)(p[i] & 0x7f);
            i++;
        }
        preOut[i] = '\0';
    }
}

static int compare_semver_w(const wchar_t *remote, const wchar_t *local) {
    int rm = 0, rn = 0, rp = 0;
    int lm = 0, ln = 0, lp = 0;
    char rPre[64] = "", lPre[64] = "";
    parse_semver_w(remote, &rm, &rn, &rp, rPre, sizeof(rPre));
    parse_semver_w(local, &lm, &ln, &lp, lPre, sizeof(lPre));
    if (rm != lm) return (rm > lm) ? 1 : -1;
    if (rn != ln) return (rn > ln) ? 1 : -1;
    if (rp != lp) return (rp > lp) ? 1 : -1;
    return compare_pre_str_ascii(rPre, lPre);
}

static bool extract_json_string(const char *json, const char *key, char *out, size_t outCap) {
    if (!json || !key || !out || outCap == 0) return false;
    out[0] = '\0';
    char pat[128];
    _snprintf(pat, sizeof(pat) - 1, "\"%s\"", key);
    pat[sizeof(pat) - 1] = '\0';

    const char *cur = json;
    while ((cur = strstr(cur, pat)) != NULL) {
        const char *p = cur + strlen(pat);
        while (*p == ' ' || *p == '\t' || *p == '\r' || *p == '\n') p++;
        if (*p != ':') { cur += strlen(pat); continue; }
        p++;
        while (*p == ' ' || *p == '\t' || *p == '\r' || *p == '\n') p++;
        if (*p != '"') { cur += strlen(pat); continue; }
        p++;
        size_t i = 0;
        while (*p && *p != '"' && i + 1 < outCap) {
            if (*p == '\\' && *(p + 1)) {
                p++;
                out[i++] = *p++;
            } else {
                out[i++] = *p++;
            }
        }
        out[i] = '\0';
        return i > 0;
    }
    return false;
}

static void extract_exe_asset_url(const char *json, char *outUrl, size_t cap) {
    if (!json || !outUrl || cap == 0) return;
    outUrl[0] = '\0';
    const char *pat = "\"browser_download_url\"";
    const char *cur = json;
    while ((cur = strstr(cur, pat)) != NULL) {
        const char *p = cur + strlen(pat);
        while (*p == ' ' || *p == '\t' || *p == '\r' || *p == '\n') p++;
        if (*p == ':') {
            p++;
            while (*p == ' ' || *p == '\t' || *p == '\r' || *p == '\n') p++;
            if (*p == '"') {
                p++;
                char tmp[512];
                size_t i = 0;
                while (*p && *p != '"' && i + 1 < sizeof(tmp)) {
                    if (*p == '\\' && *(p + 1)) p++;
                    tmp[i++] = *p++;
                }
                tmp[i] = '\0';
                if (i >= 4 && _stricmp(tmp + i - 4, ".exe") == 0) {
                    size_t copyLen = i < cap - 1 ? i : cap - 1;
                    memcpy(outUrl, tmp, copyLen);
                    outUrl[copyLen] = '\0';
                    return;
                }
            }
        }
        cur += strlen(pat);
    }
}

static void extract_tag_from_location(const wchar_t *loc, char *tagUtf8, size_t tagCap) {
    if (!loc || !loc[0] || !tagUtf8 || tagCap == 0) return;
    const wchar_t *tagPos = wcsstr(loc, L"/releases/tag/");
    if (!tagPos) return;
    tagPos += 14;
    wchar_t tagTmp[128] = L"";
    size_t ti = 0;
    while (tagPos[ti] && tagPos[ti] != L'?' && tagPos[ti] != L'#' && tagPos[ti] != L'/' && ti < 127) {
        tagTmp[ti] = tagPos[ti];
        ti++;
    }
    tagTmp[ti] = L'\0';
    if (tagTmp[0]) {
        WideCharToMultiByte(CP_UTF8, 0, tagTmp, -1, tagUtf8, (int)tagCap - 1, NULL, NULL);
        tagUtf8[tagCap - 1] = '\0';
    }
}

static bool is_beta_tag_utf8(const char *s) {
    if (!s) return false;
    for (const char *p = s; *p; p++) {
        if (_strnicmp(p, "-beta", 5) == 0 ||
            _strnicmp(p, "-alpha", 6) == 0 ||
            _strnicmp(p, "-rc", 3) == 0 ||
            _strnicmp(p, "-pre", 4) == 0) {
            return true;
        }
    }
    return false;
}

static bool is_beta_tag_w(const wchar_t *s) {
    if (!s) return false;
    for (const wchar_t *p = s; *p; p++) {
        if (_wcsnicmp(p, L"-beta", 5) == 0 ||
            _wcsnicmp(p, L"-alpha", 6) == 0 ||
            _wcsnicmp(p, L"-rc", 3) == 0 ||
            _wcsnicmp(p, L"-pre", 4) == 0) {
            return true;
        }
    }
    return false;
}

static void parse_semver_utf8(const char *s, int *maj, int *min, int *pat,
                              char *preOut, size_t preCap, bool *ok) {
    *maj = 0; *min = 0; *pat = 0;
    if (preOut && preCap > 0) preOut[0] = '\0';
    if (ok) *ok = false;
    if (!s) return;
    while (*s == 'v' || *s == 'V' || *s == ' ' || *s == '\t') s++;
    if (*s < '0' || *s > '9') return;
    char *p = (char *)s;
    *maj = (int)strtol(p, &p, 10);
    if (*p == '.') {
        p++;
        *min = (int)strtol(p, &p, 10);
    }
    if (*p == '.') {
        p++;
        *pat = (int)strtol(p, &p, 10);
    }
    if (*p == '-' && preOut && preCap > 1) {
        p++;
        size_t i = 0;
        while (p[i] && p[i] != '+' && p[i] != ' ' && p[i] != '\t' && p[i] != '\r' && p[i] != '\n' && i + 1 < preCap) {
            preOut[i] = p[i];
            i++;
        }
        preOut[i] = '\0';
    }
    if (ok) *ok = true;
}

static int compare_semver_utf8(const char *remote, const char *local) {
    int rm = 0, rn = 0, rp = 0;
    int lm = 0, ln = 0, lp = 0;
    char rPre[64] = "", lPre[64] = "";
    bool rOk = false, lOk = false;
    parse_semver_utf8(remote, &rm, &rn, &rp, rPre, sizeof(rPre), &rOk);
    parse_semver_utf8(local, &lm, &ln, &lp, lPre, sizeof(lPre), &lOk);
    if (!rOk && !lOk) return 0;
    if (rOk && !lOk) return 1;
    if (!rOk && lOk) return -1;
    if (rm != lm) return (rm > lm) ? 1 : -1;
    if (rn != ln) return (rn > ln) ? 1 : -1;
    if (rp != lp) return (rp > lp) ? 1 : -1;
    return compare_pre_str_ascii(rPre, lPre);
}

static void consider_candidate(char *bestTag, size_t tagCap,
                               char *bestUrl, size_t urlCap,
                               char *bestExe, size_t exeCap,
                               char *bestFallback, size_t fallbackCap,
                               const char *candTag, const char *candUrl,
                               const char *candExe, const char *candFallback) {
    if (!candTag || !candTag[0]) return;
    if (!g_useBeta && is_beta_tag_utf8(candTag)) return;
    int m = 0, n = 0, p = 0;
    bool valid = false;
    parse_semver_utf8(candTag, &m, &n, &p, NULL, 0, &valid);
    if (!valid) return;

    int cmp = bestTag[0] ? compare_semver_utf8(candTag, bestTag) : 1;
    if (cmp > 0) {
        strncpy(bestTag, candTag, tagCap - 1);
        bestTag[tagCap - 1] = '\0';
        if (candUrl && candUrl[0]) {
            strncpy(bestUrl, candUrl, urlCap - 1);
            bestUrl[urlCap - 1] = '\0';
        } else {
            bestUrl[0] = '\0';
        }
        if (candExe && candExe[0]) {
            strncpy(bestExe, candExe, exeCap - 1);
            bestExe[exeCap - 1] = '\0';
        } else {
            bestExe[0] = '\0';
        }
        if (candFallback && candFallback[0]) {
            strncpy(bestFallback, candFallback, fallbackCap - 1);
            bestFallback[fallbackCap - 1] = '\0';
        } else {
            bestFallback[0] = '\0';
        }
    } else if (cmp == 0) {
        if (!bestUrl[0] && candUrl && candUrl[0]) {
            strncpy(bestUrl, candUrl, urlCap - 1);
            bestUrl[urlCap - 1] = '\0';
        }
        if (!bestExe[0] && candExe && candExe[0]) {
            strncpy(bestExe, candExe, exeCap - 1);
            bestExe[exeCap - 1] = '\0';
        }
        if (!bestFallback[0] && candFallback && candFallback[0]) {
            strncpy(bestFallback, candFallback, fallbackCap - 1);
            bestFallback[fallbackCap - 1] = '\0';
        }
    }
}

static bool extract_app_version_ts(const char *src, char *out, size_t outCap) {
    if (!src || !out || outCap == 0) return false;
    out[0] = '\0';
    const char *cur = strstr(src, "APP_VERSION");
    if (!cur) return false;
    const char *eq = strchr(cur, '=');
    if (!eq) return false;
    const char *p = eq + 1;
    while (*p == ' ' || *p == '\t') p++;
    if (*p != '\'' && *p != '"') return false;
    char quote = *p++;
    size_t i = 0;
    while (*p && *p != quote && i + 1 < outCap) {
        out[i++] = *p++;
    }
    out[i] = '\0';
    return i > 0;
}

static void extract_best_tag_from_html(const char *html, const char *repoUtf8, char *bestTag, size_t tagCap) {
    if (!html || !repoUtf8 || !bestTag || tagCap == 0) return;
    char needle[320];
    _snprintf(needle, sizeof(needle) - 1, "/%s/releases/tag/", repoUtf8);
    needle[sizeof(needle) - 1] = '\0';
    size_t needleLen = strlen(needle);
    if (needleLen == 0) return;

    const char *cur = html;
    while (*cur) {
        if (*cur == '/' && _strnicmp(cur, needle, needleLen) == 0) {
            const char *pos = cur + needleLen;
            char cand[128];
            size_t i = 0;
            while (pos[i] && pos[i] != '"' && pos[i] != '\'' && pos[i] != '?' && pos[i] != '#' &&
                   pos[i] != '<' && pos[i] != '/' && pos[i] != ' ' && i + 1 < sizeof(cand)) {
                cand[i] = pos[i];
                i++;
            }
            cand[i] = '\0';
            if (cand[0] && (g_useBeta || !is_beta_tag_utf8(cand))) {
                bool valid = false;
                int m = 0, n = 0, p = 0;
                parse_semver_utf8(cand, &m, &n, &p, NULL, 0, &valid);
                if (valid && (!bestTag[0] || compare_semver_utf8(cand, bestTag) > 0)) {
                    strncpy(bestTag, cand, tagCap - 1);
                    bestTag[tagCap - 1] = '\0';
                }
            }
            cur = pos + i;
        } else {
            cur++;
        }
    }
}

static void resolve_url_against_host(const char *rawUrl, const wchar_t *host, wchar_t *outW, size_t outCap) {
    if (!rawUrl || !rawUrl[0] || !outW || outCap == 0) return;
    if (rawUrl[0] == '/') {
        wchar_t relW[512] = L"";
        MultiByteToWideChar(CP_UTF8, 0, rawUrl, -1, relW, 511);
        relW[511] = L'\0';
        _snwprintf(outW, outCap - 1, L"https://%ls%ls", host, relW);
    } else {
        MultiByteToWideChar(CP_UTF8, 0, rawUrl, -1, outW, (int)outCap - 1);
    }
    outW[outCap - 1] = L'\0';
}

static bool try_check_gh_repo(const wchar_t *repoW,
                              char *tagUtf8, size_t tagCap,
                              char *urlUtf8, size_t urlCap,
                              char *exeUtf8, size_t exeCap,
                              char *fallbackExeUtf8, size_t fallbackCap,
                              bool *outRepoExists, bool *outAnyNet) {
    tagUtf8[0] = '\0';
    urlUtf8[0] = '\0';
    exeUtf8[0] = '\0';
    fallbackExeUtf8[0] = '\0';
    *outRepoExists = false;

    char repoUtf8[256] = "";
    WideCharToMultiByte(CP_UTF8, 0, repoW, -1, repoUtf8, sizeof(repoUtf8) - 1, NULL, NULL);
    repoUtf8[sizeof(repoUtf8) - 1] = '\0';

    static const wchar_t *branchesBeta[] = { L"beta", L"HEAD", L"main", L"master" };
    static const wchar_t *branchesStable[] = { L"HEAD", L"main", L"master" };
    const wchar_t **branches = g_useBeta ? branchesBeta : branchesStable;
    int branchCount = g_useBeta ? 4 : 3;
    static const wchar_t *manifestPaths[] = { L"public/version.json", L"version.json" };

    wchar_t path[512];
    DWORD code = 0, len = 0;
    char *body = NULL;
    ULONGLONG tick = GetTickCount64();
    const wchar_t *bestBranch = g_useBeta ? L"beta" : L"HEAD";

    // 1) Raw manifests & appMeta.ts across branches (cache-busted, zero API rate limit)
    bool rawJsonFound = false;
    for (int b = 0; b < branchCount && !rawJsonFound; b++) {
        for (int p = 0; p < 2 && !rawJsonFound; p++) {
            _snwprintf(path, 511, L"/%ls/%ls/%ls?t=%llu", repoW, branches[b], manifestPaths[p], tick);
            path[511] = L'\0';
            body = NULL;
            if (winhttp_get_buf(L"raw.githubusercontent.com", INTERNET_DEFAULT_HTTPS_PORT, path, true,
                                L"application/json", true, &code, &body, &len, NULL, 0)) {
                *outAnyNet = true;
                if (code == 200 && body) {
                    char cTag[128] = "", cExe[512] = "", cUrl[512] = "", cFb[512] = "", cChan[32] = "";
                    if (!extract_json_string(body, "tag", cTag, sizeof(cTag))) {
                        extract_json_string(body, "version", cTag, sizeof(cTag));
                    }
                    extract_json_string(body, "channel", cChan, sizeof(cChan));
                    extract_json_string(body, "exeUrl", cExe, sizeof(cExe));
                    bool isBetaEntry = (_stricmp(cChan, "beta") == 0) || is_beta_tag_utf8(cTag);
                    if (cTag[0] && (g_useBeta || !isBetaEntry)) {
                        *outRepoExists = true;
                        rawJsonFound = true;
                        bestBranch = branches[b];
                        _snprintf(cUrl, sizeof(cUrl) - 1, "https://github.com/%s/releases", repoUtf8);
                        cUrl[sizeof(cUrl) - 1] = '\0';
                        _snprintf(cFb, sizeof(cFb) - 1,
                                  "https://raw.githubusercontent.com/%s/%ls/public/FolderCreator.exe?t=%llu",
                                  repoUtf8, branches[b], tick);
                        cFb[sizeof(cFb) - 1] = '\0';
                        if (!cExe[0] || cExe[0] == '/') {
                            strncpy(cExe, cFb, sizeof(cExe) - 1);
                            cExe[sizeof(cExe) - 1] = '\0';
                        }
                        consider_candidate(tagUtf8, tagCap, urlUtf8, urlCap, exeUtf8, exeCap,
                                           fallbackExeUtf8, fallbackCap, cTag, cUrl, cExe, cFb);
                    }
                }
                free(body);
            }
        }

        if (rawJsonFound) break;

        // Also check src/config/appMeta.ts in case source was pushed without version.json
        _snwprintf(path, 511, L"/%ls/%ls/src/config/appMeta.ts?t=%llu", repoW, branches[b], tick);
        path[511] = L'\0';
        body = NULL;
        if (winhttp_get_buf(L"raw.githubusercontent.com", INTERNET_DEFAULT_HTTPS_PORT, path, true,
                            L"text/plain", true, &code, &body, &len, NULL, 0)) {
            *outAnyNet = true;
            if (code == 200 && body) {
                char cTag[128] = "";
                if (extract_app_version_ts(body, cTag, sizeof(cTag)) && (g_useBeta || !is_beta_tag_utf8(cTag))) {
                    *outRepoExists = true;
                    rawJsonFound = true;
                    bestBranch = branches[b];
                    char cUrl[512] = "", cExe[512] = "";
                    _snprintf(cUrl, sizeof(cUrl) - 1, "https://github.com/%s", repoUtf8);
                    cUrl[sizeof(cUrl) - 1] = '\0';
                    _snprintf(cExe, sizeof(cExe) - 1,
                              "https://raw.githubusercontent.com/%s/%ls/public/FolderCreator.exe?t=%llu",
                              repoUtf8, branches[b], tick);
                    cExe[sizeof(cExe) - 1] = '\0';
                    consider_candidate(tagUtf8, tagCap, urlUtf8, urlCap, exeUtf8, exeCap,
                                       fallbackExeUtf8, fallbackCap, cTag, cUrl, cExe, cExe);
                }
            }
            free(body);
        }
    }

    // 2) Check github.com/<repo>/releases/latest redirect (zero API rate limit; never skip even if version.json matched!)
    {
        wchar_t loc[512] = L"";
        _snwprintf(path, 511, L"/%ls/releases/latest", repoW);
        path[511] = L'\0';
        body = NULL;
        if (winhttp_get_buf(L"github.com", INTERNET_DEFAULT_HTTPS_PORT, path, true,
                            L"text/html", false, &code, &body, &len, loc, 512)) {
            *outAnyNet = true;
            free(body);
            if (code >= 200 && code < 400) *outRepoExists = true;
            if ((code == 301 || code == 302 || code == 307 || code == 308) && loc[0]) {
                char cTag[128] = "", cUrl[512] = "", cExe[512] = "", cFb[512] = "";
                extract_tag_from_location(loc, cTag, sizeof(cTag));
                if (cTag[0]) {
                    WideCharToMultiByte(CP_UTF8, 0, loc, -1, cUrl, sizeof(cUrl) - 1, NULL, NULL);
                    cUrl[sizeof(cUrl) - 1] = '\0';
                    _snprintf(cExe, sizeof(cExe) - 1,
                              "https://github.com/%s/releases/download/%s/FolderCreator.exe",
                              repoUtf8, cTag);
                    cExe[sizeof(cExe) - 1] = '\0';
                    _snprintf(cFb, sizeof(cFb) - 1,
                              "https://raw.githubusercontent.com/%s/%ls/public/FolderCreator.exe",
                              repoUtf8, bestBranch);
                    cFb[sizeof(cFb) - 1] = '\0';
                    consider_candidate(tagUtf8, tagCap, urlUtf8, urlCap, exeUtf8, exeCap,
                                       fallbackExeUtf8, fallbackCap, cTag, cUrl, cExe, cFb);
                }
            }
        }
    }

    // 3) Scan github.com/<repo>/releases HTML (handles pre-releases too)
    {
        _snwprintf(path, 511, L"/%ls/releases", repoW);
        path[511] = L'\0';
        body = NULL;
        if (winhttp_get_buf(L"github.com", INTERNET_DEFAULT_HTTPS_PORT, path, true,
                            L"text/html", true, &code, &body, &len, NULL, 0)) {
            *outAnyNet = true;
            if (code == 200 && body) {
                *outRepoExists = true;
                char cTag[128] = "";
                extract_best_tag_from_html(body, repoUtf8, cTag, sizeof(cTag));
                if (cTag[0]) {
                    char cUrl[512] = "", cExe[512] = "", cFb[512] = "";
                    _snprintf(cUrl, sizeof(cUrl) - 1, "https://github.com/%s/releases/tag/%s", repoUtf8, cTag);
                    cUrl[sizeof(cUrl) - 1] = '\0';
                    _snprintf(cExe, sizeof(cExe) - 1,
                              "https://github.com/%s/releases/download/%s/FolderCreator.exe",
                              repoUtf8, cTag);
                    cExe[sizeof(cExe) - 1] = '\0';
                    _snprintf(cFb, sizeof(cFb) - 1,
                              "https://raw.githubusercontent.com/%s/%ls/public/FolderCreator.exe",
                              repoUtf8, bestBranch);
                    cFb[sizeof(cFb) - 1] = '\0';
                    consider_candidate(tagUtf8, tagCap, urlUtf8, urlCap, exeUtf8, exeCap,
                                       fallbackExeUtf8, fallbackCap, cTag, cUrl, cExe, cFb);
                }
            }
            free(body);
        }
    }

    // 4) Scan github.com/<repo>/tags HTML (highest semver across all tags)
    {
        _snwprintf(path, 511, L"/%ls/tags", repoW);
        path[511] = L'\0';
        body = NULL;
        if (winhttp_get_buf(L"github.com", INTERNET_DEFAULT_HTTPS_PORT, path, true,
                            L"text/html", true, &code, &body, &len, NULL, 0)) {
            *outAnyNet = true;
            if (code == 200 && body) {
                *outRepoExists = true;
                char cTag[128] = "";
                extract_best_tag_from_html(body, repoUtf8, cTag, sizeof(cTag));
                if (cTag[0]) {
                    char cUrl[512] = "", cExe[512] = "", cFb[512] = "";
                    _snprintf(cUrl, sizeof(cUrl) - 1, "https://github.com/%s/releases/tag/%s", repoUtf8, cTag);
                    cUrl[sizeof(cUrl) - 1] = '\0';
                    _snprintf(cExe, sizeof(cExe) - 1,
                              "https://github.com/%s/releases/download/%s/FolderCreator.exe",
                              repoUtf8, cTag);
                    cExe[sizeof(cExe) - 1] = '\0';
                    _snprintf(cFb, sizeof(cFb) - 1,
                              "https://raw.githubusercontent.com/%s/%ls/public/FolderCreator.exe",
                              repoUtf8, bestBranch);
                    cFb[sizeof(cFb) - 1] = '\0';
                    consider_candidate(tagUtf8, tagCap, urlUtf8, urlCap, exeUtf8, exeCap,
                                       fallbackExeUtf8, fallbackCap, cTag, cUrl, cExe, cFb);
                }
            }
            free(body);
        }
    }

    // 5) Optional GitHub API check only if tag not found yet or exact asset URL needed
    if (!tagUtf8[0] || !exeUtf8[0]) {
        _snwprintf(path, 511, L"/repos/%ls/releases?per_page=1", repoW);
        path[511] = L'\0';
        body = NULL;
        if (winhttp_get_buf(L"api.github.com", INTERNET_DEFAULT_HTTPS_PORT, path, true,
                            L"application/vnd.github+json", true, &code, &body, &len, NULL, 0)) {
            *outAnyNet = true;
            if (code == 200 && body) {
                *outRepoExists = true;
                char cTag[128] = "", cUrl[512] = "", cExe[512] = "", cFb[512] = "";
                if (!extract_json_string(body, "tag_name", cTag, sizeof(cTag))) {
                    extract_json_string(body, "name", cTag, sizeof(cTag));
                }
                extract_json_string(body, "html_url", cUrl, sizeof(cUrl));
                extract_exe_asset_url(body, cExe, sizeof(cExe));
                if (cTag[0]) {
                    _snprintf(cFb, sizeof(cFb) - 1,
                              "https://raw.githubusercontent.com/%s/%ls/public/FolderCreator.exe",
                              repoUtf8, bestBranch);
                    cFb[sizeof(cFb) - 1] = '\0';
                    consider_candidate(tagUtf8, tagCap, urlUtf8, urlCap, exeUtf8, exeCap,
                                       fallbackExeUtf8, fallbackCap, cTag, cUrl, cExe, cFb);
                }
            }
            free(body);
        }
    }

    if (tagUtf8[0]) {
        if (!exeUtf8[0]) {
            const char *prefix = (tagUtf8[0] == 'v' || tagUtf8[0] == 'V') ? "" : "v";
            _snprintf(exeUtf8, exeCap - 1,
                      "https://github.com/%s/releases/download/%s%s/FolderCreator.exe",
                      repoUtf8, prefix, tagUtf8);
            exeUtf8[exeCap - 1] = '\0';
        }
        if (!fallbackExeUtf8[0]) {
            _snprintf(fallbackExeUtf8, fallbackCap - 1,
                      "https://raw.githubusercontent.com/%s/%ls/public/FolderCreator.exe",
                      repoUtf8, bestBranch);
            fallbackExeUtf8[fallbackCap - 1] = '\0';
        }
        return true;
    }

    // Check if the repo exists at all (200 vs 404) so diagnostics are accurate
    if (!*outRepoExists) {
        _snwprintf(path, 511, L"/%ls", repoW);
        path[511] = L'\0';
        body = NULL;
        if (winhttp_get_buf(L"github.com", INTERNET_DEFAULT_HTTPS_PORT, path, true,
                            L"text/html", true, &code, &body, &len, NULL, 0)) {
            *outAnyNet = true;
            free(body);
            if (code == 200) *outRepoExists = true;
        }
    }

    return false;
}

static bool check_github_release(wchar_t *outStatus, size_t outCap,
                                 wchar_t *outUrl, size_t urlCap,
                                 wchar_t *outExeUrl, size_t exeCap,
                                 wchar_t *outFallbackExeUrl, size_t fallbackCap,
                                 bool *outHasNewer,
                                 bool *outIsChannelSwitch) {
    outUrl[0] = L'\0';
    if (outExeUrl && exeCap > 0) outExeUrl[0] = L'\0';
    if (outFallbackExeUrl && fallbackCap > 0) outFallbackExeUrl[0] = L'\0';
    if (outHasNewer) *outHasNewer = false;
    if (outIsChannelSwitch) *outIsChannelSwitch = false;

    bool anyNetworkOk = false;
    bool anyRepoExists = false;

    char tagUtf8[128] = "";
    char urlUtf8[512] = "";
    char exeUtf8[512] = "";
    char fallbackUtf8[512] = "";
    const wchar_t *matchedRepo = OFFICIAL_GH_REPO;

    int repoCount = (int)(sizeof(kOfficialGhRepos) / sizeof(kOfficialGhRepos[0]));
    for (int i = 0; i < repoCount; i++) {
        bool repoExists = false;
        char cTag[128] = "", cUrl[512] = "", cExe[512] = "", cFb[512] = "";
        if (try_check_gh_repo(kOfficialGhRepos[i], cTag, sizeof(cTag),
                              cUrl, sizeof(cUrl), cExe, sizeof(cExe),
                              cFb, sizeof(cFb), &repoExists, &anyNetworkOk)) {
            anyRepoExists = true;
            if (!tagUtf8[0] || compare_semver_utf8(cTag, tagUtf8) > 0) {
                matchedRepo = kOfficialGhRepos[i];
                consider_candidate(tagUtf8, sizeof(tagUtf8), urlUtf8, sizeof(urlUtf8),
                                   exeUtf8, sizeof(exeUtf8), fallbackUtf8, sizeof(fallbackUtf8),
                                   cTag, cUrl, cExe, cFb);
            }
        }
        if (repoExists) anyRepoExists = true;
    }

    // Also query hosted live channel endpoint (/api/channel-version?channel=stable|beta)
    // and compare with GitHub so beta<->stable switching works seamlessly even before GitHub push
    {
        DWORD code = 0, len = 0;
        char *body = NULL;
        wchar_t chanPath[160];
        const wchar_t *chanName = g_useBeta ? L"beta" : L"stable";
        _snwprintf(chanPath, 159, L"/api/channel-version?channel=%ls&t=%llu", chanName, GetTickCount64());
        chanPath[159] = L'\0';
        if (winhttp_get_buf(SHARED_APP_HOST, INTERNET_DEFAULT_HTTPS_PORT, chanPath, true,
                            L"application/json", true, &code, &body, &len, NULL, 0)) {
            anyNetworkOk = true;
            if (code == 200 && body) {
                char cTag[128] = "", cExeRel[512] = "", cChan[32] = "";
                if (!extract_json_string(body, "tag", cTag, sizeof(cTag))) {
                    extract_json_string(body, "version", cTag, sizeof(cTag));
                }
                extract_json_string(body, "channel", cChan, sizeof(cChan));
                if (!extract_json_string(body, "exeUrl", cExeRel, sizeof(cExeRel))) {
                    extract_json_string(body, "url", cExeRel, sizeof(cExeRel));
                }
                bool isBetaEntry = (_stricmp(cChan, "beta") == 0) || is_beta_tag_utf8(cTag);
                if (cTag[0] && (g_useBeta || !isBetaEntry)) {
                    wchar_t fullExeW[512] = L"";
                    char fullExeUtf8[512] = "", fullUrlUtf8[512] = "";
                    resolve_url_against_host(cExeRel[0] ? cExeRel : (g_useBeta ? "/api/channel-exe?channel=beta" : "/api/channel-exe?channel=stable"),
                                             SHARED_APP_HOST, fullExeW, 512);
                    WideCharToMultiByte(CP_UTF8, 0, fullExeW, -1, fullExeUtf8, sizeof(fullExeUtf8) - 1, NULL, NULL);
                    fullExeUtf8[sizeof(fullExeUtf8) - 1] = '\0';
                    _snprintf(fullUrlUtf8, sizeof(fullUrlUtf8) - 1, "https://%ls/", SHARED_APP_HOST);
                    fullUrlUtf8[sizeof(fullUrlUtf8) - 1] = '\0';
                    consider_candidate(tagUtf8, sizeof(tagUtf8), urlUtf8, sizeof(urlUtf8),
                                       exeUtf8, sizeof(exeUtf8), fallbackUtf8, sizeof(fallbackUtf8),
                                       cTag, fullUrlUtf8, fullExeUtf8, fullExeUtf8);
                }
            }
            free(body);
        } else if (g_useBeta) {
            // Legacy /version.json fallback for beta channel
            wchar_t manifestPath[128];
            _snwprintf(manifestPath, 127, L"/version.json?t=%llu", GetTickCount64());
            manifestPath[127] = L'\0';
            if (winhttp_get_buf(SHARED_APP_HOST, INTERNET_DEFAULT_HTTPS_PORT, manifestPath, true,
                                L"application/json", true, &code, &body, &len, NULL, 0)) {
                anyNetworkOk = true;
                if (code == 200 && body) {
                    char cTag[128] = "", cExeRel[512] = "";
                    if (!extract_json_string(body, "tag", cTag, sizeof(cTag))) {
                        extract_json_string(body, "version", cTag, sizeof(cTag));
                    }
                    if (!extract_json_string(body, "exeUrl", cExeRel, sizeof(cExeRel))) {
                        extract_json_string(body, "url", cExeRel, sizeof(cExeRel));
                    }
                    if (cTag[0]) {
                        wchar_t fullExeW[512] = L"";
                        char fullExeUtf8[512] = "", fullUrlUtf8[512] = "";
                        resolve_url_against_host(cExeRel[0] ? cExeRel : "/FolderCreator.exe",
                                                 SHARED_APP_HOST, fullExeW, 512);
                        WideCharToMultiByte(CP_UTF8, 0, fullExeW, -1, fullExeUtf8, sizeof(fullExeUtf8) - 1, NULL, NULL);
                        fullExeUtf8[sizeof(fullExeUtf8) - 1] = '\0';
                        _snprintf(fullUrlUtf8, sizeof(fullUrlUtf8) - 1, "https://%ls/", SHARED_APP_HOST);
                        fullUrlUtf8[sizeof(fullUrlUtf8) - 1] = '\0';
                        consider_candidate(tagUtf8, sizeof(tagUtf8), urlUtf8, sizeof(urlUtf8),
                                           exeUtf8, sizeof(exeUtf8), fallbackUtf8, sizeof(fallbackUtf8),
                                           cTag, fullUrlUtf8, fullExeUtf8, fullExeUtf8);
                    }
                }
                free(body);
            }
        }
    }

    if (tagUtf8[0]) {
        wchar_t tagW[128] = L"";
        MultiByteToWideChar(CP_UTF8, 0, tagUtf8, -1, tagW, 127);
        if (urlUtf8[0]) {
            MultiByteToWideChar(CP_UTF8, 0, urlUtf8, -1, outUrl, (int)urlCap - 1);
        } else {
            _snwprintf(outUrl, urlCap - 1, L"https://github.com/%ls/releases", matchedRepo);
        }
        outUrl[urlCap - 1] = L'\0';

        if (exeUtf8[0] && outExeUrl && exeCap > 0) {
            MultiByteToWideChar(CP_UTF8, 0, exeUtf8, -1, outExeUrl, (int)exeCap - 1);
            outExeUrl[exeCap - 1] = L'\0';
        }
        if (fallbackUtf8[0] && outFallbackExeUrl && fallbackCap > 0) {
            MultiByteToWideChar(CP_UTF8, 0, fallbackUtf8, -1, outFallbackExeUrl, (int)fallbackCap - 1);
            outFallbackExeUrl[fallbackCap - 1] = L'\0';
        }

        const wchar_t *cleanTag = (tagW[0] == L'v' || tagW[0] == L'V') ? tagW + 1 : tagW;
        int cmp = compare_semver_w(cleanTag, APP_VERSION);
        bool remoteIsBeta = is_beta_tag_w(cleanTag);
        bool channelSwitch = (APP_IS_BETA && !g_useBeta && !remoteIsBeta) || (!APP_IS_BETA && g_useBeta && remoteIsBeta);

        if (outIsChannelSwitch) *outIsChannelSwitch = channelSwitch;

        if (channelSwitch && !g_useBeta) {
            if (outHasNewer) *outHasNewer = true;
            _snwprintf(outStatus, outCap - 1,
                LSTR(L"Готова стабільна версія: v%ls (перемикання з бета v%ls)",
                     L"Stable version ready: v%ls (switch from beta v%ls)"),
                cleanTag, APP_VERSION);
        } else if (channelSwitch && g_useBeta) {
            if (outHasNewer) *outHasNewer = true;
            _snwprintf(outStatus, outCap - 1,
                LSTR(L"Готова бета-версія: v%ls (перемикання зі стабільної v%ls)",
                     L"Beta version ready: v%ls (switch from stable v%ls)"),
                cleanTag, APP_VERSION);
        } else if (cmp > 0) {
            if (outHasNewer) *outHasNewer = true;
            _snwprintf(outStatus, outCap - 1,
                LSTR(L"Знайдено нову версію: v%ls (поточна: v%ls)", L"New version found: v%ls (current: v%ls)"),
                cleanTag, APP_VERSION);
        } else {
            if (outHasNewer) *outHasNewer = false;
            _snwprintf(outStatus, outCap - 1,
                LSTR(L"У вас встановлена актуальна версія: v%ls", L"You are running the latest version: v%ls"),
                APP_VERSION);
        }
        outStatus[outCap - 1] = L'\0';
        return true;
    }

    _snwprintf(outUrl, urlCap - 1, L"https://github.com/%ls/releases", OFFICIAL_GH_REPO);
    outUrl[urlCap - 1] = L'\0';

    if (!anyNetworkOk) {
        _snwprintf(outStatus, outCap - 1,
            LSTR(L"Немає підключення до мережі. Перевірте інтернет або брандмауер.",
                 L"No network connection. Check your internet or firewall."));
        outStatus[outCap - 1] = L'\0';
        return false;
    }

    if (anyRepoExists) {
        _snwprintf(outStatus, outCap - 1,
            LSTR(L"У вас актуальна версія: v%ls (нових релізів ще не опубліковано).",
                 L"You are up to date: v%ls (no newer releases published yet)."), APP_VERSION);
    } else {
        _snwprintf(outStatus, outCap - 1,
            LSTR(L"Репозиторій %ls не знайдено або недоступний. Поточна: v%ls",
                 L"Repository %ls not found or unreachable. Current: v%ls"), OFFICIAL_GH_REPO, APP_VERSION);
    }
    outStatus[outCap - 1] = L'\0';
    return true;
}

static bool prepare_exe_update_bat(const wchar_t *exeUrl, const wchar_t *fallbackExeUrl,
                                   wchar_t *outBatPath, size_t batCap) {
    if (!exeUrl || !exeUrl[0] || !outBatPath || batCap == 0) return false;
    outBatPath[0] = L'\0';

    DWORD code = 0, len = 0;
    char *exeBuf = NULL;
    bool gotValidExe = false;

    if (winhttp_get_url(exeUrl, L"application/octet-stream", &code, &exeBuf, &len) &&
        code == 200 && exeBuf && len >= 4096 && exeBuf[0] == 'M' && exeBuf[1] == 'Z') {
        gotValidExe = true;
    } else if (fallbackExeUrl && fallbackExeUrl[0] && _wcsicmp(exeUrl, fallbackExeUrl) != 0) {
        if (exeBuf) { free(exeBuf); exeBuf = NULL; }
        code = 0; len = 0;
        if (winhttp_get_url(fallbackExeUrl, L"application/octet-stream", &code, &exeBuf, &len) &&
            code == 200 && exeBuf && len >= 4096 && exeBuf[0] == 'M' && exeBuf[1] == 'Z') {
            gotValidExe = true;
        }
    }

    if (!gotValidExe) {
        if (exeBuf) free(exeBuf);
        return false;
    }

    wchar_t curExe[MAX_PATH] = L"";
    GetModuleFileNameW(NULL, curExe, MAX_PATH - 1);

    wchar_t newExe[MAX_PATH] = L"";
    _snwprintf(newExe, MAX_PATH - 1, L"%ls.new", curExe);
    newExe[MAX_PATH - 1] = L'\0';

    HANDLE hFile = CreateFileW(newExe, GENERIC_WRITE, 0, NULL, CREATE_ALWAYS, FILE_ATTRIBUTE_NORMAL, NULL);
    if (hFile == INVALID_HANDLE_VALUE) {
        free(exeBuf);
        return false;
    }

    DWORD written = 0;
    BOOL wOk = WriteFile(hFile, exeBuf, len, &written, NULL);
    CloseHandle(hFile);
    free(exeBuf);
    if (!wOk || written != len) {
        DeleteFileW(newExe);
        return false;
    }

    wchar_t tempDir[MAX_PATH] = L"";
    GetTempPathW(MAX_PATH - 1, tempDir);
    wchar_t batPath[MAX_PATH] = L"";
    _snwprintf(batPath, MAX_PATH - 1, L"%lsfc_upd.bat", tempDir);
    batPath[MAX_PATH - 1] = L'\0';

    wchar_t batW[2048];
    _snwprintf(batW, 2047,
        L"@echo off\r\n"
        L"chcp 65001 >nul\r\n"
        L":wait\r\n"
        L"timeout /t 1 /nobreak >nul\r\n"
        L"move /y \"%ls\" \"%ls\" >nul 2>&1\r\n"
        L"if errorlevel 1 goto wait\r\n"
        L"start \"\" \"%ls\"\r\n"
        L"del \"%%~f0\"\r\n",
        newExe, curExe, curExe);
    batW[2047] = L'\0';

    char batUtf8[4096];
    int uLen = WideCharToMultiByte(CP_UTF8, 0, batW, -1, batUtf8, sizeof(batUtf8) - 1, NULL, NULL);
    if (uLen <= 1) {
        DeleteFileW(newExe);
        return false;
    }

    HANDLE hBat = CreateFileW(batPath, GENERIC_WRITE, 0, NULL, CREATE_ALWAYS, FILE_ATTRIBUTE_NORMAL, NULL);
    if (hBat == INVALID_HANDLE_VALUE) {
        DeleteFileW(newExe);
        return false;
    }
    DWORD bWritten = 0;
    WriteFile(hBat, batUtf8, (DWORD)(uLen - 1), &bWritten, NULL);
    CloseHandle(hBat);

    wcsncpy(outBatPath, batPath, batCap - 1);
    outBatPath[batCap - 1] = L'\0';
    return true;
}

static DWORD WINAPI startup_update_thread(LPVOID param) {
    HWND mainHwnd = (HWND)param;
    wchar_t status[256] = L"";
    wchar_t url[512] = L"";
    wchar_t exeUrl[512] = L"";
    wchar_t fallbackExeUrl[512] = L"";
    bool hasNewer = false;
    bool isChannelSwitch = false;
    if (check_github_release(status, 256, url, 512, exeUrl, 512, fallbackExeUrl, 512, &hasNewer, &isChannelSwitch) && hasNewer) {
        wcsncpy(g_remoteReleaseUrl, url, 511);
        g_remoteReleaseUrl[511] = L'\0';
        wcsncpy(g_remoteExeUrl, exeUrl, 511);
        g_remoteExeUrl[511] = L'\0';
        wcsncpy(g_remoteFallbackExeUrl, fallbackExeUrl, 511);
        g_remoteFallbackExeUrl[511] = L'\0';
        g_hasNewerUpdate = true;
        g_isChannelSwitch = isChannelSwitch;
        wcsncpy(g_startupUpdateBanner, status, 255);
        g_startupUpdateBanner[255] = L'\0';
        if (IsWindow(mainHwnd)) {
            PostMessageW(mainHwnd, WM_APP_UPD_DONE, 1, 0);
        }
    }
    return 0;
}

static DWORD WINAPI manual_update_thread(LPVOID param) {
    ManualThreadParam *mtp = (ManualThreadParam *)param;
    if (!mtp) return 0;
    HWND settingsHwnd = mtp->settingsHwnd;
    bool autoApply = mtp->autoApply;
    free(mtp);

    ManualUpdateResult *res = (ManualUpdateResult *)calloc(1, sizeof(ManualUpdateResult));
    if (!res) return 0;
    res->autoApply = autoApply;
    res->ok = check_github_release(res->status, 512, res->releaseUrl, 512,
                                   res->exeUrl, 512, res->fallbackExeUrl, 512,
                                   &res->hasNewer, &res->isChannelSwitch);
    if (IsWindow(settingsHwnd)) {
        if (!PostMessageW(settingsHwnd, WM_APP_MANUAL_UPD_DONE, 0, (LPARAM)res)) {
            free(res);
        }
    } else {
        free(res);
    }
    return 0;
}

static DWORD WINAPI apply_update_thread(LPVOID param) {
    ApplyThreadParam *atp = (ApplyThreadParam *)param;
    if (!atp) return 0;
    HWND settingsHwnd = atp->settingsHwnd;
    wchar_t exeUrl[512];
    wchar_t fallbackExeUrl[512];
    wcsncpy(exeUrl, atp->exeUrl, 511);
    exeUrl[511] = L'\0';
    wcsncpy(fallbackExeUrl, atp->fallbackExeUrl, 511);
    fallbackExeUrl[511] = L'\0';
    free(atp);

    wchar_t *batPath = (wchar_t *)calloc(MAX_PATH, sizeof(wchar_t));
    if (!batPath) {
        if (IsWindow(settingsHwnd)) PostMessageW(settingsHwnd, WM_APP_APPLY_UPD_DONE, 0, 0);
        return 0;
    }

    bool ok = prepare_exe_update_bat(exeUrl, fallbackExeUrl, batPath, MAX_PATH);
    if (IsWindow(settingsHwnd)) {
        if (!PostMessageW(settingsHwnd, WM_APP_APPLY_UPD_DONE, ok ? 1 : 0, (LPARAM)batPath)) {
            free(batPath);
        }
    } else {
        free(batPath);
    }
    return 0;
}

// =========================================================================
// SCREENSHOT OCR ENGINE (BETA: GEMINI VISION API + WINDOWS WINRT OCR FALLBACK)
// =========================================================================
typedef struct {
    bool ok;
    int count;
    wchar_t *text;
    wchar_t errorMsg[256];
} OcrThreadResult;

typedef struct {
    wchar_t filePath[MAX_PATH];
    bool deleteAfter;
} OcrThreadParam;

static char *base64_encode_alloc(const unsigned char *data, size_t len) {
    static const char tbl[] = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    size_t outLen = 4 * ((len + 2) / 3);
    char *out = (char *)malloc(outLen + 1);
    if (!out) return NULL;
    size_t j = 0;
    for (size_t i = 0; i < len; i += 3) {
        unsigned int a = data[i];
        unsigned int b = (i + 1 < len) ? data[i + 1] : 0;
        unsigned int c = (i + 2 < len) ? data[i + 2] : 0;
        unsigned int triple = (a << 16) | (b << 8) | c;
        out[j++] = tbl[(triple >> 18) & 0x3F];
        out[j++] = tbl[(triple >> 12) & 0x3F];
        out[j++] = (i + 1 < len) ? tbl[(triple >> 6) & 0x3F] : '=';
        out[j++] = (i + 2 < len) ? tbl[triple & 0x3F] : '=';
    }
    out[j] = '\0';
    return out;
}

static bool winhttp_post_json_once(DWORD accessType, const wchar_t *host, INTERNET_PORT port,
                                   const wchar_t *path, bool useSsl,
                                   const char *jsonBody, DWORD bodyLen,
                                   DWORD *outStatusCode, char **outBuf, DWORD *outLen) {
    *outStatusCode = 0;
    *outBuf = NULL;
    *outLen = 0;

    HINTERNET hSession = WinHttpOpen(L"FolderCreator/" APP_VERSION,
                                     accessType, WINHTTP_NO_PROXY_NAME, WINHTTP_NO_PROXY_BYPASS, 0);
    if (!hSession) return false;
    WinHttpSetTimeouts(hSession, 5000, 8000, 15000, 25000);

    DWORD protos = WINHTTP_FLAG_SECURE_PROTOCOL_TLS1_2 | WINHTTP_FLAG_SECURE_PROTOCOL_TLS1_3;
    if (!WinHttpSetOption(hSession, WINHTTP_OPTION_SECURE_PROTOCOLS, &protos, sizeof(protos))) {
        protos = WINHTTP_FLAG_SECURE_PROTOCOL_TLS1_2;
        WinHttpSetOption(hSession, WINHTTP_OPTION_SECURE_PROTOCOLS, &protos, sizeof(protos));
    }

    HINTERNET hConnect = WinHttpConnect(hSession, host, port, 0);
    if (!hConnect) {
        WinHttpCloseHandle(hSession);
        return false;
    }

    HINTERNET hRequest = WinHttpOpenRequest(hConnect, L"POST", path, NULL,
                                            WINHTTP_NO_REFERER, WINHTTP_DEFAULT_ACCEPT_TYPES,
                                            WINHTTP_FLAG_REFRESH | (useSsl ? WINHTTP_FLAG_SECURE : 0));
    if (!hRequest) {
        WinHttpCloseHandle(hConnect);
        WinHttpCloseHandle(hSession);
        return false;
    }

    const wchar_t *hdr = L"Content-Type: application/json\r\nAccept: application/json\r\n";
    BOOL ok = WinHttpSendRequest(hRequest, hdr, -1L, (LPVOID)jsonBody, bodyLen, bodyLen, 0) &&
              WinHttpReceiveResponse(hRequest, NULL);
    if (!ok) {
        WinHttpCloseHandle(hRequest);
        WinHttpCloseHandle(hConnect);
        WinHttpCloseHandle(hSession);
        return false;
    }

    DWORD statusCode = 0, sz = sizeof(statusCode);
    WinHttpQueryHeaders(hRequest, WINHTTP_QUERY_STATUS_CODE | WINHTTP_QUERY_FLAG_NUMBER,
                        WINHTTP_HEADER_NAME_BY_INDEX, &statusCode, &sz, WINHTTP_NO_HEADER_INDEX);
    *outStatusCode = statusCode;

    DWORD cap = 8192, total = 0;
    char *buf = (char *)malloc(cap);
    if (!buf) {
        WinHttpCloseHandle(hRequest);
        WinHttpCloseHandle(hConnect);
        WinHttpCloseHandle(hSession);
        return false;
    }

    DWORD avail = 0;
    while (WinHttpQueryDataAvailable(hRequest, &avail) && avail > 0) {
        if (total + avail + 1 > cap) {
            DWORD nextCap = cap * 2;
            while (nextCap < total + avail + 1) nextCap *= 2;
            char *nb = (char *)realloc(buf, nextCap);
            if (!nb) break;
            buf = nb;
            cap = nextCap;
        }
        DWORD readBytes = 0;
        if (!WinHttpReadData(hRequest, buf + total, avail, &readBytes) || readBytes == 0) break;
        total += readBytes;
    }
    buf[total] = '\0';

    WinHttpCloseHandle(hRequest);
    WinHttpCloseHandle(hConnect);
    WinHttpCloseHandle(hSession);

    *outBuf = buf;
    *outLen = total;
    return true;
}

static bool winhttp_post_json(const wchar_t *host, INTERNET_PORT port, const wchar_t *path,
                              bool useSsl, const char *jsonBody, DWORD bodyLen,
                              DWORD *outStatusCode, char **outBuf, DWORD *outLen) {
    if (winhttp_post_json_once(WINHTTP_ACCESS_TYPE_AUTOMATIC_PROXY, host, port, path, useSsl,
                               jsonBody, bodyLen, outStatusCode, outBuf, outLen)) {
        return true;
    }
    if (winhttp_post_json_once(WINHTTP_ACCESS_TYPE_DEFAULT_PROXY, host, port, path, useSsl,
                               jsonBody, bodyLen, outStatusCode, outBuf, outLen)) {
        return true;
    }
    return winhttp_post_json_once(WINHTTP_ACCESS_TYPE_NO_PROXY, host, port, path, useSsl,
                                  jsonBody, bodyLen, outStatusCode, outBuf, outLen);
}

static const char *detect_image_mime(const wchar_t *path) {
    const wchar_t *dot = wcsrchr(path, L'.');
    if (!dot) return "image/png";
    if (_wcsicmp(dot, L".jpg") == 0 || _wcsicmp(dot, L".jpeg") == 0) return "image/jpeg";
    if (_wcsicmp(dot, L".webp") == 0) return "image/webp";
    if (_wcsicmp(dot, L".bmp") == 0) return "image/bmp";
    if (_wcsicmp(dot, L".gif") == 0) return "image/gif";
    return "image/png";
}

static wchar_t *parse_json_folders_array(const char *json, int *outCount) {
    if (outCount) *outCount = 0;
    if (!json) return NULL;
    const char *key = strstr(json, "\"folders\"");
    if (!key) return NULL;
    const char *arr = strchr(key, '[');
    if (!arr) return NULL;

    size_t cap = 4096, len = 0;
    wchar_t *out = (wchar_t *)malloc(cap * sizeof(wchar_t));
    if (!out) return NULL;
    out[0] = L'\0';
    int count = 0;

    const char *p = arr + 1;
    while (*p && *p != ']') {
        while (*p && *p != '"' && *p != ']') p++;
        if (*p != '"') break;
        p++;

        size_t uCap = 1024, uLen = 0;
        char *utf8 = (char *)malloc(uCap);
        if (!utf8) break;
        while (*p && *p != '"') {
            if (uLen + 8 >= uCap) {
                uCap *= 2;
                char *nu = (char *)realloc(utf8, uCap);
                if (!nu) break;
                utf8 = nu;
            }
            if (*p == '\\' && *(p + 1)) {
                p++;
                if (*p == 'u' && isxdigit((unsigned char)p[1]) && isxdigit((unsigned char)p[2]) &&
                    isxdigit((unsigned char)p[3]) && isxdigit((unsigned char)p[4])) {
                    char hex[5] = { p[1], p[2], p[3], p[4], '\0' };
                    unsigned int cp = (unsigned int)strtoul(hex, NULL, 16);
                    p += 4;
                    if (cp < 0x80) {
                        utf8[uLen++] = (char)cp;
                    } else if (cp < 0x800) {
                        utf8[uLen++] = (char)(0xC0 | (cp >> 6));
                        utf8[uLen++] = (char)(0x80 | (cp & 0x3F));
                    } else {
                        utf8[uLen++] = (char)(0xE0 | (cp >> 12));
                        utf8[uLen++] = (char)(0x80 | ((cp >> 6) & 0x3F));
                        utf8[uLen++] = (char)(0x80 | (cp & 0x3F));
                    }
                    p++;
                    continue;
                } else if (*p == 'n' || *p == 'r' || *p == 't') {
                    utf8[uLen++] = ' ';
                } else {
                    utf8[uLen++] = *p;
                }
                p++;
            } else {
                utf8[uLen++] = *p++;
            }
        }
        if (*p == '"') p++;
        utf8[uLen] = '\0';

        int wLen = MultiByteToWideChar(CP_UTF8, 0, utf8, -1, NULL, 0);
        if (wLen > 1) {
            wchar_t *wItem = (wchar_t *)malloc((size_t)wLen * sizeof(wchar_t));
            if (wItem) {
                MultiByteToWideChar(CP_UTF8, 0, utf8, -1, wItem, wLen);
                wchar_t *t = trim_ws(wItem);
                if (t[0] && wcscmp(t, L".") != 0 && wcscmp(t, L"..") != 0) {
                    size_t tl = wcslen(t);
                    while (len + tl + 4 >= cap) {
                        cap *= 2;
                        wchar_t *no = (wchar_t *)realloc(out, cap * sizeof(wchar_t));
                        if (!no) break;
                        out = no;
                    }
                    if (count > 0) {
                        out[len++] = L'\r';
                        out[len++] = L'\n';
                    }
                    memcpy(out + len, t, tl * sizeof(wchar_t));
                    len += tl;
                    out[len] = L'\0';
                    count++;
                }
                free(wItem);
            }
        }
        free(utf8);
    }

    if (outCount) *outCount = count;
    if (count == 0) {
        free(out);
        return NULL;
    }
    return out;
}

static wchar_t *ocr_via_winrt_powershell(const wchar_t *imgPath, int *outCount) {
    if (outCount) *outCount = 0;
    wchar_t tempDir[MAX_PATH] = L"";
    GetTempPathW(MAX_PATH - 1, tempDir);

    wchar_t ps1Path[MAX_PATH] = L"", outTxtPath[MAX_PATH] = L"";
    _snwprintf(ps1Path, MAX_PATH - 1, L"%lsfc_ocr.ps1", tempDir);
    _snwprintf(outTxtPath, MAX_PATH - 1, L"%lsfc_ocr_out.txt", tempDir);
    ps1Path[MAX_PATH - 1] = L'\0';
    outTxtPath[MAX_PATH - 1] = L'\0';
    DeleteFileW(outTxtPath);

    static const char psScript[] =
        "param([string]$ImgPath, [string]$OutPath)\r\n"
        "$ErrorActionPreference = 'Stop'\r\n"
        "Add-Type -AssemblyName System.Runtime.WindowsRuntime\r\n"
        "$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]\r\n"
        "function Await($op, $type) { $m = $asTask.MakeGenericMethod($type); $t = $m.Invoke($null, @($op)); $t.Wait(); return $t.Result }\r\n"
        "[Windows.Storage.StorageFile,Windows.Storage,ContentType=WindowsRuntime] | Out-Null\r\n"
        "[Windows.Graphics.Imaging.BitmapDecoder,Windows.Graphics.Imaging,ContentType=WindowsRuntime] | Out-Null\r\n"
        "[Windows.Media.Ocr.OcrEngine,Windows.Media.Ocr,ContentType=WindowsRuntime] | Out-Null\r\n"
        "$file = Await ([Windows.Storage.StorageFile]::GetFileFromPathAsync($ImgPath)) ([Windows.Storage.StorageFile])\r\n"
        "$stream = Await ($file.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])\r\n"
        "$decoder = Await ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])\r\n"
        "$bmp = Await ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])\r\n"
        "$engine = $null\r\n"
        "foreach ($code in @('uk', 'uk-UA', 'en-US')) {\r\n"
        "  try { $lang = [Windows.Globalization.Language]::new($code); if ([Windows.Media.Ocr.OcrEngine]::IsLanguageSupported($lang)) { $engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage($lang); if ($engine) { break } } } catch {}\r\n"
        "}\r\n"
        "if (-not $engine) { $engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages() }\r\n"
        "if (-not $engine) { throw 'No OCR language pack installed' }\r\n"
        "$res = Await ($engine.RecognizeAsync($bmp)) ([Windows.Media.Ocr.OcrResult])\r\n"
        "$lines = @()\r\n"
        "foreach ($ln in $res.Lines) {\r\n"
        "  $txt = ($ln.Text -replace '[<>:\"/\\\\|?*]', '').Trim()\r\n"
        "  if ($txt -and $txt -ne '.' -and $txt -ne '..' -and $txt -notmatch '^(Дата створення|Date created|Date modified|Розмір|Size)\\s*:') { $lines += $txt }\r\n"
        "}\r\n"
        "[System.IO.File]::WriteAllLines($OutPath, $lines, [System.Text.UTF8Encoding]::new($false))\r\n";

    HANDLE hPs = CreateFileW(ps1Path, GENERIC_WRITE, 0, NULL, CREATE_ALWAYS, FILE_ATTRIBUTE_NORMAL, NULL);
    if (hPs == INVALID_HANDLE_VALUE) return NULL;
    DWORD wr = 0;
    WriteFile(hPs, psScript, (DWORD)(sizeof(psScript) - 1), &wr, NULL);
    CloseHandle(hPs);

    wchar_t cmdLine[MAX_PATH * 3];
    _snwprintf(cmdLine, (MAX_PATH * 3) - 1,
        L"powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -WindowStyle Hidden -File \"%ls\" -ImgPath \"%ls\" -OutPath \"%ls\"",
        ps1Path, imgPath, outTxtPath);
    cmdLine[(MAX_PATH * 3) - 1] = L'\0';

    STARTUPINFOW si = {0};
    si.cb = sizeof(si);
    si.dwFlags = STARTF_USESHOWWINDOW;
    si.wShowWindow = SW_HIDE;
    PROCESS_INFORMATION pi = {0};
    if (!CreateProcessW(NULL, cmdLine, NULL, NULL, FALSE, CREATE_NO_WINDOW, NULL, NULL, &si, &pi)) {
        DeleteFileW(ps1Path);
        return NULL;
    }
    WaitForSingleObject(pi.hProcess, 25000);
    CloseHandle(pi.hProcess);
    CloseHandle(pi.hThread);
    DeleteFileW(ps1Path);

    HANDLE hOut = CreateFileW(outTxtPath, GENERIC_READ, FILE_SHARE_READ, NULL, OPEN_EXISTING, FILE_ATTRIBUTE_NORMAL, NULL);
    if (hOut == INVALID_HANDLE_VALUE) return NULL;
    DWORD fSz = GetFileSize(hOut, NULL);
    if (fSz == INVALID_FILE_SIZE || fSz == 0 || fSz > 1024 * 1024) {
        CloseHandle(hOut);
        DeleteFileW(outTxtPath);
        return NULL;
    }
    char *rawUtf8 = (char *)malloc(fSz + 1);
    if (!rawUtf8) {
        CloseHandle(hOut);
        DeleteFileW(outTxtPath);
        return NULL;
    }
    DWORD rd = 0;
    ReadFile(hOut, rawUtf8, fSz, &rd, NULL);
    CloseHandle(hOut);
    DeleteFileW(outTxtPath);
    rawUtf8[rd] = '\0';

    int wLen = MultiByteToWideChar(CP_UTF8, 0, rawUtf8, -1, NULL, 0);
    wchar_t *wBuf = (wchar_t *)malloc((size_t)(wLen + 2) * sizeof(wchar_t));
    if (!wBuf) { free(rawUtf8); return NULL; }
    MultiByteToWideChar(CP_UTF8, 0, rawUtf8, -1, wBuf, wLen);
    free(rawUtf8);

    size_t outCap = (size_t)wLen * 2 + 16;
    wchar_t *norm = (wchar_t *)malloc(outCap * sizeof(wchar_t));
    if (!norm) { free(wBuf); return NULL; }
    size_t nLen = 0;
    int count = 0;
    wchar_t *ctx = wBuf;
    wchar_t *tok = next_token(&ctx, L"\r\n");
    while (tok) {
        wchar_t *t = trim_ws(tok);
        if (t[0]) {
            size_t tl = wcslen(t);
            if (count > 0) { norm[nLen++] = L'\r'; norm[nLen++] = L'\n'; }
            memcpy(norm + nLen, t, tl * sizeof(wchar_t));
            nLen += tl;
            count++;
        }
        tok = next_token(&ctx, L"\r\n");
    }
    norm[nLen] = L'\0';
    free(wBuf);

    if (outCount) *outCount = count;
    if (count == 0) { free(norm); return NULL; }
    return norm;
}

static DWORD WINAPI ocr_screenshot_thread(LPVOID param) {
    OcrThreadParam *otp = (OcrThreadParam *)param;
    if (!otp) return 0;

    OcrThreadResult *res = (OcrThreadResult *)calloc(1, sizeof(OcrThreadResult));
    if (!res) {
        if (otp->deleteAfter) DeleteFileW(otp->filePath);
        free(otp);
        return 0;
    }

    // 1) Try hosted Gemini Vision endpoint first (most accurate on dark UI/tooltips/Cyrillic)
    HANDLE hFile = CreateFileW(otp->filePath, GENERIC_READ, FILE_SHARE_READ, NULL, OPEN_EXISTING, FILE_ATTRIBUTE_NORMAL, NULL);
    if (hFile != INVALID_HANDLE_VALUE) {
        DWORD fSz = GetFileSize(hFile, NULL);
        if (fSz != INVALID_FILE_SIZE && fSz > 0 && fSz <= 9u * 1024u * 1024u) {
            unsigned char *raw = (unsigned char *)malloc(fSz);
            if (raw) {
                DWORD rd = 0;
                if (ReadFile(hFile, raw, fSz, &rd, NULL) && rd == fSz) {
                    char *b64 = base64_encode_alloc(raw, rd);
                    if (b64) {
                        const char *mime = detect_image_mime(otp->filePath);
                        size_t b64Len = strlen(b64);
                        size_t jsonCap = b64Len + 128;
                        char *jsonBody = (char *)malloc(jsonCap);
                        if (jsonBody) {
                            int jLen = _snprintf(jsonBody, jsonCap - 1,
                                "{\"mimeType\":\"%s\",\"imageBase64\":\"%s\"}", mime, b64);
                            if (jLen > 0) {
                                DWORD status = 0, respLen = 0;
                                char *respBuf = NULL;
                                if (winhttp_post_json(SHARED_APP_HOST, INTERNET_DEFAULT_HTTPS_PORT,
                                                      L"/api/ocr-screenshot", true,
                                                      jsonBody, (DWORD)jLen, &status, &respBuf, &respLen)) {
                                    if (status == 200 && respBuf) {
                                        int cnt = 0;
                                        wchar_t *txt = parse_json_folders_array(respBuf, &cnt);
                                        if (txt && cnt > 0) {
                                            res->ok = true;
                                            res->count = cnt;
                                            res->text = txt;
                                        }
                                    }
                                    free(respBuf);
                                }
                            }
                            free(jsonBody);
                        }
                        free(b64);
                    }
                }
                free(raw);
            }
        }
        CloseHandle(hFile);
    }

    // 2) Offline Fallback: Windows 10/11 built-in WinRT OCR via PowerShell
    if (!res->ok) {
        int cnt = 0;
        wchar_t *txt = ocr_via_winrt_powershell(otp->filePath, &cnt);
        if (txt && cnt > 0) {
            res->ok = true;
            res->count = cnt;
            res->text = txt;
        } else {
            wcsncpy(res->errorMsg,
                LSTR(L"Не вдалося розпізнати назви папок зі скріншоту (перевірте інтернет або мовний пакет OCR Windows).",
                     L"Failed to recognize folder names from screenshot (check internet or Windows OCR language pack)."),
                255);
        }
    }

    if (otp->deleteAfter) DeleteFileW(otp->filePath);
    free(otp);

    if (IsWindow(g_hwndMain)) {
        if (!PostMessageW(g_hwndMain, WM_APP_OCR_DONE, 0, (LPARAM)res)) {
            if (res->text) free(res->text);
            free(res);
        }
    } else {
        if (res->text) free(res->text);
        free(res);
    }
    return 0;
}

static void start_ocr_thread_for_file(const wchar_t *filePath, bool deleteAfter) {
    if (!filePath || !filePath[0] || g_ocrRunning) return;
    OcrThreadParam *otp = (OcrThreadParam *)calloc(1, sizeof(OcrThreadParam));
    if (!otp) return;
    wcsncpy(otp->filePath, filePath, MAX_PATH - 1);
    otp->filePath[MAX_PATH - 1] = L'\0';
    otp->deleteAfter = deleteAfter;

    g_ocrRunning = true;
    EnableWindow(g_btnOcrImg, FALSE);
    SetWindowTextW(g_lblStatus, LSTR(L"Розпізнавання тексту зі скріншоту...", L"Recognizing text from screenshot..."));

    HANDLE hTh = CreateThread(NULL, 0, ocr_screenshot_thread, otp, 0, NULL);
    if (hTh) {
        CloseHandle(hTh);
    } else {
        g_ocrRunning = false;
        EnableWindow(g_btnOcrImg, TRUE);
        if (deleteAfter) DeleteFileW(otp->filePath);
        free(otp);
    }
}

static bool is_supported_image_file(const wchar_t *path) {
    if (!path || !path[0]) return false;
    const wchar_t *dot = wcsrchr(path, L'.');
    if (!dot) return false;
    return _wcsicmp(dot, L".png") == 0 ||
           _wcsicmp(dot, L".jpg") == 0 ||
           _wcsicmp(dot, L".jpeg") == 0 ||
           _wcsicmp(dot, L".bmp") == 0 ||
           _wcsicmp(dot, L".webp") == 0 ||
           _wcsicmp(dot, L".gif") == 0;
}

static bool save_clipboard_image_to_bmp(wchar_t *outPath, size_t cap) {
    if (!OpenClipboard(g_hwndMain)) return false;
    bool saved = false;
    HBITMAP hBmp = (HBITMAP)GetClipboardData(CF_BITMAP);
    if (hBmp) {
        BITMAP bm;
        if (GetObjectW(hBmp, sizeof(bm), &bm) > 0 && bm.bmWidth > 0 && bm.bmHeight > 0) {
            BITMAPINFOHEADER bi = {0};
            bi.biSize = sizeof(BITMAPINFOHEADER);
            bi.biWidth = bm.bmWidth;
            bi.biHeight = bm.bmHeight;
            bi.biPlanes = 1;
            bi.biBitCount = 24;
            bi.biCompression = BI_RGB;

            DWORD rowBytes = ((DWORD)bm.bmWidth * 3u + 3u) & ~3u;
            DWORD imgBytes = rowBytes * (DWORD)bm.bmHeight;
            unsigned char *bits = (unsigned char *)malloc(imgBytes);
            if (bits) {
                HDC hdc = GetDC(NULL);
                if (GetDIBits(hdc, hBmp, 0, (UINT)bm.bmHeight, bits, (BITMAPINFO *)&bi, DIB_RGB_COLORS)) {
                    wchar_t tempDir[MAX_PATH] = L"";
                    GetTempPathW(MAX_PATH - 1, tempDir);
                    _snwprintf(outPath, cap - 1, L"%lsfc_clip_%llu.bmp", tempDir, GetTickCount64());
                    outPath[cap - 1] = L'\0';

                    HANDLE hOut = CreateFileW(outPath, GENERIC_WRITE, 0, NULL, CREATE_ALWAYS, FILE_ATTRIBUTE_NORMAL, NULL);
                    if (hOut != INVALID_HANDLE_VALUE) {
                        BITMAPFILEHEADER bfh = {0};
                        bfh.bfType = 0x4D42; // 'BM'
                        bfh.bfOffBits = sizeof(BITMAPFILEHEADER) + sizeof(BITMAPINFOHEADER);
                        bfh.bfSize = bfh.bfOffBits + imgBytes;
                        DWORD wr = 0;
                        WriteFile(hOut, &bfh, sizeof(bfh), &wr, NULL);
                        WriteFile(hOut, &bi, sizeof(bi), &wr, NULL);
                        WriteFile(hOut, bits, imgBytes, &wr, NULL);
                        CloseHandle(hOut);
                        saved = true;
                    }
                }
                ReleaseDC(NULL, hdc);
                free(bits);
            }
        }
    } else if (IsClipboardFormatAvailable(CF_DIB)) {
        HANDLE hDib = GetClipboardData(CF_DIB);
        if (hDib) {
            SIZE_T dibSize = GlobalSize(hDib);
            BITMAPINFOHEADER *pBi = (BITMAPINFOHEADER *)GlobalLock(hDib);
            if (pBi && dibSize >= sizeof(BITMAPINFOHEADER)) {
                DWORD colorCount = pBi->biClrUsed;
                if (colorCount == 0 && pBi->biBitCount <= 8) colorCount = 1u << pBi->biBitCount;
                DWORD hdrSize = pBi->biSize + colorCount * sizeof(RGBQUAD);
                if (pBi->biCompression == BI_BITFIELDS && pBi->biSize == sizeof(BITMAPINFOHEADER)) {
                    hdrSize += 3 * sizeof(DWORD);
                }
                if (hdrSize < dibSize) {
                    wchar_t tempDir[MAX_PATH] = L"";
                    GetTempPathW(MAX_PATH - 1, tempDir);
                    _snwprintf(outPath, cap - 1, L"%lsfc_clip_%llu.bmp", tempDir, GetTickCount64());
                    outPath[cap - 1] = L'\0';

                    HANDLE hOut = CreateFileW(outPath, GENERIC_WRITE, 0, NULL, CREATE_ALWAYS, FILE_ATTRIBUTE_NORMAL, NULL);
                    if (hOut != INVALID_HANDLE_VALUE) {
                        BITMAPFILEHEADER bfh = {0};
                        bfh.bfType = 0x4D42;
                        bfh.bfOffBits = (DWORD)(sizeof(BITMAPFILEHEADER) + hdrSize);
                        bfh.bfSize = (DWORD)(sizeof(BITMAPFILEHEADER) + dibSize);
                        DWORD wr = 0;
                        WriteFile(hOut, &bfh, sizeof(bfh), &wr, NULL);
                        WriteFile(hOut, pBi, (DWORD)dibSize, &wr, NULL);
                        CloseHandle(hOut);
                        saved = true;
                    }
                }
                GlobalUnlock(hDib);
            }
        }
    }
    CloseClipboard();
    return saved;
}

static bool try_handle_clipboard_image_ocr(void) {
    if (g_ocrRunning) return false;
    if (!IsClipboardFormatAvailable(CF_UNICODETEXT)) {
        if (IsClipboardFormatAvailable(CF_BITMAP) || IsClipboardFormatAvailable(CF_DIB)) {
            wchar_t tmpBmp[MAX_PATH] = L"";
            if (save_clipboard_image_to_bmp(tmpBmp, MAX_PATH)) {
                start_ocr_thread_for_file(tmpBmp, true);
                return true;
            }
        }
        if (IsClipboardFormatAvailable(CF_HDROP) && OpenClipboard(g_hwndMain)) {
            bool foundImg = false;
            wchar_t filePath[MAX_PATH] = L"";
            HDROP hDrop = (HDROP)GetClipboardData(CF_HDROP);
            if (hDrop && DragQueryFileW(hDrop, 0, filePath, MAX_PATH) > 0 && is_supported_image_file(filePath)) {
                foundImg = true;
            }
            CloseClipboard();
            if (foundImg) {
                start_ocr_thread_for_file(filePath, false);
                return true;
            }
        }
    }
    return false;
}

static void on_ocr_pick_file(void) {
    if (g_ocrRunning) return;
    wchar_t fileBuf[MAX_PATH] = L"";
    OPENFILENAMEW ofn = {0};
    ofn.lStructSize = sizeof(ofn);
    ofn.hwndOwner = g_hwndMain;
    ofn.lpstrFilter = L"Images (*.png;*.jpg;*.jpeg;*.bmp;*.webp;*.gif)\0*.png;*.jpg;*.jpeg;*.bmp;*.webp;*.gif\0All Files (*.*)\0*.*\0";
    ofn.lpstrFile = fileBuf;
    ofn.nMaxFile = MAX_PATH;
    ofn.lpstrTitle = LSTR(L"Оберіть скріншот зі списком папок", L"Select screenshot with folder list");
    ofn.Flags = OFN_FILEMUSTEXIST | OFN_PATHMUSTEXIST | OFN_NOCHANGEDIR;
    if (GetOpenFileNameW(&ofn)) {
        start_ocr_thread_for_file(fileBuf, false);
    }
}

static LRESULT CALLBACK EditInputSubProc(HWND hwnd, UINT msg, WPARAM wParam, LPARAM lParam) {
    if (msg == WM_PASTE) {
        if (try_handle_clipboard_image_ocr()) {
            return 0;
        }
    } else if (msg == WM_DROPFILES) {
        HDROP hDrop = (HDROP)wParam;
        wchar_t filePath[MAX_PATH] = L"";
        if (DragQueryFileW(hDrop, 0, filePath, MAX_PATH) > 0 && is_supported_image_file(filePath)) {
            start_ocr_thread_for_file(filePath, false);
        } else if (filePath[0]) {
            SetWindowTextW(g_lblStatus, LSTR(
                L"Перетягніть зображення (PNG, JPG, BMP, WEBP, GIF) для розпізнавання тексту.",
                L"Drop an image file (PNG, JPG, BMP, WEBP, GIF) to recognize text."));
        }
        DragFinish(hDrop);
        return 0;
    }
    return CallWindowProcW(g_origEditInputProc, hwnd, msg, wParam, lParam);
}

// =========================================================================
// TRANSPARENT ALPHA BITMAP HELPER (TRUE INTERFACE-BACKGROUND BLENDING)
// =========================================================================
static HBITMAP create_alpha_bitmap_from_rc(HINSTANCE hInst, int resId, int w, int h) {
    HRSRC hRes = FindResourceW(hInst, MAKEINTRESOURCEW(resId), RT_RCDATA);
    if (!hRes) return NULL;
    DWORD sz = SizeofResource(hInst, hRes);
    if (sz < (DWORD)(w * h * 4)) return NULL;
    HGLOBAL hData = LoadResource(hInst, hRes);
    if (!hData) return NULL;
    const void *pixels = LockResource(hData);
    if (!pixels) return NULL;

    BITMAPINFO bmi = {0};
    bmi.bmiHeader.biSize = sizeof(BITMAPINFOHEADER);
    bmi.bmiHeader.biWidth = w;
    bmi.bmiHeader.biHeight = -h; // top-down DIB
    bmi.bmiHeader.biPlanes = 1;
    bmi.bmiHeader.biBitCount = 32;
    bmi.bmiHeader.biCompression = BI_RGB;

    void *bits = NULL;
    HDC screenDc = GetDC(NULL);
    HBITMAP hBmp = CreateDIBSection(screenDc, &bmi, DIB_RGB_COLORS, &bits, NULL, 0);
    ReleaseDC(NULL, screenDc);

    if (hBmp && bits) {
        memcpy(bits, pixels, (size_t)w * (size_t)h * 4);
    }
    return hBmp;
}

static void draw_alpha_bitmap(HDC hdc, HBITMAP hBmp, int dstX, int dstY, int dstW, int dstH, int srcW, int srcH) {
    if (!hBmp) return;
    HDC memDc = CreateCompatibleDC(hdc);
    HBITMAP oldBmp = (HBITMAP)SelectObject(memDc, hBmp);
    BLENDFUNCTION bf = { AC_SRC_OVER, 0, 255, AC_SRC_ALPHA };
    AlphaBlend(hdc, dstX, dstY, dstW, dstH, memDc, 0, 0, srcW, srcH, bf);
    SelectObject(memDc, oldBmp);
    DeleteDC(memDc);
}

// =========================================================================
// UNIFIED SETTINGS MODAL WITH SMOOTH ACCORDION ("Інтерфейс", "Оновлення") & "Про програму"
// =========================================================================
#define SETTINGS_W 520
#define IFACE_MAX_H 392
#define UPD_MAX_H 204

static bool s_ifaceOpen = false;
static bool s_updOpen = false;
static int s_ifaceH = 0;
static int s_updH = 0;
static RECT s_aboutCardRc = {0, 0, 0, 0};

typedef struct {
    HWND btnAccIface, btnAccUpd;
    HWND lblScale, cmbScale, lblTheme, cmbTheme, lblColHdr;
    HWND lblCols[7], btnCols[7], btnReset;
    HWND chkAutoUpd, chkUseBeta, lblVerInfo, btnUpdCheck, lblUpdStatus, btnUpdApply;
    HWND btnOk;
} SettingsCtls;

static SettingsCtls s_sc = {0};

static void show_in_clip(HWND h, int x, int y, int w, int hCtrl, int clipBottom) {
    if (!h) return;
    if (y + hCtrl <= clipBottom && hCtrl > 0) {
        MoveWindow(h, x, y, w, hCtrl, FALSE);
        if (!IsWindowVisible(h)) ShowWindow(h, SW_SHOW);
    } else {
        if (IsWindowVisible(h)) ShowWindow(h, SW_HIDE);
    }
}

static void layout_settings_dialog(HWND hwnd) {
    int pad = 16;
    int cw = SETTINGS_W - 16 - pad * 2; // usable inner width inside frame
    int y = 14;

    // 1. Interface Accordion Header
    MoveWindow(s_sc.btnAccIface, pad, y, cw, 34, FALSE);
    y += 34;

    int ifaceStart = y;
    int ifaceBottom = ifaceStart + s_ifaceH;
    if (s_ifaceH > 0) {
        show_in_clip(s_sc.lblScale, pad + 10, ifaceStart + 12, 200, 20, ifaceBottom);
        show_in_clip(s_sc.cmbScale, pad + cw - 190, ifaceStart + 9, 180, 150, ifaceBottom);
        if (ifaceStart + 33 > ifaceBottom) ShowWindow(s_sc.cmbScale, SW_HIDE);

        show_in_clip(s_sc.lblTheme, pad + 10, ifaceStart + 46, 200, 20, ifaceBottom);
        show_in_clip(s_sc.cmbTheme, pad + cw - 190, ifaceStart + 43, 180, 150, ifaceBottom);
        if (ifaceStart + 67 > ifaceBottom) ShowWindow(s_sc.cmbTheme, SW_HIDE);

        show_in_clip(s_sc.lblColHdr, pad + 10, ifaceStart + 80, cw - 20, 18, ifaceBottom);
        for (int i = 0; i < 7; i++) {
            int ry = ifaceStart + 104 + i * 34;
            show_in_clip(s_sc.lblCols[i], pad + 12, ry + 5, 230, 18, ifaceBottom);
            show_in_clip(s_sc.btnCols[i], pad + cw - 150, ry, 140, 26, ifaceBottom);
        }
        show_in_clip(s_sc.btnReset, pad + 10, ifaceStart + 348, 190, 30, ifaceBottom);
    } else {
        ShowWindow(s_sc.lblScale, SW_HIDE);
        ShowWindow(s_sc.cmbScale, SW_HIDE);
        ShowWindow(s_sc.lblTheme, SW_HIDE);
        ShowWindow(s_sc.cmbTheme, SW_HIDE);
        ShowWindow(s_sc.lblColHdr, SW_HIDE);
        for (int i = 0; i < 7; i++) {
            ShowWindow(s_sc.lblCols[i], SW_HIDE);
            ShowWindow(s_sc.btnCols[i], SW_HIDE);
        }
        ShowWindow(s_sc.btnReset, SW_HIDE);
    }
    y = ifaceBottom + 10;

    // 2. Updates Accordion Header
    MoveWindow(s_sc.btnAccUpd, pad, y, cw, 34, FALSE);
    y += 34;

    int updStart = y;
    int updBottom = updStart + s_updH;
    if (s_updH > 0) {
        show_in_clip(s_sc.chkAutoUpd, pad + 10, updStart + 10, cw - 20, 24, updBottom);
        show_in_clip(s_sc.chkUseBeta, pad + 10, updStart + 38, cw - 20, 24, updBottom);
        show_in_clip(s_sc.lblVerInfo, pad + 10, updStart + 68, cw - 20, 18, updBottom);
        show_in_clip(s_sc.btnUpdCheck, pad + 10, updStart + 94, 195, 28, updBottom);
        show_in_clip(s_sc.btnUpdApply, pad + 215, updStart + 94, cw - 225, 28, updBottom);
        show_in_clip(s_sc.lblUpdStatus, pad + 10, updStart + 130, cw - 20, 56, updBottom);
    } else {
        ShowWindow(s_sc.chkAutoUpd, SW_HIDE);
        ShowWindow(s_sc.chkUseBeta, SW_HIDE);
        ShowWindow(s_sc.lblVerInfo, SW_HIDE);
        ShowWindow(s_sc.btnUpdCheck, SW_HIDE);
        ShowWindow(s_sc.btnUpdApply, SW_HIDE);
        ShowWindow(s_sc.lblUpdStatus, SW_HIDE);
    }
    y = updBottom + 12;

    // 3. About Card Bounds (painted in WM_PAINT with transparent FolderCreator logo)
    s_aboutCardRc.left = pad;
    s_aboutCardRc.top = y;
    s_aboutCardRc.right = pad + cw;
    s_aboutCardRc.bottom = y + 172;
    y += 184;

    // 4. Footer Ready Button
    MoveWindow(s_sc.btnOk, pad + cw - 150, y, 150, 32, FALSE);
    int totalClientH = y + 46;

    RECT wr = {0, 0, SETTINGS_W, totalClientH};
    AdjustWindowRectEx(&wr, GetWindowLongW(hwnd, GWL_STYLE), FALSE, GetWindowLongW(hwnd, GWL_EXSTYLE));
    SetWindowPos(hwnd, NULL, 0, 0, SETTINGS_W, wr.bottom - wr.top, SWP_NOMOVE | SWP_NOZORDER | SWP_NOACTIVATE);
    InvalidateRect(hwnd, NULL, TRUE);
}

static LRESULT CALLBACK SettingsWndProc(HWND hwnd, UINT msg, WPARAM wParam, LPARAM lParam) {
    switch (msg) {
        case WM_CREATE: {
            s_hwndSettings = hwnd;
            enable_dark_titlebar(hwnd, g_themeMode == 0 ? TRUE : FALSE);
            HINSTANCE hInst = GetModuleHandle(NULL);

            s_ifaceOpen = false;
            s_updOpen = false;
            s_ifaceH = 0;
            s_updH = 0;

            s_sc.btnAccIface = CreateWindowExW(0, L"BUTTON", LSTR(L"Інтерфейс", L"Interface"),
                WS_CHILD | WS_VISIBLE | BS_OWNERDRAW | WS_TABSTOP,
                0, 0, 100, 34, hwnd, (HMENU)IDC_ACC_INTERFACE, hInst, NULL);

            s_sc.lblScale = CreateWindowExW(0, L"STATIC", LSTR(L"Масштаб інтерфейсу:", L"Interface scale:"), WS_CHILD,
                0, 0, 200, 20, hwnd, NULL, hInst, NULL);
            SendMessageW(s_sc.lblScale, WM_SETFONT, (WPARAM)g_fontBold, TRUE);

            s_sc.cmbScale = CreateWindowExW(0, L"COMBOBOX", NULL, WS_CHILD | CBS_DROPDOWNLIST | WS_TABSTOP,
                0, 0, 180, 150, hwnd, (HMENU)IDC_SET_SCALE, hInst, NULL);
            SendMessageW(s_sc.cmbScale, WM_SETFONT, (WPARAM)g_fontUi, TRUE);
            SendMessageW(s_sc.cmbScale, CB_ADDSTRING, 0, (LPARAM)LSTR(L"85% (Компактний)", L"85% (Compact)"));
            SendMessageW(s_sc.cmbScale, CB_ADDSTRING, 0, (LPARAM)LSTR(L"100% (Стандартний)", L"100% (Standard)"));
            SendMessageW(s_sc.cmbScale, CB_ADDSTRING, 0, (LPARAM)LSTR(L"115% (Збільшений)", L"115% (Large)"));
            SendMessageW(s_sc.cmbScale, CB_ADDSTRING, 0, (LPARAM)LSTR(L"130% (Великий)", L"130% (Extra Large)"));

            int sel = 1;
            if (g_uiScale <= 90) sel = 0;
            else if (g_uiScale >= 125) sel = 3;
            else if (g_uiScale >= 110) sel = 2;
            SendMessageW(s_sc.cmbScale, CB_SETCURSEL, sel, 0);

            s_sc.lblTheme = CreateWindowExW(0, L"STATIC", LSTR(L"Тема оформлення:", L"Appearance theme:"), WS_CHILD,
                0, 0, 200, 20, hwnd, NULL, hInst, NULL);
            SendMessageW(s_sc.lblTheme, WM_SETFONT, (WPARAM)g_fontBold, TRUE);

            s_sc.cmbTheme = CreateWindowExW(0, L"COMBOBOX", NULL, WS_CHILD | CBS_DROPDOWNLIST | WS_TABSTOP,
                0, 0, 180, 150, hwnd, (HMENU)IDC_SET_THEME, hInst, NULL);
            SendMessageW(s_sc.cmbTheme, WM_SETFONT, (WPARAM)g_fontUi, TRUE);
            SendMessageW(s_sc.cmbTheme, CB_ADDSTRING, 0, (LPARAM)LSTR(L"Темна (за замовч.)", L"Dark (default)"));
            SendMessageW(s_sc.cmbTheme, CB_ADDSTRING, 0, (LPARAM)LSTR(L"Світла", L"Light"));
            SendMessageW(s_sc.cmbTheme, CB_ADDSTRING, 0, (LPARAM)LSTR(L"Тема Windows", L"Windows Theme"));
            SendMessageW(s_sc.cmbTheme, CB_SETCURSEL, (g_themeMode >= 0 && g_themeMode <= 2) ? g_themeMode : 0, 0);

            s_sc.lblColHdr = CreateWindowExW(0, L"STATIC", LSTR(L"Кольори окремих панелей:", L"Individual panel colors:"), WS_CHILD,
                0, 0, 360, 18, hwnd, NULL, hInst, NULL);
            SendMessageW(s_sc.lblColHdr, WM_SETFONT, (WPARAM)g_fontBold, TRUE);

            struct { int id; const wchar_t *name; } items[] = {
                { IDC_SET_COL_SHELL,  LSTR(L"Шапка інтерфейсу", L"Header bar") },
                { IDC_SET_COL_CANVAS, LSTR(L"Основний фон вікна", L"Main background") },
                { IDC_SET_COL_LEFT,   LSTR(L"Ліва панель (список і кроки)", L"Left panel (list & steps)") },
                { IDC_SET_COL_RIGHT,  LSTR(L"Права панель (диск і перегляд)", L"Right panel (drive & preview)") },
                { IDC_SET_COL_WELL,   LSTR(L"Поля вводу та список папок", L"Input wells & folder list") },
                { IDC_SET_COL_CYAN,   LSTR(L"Акцентний колір", L"Accent color") },
                { IDC_SET_COL_GREEN,  LSTR(L"Кнопка «Створити»", L"\"Create\" button") },
            };
            for (int i = 0; i < 7; i++) {
                s_sc.lblCols[i] = CreateWindowExW(0, L"STATIC", items[i].name, WS_CHILD,
                    0, 0, 230, 18, hwnd, NULL, hInst, NULL);
                SendMessageW(s_sc.lblCols[i], WM_SETFONT, (WPARAM)g_fontUi, TRUE);

                s_sc.btnCols[i] = CreateWindowExW(0, L"BUTTON", LSTR(L"Обрати колір", L"Pick color"), WS_CHILD | BS_OWNERDRAW | WS_TABSTOP,
                    0, 0, 140, 26, hwnd, (HMENU)(INT_PTR)items[i].id, hInst, NULL);
            }

            s_sc.btnReset = CreateWindowExW(0, L"BUTTON", LSTR(L"Скинути вигляд", L"Reset appearance"), WS_CHILD | BS_OWNERDRAW | WS_TABSTOP,
                0, 0, 190, 30, hwnd, (HMENU)IDC_SET_RESET, hInst, NULL);

            // Accordion 2: Оновлення / Updates (NO repo selection field)
            s_sc.btnAccUpd = CreateWindowExW(0, L"BUTTON", LSTR(L"Оновлення", L"Updates"),
                WS_CHILD | WS_VISIBLE | BS_OWNERDRAW | WS_TABSTOP,
                0, 0, 100, 34, hwnd, (HMENU)IDC_ACC_UPDATE, hInst, NULL);

            s_sc.chkAutoUpd = CreateWindowExW(0, L"BUTTON", LSTR(L"Автоматичне оновлення (перевіряти при запуску)", L"Auto-update (check on startup)"),
                WS_CHILD | BS_OWNERDRAW | WS_TABSTOP,
                0, 0, 380, 24, hwnd, (HMENU)IDC_SET_AUTO_UPD, hInst, NULL);

            s_sc.chkUseBeta = CreateWindowExW(0, L"BUTTON", LSTR(L"Використовувати бета версію (перемикання Стабільна ↔ Бета)", L"Use beta version (switch Stable ↔ Beta)"),
                WS_CHILD | BS_OWNERDRAW | WS_TABSTOP,
                0, 0, 380, 24, hwnd, (HMENU)IDC_SET_USE_BETA, hInst, NULL);

            s_sc.lblVerInfo = CreateWindowExW(0, L"STATIC",
                LSTR(L"Поточна версія: v" APP_VERSION L" (" APP_CHANNEL_UK L")  ·  " APP_LAST_UPDATED,
                     L"Current version: v" APP_VERSION L" (" APP_CHANNEL_EN L")  ·  " APP_LAST_UPDATED),
                WS_CHILD, 0, 0, 380, 18, hwnd, NULL, hInst, NULL);
            SendMessageW(s_sc.lblVerInfo, WM_SETFONT, (WPARAM)g_fontUi, TRUE);

            s_sc.btnUpdCheck = CreateWindowExW(0, L"BUTTON", LSTR(L"Перевірити оновлення", L"Check for updates"),
                WS_CHILD | BS_OWNERDRAW | WS_TABSTOP,
                0, 0, 195, 28, hwnd, (HMENU)IDC_UPD_CHECK, hInst, NULL);

            const wchar_t *applyLbl = (APP_IS_BETA && !g_useBeta)
                ? LSTR(L"Перейти на стабільну", L"Switch to Stable")
                : (!APP_IS_BETA && g_useBeta)
                    ? LSTR(L"Перейти на бета", L"Switch to Beta")
                    : LSTR(L"Оновити", L"Update");
            s_sc.btnUpdApply = CreateWindowExW(0, L"BUTTON", applyLbl,
                WS_CHILD | BS_OWNERDRAW | WS_TABSTOP,
                0, 0, 180, 28, hwnd, (HMENU)IDC_UPD_APPLY, hInst, NULL);

            const wchar_t *initStatus = wcslen(g_startupUpdateBanner) > 0
                ? g_startupUpdateBanner
                : LSTR(L"Натисніть кнопку вище, щоб перевірити наявність нової версії.",
                       L"Click the button above to check for a new version.");
            s_sc.lblUpdStatus = CreateWindowExW(0, L"STATIC", initStatus,
                WS_CHILD, 0, 0, 380, 52, hwnd, (HMENU)IDC_UPD_STATUS, hInst, NULL);
            SendMessageW(s_sc.lblUpdStatus, WM_SETFONT, (WPARAM)g_fontUi, TRUE);

            s_sc.btnOk = CreateWindowExW(0, L"BUTTON", LSTR(L"Готово", L"Done"),
                WS_CHILD | WS_VISIBLE | BS_OWNERDRAW | WS_TABSTOP,
                0, 0, 150, 32, hwnd, (HMENU)IDC_SET_OK, hInst, NULL);

            layout_settings_dialog(hwnd);
            return 0;
        }
        case WM_TIMER: {
            if (wParam == 1) {
                int targetIface = s_ifaceOpen ? IFACE_MAX_H : 0;
                int targetUpd   = s_updOpen ? UPD_MAX_H : 0;
                bool moving = false;

                if (s_ifaceH != targetIface) {
                    int diff = targetIface - s_ifaceH;
                    int step = diff > 0 ? (diff + 2) / 3 : (diff - 2) / 3;
                    if (abs(diff) <= 3) s_ifaceH = targetIface;
                    else s_ifaceH += step;
                    moving = true;
                }
                if (s_updH != targetUpd) {
                    int diff = targetUpd - s_updH;
                    int step = diff > 0 ? (diff + 2) / 3 : (diff - 2) / 3;
                    if (abs(diff) <= 3) s_updH = targetUpd;
                    else s_updH += step;
                    moving = true;
                }
                layout_settings_dialog(hwnd);
                if (!moving) KillTimer(hwnd, 1);
            }
            return 0;
        }
        case WM_ERASEBKGND: {
            RECT rc;
            GetClientRect(hwnd, &rc);
            FillRect((HDC)wParam, &rc, g_brLeftPanel);
            return 1;
        }
        case WM_PAINT: {
            PAINTSTRUCT ps;
            HDC hdc = BeginPaint(hwnd, &ps);

            // Accordion Well Backgrounds
            RECT rIfaceBox = { s_aboutCardRc.left, 14 + 34, s_aboutCardRc.right, 14 + 34 + s_ifaceH };
            if (s_ifaceH > 0) {
                FillRect(hdc, &rIfaceBox, g_brWell);
                FrameRect(hdc, &rIfaceBox, g_brBorder);
            }
            int updTop = 14 + 34 + s_ifaceH + 10 + 34;
            RECT rUpdBox = { s_aboutCardRc.left, updTop, s_aboutCardRc.right, updTop + s_updH };
            if (s_updH > 0) {
                FillRect(hdc, &rUpdBox, g_brWell);
                FrameRect(hdc, &rUpdBox, g_brBorder);
            }

            // "Про програму / About" Card
            FillRect(hdc, &s_aboutCardRc, g_brWell);
            FrameRect(hdc, &s_aboutCardRc, g_brBorder);

            // Draw larger transparent FolderCreator logo directly on interface well background
            int logoX = s_aboutCardRc.left + 12;
            int logoY = s_aboutCardRc.top + 10;
            if (g_bmpLogoCard) {
                draw_alpha_bitmap(hdc, g_bmpLogoCard, logoX, logoY, LOGO_CARD_W, LOGO_CARD_H, LOGO_CARD_W, LOGO_CARD_H);
            }

            SetBkMode(hdc, TRANSPARENT);
            int tx = logoX + LOGO_CARD_W + 14;
            int tr = s_aboutCardRc.right - 12;

            HFONT oldF = (HFONT)SelectObject(hdc, g_fontBold);
            SetTextColor(hdc, g_colCyan);
            RECT rHdr = { tx, s_aboutCardRc.top + 14, tr, s_aboutCardRc.top + 36 };
            DrawTextW(hdc, LSTR(L"Про програму · v" APP_VERSION L" (" APP_CHANNEL_UK L")", L"About · v" APP_VERSION L" (" APP_CHANNEL_EN L")"), -1, &rHdr, DT_LEFT | DT_VCENTER | DT_SINGLELINE);

            SelectObject(hdc, g_fontUi);
            SetTextColor(hdc, g_colMuted);
            RECT rDesc = { tx, s_aboutCardRc.top + 40, tr, s_aboutCardRc.top + 112 };
            DrawTextW(hdc,
                LSTR(L"Портативна утиліта у стилі Steam для масового створення папок зі списку чи через кому.",
                     L"Portable Steam-styled utility for batch folder creation from lists or comma-separated text."),
                -1, &rDesc, DT_LEFT | DT_WORDBREAK);

            SetTextColor(hdc, g_colText);
            RECT rMeta = { tx, s_aboutCardRc.top + 116, tr, s_aboutCardRc.top + 136 };
            DrawTextW(hdc, LSTR(L"Апдейт: " APP_LAST_UPDATED, L"Updated: " APP_LAST_UPDATED), -1, &rMeta, DT_LEFT | DT_SINGLELINE);

            SelectObject(hdc, g_fontBold);
            SetTextColor(hdc, g_colText);
            RECT rDev = { tx, s_aboutCardRc.top + 138, tr, s_aboutCardRc.top + 160 };
            DrawTextW(hdc, APP_DEVELOPER, -1, &rDev, DT_LEFT | DT_SINGLELINE);

            SelectObject(hdc, oldF);
            EndPaint(hwnd, &ps);
            return 0;
        }
        case WM_CTLCOLORSTATIC: {
            SetBkMode((HDC)wParam, TRANSPARENT);
            HWND ctl = (HWND)lParam;
            SetTextColor((HDC)wParam, ctl == s_sc.lblUpdStatus ? g_colCyan : g_colText);
            return (LRESULT)g_brWell;
        }
        case WM_CTLCOLOREDIT:
        case WM_CTLCOLORLISTBOX: {
            SetTextColor((HDC)wParam, g_colText);
            SetBkColor((HDC)wParam, g_colWell);
            return (LRESULT)g_brWell;
        }
        case WM_DRAWITEM: {
            LPDRAWITEMSTRUCT dis = (LPDRAWITEMSTRUCT)lParam;
            if (dis->CtlType == ODT_BUTTON) {
                if (dis->CtlID == IDC_ACC_INTERFACE || dis->CtlID == IDC_ACC_UPDATE) {
                    bool isOpen = (dis->CtlID == IDC_ACC_INTERFACE) ? s_ifaceOpen : s_updOpen;
                    HBRUSH bgBr = CreateSolidBrush(g_colShell);
                    FillRect(dis->hDC, &dis->rcItem, bgBr);
                    DeleteObject(bgBr);
                    FrameRect(dis->hDC, &dis->rcItem, g_brBorder);

                    RECT txtRc = dis->rcItem;
                    txtRc.left += 12;
                    txtRc.right -= 28;
                    SetBkMode(dis->hDC, TRANSPARENT);
                    SetTextColor(dis->hDC, isOpen ? g_colCyan : g_colText);
                    HFONT oldF = (HFONT)SelectObject(dis->hDC, g_fontBold);
                    wchar_t title[64] = L"";
                    GetWindowTextW(dis->hwndItem, title, 63);
                    DrawTextW(dis->hDC, title, -1, &txtRc, DT_LEFT | DT_VCENTER | DT_SINGLELINE);

                    RECT chevRc = { dis->rcItem.right - 26, dis->rcItem.top, dis->rcItem.right - 8, dis->rcItem.bottom };
                    SetTextColor(dis->hDC, g_colMuted);
                    DrawTextW(dis->hDC, isOpen ? L"▼" : L"▶", -1, &chevRc, DT_CENTER | DT_VCENTER | DT_SINGLELINE);
                    SelectObject(dis->hDC, oldF);
                    return TRUE;
                }

                if (dis->CtlID == IDC_SET_AUTO_UPD || dis->CtlID == IDC_SET_USE_BETA) {
                    bool checked = (dis->CtlID == IDC_SET_AUTO_UPD) ? g_autoUpdate : g_useBeta;
                    COLORREF boxCol = checked
                        ? ((dis->CtlID == IDC_SET_USE_BETA) ? RGB(217, 119, 6) : g_colGreen)
                        : g_colSurface;
                    FillRect(dis->hDC, &dis->rcItem, g_brWell);
                    RECT box = { dis->rcItem.left + 2, dis->rcItem.top + 4, dis->rcItem.left + 18, dis->rcItem.top + 20 };
                    HBRUSH bxBr = CreateSolidBrush(boxCol);
                    FillRect(dis->hDC, &box, bxBr);
                    DeleteObject(bxBr);
                    FrameRect(dis->hDC, &box, g_brBorder);

                    SetBkMode(dis->hDC, TRANSPARENT);
                    if (checked) {
                        SetTextColor(dis->hDC, RGB(255, 255, 255));
                        HFONT oldF = (HFONT)SelectObject(dis->hDC, g_fontBold);
                        DrawTextW(dis->hDC, L"✓", -1, &box, DT_CENTER | DT_VCENTER | DT_SINGLELINE);
                        SelectObject(dis->hDC, oldF);
                    }

                    RECT txtRc = dis->rcItem;
                    txtRc.left += 26;
                    SetTextColor(dis->hDC, g_colText);
                    HFONT oldF = (HFONT)SelectObject(dis->hDC, g_fontUi);
                    wchar_t txt[128] = L"";
                    GetWindowTextW(dis->hwndItem, txt, 127);
                    DrawTextW(dis->hDC, txt, -1, &txtRc, DT_LEFT | DT_VCENTER | DT_SINGLELINE);
                    SelectObject(dis->hDC, oldF);
                    return TRUE;
                }

                COLORREF swatch = g_colSurface;
                bool isSwatch = true;
                if (dis->CtlID == IDC_SET_COL_SHELL) swatch = g_colShell;
                else if (dis->CtlID == IDC_SET_COL_CANVAS) swatch = g_colCanvas;
                else if (dis->CtlID == IDC_SET_COL_LEFT) swatch = g_colLeftPanel;
                else if (dis->CtlID == IDC_SET_COL_RIGHT) swatch = g_colRightPanel;
                else if (dis->CtlID == IDC_SET_COL_WELL) swatch = g_colWell;
                else if (dis->CtlID == IDC_SET_COL_CYAN) swatch = g_colCyan;
                else if (dis->CtlID == IDC_SET_COL_GREEN) swatch = g_colGreen;
                else isSwatch = false;

                if (isSwatch) {
                    HBRUSH bgBr = CreateSolidBrush(g_colSurface);
                    FillRect(dis->hDC, &dis->rcItem, bgBr);
                    DeleteObject(bgBr);

                    RECT swRc = { dis->rcItem.left + 6, dis->rcItem.top + 5, dis->rcItem.left + 26, dis->rcItem.bottom - 5 };
                    HBRUSH swBr = CreateSolidBrush(swatch);
                    FillRect(dis->hDC, &swRc, swBr);
                    DeleteObject(swBr);
                    FrameRect(dis->hDC, &swRc, g_brBorder);
                    FrameRect(dis->hDC, &dis->rcItem, g_brBorder);

                    RECT txtRc = dis->rcItem;
                    txtRc.left += 34;
                    SetBkMode(dis->hDC, TRANSPARENT);
                    SetTextColor(dis->hDC, g_colText);
                    HFONT oldF = (HFONT)SelectObject(dis->hDC, g_fontUi);
                    DrawTextW(dis->hDC, LSTR(L"Змінити...", L"Change..."), -1, &txtRc, DT_LEFT | DT_VCENTER | DT_SINGLELINE);
                    SelectObject(dis->hDC, oldF);
                } else {
                    bool isPrimary = (dis->CtlID == IDC_SET_OK || dis->CtlID == IDC_UPD_CHECK);
                    bool isUpdateAct = (dis->CtlID == IDC_UPD_APPLY);
                    bool isDisabled = (dis->itemState & ODS_DISABLED) != 0;
                    COLORREF disBg = (g_themeMode == 0) ? RGB(28, 38, 50) : RGB(229, 231, 235);
                    COLORREF disFg = (g_themeMode == 0) ? RGB(95, 105, 118) : RGB(148, 163, 184);
                    COLORREF bg = isDisabled ? disBg : (isUpdateAct ? g_colGreen : (isPrimary ? g_colBlue : g_colSurface));
                    HBRUSH bgBr = CreateSolidBrush(bg);
                    FillRect(dis->hDC, &dis->rcItem, bgBr);
                    DeleteObject(bgBr);
                    FrameRect(dis->hDC, &dis->rcItem, g_brBorder);

                    wchar_t txt[64] = L"";
                    GetWindowTextW(dis->hwndItem, txt, 63);
                    SetBkMode(dis->hDC, TRANSPARENT);
                    SetTextColor(dis->hDC, isDisabled ? disFg : ((isPrimary || isUpdateAct) ? RGB(255, 255, 255) : g_colCyan));
                    HFONT oldF = (HFONT)SelectObject(dis->hDC, g_fontBold);
                    DrawTextW(dis->hDC, txt, -1, &dis->rcItem, DT_CENTER | DT_VCENTER | DT_SINGLELINE);
                    SelectObject(dis->hDC, oldF);
                }
                return TRUE;
            }
            break;
        }
        case WM_COMMAND: {
            int id = LOWORD(wParam);
            int code = HIWORD(wParam);
            if (id == IDC_ACC_INTERFACE) {
                s_ifaceOpen = !s_ifaceOpen;
                SetTimer(hwnd, 1, 16, NULL);
            } else if (id == IDC_ACC_UPDATE) {
                s_updOpen = !s_updOpen;
                SetTimer(hwnd, 1, 16, NULL);
                if (s_updOpen && !g_hasNewerUpdate) {
                    EnableWindow(s_sc.btnUpdCheck, FALSE);
                    EnableWindow(s_sc.btnUpdApply, FALSE);
                    SetWindowTextW(s_sc.lblUpdStatus, LSTR(L"Перевірка каналу оновлень...", L"Checking update channel..."));
                    ManualThreadParam *mtp = (ManualThreadParam *)calloc(1, sizeof(ManualThreadParam));
                    if (mtp) {
                        mtp->settingsHwnd = hwnd;
                        mtp->autoApply = false;
                        HANDLE hTh = CreateThread(NULL, 0, manual_update_thread, mtp, 0, NULL);
                        if (hTh) CloseHandle(hTh);
                        else {
                            free(mtp);
                            EnableWindow(s_sc.btnUpdCheck, TRUE);
                            EnableWindow(s_sc.btnUpdApply, TRUE);
                        }
                    }
                }
            } else if (id == IDC_SET_SCALE && code == CBN_SELCHANGE) {
                int s = (int)SendMessageW(s_sc.cmbScale, CB_GETCURSEL, 0, 0);
                int scales[] = { 85, 100, 115, 130 };
                if (s >= 0 && s < 4) {
                    g_uiScale = scales[s];
                    save_ini_settings();
                    apply_theme_and_relayout();
                }
            } else if (id == IDC_SET_THEME && code == CBN_SELCHANGE) {
                int tm = (int)SendMessageW(s_sc.cmbTheme, CB_GETCURSEL, 0, 0);
                if (tm >= 0 && tm <= 2) {
                    apply_theme_preset(tm);
                    save_ini_settings();
                    apply_theme_and_relayout();
                }
            } else if (id == IDC_SET_COL_SHELL && pick_color_dialog(hwnd, &g_colShell)) {
                save_ini_settings(); apply_theme_and_relayout();
            } else if (id == IDC_SET_COL_CANVAS && pick_color_dialog(hwnd, &g_colCanvas)) {
                save_ini_settings(); apply_theme_and_relayout();
            } else if (id == IDC_SET_COL_LEFT && pick_color_dialog(hwnd, &g_colLeftPanel)) {
                save_ini_settings(); apply_theme_and_relayout();
            } else if (id == IDC_SET_COL_RIGHT && pick_color_dialog(hwnd, &g_colRightPanel)) {
                save_ini_settings(); apply_theme_and_relayout();
            } else if (id == IDC_SET_COL_WELL && pick_color_dialog(hwnd, &g_colWell)) {
                save_ini_settings(); apply_theme_and_relayout();
            } else if (id == IDC_SET_COL_CYAN && pick_color_dialog(hwnd, &g_colCyan)) {
                save_ini_settings(); apply_theme_and_relayout();
            } else if (id == IDC_SET_COL_GREEN && pick_color_dialog(hwnd, &g_colGreen)) {
                save_ini_settings(); apply_theme_and_relayout();
            } else if (id == IDC_SET_RESET) {
                g_uiScale = 100;
                apply_theme_preset(0);
                SendMessageW(s_sc.cmbScale, CB_SETCURSEL, 1, 0);
                SendMessageW(s_sc.cmbTheme, CB_SETCURSEL, 0, 0);
                save_ini_settings();
                apply_theme_and_relayout();
            } else if (id == IDC_SET_AUTO_UPD) {
                g_autoUpdate = !g_autoUpdate;
                save_ini_settings();
                InvalidateRect(s_sc.chkAutoUpd, NULL, TRUE);
            } else if (id == IDC_SET_USE_BETA) {
                g_useBeta = !g_useBeta;
                g_hasNewerUpdate = false;
                g_isChannelSwitch = false;
                g_remoteExeUrl[0] = L'\0';
                save_ini_settings();
                InvalidateRect(s_sc.chkUseBeta, NULL, TRUE);
                SetWindowTextW(s_sc.btnUpdApply,
                    (APP_IS_BETA && !g_useBeta)
                        ? LSTR(L"Перейти на стабільну", L"Switch to Stable")
                        : (!APP_IS_BETA && g_useBeta)
                            ? LSTR(L"Перейти на бета", L"Switch to Beta")
                            : LSTR(L"Оновити", L"Update"));
                EnableWindow(s_sc.btnUpdCheck, FALSE);
                EnableWindow(s_sc.btnUpdApply, FALSE);
                SetWindowTextW(s_sc.lblUpdStatus,
                    g_useBeta
                        ? LSTR(L"Перемикання на бета-канал, перевірка...", L"Switching to Beta channel, checking...")
                        : LSTR(L"Перемикання на стабільний канал, перевірка...", L"Switching to Stable channel, checking..."));
                UpdateWindow(s_sc.lblUpdStatus);
                ManualThreadParam *mtp = (ManualThreadParam *)calloc(1, sizeof(ManualThreadParam));
                if (mtp) {
                    mtp->settingsHwnd = hwnd;
                    mtp->autoApply = false;
                    HANDLE hTh = CreateThread(NULL, 0, manual_update_thread, mtp, 0, NULL);
                    if (hTh) CloseHandle(hTh);
                    else {
                        free(mtp);
                        EnableWindow(s_sc.btnUpdCheck, TRUE);
                        EnableWindow(s_sc.btnUpdApply, TRUE);
                    }
                }
            } else if (id == IDC_UPD_CHECK) {
                EnableWindow(s_sc.btnUpdCheck, FALSE);
                EnableWindow(s_sc.btnUpdApply, FALSE);
                SetWindowTextW(s_sc.lblUpdStatus, LSTR(L"Перевірка оновлень...", L"Checking for updates..."));
                UpdateWindow(s_sc.lblUpdStatus);
                ManualThreadParam *mtp = (ManualThreadParam *)calloc(1, sizeof(ManualThreadParam));
                if (mtp) {
                    mtp->settingsHwnd = hwnd;
                    mtp->autoApply = false;
                    HANDLE hTh = CreateThread(NULL, 0, manual_update_thread, mtp, 0, NULL);
                    if (hTh) {
                        CloseHandle(hTh);
                    } else {
                        free(mtp);
                        EnableWindow(s_sc.btnUpdCheck, TRUE);
                        EnableWindow(s_sc.btnUpdApply, TRUE);
                        SetWindowTextW(s_sc.lblUpdStatus, LSTR(L"Не вдалося запустити потік перевірки оновлень.", L"Failed to start update check thread."));
                    }
                }
            } else if (id == IDC_UPD_APPLY) {
                EnableWindow(s_sc.btnUpdCheck, FALSE);
                EnableWindow(s_sc.btnUpdApply, FALSE);
                if (g_hasNewerUpdate && wcslen(g_remoteExeUrl) > 0) {
                    SetWindowTextW(s_sc.lblUpdStatus,
                        g_isChannelSwitch
                            ? LSTR(L"Завантаження версії обраного каналу (.exe)...", L"Downloading selected channel version (.exe)...")
                            : LSTR(L"Завантаження нової версії .exe...", L"Downloading new .exe version..."));
                    UpdateWindow(s_sc.lblUpdStatus);
                    ApplyThreadParam *atp = (ApplyThreadParam *)calloc(1, sizeof(ApplyThreadParam));
                    if (atp) {
                        atp->settingsHwnd = hwnd;
                        wcsncpy(atp->exeUrl, g_remoteExeUrl, 511);
                        atp->exeUrl[511] = L'\0';
                        wcsncpy(atp->fallbackExeUrl, g_remoteFallbackExeUrl, 511);
                        atp->fallbackExeUrl[511] = L'\0';
                        HANDLE hTh = CreateThread(NULL, 0, apply_update_thread, atp, 0, NULL);
                        if (hTh) {
                            CloseHandle(hTh);
                        } else {
                            free(atp);
                            EnableWindow(s_sc.btnUpdCheck, TRUE);
                            EnableWindow(s_sc.btnUpdApply, TRUE);
                            SetWindowTextW(s_sc.lblUpdStatus, LSTR(L"Не вдалося запустити завантаження оновлення.", L"Failed to start update download."));
                        }
                    }
                } else {
                    SetWindowTextW(s_sc.lblUpdStatus, LSTR(L"Пошук та завантаження оновлення...", L"Checking and downloading update..."));
                    UpdateWindow(s_sc.lblUpdStatus);
                    ManualThreadParam *mtp = (ManualThreadParam *)calloc(1, sizeof(ManualThreadParam));
                    if (mtp) {
                        mtp->settingsHwnd = hwnd;
                        mtp->autoApply = true;
                        HANDLE hTh = CreateThread(NULL, 0, manual_update_thread, mtp, 0, NULL);
                        if (hTh) {
                            CloseHandle(hTh);
                        } else {
                            free(mtp);
                            EnableWindow(s_sc.btnUpdCheck, TRUE);
                            EnableWindow(s_sc.btnUpdApply, TRUE);
                            SetWindowTextW(s_sc.lblUpdStatus, LSTR(L"Не вдалося запустити перевірку оновлень.", L"Failed to start update check."));
                        }
                    }
                }
            } else if (id == IDC_SET_OK) {
                KillTimer(hwnd, 1);
                DestroyWindow(hwnd);
            }
            break;
        }
        case WM_APP_MANUAL_UPD_DONE: {
            ManualUpdateResult *res = (ManualUpdateResult *)lParam;
            if (res) {
                wcsncpy(g_remoteReleaseUrl, res->releaseUrl, 511);
                g_remoteReleaseUrl[511] = L'\0';
                wcsncpy(g_remoteExeUrl, res->exeUrl, 511);
                g_remoteExeUrl[511] = L'\0';
                wcsncpy(g_remoteFallbackExeUrl, res->fallbackExeUrl, 511);
                g_remoteFallbackExeUrl[511] = L'\0';
                g_hasNewerUpdate = res->hasNewer;
                g_isChannelSwitch = res->isChannelSwitch;

                if (s_sc.btnUpdApply && IsWindow(s_sc.btnUpdApply)) {
                    const wchar_t *applyLbl = (res->isChannelSwitch && !g_useBeta)
                        ? LSTR(L"Перейти на стабільну", L"Switch to Stable")
                        : (res->isChannelSwitch && g_useBeta)
                            ? LSTR(L"Перейти на бета", L"Switch to Beta")
                            : LSTR(L"Оновити", L"Update");
                    SetWindowTextW(s_sc.btnUpdApply, applyLbl);
                }

                if (res->autoApply && res->hasNewer && wcslen(g_remoteExeUrl) > 0) {
                    if (s_sc.lblUpdStatus && IsWindow(s_sc.lblUpdStatus)) {
                        SetWindowTextW(s_sc.lblUpdStatus,
                            res->isChannelSwitch
                                ? LSTR(L"Завантаження версії обраного каналу (.exe)...", L"Downloading selected channel version (.exe)...")
                                : LSTR(L"Завантаження нової версії .exe...", L"Downloading new .exe version..."));
                    }
                    ApplyThreadParam *atp = (ApplyThreadParam *)calloc(1, sizeof(ApplyThreadParam));
                    if (atp) {
                        atp->settingsHwnd = hwnd;
                        wcsncpy(atp->exeUrl, g_remoteExeUrl, 511);
                        atp->exeUrl[511] = L'\0';
                        wcsncpy(atp->fallbackExeUrl, g_remoteFallbackExeUrl, 511);
                        atp->fallbackExeUrl[511] = L'\0';
                        HANDLE hTh = CreateThread(NULL, 0, apply_update_thread, atp, 0, NULL);
                        if (hTh) {
                            CloseHandle(hTh);
                            free(res);
                            return 0;
                        }
                        free(atp);
                    }
                }

                if (s_sc.lblUpdStatus && IsWindow(s_sc.lblUpdStatus)) {
                    if (res->autoApply && res->ok && !res->hasNewer) {
                        SetWindowTextW(s_sc.lblUpdStatus,
                            LSTR(L"У вас вже встановлена актуальна версія: v" APP_VERSION L". Оновлення не потрібне.",
                                 L"You already have the latest version: v" APP_VERSION L". No update needed."));
                    } else {
                        SetWindowTextW(s_sc.lblUpdStatus, res->status);
                    }
                }
                if (s_sc.btnUpdCheck && IsWindow(s_sc.btnUpdCheck)) EnableWindow(s_sc.btnUpdCheck, TRUE);
                if (s_sc.btnUpdApply && IsWindow(s_sc.btnUpdApply)) EnableWindow(s_sc.btnUpdApply, TRUE);
                free(res);
            }
            return 0;
        }
        case WM_APP_APPLY_UPD_DONE: {
            wchar_t *batPath = (wchar_t *)lParam;
            if (wParam == 1 && batPath && batPath[0]) {
                ShellExecuteW(hwnd, L"open", batPath, NULL, NULL, SW_HIDE);
                free(batPath);
                PostQuitMessage(0);
                return 0;
            }
            if (batPath) free(batPath);
            if (s_sc.lblUpdStatus && IsWindow(s_sc.lblUpdStatus)) {
                SetWindowTextW(s_sc.lblUpdStatus,
                    LSTR(L"Не вдалося завантажити файл оновлення (.exe). Спробуйте пізніше.",
                         L"Failed to download update file (.exe). Please try again later."));
            }
            if (s_sc.btnUpdCheck && IsWindow(s_sc.btnUpdCheck)) EnableWindow(s_sc.btnUpdCheck, TRUE);
            if (s_sc.btnUpdApply && IsWindow(s_sc.btnUpdApply)) EnableWindow(s_sc.btnUpdApply, TRUE);
            return 0;
        }
        case WM_CLOSE:
            KillTimer(hwnd, 1);
            DestroyWindow(hwnd);
            return 0;
        case WM_DESTROY:
            if (s_hwndSettings == hwnd) s_hwndSettings = NULL;
            return 0;
    }
    return DefWindowProcW(hwnd, msg, wParam, lParam);
}

static void open_settings_dialog(void) {
    if (s_hwndSettings && IsWindow(s_hwndSettings)) {
        SetForegroundWindow(s_hwndSettings);
        return;
    }
    static bool registered = false;
    HINSTANCE hInst = GetModuleHandle(NULL);
    if (!registered) {
        WNDCLASSEXW wc = {0};
        wc.cbSize = sizeof(wc);
        wc.lpfnWndProc = SettingsWndProc;
        wc.hInstance = hInst;
        wc.hIcon = (HICON)LoadImageW(hInst, MAKEINTRESOURCEW(1), IMAGE_ICON, GetSystemMetrics(SM_CXICON), GetSystemMetrics(SM_CYICON), LR_DEFAULTCOLOR);
        wc.hIconSm = (HICON)LoadImageW(hInst, MAKEINTRESOURCEW(1), IMAGE_ICON, GetSystemMetrics(SM_CXSMICON), GetSystemMetrics(SM_CYSMICON), LR_DEFAULTCOLOR);
        wc.hCursor = LoadCursorW(NULL, IDC_ARROW);
        wc.lpszClassName = L"FolderCreatorSettingsWnd";
        RegisterClassExW(&wc);
        registered = true;
    }

    RECT rc;
    GetWindowRect(g_hwndMain, &rc);
    int w = SETTINGS_W, h = 620;
    int x = rc.left + ((rc.right - rc.left) - w) / 2;
    int y = rc.top + ((rc.bottom - rc.top) - h) / 2;

    HWND dlg = CreateWindowExW(
        WS_EX_DLGMODALFRAME,
        L"FolderCreatorSettingsWnd",
        LSTR(L"Налаштування — FolderCreator v" APP_VERSION L" (" APP_CHANNEL_UK L")", L"Settings — FolderCreator v" APP_VERSION L" (" APP_CHANNEL_EN L")"),
        WS_POPUP | WS_CAPTION | WS_SYSMENU | WS_VISIBLE,
        x, y, w, h,
        g_hwndMain, NULL, hInst, NULL
    );
    ShowWindow(dlg, SW_SHOW);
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

static LRESULT CALLBACK ListPreviewSubProc(HWND hwnd, UINT msg, WPARAM wParam, LPARAM lParam) {
    if (msg == WM_NOTIFY) {
        LPNMHDR nm = (LPNMHDR)lParam;
        HWND hdr = ListView_GetHeader(hwnd);
        if (hdr && nm->hwndFrom == hdr) {
            int totalCols = g_segOrderCount + 2;
            if (nm->code == (UINT)HDN_BEGINDRAG) {
                NMHEADERW *ph = (NMHEADERW *)lParam;
                if (g_segOrderCount <= 1 || ph->iItem <= 0 || ph->iItem >= totalCols - 1) {
                    return TRUE;
                }
            } else if (nm->code == (UINT)HDN_ENDDRAG) {
                NMHEADERW *ph = (NMHEADERW *)lParam;
                if (ph->pitem && (ph->pitem->mask & HDI_ORDER) && ph->pitem->iOrder >= 0) {
                    if (ph->pitem->iOrder == 0) ph->pitem->iOrder = 1;
                    if (ph->pitem->iOrder >= totalCols - 1) ph->pitem->iOrder = totalCols - 2;
                    PostMessageW(g_hwndMain, WM_APP_COL_REORDER, 0, 0);
                }
            }
        }
    }
    return CallWindowProcW(g_origListProc, hwnd, msg, wParam, lParam);
}

static void populate_localized_combos(void) {
    int delimSel = (int)SendMessageW(g_cmbDelim, CB_GETCURSEL, 0, 0);
    if (delimSel < 0) delimSel = 0;
    SendMessageW(g_cmbDelim, CB_RESETCONTENT, 0, 0);
    SendMessageW(g_cmbDelim, CB_ADDSTRING, 0, (LPARAM)LSTR(L"Авто-режим", L"Auto mode"));
    SendMessageW(g_cmbDelim, CB_ADDSTRING, 0, (LPARAM)LSTR(L"Список (рядки)", L"List (lines)"));
    SendMessageW(g_cmbDelim, CB_ADDSTRING, 0, (LPARAM)LSTR(L"Через кому", L"Comma-separated"));
    SendMessageW(g_cmbDelim, CB_SETCURSEL, delimSel, 0);

    int numSel = (int)SendMessageW(g_cmbNumMode, CB_GETCURSEL, 0, 0);
    if (numSel < 0) numSel = 0;
    SendMessageW(g_cmbNumMode, CB_RESETCONTENT, 0, 0);
    SendMessageW(g_cmbNumMode, CB_ADDSTRING, 0, (LPARAM)LSTR(L"Без нумерації", L"No numbering"));
    SendMessageW(g_cmbNumMode, CB_ADDSTRING, 0, (LPARAM)LSTR(L"Число з кроком (01, 02, 03...)", L"Number with step (01, 02, 03...)"));
    SendMessageW(g_cmbNumMode, CB_ADDSTRING, 0, (LPARAM)LSTR(L"Слово (текст без числа)", L"Word (static text without number)"));
    SendMessageW(g_cmbNumMode, CB_ADDSTRING, 0, (LPARAM)LSTR(L"Слово + число з кроком (Етап 01...)", L"Word + number with step (Stage 01...)"));
    SendMessageW(g_cmbNumMode, CB_ADDSTRING, 0, (LPARAM)LSTR(L"Перелік слів через кому з кроком", L"Comma-separated word list with step"));
    SendMessageW(g_cmbNumMode, CB_ADDSTRING, 0, (LPARAM)LSTR(L"Латинські літери (A, B, C...) з кроком", L"Latin letters (A, B, C...) with step"));
    SendMessageW(g_cmbNumMode, CB_ADDSTRING, 0, (LPARAM)LSTR(L"Українські літери (А, Б, В...) з кроком", L"Ukrainian letters (А, Б, В...) with step"));
    SendMessageW(g_cmbNumMode, CB_SETCURSEL, numSel, 0);

    int posSel = (int)SendMessageW(g_cmbPos, CB_GETCURSEL, 0, 0);
    if (posSel < 0) posSel = 0;
    SendMessageW(g_cmbPos, CB_RESETCONTENT, 0, 0);
    SendMessageW(g_cmbPos, CB_ADDSTRING, 0, (LPARAM)LSTR(L"На початку (Префікс)", L"At start (Prefix)"));
    SendMessageW(g_cmbPos, CB_ADDSTRING, 0, (LPARAM)LSTR(L"В кінці (Суфікс)", L"At end (Suffix)"));
    SendMessageW(g_cmbPos, CB_SETCURSEL, posSel, 0);

    int sepSel = (int)SendMessageW(g_cmbSep, CB_GETCURSEL, 0, 0);
    if (sepSel < 0) sepSel = 0;
    SendMessageW(g_cmbSep, CB_RESETCONTENT, 0, 0);
    SendMessageW(g_cmbSep, CB_ADDSTRING, 0, (LPARAM)LSTR(L"_ (підкреслення)", L"_ (underscore)"));
    SendMessageW(g_cmbSep, CB_ADDSTRING, 0, (LPARAM)LSTR(L"- (дефіс)", L"- (hyphen)"));
    SendMessageW(g_cmbSep, CB_ADDSTRING, 0, (LPARAM)LSTR(L"пробіл", L"space"));
    SendMessageW(g_cmbSep, CB_ADDSTRING, 0, (LPARAM)LSTR(L". (крапка)", L". (dot)"));
    SendMessageW(g_cmbSep, CB_SETCURSEL, sepSel, 0);
}

static void apply_language_to_ui(void) {
    if (!g_hwndMain) return;
    g_suppressEvents = true;

    SetWindowTextW(g_btnSettings, LSTR(L"Налаштування", L"Settings"));
    SetWindowTextW(g_lblLeftHdr, LSTR(L"1. Список папок (Ctrl+V / перетягніть скрін)", L"1. Folder list (Ctrl+V / drop screenshot)"));
    SetWindowTextW(g_btnOcrImg, LSTR(L"Скріншот", L"Screenshot"));
    SetWindowTextW(g_btnSampleList, LSTR(L"Список", L"Sample"));
    SetWindowTextW(g_btnSampleComma, LSTR(L"Через кому", L"Comma"));
    SetWindowTextW(g_btnClear, LSTR(L"Очистити", L"Clear"));

    SetWindowTextW(g_lblNumHdr, LSTR(L"2. Нумерація та вибір кроку", L"2. Numbering & Step"));
    SetWindowTextW(g_lblNumMode, LSTR(L"Тип нумерації:", L"Numbering type:"));
    SetWindowTextW(g_btnDelLayer, LSTR(L"Прибрати", L"Remove"));
    SetWindowTextW(g_lblStart, LSTR(L"Початок:", L"Start:"));
    SetWindowTextW(g_lblStep, LSTR(L"Крок:", L"Step:"));
    SetWindowTextW(g_lblDigits, LSTR(L"Цифр:", L"Digits:"));
    SetWindowTextW(g_lblWord, LSTR(L"Слово або слова через кому:", L"Word or comma-separated list:"));
    SetWindowTextW(g_lblPos, LSTR(L"Позиція:", L"Position:"));
    SetWindowTextW(g_lblSep, LSTR(L"Розділювач:", L"Separator:"));

    wchar_t curWord[256] = L"";
    GetWindowTextW(g_editWord, curWord, 255);
    if (g_lang == 1 && wcscmp(curWord, L"Етап") == 0) {
        SetWindowTextW(g_editWord, L"Stage");
    } else if (g_lang == 0 && wcscmp(curWord, L"Stage") == 0) {
        SetWindowTextW(g_editWord, L"Етап");
    }

    SetWindowTextW(g_lblRightHdr, LSTR(L"3. Вибір диска Windows та попередній перегляд", L"3. Windows Drive & Live Preview"));
    SetWindowTextW(g_lblDrive, LSTR(L"Диск Windows:", L"Windows Drive:"));
    SetWindowTextW(g_lblSubPath, LSTR(L"Тека на диску (шлях):", L"Target path on drive:"));
    SetWindowTextW(g_btnBrowse, LSTR(L"Огляд...", L"Browse..."));
    SetWindowTextW(g_lblPreviewHdr, LSTR(L"Перегляд (перетягуйте стовпці мишкою)", L"Preview (drag columns to reorder)"));
    SetWindowTextW(g_btnAddRow, LSTR(L"+ Додати", L"+ Add"));
    SetWindowTextW(g_btnDelRow, LSTR(L"Видалити", L"Delete"));
    SetWindowTextW(g_btnResetEdits, LSTR(L"Скинути", L"Reset"));
    SetWindowTextW(g_lblEditSel, LSTR(L"Редагувати вибрану:", L"Edit selected:"));
    SetWindowTextW(g_btnOpenDir, LSTR(L"Відкрити теку", L"Open folder"));

    populate_localized_combos();
    populate_windows_drives();
    refresh_layers_combo();

    g_lastColOrderCount = -1;
    g_suppressEvents = false;
    rebuild_preview();

    InvalidateRect(g_btnLangUk, NULL, TRUE);
    InvalidateRect(g_btnLangEn, NULL, TRUE);
    RedrawWindow(g_hwndMain, NULL, NULL, RDW_INVALIDATE | RDW_ALLCHILDREN);

    if (s_hwndSettings && IsWindow(s_hwndSettings)) {
        DestroyWindow(s_hwndSettings);
        s_hwndSettings = NULL;
    }
}

static LRESULT CALLBACK WndProc(HWND hwnd, UINT msg, WPARAM wParam, LPARAM lParam) {
    switch (msg) {
        case WM_CREATE: {
            g_hwndMain = hwnd;
            init_ini_path();
            load_ini_settings();
            enable_dark_titlebar(hwnd, g_themeMode == 0 ? TRUE : FALSE);
            rebuild_fonts_and_brushes();

            HINSTANCE hInst = GetModuleHandle(NULL);
            g_bmpLogoSm = create_alpha_bitmap_from_rc(hInst, 10, LOGO_SM_W, LOGO_SM_H);
            g_bmpLogoCard = create_alpha_bitmap_from_rc(hInst, 11, LOGO_CARD_W, LOGO_CARD_H);

            // Top Header Language Buttons (UA / EN with flags) + Settings Button
            g_btnLangUk = make_button(hwnd, L"UA", IDC_BTN_LANG_UK);
            g_btnLangEn = make_button(hwnd, L"EN", IDC_BTN_LANG_EN);
            g_btnSettings = make_button(hwnd, LSTR(L"Налаштування", L"Settings"), IDC_BTN_SETTINGS);

            // Left Controls
            g_lblLeftHdr = make_label(hwnd, L"", g_fontBold);
            g_cmbDelim = CreateWindowExW(0, L"COMBOBOX", NULL, WS_CHILD | WS_VISIBLE | CBS_DROPDOWNLIST | WS_TABSTOP,
                0, 0, 140, 200, hwnd, (HMENU)IDC_CMB_DELIM, hInst, NULL);
            SendMessageW(g_cmbDelim, CB_ADDSTRING, 0, (LPARAM)L"");
            SendMessageW(g_cmbDelim, CB_SETCURSEL, 0, 0);

            g_btnSampleList = make_button(hwnd, L"", IDC_BTN_SAMPLE_LIST);
            g_btnSampleComma = make_button(hwnd, L"", IDC_BTN_SAMPLE_COMMA);
            g_btnClear = make_button(hwnd, L"", IDC_BTN_CLEAR);
            g_btnOcrImg = make_button(hwnd, L"", IDC_BTN_OCR_IMG);

            g_editInput = CreateWindowExW(WS_EX_CLIENTEDGE, L"EDIT", NULL,
                WS_CHILD | WS_VISIBLE | WS_VSCROLL | ES_MULTILINE | ES_AUTOVSCROLL | ES_WANTRETURN | WS_TABSTOP,
                0, 0, 300, 200, hwnd, (HMENU)IDC_EDIT_INPUT, hInst, NULL);
            g_origEditInputProc = (WNDPROC)SetWindowLongPtrW(g_editInput, GWLP_WNDPROC, (LONG_PTR)EditInputSubProc);
            DragAcceptFiles(hwnd, TRUE);
            DragAcceptFiles(g_editInput, TRUE);

            g_lblNumHdr = make_label(hwnd, L"", g_fontBold);
            g_lblNumPreview = make_label(hwnd, L"", g_fontMono);

            g_lblNumMode = make_label(hwnd, L"", g_fontUi);
            g_cmbNumMode = CreateWindowExW(0, L"COMBOBOX", NULL, WS_CHILD | WS_VISIBLE | CBS_DROPDOWNLIST | WS_TABSTOP,
                0, 0, 260, 240, hwnd, (HMENU)IDC_CMB_NUM_MODE, hInst, NULL);
            SendMessageW(g_cmbNumMode, CB_ADDSTRING, 0, (LPARAM)L"");
            SendMessageW(g_cmbNumMode, CB_SETCURSEL, 0, 0);

            g_btnAddLayer = make_button(hwnd, L"+", IDC_BTN_ADD_LAYER);

            g_lblLayers = make_label(hwnd, L"", g_fontUi);
            g_cmbLayers = CreateWindowExW(0, L"COMBOBOX", NULL, WS_CHILD | WS_VISIBLE | CBS_DROPDOWNLIST | WS_TABSTOP,
                0, 0, 160, 200, hwnd, (HMENU)IDC_CMB_LAYERS, hInst, NULL);
            g_btnDelLayer = make_button(hwnd, L"", IDC_BTN_DEL_LAYER);

            g_lblStart = make_label(hwnd, L"", g_fontUi);
            g_editStart = CreateWindowExW(WS_EX_CLIENTEDGE, L"EDIT", L"1",
                WS_CHILD | WS_VISIBLE | ES_NUMBER | WS_TABSTOP, 0, 0, 80, 24, hwnd, (HMENU)IDC_EDIT_START, hInst, NULL);

            g_lblStep = make_label(hwnd, L"", g_fontUi);
            g_editStep = CreateWindowExW(WS_EX_CLIENTEDGE, L"EDIT", L"1",
                WS_CHILD | WS_VISIBLE | ES_NUMBER | WS_TABSTOP, 0, 0, 80, 24, hwnd, (HMENU)IDC_EDIT_STEP, hInst, NULL);

            g_lblDigits = make_label(hwnd, L"", g_fontUi);
            g_cmbDigits = CreateWindowExW(0, L"COMBOBOX", NULL, WS_CHILD | WS_VISIBLE | CBS_DROPDOWNLIST | WS_TABSTOP,
                0, 0, 80, 200, hwnd, (HMENU)IDC_CMB_DIGITS, hInst, NULL);
            SendMessageW(g_cmbDigits, CB_ADDSTRING, 0, (LPARAM)L"1 (1, 2)");
            SendMessageW(g_cmbDigits, CB_ADDSTRING, 0, (LPARAM)L"2 (01, 02)");
            SendMessageW(g_cmbDigits, CB_ADDSTRING, 0, (LPARAM)L"3 (001)");
            SendMessageW(g_cmbDigits, CB_ADDSTRING, 0, (LPARAM)L"4 (0001)");
            SendMessageW(g_cmbDigits, CB_SETCURSEL, 1, 0);

            g_lblWord = make_label(hwnd, L"", g_fontUi);
            g_editWord = CreateWindowExW(WS_EX_CLIENTEDGE, L"EDIT", LSTR(L"Етап", L"Stage"),
                WS_CHILD | WS_VISIBLE | ES_AUTOHSCROLL | WS_TABSTOP, 0, 0, 300, 24, hwnd, (HMENU)IDC_EDIT_WORD, hInst, NULL);

            g_lblPos = make_label(hwnd, L"", g_fontUi);
            g_cmbPos = CreateWindowExW(0, L"COMBOBOX", NULL, WS_CHILD | WS_VISIBLE | CBS_DROPDOWNLIST | WS_TABSTOP,
                0, 0, 140, 200, hwnd, (HMENU)IDC_CMB_POS, hInst, NULL);
            SendMessageW(g_cmbPos, CB_ADDSTRING, 0, (LPARAM)L"");
            SendMessageW(g_cmbPos, CB_SETCURSEL, 0, 0);

            g_lblSep = make_label(hwnd, L"", g_fontUi);
            g_cmbSep = CreateWindowExW(0, L"COMBOBOX", NULL, WS_CHILD | WS_VISIBLE | CBS_DROPDOWNLIST | WS_TABSTOP,
                0, 0, 140, 200, hwnd, (HMENU)IDC_CMB_SEP, hInst, NULL);
            SendMessageW(g_cmbSep, CB_ADDSTRING, 0, (LPARAM)L"");
            SendMessageW(g_cmbSep, CB_SETCURSEL, 0, 0);

            // Right Controls
            g_lblRightHdr = make_label(hwnd, L"", g_fontBold);
            g_lblDrive = make_label(hwnd, L"", g_fontUi);
            g_cmbDrive = CreateWindowExW(0, L"COMBOBOX", NULL, WS_CHILD | WS_VISIBLE | CBS_DROPDOWNLIST | WS_TABSTOP,
                0, 0, 150, 220, hwnd, (HMENU)IDC_CMB_DRIVE, hInst, NULL);

            g_lblSubPath = make_label(hwnd, L"", g_fontUi);
            g_editSubPath = CreateWindowExW(WS_EX_CLIENTEDGE, L"EDIT", L"Projects\\2026",
                WS_CHILD | WS_VISIBLE | ES_AUTOHSCROLL | WS_TABSTOP, 0, 0, 280, 24, hwnd, (HMENU)IDC_EDIT_SUBPATH, hInst, NULL);

            g_btnBrowse = make_button(hwnd, L"", IDC_BTN_BROWSE);
            g_lblTargetPath = make_label(hwnd, L"", g_fontMono);

            g_lblPreviewHdr = make_label(hwnd, L"", g_fontBold);
            g_btnAddRow = make_button(hwnd, L"", IDC_BTN_ADD_ROW);
            g_btnDelRow = make_button(hwnd, L"", IDC_BTN_DEL_ROW);
            g_btnResetEdits = make_button(hwnd, L"", IDC_BTN_RESET_EDITS);

            g_listPreview = CreateWindowExW(WS_EX_CLIENTEDGE, WC_LISTVIEWW, NULL,
                WS_CHILD | WS_VISIBLE | LVS_REPORT | LVS_SINGLESEL | LVS_SHOWSELALWAYS | LVS_EDITLABELS | WS_TABSTOP,
                0, 0, 500, 300, hwnd, (HMENU)IDC_LIST_PREVIEW, hInst, NULL);
            ListView_SetExtendedListViewStyle(g_listPreview,
                LVS_EX_FULLROWSELECT | LVS_EX_GRIDLINES | LVS_EX_DOUBLEBUFFER | LVS_EX_HEADERDRAGDROP);
            g_origListProc = (WNDPROC)SetWindowLongPtrW(g_listPreview, GWLP_WNDPROC, (LONG_PTR)ListPreviewSubProc);

            g_lblEditSel = make_label(hwnd, L"", g_fontUi);
            g_editRowName = CreateWindowExW(WS_EX_CLIENTEDGE, L"EDIT", L"",
                WS_CHILD | WS_VISIBLE | ES_AUTOHSCROLL | WS_TABSTOP, 0, 0, 300, 24, hwnd, (HMENU)IDC_EDIT_ROW_NAME, hInst, NULL);
            EnableWindow(g_editRowName, FALSE);

            g_lblStatus = make_label(hwnd, L"", g_fontUi);
            g_btnOpenDir = make_button(hwnd, L"", IDC_BTN_OPEN_DIR);
            EnableWindow(g_btnOpenDir, FALSE);
            g_btnCreate = make_button(hwnd, L"", IDC_BTN_CREATE);

            apply_fonts_to_all();

            g_suppressEvents = true;
            SetWindowTextW(g_editInput,
                LSTR(L"Документи\r\nФото_зйомка\r\nВідео_оригінали\r\nМонтаж\r\nГрафіка_і_титри\r\nАудіо_доріжки\r\nФінальний_рендер",
                     L"Documents\r\nPhoto_Shoot\r\nRaw_Video\r\nEditing\r\nGraphics_Titles\r\nAudio_Tracks\r\nFinal_Render"));
            g_suppressEvents = false;

            apply_language_to_ui();

            RECT rc;
            GetClientRect(hwnd, &rc);
            layout_controls(rc.right - rc.left, rc.bottom - rc.top);

            SetTimer(hwnd, IDT_BRAND_HOLD, 3000, NULL);

            if (g_autoUpdate) {
                HANDLE hTh = CreateThread(NULL, 0, startup_update_thread, hwnd, 0, NULL);
                if (hTh) CloseHandle(hTh);
            }
            return 0;
        }

        case WM_TIMER: {
            if (wParam == IDT_BRAND_HOLD) {
                g_brandPhase = 1;
                g_brandAlpha = 255;
                SetTimer(hwnd, IDT_BRAND_ANIM, 16, NULL);
            } else if (wParam == IDT_BRAND_ANIM) {
                if (g_brandPhase == 1) {
                    g_brandAlpha -= 20;
                    if (g_brandAlpha <= 0) {
                        g_brandAlpha = 0;
                        g_brandIdx = 1 - g_brandIdx;
                        g_brandPhase = 2;
                    }
                } else if (g_brandPhase == 2) {
                    g_brandAlpha += 20;
                    if (g_brandAlpha >= 255) {
                        g_brandAlpha = 255;
                        g_brandPhase = 0;
                        KillTimer(hwnd, IDT_BRAND_ANIM);
                    }
                }
                int textStartX = g_bmpLogoSm ? (sc(14) + sc(LOGO_SM_W) + sc(14)) : sc(16);
                RECT rB = { textStartX, sc(8), textStartX + sc(320), sc(68) - sc(8) };
                InvalidateRect(hwnd, &rB, FALSE);
            }
            return 0;
        }

        case WM_APP_UPD_DONE: {
            if (wcslen(g_startupUpdateBanner) > 0 && g_lblStatus) {
                SetWindowTextW(g_lblStatus, g_startupUpdateBanner);
            }
            return 0;
        }

        case WM_APP_OCR_DONE: {
            g_ocrRunning = false;
            if (g_btnOcrImg && IsWindow(g_btnOcrImg)) EnableWindow(g_btnOcrImg, TRUE);
            OcrThreadResult *res = (OcrThreadResult *)lParam;
            if (res) {
                if (res->ok && res->text && res->count > 0) {
                    clear_manual_state();
                    g_suppressEvents = true;
                    SendMessageW(g_cmbDelim, CB_SETCURSEL, 1, 0); // List (lines)
                    SetWindowTextW(g_editInput, res->text);
                    g_suppressEvents = false;
                    rebuild_preview();
                    wchar_t st[160];
                    _snwprintf(st, 159,
                        LSTR(L"Розпізнано %d назв папок зі скріншоту", L"Recognized %d folder names from screenshot"),
                        res->count);
                    st[159] = L'\0';
                    SetWindowTextW(g_lblStatus, st);
                } else {
                    SetWindowTextW(g_lblStatus, res->errorMsg[0] ? res->errorMsg :
                        LSTR(L"Не вдалося розпізнати скріншот.", L"Screenshot recognition failed."));
                    MessageBoxW(hwnd,
                        res->errorMsg[0] ? res->errorMsg : LSTR(L"Не вдалося розпізнати скріншот.", L"Screenshot recognition failed."),
                        L"FolderCreator OCR", MB_OK | MB_ICONWARNING);
                }
                if (res->text) free(res->text);
                free(res);
            }
            return 0;
        }

        case WM_DROPFILES: {
            HDROP hDrop = (HDROP)wParam;
            wchar_t filePath[MAX_PATH] = L"";
            if (DragQueryFileW(hDrop, 0, filePath, MAX_PATH) > 0 && is_supported_image_file(filePath)) {
                start_ocr_thread_for_file(filePath, false);
            } else if (filePath[0]) {
                SetWindowTextW(g_lblStatus, LSTR(
                    L"Перетягніть зображення (PNG, JPG, BMP, WEBP, GIF) для розпізнавання тексту.",
                    L"Drop an image file (PNG, JPG, BMP, WEBP, GIF) to recognize text."));
            }
            DragFinish(hDrop);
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

            int headerH = sc(68);
            RECT hdr = {0, 0, W, headerH};
            FillRect(hdc, &hdr, g_brShell);

            RECT hdrLine = {0, headerH - 1, W, headerH};
            FillRect(hdc, &hdrLine, g_brBorder);

            int logoX = sc(14);
            int textStartX = sc(16);
            if (g_bmpLogoSm) {
                int lw = sc(LOGO_SM_W);
                int lh = sc(LOGO_SM_H);
                int ly = (headerH - lh) / 2;
                draw_alpha_bitmap(hdc, g_bmpLogoSm, logoX, ly, lw, lh, LOGO_SM_W, LOGO_SM_H);
                textStartX = logoX + lw + sc(14);
            }

            RECT rBrand = { textStartX, sc(8), textStartX + sc(320), headerH - sc(8) };
            int bw = rBrand.right - rBrand.left;
            int bh = rBrand.bottom - rBrand.top;
            if (bw > 0 && bh > 0) {
                if (!g_brandMemDc || !g_brandMemBmp || g_brandBmpW != bw || g_brandBmpH != bh) {
                    if (g_brandMemBmp) { DeleteObject(g_brandMemBmp); g_brandMemBmp = NULL; }
                    if (g_brandMemDc)  { DeleteDC(g_brandMemDc); g_brandMemDc = NULL; }
                    g_brandMemDc = CreateCompatibleDC(hdc);
                    g_brandMemBmp = CreateCompatibleBitmap(hdc, bw, bh);
                    g_brandBmpW = bw;
                    g_brandBmpH = bh;
                }
                if (g_brandMemDc && g_brandMemBmp) {
                    HBITMAP oldBmp = (HBITMAP)SelectObject(g_brandMemDc, g_brandMemBmp);
                    RECT memRc = { 0, 0, bw, bh };
                    FillRect(g_brandMemDc, &memRc, g_brShell);

                    int cr = GetRValue(g_colShell) + ((GetRValue(g_colText) - GetRValue(g_colShell)) * g_brandAlpha) / 255;
                    int cg = GetGValue(g_colShell) + ((GetGValue(g_colText) - GetGValue(g_colShell)) * g_brandAlpha) / 255;
                    int cb = GetBValue(g_colShell) + ((GetBValue(g_colText) - GetBValue(g_colShell)) * g_brandAlpha) / 255;

                    int yShift = 0;
                    if (g_brandPhase == 1) yShift = -((255 - g_brandAlpha) * sc(5)) / 255;
                    else if (g_brandPhase == 2) yShift = ((255 - g_brandAlpha) * sc(5)) / 255;

                    SetBkMode(g_brandMemDc, TRANSPARENT);
                    HFONT oldF = (HFONT)SelectObject(g_brandMemDc, g_fontTitle);
                    SetTextColor(g_brandMemDc, RGB(cr, cg, cb));
                    RECT txtRc = { 0, yShift, bw, bh + yShift };
                    DrawTextW(g_brandMemDc, g_brandIdx == 0 ? L"FolderCreator" : L"ПапкоСтворювач",
                              -1, &txtRc, DT_LEFT | DT_VCENTER | DT_SINGLELINE);
                    SelectObject(g_brandMemDc, oldF);

                    BitBlt(hdc, rBrand.left, rBrand.top, bw, bh, g_brandMemDc, 0, 0, SRCCOPY);
                    SelectObject(g_brandMemDc, oldBmp);
                }
            }

            int margin = sc(12), gap = sc(12);
            int leftW = (int)(W * 0.40);
            if (leftW < sc(350)) leftW = sc(350);
            if (leftW > sc(520)) leftW = sc(520);

            int contentY = headerH + margin;
            int contentH = H - headerH - margin * 2;
            int rightX = margin + leftW + gap;
            int rightW = W - rightX - margin;

            RECT rLeft = {margin, contentY, margin + leftW, contentY + contentH};
            RECT rRight = {rightX, contentY, rightX + rightW, contentY + contentH};

            FillRect(hdc, &rLeft, g_brLeftPanel);
            FrameRect(hdc, &rLeft, g_brBorder);

            FillRect(hdc, &rRight, g_brRightPanel);
            FrameRect(hdc, &rRight, g_brBorder);

            RECT rBot = {rightX + 1, contentY + contentH - sc(56), rightX + rightW - 1, contentY + contentH - 1};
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
            bool isLeft = (ctl == g_lblLeftHdr || ctl == g_lblNumHdr || ctl == g_lblNumPreview ||
                           ctl == g_lblNumMode || ctl == g_lblLayers || ctl == g_lblStart || ctl == g_lblStep ||
                           ctl == g_lblDigits || ctl == g_lblWord || ctl == g_lblPos || ctl == g_lblSep);
            HBRUSH panelBr = isLeft ? g_brLeftPanel : g_brRightPanel;

            if (ctl == g_lblLeftHdr || ctl == g_lblNumHdr || ctl == g_lblRightHdr || ctl == g_lblPreviewHdr) {
                SetTextColor(hdc, g_colText);
                return (LRESULT)panelBr;
            }
            if (ctl == g_lblNumPreview || ctl == g_lblTargetPath) {
                SetTextColor(hdc, g_colCyan);
                return (LRESULT)panelBr;
            }
            if (ctl == g_lblStatus) {
                SetTextColor(hdc, g_colCyan);
                return (LRESULT)g_brShell;
            }
            SetTextColor(hdc, g_colMuted);
            return (LRESULT)panelBr;
        }

        case WM_CTLCOLOREDIT:
        case WM_CTLCOLORLISTBOX: {
            HDC hdc = (HDC)wParam;
            SetTextColor(hdc, g_colText);
            SetBkColor(hdc, g_colWell);
            return (LRESULT)g_brWell;
        }

        case WM_APP_COL_REORDER: {
            if (!g_listPreview || g_segOrderCount <= 1) return 0;
            int totalCols = g_segOrderCount + 2;
            int orderArr[MAX_NUM_LAYERS + 4];
            if (totalCols <= MAX_NUM_LAYERS + 4 &&
                ListView_GetColumnOrderArray(g_listPreview, totalCols, orderArr)) {
                int newOrder[MAX_NUM_LAYERS + 2];
                int nCount = 0;
                for (int v = 0; v < totalCols; v++) {
                    int subIdx = orderArr[v];
                    if (subIdx >= 1 && subIdx <= g_segOrderCount && nCount < g_segOrderCount) {
                        newOrder[nCount++] = g_segOrder[subIdx - 1];
                    }
                }
                if (nCount == g_segOrderCount) {
                    for (int i = 0; i < nCount; i++) g_segOrder[i] = newOrder[i];
                    g_lastColOrderCount = -1;
                    rebuild_preview();
                }
            }
            return 0;
        }

        case WM_NOTIFY: {
            LPNMHDR nm = (LPNMHDR)lParam;
            if (nm->idFrom == IDC_LIST_PREVIEW) {
                if (nm->code == LVN_ITEMCHANGED) {
                    LPNMLISTVIEW pnmv = (LPNMLISTVIEW)lParam;
                    if ((pnmv->uNewState & LVIS_SELECTED) && pnmv->iItem >= 0 && pnmv->iItem < g_rowCount) {
                        g_selectedRow = pnmv->iItem;
                        g_suppressEvents = true;
                        SetWindowTextW(g_editRowName, g_rows[g_selectedRow].folderName);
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
                        SetWindowTextW(g_editRowName, g_rows[di->item.iItem].folderName);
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

            if (id == IDC_BTN_LANG_UK) {
                if (g_lang != 0) {
                    g_lang = 0;
                    save_ini_settings();
                    apply_language_to_ui();
                }
            } else if (id == IDC_BTN_LANG_EN) {
                if (g_lang != 1) {
                    g_lang = 1;
                    save_ini_settings();
                    apply_language_to_ui();
                }
            } else if (id == IDC_BTN_SETTINGS) {
                open_settings_dialog();
            } else if (id == IDC_EDIT_INPUT && code == EN_CHANGE) {
                clear_manual_state();
                rebuild_preview();
            } else if ((id == IDC_CMB_DELIM || id == IDC_CMB_NUM_MODE || id == IDC_CMB_DIGITS ||
                        id == IDC_CMB_POS || id == IDC_CMB_SEP) && code == CBN_SELCHANGE) {
                if (id == IDC_CMB_NUM_MODE) {
                    int m = (int)SendMessageW(g_cmbNumMode, CB_GETCURSEL, 0, 0);
                    wchar_t *curr = get_window_text_alloc(g_editWord);
                    if (m == 4 && wcschr(curr, L',') == NULL) {
                        g_suppressEvents = true;
                        SetWindowTextW(g_editWord, LSTR(
                            L"Січень, Лютий, Березень, Квітень, Травень, Червень",
                            L"January, February, March, April, May, June"));
                        g_suppressEvents = false;
                    } else if ((m == 2 || m == 3) && wcschr(curr, L',') != NULL) {
                        g_suppressEvents = true;
                        SetWindowTextW(g_editWord, LSTR(L"Етап", L"Stage"));
                        g_suppressEvents = false;
                    }
                    free(curr);
                } else if (id == IDC_CMB_POS) {
                    int p = (int)SendMessageW(g_cmbPos, CB_GETCURSEL, 0, 0);
                    int draftIdx = -1, folderIdx = -1;
                    for (int i = 0; i < g_segOrderCount; i++) {
                        if (g_segOrder[i] == SEG_DRAFT) draftIdx = i;
                        if (g_segOrder[i] == SEG_FOLDER) folderIdx = i;
                    }
                    if (draftIdx != -1 && folderIdx != -1) {
                        for (int i = draftIdx; i < g_segOrderCount - 1; i++) g_segOrder[i] = g_segOrder[i + 1];
                        g_segOrderCount--;
                        sync_seg_order_with_draft(true, p == 1 ? 1 : 0);
                    }
                }
                rebuild_preview();
            } else if (id == IDC_BTN_ADD_LAYER) {
                int m = (int)SendMessageW(g_cmbNumMode, CB_GETCURSEL, 0, 0);
                if (m <= 0) {
                    bool hasNum = false;
                    for (int i = 0; i < g_layerCount; i++) {
                        if (g_layers[i].mode == 1) { hasNum = true; break; }
                    }
                    SendMessageW(g_cmbNumMode, CB_SETCURSEL, hasNum ? 2 : 1, 0);
                    rebuild_preview();
                } else if (g_layerCount < MAX_NUM_LAYERS) {
                    NumLayer L;
                    read_draft_layer(&L);
                    L.id = g_nextLayerId++;
                    g_layers[g_layerCount++] = L;

                    bool replaced = false;
                    for (int i = 0; i < g_segOrderCount; i++) {
                        if (g_segOrder[i] == SEG_DRAFT) {
                            g_segOrder[i] = L.id;
                            replaced = true;
                            break;
                        }
                    }
                    if (!replaced && g_segOrderCount < MAX_NUM_LAYERS + 2) {
                        int folderIdx = 0;
                        for (int i = 0; i < g_segOrderCount; i++) {
                            if (g_segOrder[i] == SEG_FOLDER) { folderIdx = i; break; }
                        }
                        for (int i = g_segOrderCount; i > folderIdx; i--) g_segOrder[i] = g_segOrder[i - 1];
                        g_segOrder[folderIdx] = L.id;
                        g_segOrderCount++;
                    }
                    g_suppressEvents = true;
                    SendMessageW(g_cmbNumMode, CB_SETCURSEL, 0, 0);
                    g_suppressEvents = false;
                    refresh_layers_combo();
                    rebuild_preview();
                }
            } else if (id == IDC_BTN_DEL_LAYER) {
                int sel = (int)SendMessageW(g_cmbLayers, CB_GETCURSEL, 0, 0);
                if (sel >= 0 && sel < g_layerCount) {
                    int remId = g_layers[sel].id;
                    for (int i = sel; i < g_layerCount - 1; i++) g_layers[i] = g_layers[i + 1];
                    g_layerCount--;
                    for (int i = 0; i < g_segOrderCount; i++) {
                        if (g_segOrder[i] == remId) {
                            for (int j = i; j < g_segOrderCount - 1; j++) g_segOrder[j] = g_segOrder[j + 1];
                            g_segOrderCount--;
                            break;
                        }
                    }
                    refresh_layers_combo();
                    rebuild_preview();
                }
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
                    LSTR(L"Документи\r\nФото_зйомка\r\nВідео_оригінали\r\nМонтаж\r\nГрафіка_і_титри\r\nАудіо_доріжки\r\nФінальний_рендер",
                         L"Documents\r\nPhoto_Shoot\r\nRaw_Video\r\nEditing\r\nGraphics_Titles\r\nAudio_Tracks\r\nFinal_Render"));
                g_suppressEvents = false;
                rebuild_preview();
            } else if (id == IDC_BTN_SAMPLE_COMMA) {
                clear_manual_state();
                g_suppressEvents = true;
                SendMessageW(g_cmbDelim, CB_SETCURSEL, 0, 0);
                SetWindowTextW(g_editInput,
                    LSTR(L"Бриф, Дослідження, Концепти, Дизайн_Головної, Типографіка, Брендбук, Файли_друку, Веб_експорт",
                         L"Brief, Research, Concepts, Homepage_Design, Typography, Brandbook, Print_Files, Web_Export"));
                g_suppressEvents = false;
                rebuild_preview();
            } else if (id == IDC_BTN_CLEAR) {
                clear_manual_state();
                g_suppressEvents = true;
                SetWindowTextW(g_editInput, L"");
                g_suppressEvents = false;
                rebuild_preview();
            } else if (id == IDC_BTN_OCR_IMG) {
                on_ocr_pick_file();
            } else if (id == IDC_BTN_BROWSE) {
                on_browse_folder();
            } else if (id == IDC_BTN_ADD_ROW) {
                wchar_t **next = (wchar_t **)realloc(g_extraNames, (g_extraCount + 1) * sizeof(wchar_t *));
                if (next) {
                    g_extraNames = next;
                    wchar_t defName[64];
                    _snwprintf(defName, 63, LSTR(L"Нова_папка_%02d", L"New_Folder_%02d"), g_rowCount + 1);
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
            KillTimer(hwnd, IDT_BRAND_HOLD);
            KillTimer(hwnd, IDT_BRAND_ANIM);
            free_rows();
            clear_manual_state();
            if (g_brandMemBmp) { DeleteObject(g_brandMemBmp); g_brandMemBmp = NULL; }
            if (g_brandMemDc)  { DeleteDC(g_brandMemDc); g_brandMemDc = NULL; }
            if (g_bmpLogoSm) DeleteObject(g_bmpLogoSm);
            if (g_bmpLogoCard) DeleteObject(g_bmpLogoCard);
            DeleteObject(g_brShell);
            DeleteObject(g_brCanvas);
            DeleteObject(g_brLeftPanel);
            DeleteObject(g_brRightPanel);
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

    HICON hBigIcon = (HICON)LoadImageW(hInstance, MAKEINTRESOURCEW(1), IMAGE_ICON, GetSystemMetrics(SM_CXICON), GetSystemMetrics(SM_CYICON), LR_DEFAULTCOLOR);
    HICON hSmIcon  = (HICON)LoadImageW(hInstance, MAKEINTRESOURCEW(1), IMAGE_ICON, GetSystemMetrics(SM_CXSMICON), GetSystemMetrics(SM_CYSMICON), LR_DEFAULTCOLOR);

    WNDCLASSEXW wc = {0};
    wc.cbSize = sizeof(wc);
    wc.lpfnWndProc = WndProc;
    wc.hInstance = hInstance;
    wc.hIcon = hBigIcon ? hBigIcon : LoadIconW(hInstance, MAKEINTRESOURCEW(1));
    wc.hIconSm = hSmIcon ? hSmIcon : LoadIconW(hInstance, MAKEINTRESOURCEW(1));
    wc.hCursor = LoadCursorW(NULL, IDC_ARROW);
    wc.hbrBackground = NULL;
    wc.lpszClassName = L"FolderCreatorSteamWin32";
    RegisterClassExW(&wc);

    HWND hwnd = CreateWindowExW(
        0,
        L"FolderCreatorSteamWin32",
        L"FolderCreator Portable v" APP_VERSION L" (Beta)",
        WS_OVERLAPPEDWINDOW | WS_CLIPCHILDREN,
        CW_USEDEFAULT, CW_USEDEFAULT, 1180, 730,
        NULL, NULL, hInstance, NULL
    );

    if (hBigIcon) SendMessageW(hwnd, WM_SETICON, ICON_BIG, (LPARAM)hBigIcon);
    if (hSmIcon) SendMessageW(hwnd, WM_SETICON, ICON_SMALL, (LPARAM)hSmIcon);

    ShowWindow(hwnd, nCmdShow);
    UpdateWindow(hwnd);

    MSG msg;
    while (GetMessageW(&msg, NULL, 0, 0)) {
        if (msg.message == WM_KEYDOWN && msg.wParam == 'V' && (GetKeyState(VK_CONTROL) & 0x8000)) {
            HWND act = GetForegroundWindow();
            if (act == hwnd && !g_ocrRunning && GetFocus() != g_editInput) {
                if (try_handle_clipboard_image_ocr()) {
                    continue;
                }
            }
        }
        if (!IsDialogMessageW(hwnd, &msg)) {
            TranslateMessage(&msg);
            DispatchMessageW(&msg);
        }
    }

    CoUninitialize();
    return (int)msg.wParam;
}
