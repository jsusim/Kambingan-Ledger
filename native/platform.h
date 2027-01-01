/* Win64 public API declarations used by the companion. */
#pragma once
#include <stddef.h>
#include <stdint.h>
typedef void *HANDLE, *HWND, *HDC, *HBITMAP, *HGDIOBJ;
typedef unsigned int DWORD,UINT,COLORREF;
typedef int BOOL,LONG;
typedef unsigned short WCHAR;
typedef struct { LONG left,top,right,bottom; } RECT;
typedef struct { LONG x,y; } POINT;
typedef intptr_t LRESULT;
typedef uintptr_t WPARAM;
typedef intptr_t LPARAM;
typedef LRESULT (*Proc)(HWND,UINT,WPARAM,LPARAM);
typedef struct {
 UINT size,style; Proc proc; int extra,extraWindow;
 HANDLE instance,icon,cursor,background; const WCHAR *menu,*name; HANDLE small;
} ClassInfo;
typedef struct { HWND hwnd; UINT msg; WPARAM wp; LPARAM lp; DWORD time; POINT pt; DWORD more; } Msg;
typedef struct { HDC dc; BOOL erase; RECT rect; BOOL restore,update; unsigned char reserved[32]; } Paint;
typedef struct {UINT type,id,item,action,state; HWND control; HDC dc; RECT rect; uintptr_t data;} Draw;
_Static_assert(sizeof(ClassInfo)==80 && sizeof(Msg)==48 && sizeof(Paint)==72 && sizeof(Draw)==64, "Win64 layout required");

void *memset(void *p,int c,size_t n){unsigned char *d=p;while(n--)*d++=(unsigned char)c;return p;}
void *memcpy(void *p,const void *s,size_t n){unsigned char *d=p;const unsigned char *a=s;while(n--)*d++=*a++;return p;}
extern void ExitProcess(UINT) __attribute__((noreturn));
extern HANDLE GetModuleHandleW(const WCHAR *);
extern HANDLE CreateMutexW(void *,BOOL,const WCHAR *);
extern DWORD GetLastError(void);
extern void GetSystemTimeAsFileTime(void *);
extern uint64_t GetTickCount64(void);
extern HANDLE LoadIconW(HANDLE,const WCHAR *);
extern HANDLE LoadCursorW(HANDLE,const WCHAR *);
extern unsigned short RegisterClassExW(const ClassInfo *);
extern HWND CreateWindowExW(DWORD,const WCHAR*,const WCHAR*,DWORD,int,int,int,int,HWND,HANDLE,HANDLE,void*);
extern LRESULT DefWindowProcW(HWND,UINT,WPARAM,LPARAM);
extern BOOL GetMessageW(Msg*,HWND,UINT,UINT);
extern BOOL TranslateMessage(const Msg*);
extern LRESULT DispatchMessageW(const Msg*);
extern BOOL IsDialogMessageW(HWND,Msg*);
extern BOOL SetForegroundWindow(HWND);
extern HWND FindWindowW(const WCHAR*,const WCHAR*);
extern BOOL ShowWindow(HWND,int);
extern BOOL SetWindowPos(HWND,HWND,int,int,int,int,UINT);
extern LONG SetWindowLongW(HWND,int,LONG);
extern BOOL SetWindowTextW(HWND,const WCHAR*);
extern BOOL GetWindowRect(HWND,RECT*);
extern BOOL AdjustWindowRectExForDpi(RECT*,DWORD,BOOL,DWORD,UINT);
extern UINT GetDpiForWindow(HWND);
extern BOOL SystemParametersInfoW(UINT,UINT,void*,UINT);
extern BOOL InvalidateRect(HWND,const RECT*,BOOL);
extern BOOL DestroyWindow(HWND);
extern void PostQuitMessage(int);
extern UINT RegisterHotKey(HWND,int,UINT,UINT);
extern BOOL UnregisterHotKey(HWND,int);
extern uintptr_t SetTimer(HWND,uintptr_t,UINT,void*);
extern BOOL KillTimer(HWND,uintptr_t);
extern int MessageBoxW(HWND,const WCHAR*,const WCHAR*,UINT);
extern BOOL MessageBeep(UINT);
extern HDC BeginPaint(HWND,Paint*);
extern BOOL EndPaint(HWND,const Paint*);
extern int FillRect(HDC,const RECT*,HANDLE);
extern int DrawTextW(HDC,const WCHAR*,int,RECT*,UINT);
extern BOOL DrawFocusRect(HDC,const RECT*);
extern HANDLE CreateSolidBrush(COLORREF);
extern int SetBkMode(HDC,int);
extern COLORREF SetTextColor(HDC,COLORREF);
extern HANDLE CreateFontW(int,int,int,int,int,DWORD,DWORD,DWORD,DWORD,DWORD,DWORD,DWORD,DWORD,const WCHAR*);
extern HANDLE ShellExecuteW(HWND,const WCHAR*,const WCHAR*,const WCHAR*,const WCHAR*,int);
extern LONG RegGetValueW(HANDLE,const WCHAR*,const WCHAR*,DWORD,DWORD*,void*,DWORD*);
extern LONG RegSetKeyValueW(HANDLE,const WCHAR*,const WCHAR*,DWORD,const void*,DWORD);
extern LONG DwmSetWindowAttribute(HWND,DWORD,const void*,DWORD);
extern LONG DwmFlush(void);
