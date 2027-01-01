/* A single synchronous, user-requested frame. The caller sets DPI awareness
   before creating any windows. Only the visible game client is copied. */
#ifndef KAMBINGAN_CAPTURE_H
#define KAMBINGAN_CAPTURE_H

#include <stddef.h>
#include <stdint.h>

extern HANDLE OpenProcess(DWORD, BOOL, DWORD);
extern BOOL QueryFullProcessImageNameW(HANDLE, DWORD, WCHAR *, DWORD *);
extern BOOL CloseHandle(HANDLE);
extern HANDLE GetProcessHeap(void);
extern void *HeapAlloc(HANDLE, DWORD, size_t);
extern BOOL HeapFree(HANDLE, DWORD, void *);

extern HWND GetForegroundWindow(void);
extern DWORD GetWindowThreadProcessId(HWND, DWORD *);
extern int GetWindowTextW(HWND, WCHAR *, int);
extern int GetClassNameW(HWND, WCHAR *, int);
extern BOOL IsWindowVisible(HWND);
extern BOOL IsIconic(HWND);
extern BOOL GetClientRect(HWND, RECT *);
extern BOOL ClientToScreen(HWND, POINT *);
extern HANDLE MonitorFromWindow(HWND, DWORD);
extern BOOL GetMonitorInfoW(HANDLE, void *);
extern HDC GetDC(HWND);
extern int ReleaseDC(HWND, HDC);

extern HDC CreateCompatibleDC(HDC);
extern HBITMAP CreateDIBSection(HDC, const void *, UINT, void **, HANDLE, DWORD);
extern HGDIOBJ SelectObject(HDC, HGDIOBJ);
extern BOOL BitBlt(HDC, int, int, int, int, HDC, int, int, DWORD);
extern BOOL GdiFlush(void);
extern BOOL DeleteObject(HGDIOBJ);
extern BOOL DeleteDC(HDC);

typedef struct {
    DWORD size;
    RECT monitor, work;
    DWORD flags;
} capMonitorInfo;

typedef struct {
    DWORD size;
    LONG width, height;
    unsigned short planes, bits;
    DWORD compression, bytes;
    LONG xResolution, yResolution;
    DWORD colors, important;
} capBitmapHeader;

_Static_assert(sizeof(capMonitorInfo) == 40, "MONITORINFO layout");
_Static_assert(sizeof(capBitmapHeader) == 40, "BITMAPINFOHEADER layout");
_Static_assert(sizeof(WCHAR) == 2 && sizeof(wchar_t) == 2, "UTF-16 required");

/* Match full ASCII names, without locale-dependent case folding. */
static BOOL capEqual(const WCHAR *a, const WCHAR *b) {
    while (*a && *b) {
        WCHAR x = *a++, y = *b++;
        if (x >= 'A' && x <= 'Z') x += 'a' - 'A';
        if (y >= 'A' && y <= 'Z') y += 'a' - 'A';
        if (x != y) return 0;
    }
    return *a == *b;
}

/* The two games share executable names. For localized captions, require
   both the game window class and the exact PoE 2 installation directory. */
static BOOL capIsGame(HWND window, WCHAR *path) {
    WCHAR *base = path, *folder = path;
    for (WCHAR *p = path; *p; ++p) {
        if (*p == '\\' || *p == '/') {
            folder = base;
            base = p + 1;
        }
    }
    if (!capEqual(base, L"PathOfExile.exe") &&
        !capEqual(base, L"PathOfExile_x64.exe") &&
        !capEqual(base, L"PathOfExileSteam.exe") &&
        !capEqual(base, L"PathOfExile_x64Steam.exe")) return 0;
    WCHAR text[128];
    if (GetWindowTextW(window, text, 128) && capEqual(text, L"Path of Exile 2"))
        return 1;
    if (base == path) return 0;
    base[-1] = 0;
    return capEqual(folder, L"Path of Exile 2") &&
           GetClassNameW(window, text, 128) && capEqual(text, L"POEWindowClass");
}

static BOOL capVerifyProcess(HWND window, DWORD pid) {
    /* PROCESS_QUERY_LIMITED_INFORMATION only. No game memory access. */
    HANDLE process = OpenProcess(0x1000, 0, pid);
    if (!process) return 0;
    DWORD length = 32768;
    WCHAR *path = HeapAlloc(GetProcessHeap(), 0, length * sizeof(WCHAR));
    BOOL ok = path && QueryFullProcessImageNameW(process, 0, path, &length)
              && length && length < 32768 && capIsGame(window, path);
    if (path) HeapFree(GetProcessHeap(), 0, path);
    CloseHandle(process);
    return ok;
}

/* Reject partial frames. Screen coordinates may be negative on displays
   left of or above the primary. A monitor check also excludes desktop gaps. */
static BOOL capBounds(HWND window, DWORD pid, RECT *out) {
    RECT client;
    DWORD current = 0;
    if (!IsWindowVisible(window) || IsIconic(window) ||
        !GetWindowThreadProcessId(window, &current) || current != pid ||
        !GetClientRect(window, &client)) return 0;
    POINT a = {client.left, client.top}, b = {client.right, client.bottom};
    if (!ClientToScreen(window, &a) || !ClientToScreen(window, &b)) return 0;
    int64_t w = (int64_t)b.x - a.x, h = (int64_t)b.y - a.y;
    if (w < 320 || h < 200 || w > 16384 || h > 16384 ||
        w * h > 33554432) return 0;
    HANDLE monitor = MonitorFromWindow(window, 0);
    capMonitorInfo info = {.size = sizeof(info)};
    if (!monitor || !GetMonitorInfoW(monitor, &info) ||
        a.x < info.monitor.left || a.y < info.monitor.top ||
        b.x > info.monitor.right || b.y > info.monitor.bottom) return 0;
    *out = (RECT){a.x, a.y, b.x, b.y};
    return GetForegroundWindow() == window;
}

static BOOL capUnchanged(HWND window, DWORD pid, const RECT *before) {
    RECT now;
    return capBounds(window, pid, &now) &&
           now.left == before->left && now.top == before->top &&
           now.right == before->right && now.bottom == before->bottom;
}

/* Ignore the undefined X byte in a 32-bit BI_RGB DIB. Reject blank, dark
   and nearly uniform frames even if BitBlt reported success. */
static BOOL capReadable(const unsigned char *src, size_t count) {
    unsigned low = 255, high = 0;
    size_t bright = 0;
    for (size_t i = 0; i < count; ++i, src += 4) {
        unsigned level = (src[0] + 2u * src[1] + src[2]) >> 2;
        if (level < low) low = level;
        if (level > high) high = level;
        if (level >= 40) ++bright;
        if (bright > count / 1000 && high - low >= 24) return 1;
    }
    return 0;
}

/* On success the caller owns width * height * 4 top-down BGRA bytes
   and releases them with HeapFree(GetProcessHeap(), 0, *pixels). */
static const WCHAR *grabFrame(unsigned char **pixels, int *width, int *height) {
    *pixels = 0;
    *width = *height = 0;
    HWND window = GetForegroundWindow();
    DWORD pid = 0;
    if (!window || !GetWindowThreadProcessId(window, &pid) || !pid ||
        !capVerifyProcess(window, pid))
        return L"Bring the Path of Exile 2 game window to the front and try again.";
    RECT area;
    if (!capBounds(window, pid, &area))
        return L"Keep the full game window visible on one monitor and try again.";

    int w = area.right - area.left, h = area.bottom - area.top;
    size_t count = (size_t)w * h;
    capBitmapHeader info = {
        .size = sizeof(info), .width = w, .height = -h, .planes = 1, .bits = 32
    };
    const WCHAR *error = L"Windows could not capture the game. Try windowed fullscreen.";
    const WCHAR *moved = L"The game moved or lost focus. Keep it in front and try again.";
    void *bits = 0;
    HBITMAP bitmap = 0;
    HGDIOBJ saved = 0;
    /* A window DC can omit a DirectX swap chain. Read only the game's
       client rectangle from the visible display. Overlays may be visible. */
    HDC display = GetDC(0);
    HDC memory = display ? CreateCompatibleDC(display) : 0;
    if (!memory) goto cleanup;
    bitmap = CreateDIBSection(display, &info, 0, &bits, 0, 0);
    if (!bitmap || !bits) goto cleanup;
    saved = SelectObject(memory, bitmap);
    if (!saved || saved == (HGDIOBJ)(intptr_t)-1) {
        saved = 0;
        goto cleanup;
    }
    if (!capUnchanged(window, pid, &area)) {
        error = moved;
        goto cleanup;
    }
    if (!BitBlt(memory, 0, 0, w, h, display, area.left, area.top, 0x00CC0020) ||
        !GdiFlush()) goto cleanup;
    if (!capUnchanged(window, pid, &area)) {
        error = moved;
        goto cleanup;
    }
    if (!capReadable(bits, count)) {
        error = L"The frame was blank or too dark. Use windowed fullscreen and try again.";
        goto cleanup;
    }
    unsigned char *copy = HeapAlloc(GetProcessHeap(), 0, count * 4);
    if (!copy) {
        error = L"Not enough memory for this frame. Try a smaller game window.";
        goto cleanup;
    }
    const unsigned char *src = bits;
    for (size_t i = 0; i < count * 4; i += 4) {
        copy[i] = src[i];
        copy[i + 1] = src[i + 1];
        copy[i + 2] = src[i + 2];
        copy[i + 3] = 255;
    }
    *pixels = copy;
    *width = w;
    *height = h;
    error = 0;
cleanup:
    if (saved) SelectObject(memory, saved);
    if (memory) DeleteDC(memory);
    if (bitmap) DeleteObject(bitmap);
    if (display) ReleaseDC(0, display);
    return error;
}

#endif
