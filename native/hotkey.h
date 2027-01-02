/* User-initiated Path of Exile 2 capture. Only WM_HOTKEY takes a frame.
   The authenticated local client may read and acknowledge frames in order.
   The tray and GDI+ encoder live on the main thread. */
#ifndef KL_DESKTOP_HOTKEY_H
#define KL_DESKTOP_HOTKEY_H
#include "capture.h"

typedef struct { DWORD a; unsigned short b, c; unsigned char d[8]; } hkGuid;
typedef struct { UINT version; void *callback; BOOL noThread, noExternal; } hkGdiInput;
typedef struct hkStream hkStream;
typedef struct {
    void (*query)(void), (*addRef)(void);
    DWORD (*release)(hkStream *);
    void (*read)(void), (*write)(void);
    LONG (*seek)(hkStream *, int64_t, DWORD, uint64_t *);
} hkMethods;
struct hkStream { const hkMethods *vt; };
typedef struct {
    DWORD size;
    HWND window;
    UINT id, flags, event;
    HANDLE icon;
    WCHAR tip[128];
    DWORD state, stateMask;
    WCHAR info[256];
    UINT timeout;
    WCHAR infoTitle[64];
    DWORD infoFlags;
    hkGuid guid;
    HANDLE balloon;
} hkNotify;
_Static_assert(sizeof(hkGdiInput)==24 && sizeof(hkGuid)==16, "GDI+ layout");
_Static_assert(offsetof(hkMethods,seek)==40, "IStream layout");
_Static_assert(sizeof(hkNotify)==976 && offsetof(hkNotify,tip)==40, "NOTIFYICONDATAW layout");

extern LONG CreateStreamOnHGlobal(HANDLE, BOOL, hkStream **);
extern LONG GetHGlobalFromStream(hkStream *, HANDLE *);
extern size_t GlobalSize(HANDLE);
extern void *GlobalLock(HANDLE);
extern BOOL GlobalUnlock(HANDLE);
extern int GdiplusStartup(uintptr_t *, const hkGdiInput *, void *);
extern void GdiplusShutdown(uintptr_t);
extern int GdipCreateBitmapFromScan0(int, int, int, int, unsigned char *, void **);
extern int GdipSaveImageToStream(void *, hkStream *, const hkGuid *, const void *);
extern int GdipDisposeImage(void *);
extern BOOL Shell_NotifyIconW(DWORD,hkNotify *);
extern HANDLE CreatePopupMenu(void);
extern BOOL AppendMenuW(HANDLE,UINT,uintptr_t,const WCHAR *);
extern BOOL GetCursorPos(POINT *);
extern int TrackPopupMenu(HANDLE,UINT,int,int,int,HWND,const RECT *);
extern BOOL DestroyMenu(HANDLE);
extern BOOL PostMessageW(HWND,UINT,WPARAM,LPARAM);
extern UINT RegisterWindowMessageW(const WCHAR *);
extern void hkAcquire(void *) __asm__("AcquireSRWLockExclusive");
extern void hkRelease(void *) __asm__("ReleaseSRWLockExclusive");

enum { hkSlots=8, hkMax=128*1024*1024, hkCallback=0x8001, hkReopen=0x8002, hkUpdate=0x8003, hkKey=777 };
typedef struct {
    unsigned refs, id;
    uint64_t timestamp;
    size_t size;
    unsigned char bytes[];
} hkFrame;
static hkFrame *hkFrames[hkSlots];
static unsigned hkHead, hkCount, hkSequence, hkLastAck;
static size_t hkUsed;
static uintptr_t hkGuard; /* SRWLOCK_INIT */
static int hkBound, hkClosing, hkEncoder;
static char hkError[160];
static hkNotify hkTray;
static UINT hkTaskbar;
static const WCHAR hkTitle[]=L"Kambingan Ledger";
static const WCHAR hkClass[]=L"KambinganLedgerDesktopHost";

static void hkDrop(hkFrame *f) {
    if(!__atomic_sub_fetch(&f->refs,1,__ATOMIC_ACQ_REL))
        HeapFree(GetProcessHeap(),0,f);
}

/* All errors originate in static strings here or in capture.h. */
static void hkSetError(const WCHAR *s) {
    hkAcquire(&hkGuard);
    unsigned n=0;
    while(s&&*s&&n+1<sizeof(hkError)){
        WCHAR w=*s++;
        hkError[n++]=(w>=32&&w<=126&&w!=34&&w!=92)?(char)w:' ';
    }
    hkError[n]=0;
    hkRelease(&hkGuard);
}
static char *hkText(char *p,const char *s) {
    while(*s)*p++=*s++;
    return p;
}
static char *hkNumber(char *p,uint64_t n) {
    char digits[20]; unsigned i=0;
    do{digits[i++]=(char)('0'+n%10);n/=10;}while(n);
    while(i)*p++=digits[--i];
    return p;
}
static const char *hkAfter(const char *p,const char *s) {
    while(*s)if(*p++!=*s++)return NULL;
    return p;
}
static unsigned hkReadId(const char *p) {
    if(!p||*p<'1'||*p>'9')return 0;
    uint64_t n=0;
    for(;*p;++p){
        if(*p<'0'||*p>'9')return 0;
        n=n*10+(*p-'0');
        if(n>0xffffffffu)return 0;
    }
    return (unsigned)n;
}
/* The caller restricts verbs, origin and per-launch credentials. */
static void hotRoute(uintptr_t client,const char *path,const char *body) {
    const char *rest=hkAfter(path,"/hotkey");
    if(rest&&!*rest){
        char buf[384],*p=buf;
        hkAcquire(&hkGuard);
        hkFrame *f=hkCount?hkFrames[hkHead]:NULL;
        p=hkText(p,"{\"bound\":");
        p=hkText(p,hkBound?"true":"false");
        p=hkNumber(hkText(p,",\"queued\":"),hkCount);
        p=hkNumber(hkText(p,",\"id\":"),f?f->id:0);
        p=hkNumber(hkText(p,",\"timestamp\":"),f?f->timestamp:0);
        p=hkText(hkText(hkText(p,",\"error\":\""),hkError),"\"}");
        hkRelease(&hkGuard);
        answer(client,200,"application/json",buf,(size_t)(p-buf));
        return;
    }
    rest=hkAfter(path,"/ack");
    int ack=rest&&!*rest;
    unsigned id=hkReadId(ack?body:hkAfter(path,"/capture?id="));
    hkFrame *frame=NULL;
    int done=0;
    hkAcquire(&hkGuard);
    if(id&&hkCount&&hkFrames[hkHead]->id==id){
        frame=hkFrames[hkHead];
        if(ack){
            hkFrames[hkHead]=NULL;
            hkHead=(hkHead+1)%hkSlots;
            --hkCount;
            hkUsed-=frame->size;
            hkLastAck=id;
            done=1;
        }else{
            /* Keep the storage alive through send(), even if another worker
               acknowledges a previously completed download of the same id. */
            __atomic_add_fetch(&frame->refs,1,__ATOMIC_RELAXED);
        }
    }else if(ack&&id&&id==hkLastAck)done=1;
    hkRelease(&hkGuard);
    if(done)answer(client,200,"application/json","{\"ok\":true}",11);
    else if(frame)answer(client,200,"image/png",frame->bytes,frame->size);
    else answer(client,409,"application/json","{\"ok\":false}",12);
    if(frame)hkDrop(frame);
}

static hkFrame *hkEncode(unsigned char *pixels,int w,int h) {
    static const hkGuid png={0x557cf406,0x1a04,0x11d3,{0x9a,0x73,0,0,0xf8,0x1e,0xf3,0x2e}};
    void *bitmap=NULL;
    if(GdipCreateBitmapFromScan0(w,h,w*4,0x22009,pixels,&bitmap))return NULL;
    hkFrame *f=NULL;
    hkStream *stream=NULL;
    if(CreateStreamOnHGlobal(NULL,1,&stream)>=0){
        uint64_t len=0;
        HANDLE global=NULL;
        if(!GdipSaveImageToStream(bitmap,stream,&png,NULL)&&
           stream->vt->seek(stream,0,2,&len)>=0&&len&&len<=60000000u&&
           GetHGlobalFromStream(stream,&global)>=0&&GlobalSize(global)>=len){
            void *src=GlobalLock(global);
            if(src){
                f=HeapAlloc(GetProcessHeap(),0,sizeof(hkFrame)+(size_t)len);
                if(f){
                    f->size=(size_t)len;
                    f->refs=1;
                    memcpy(f->bytes,src,f->size);
                }
                GlobalUnlock(global);
            }
        }
        stream->vt->release(stream);
    }
    GdipDisposeImage(bitmap);
    return f;
}
static int hkPush(hkFrame *f,uint64_t timestamp) {
    hkAcquire(&hkGuard);
    if(hkCount==hkSlots||f->size>hkMax-hkUsed){
        hkRelease(&hkGuard);
        hkDrop(f);
        return 0;
    }
    if(!++hkSequence)++hkSequence;
    f->id=hkSequence;
    f->timestamp=timestamp;
    hkFrames[(hkHead+hkCount)%hkSlots]=f;
    ++hkCount;hkUsed+=f->size;
    hkError[0]=0;
    hkRelease(&hkGuard);
    return 1;
}
static unsigned hkPending(void) {
    hkAcquire(&hkGuard);
    unsigned n=hkCount;
    hkRelease(&hkGuard);
    return n;
}
static void hkTake(void) {
    if(!hkBound||hkClosing)return;
    const WCHAR *full=L"Capture queue full. Open the ledger to process the waiting scans.";
    if(hkPending()>=hkSlots){hkSetError(full);return;}
    uint64_t t=0;
    GetSystemTimeAsFileTime(&t);
    t=t/10000u-11644473600000ULL;
    unsigned char *pixels=NULL;
    int w=0,h=0;
    const WCHAR *error=grabFrame(&pixels,&w,&h);
    if(error){hkSetError(error);return;}
    hkFrame *f=hkEncode(pixels,w,h);
    HeapFree(GetProcessHeap(),0,pixels);
    if(!f){hkSetError(L"Could not encode the screenshot. Try a smaller game window.");return;}
    if(!hkPush(f,t))hkSetError(full);
}

static void hkEnable(int enable) {
    HWND window=hkTray.window;
    if(hkBound)UnregisterHotKey(window,hkKey);
    int bound=enable&&hkEncoder&&RegisterHotKey(window,hkKey,0x4000,0x77);
    hkAcquire(&hkGuard);
    hkBound=bound;
    hkRelease(&hkGuard);
    hkSetError(!hkEncoder?L"Windows PNG capture unavailable. Import screenshots manually.":
        !enable?L"F8 paused. Resume from the tray menu.":
        !bound?L"F8 unavailable. Close any other companion and retry from the tray menu.":NULL);
}
static void hkShow(void) {
    if(!hkClosing&&!openLedger())
        MessageBoxW(hkTray.window,L"Could not open the ledger window. Check your browser and try again from the tray icon.",hkTitle,0x30);
}
static void hkQuit(HWND window) {
    if(hkClosing)return;
    hkClosing=1;
    if(hkPending()&&MessageBoxW(window,
        L"Captures are waiting for the ledger. Exit and discard the unsaved images?",
        hkTitle,0x10134)!=6){hkClosing=0;return;}
    DestroyWindow(window);
}
static void hkMenu(HWND window) {
    POINT pt;
    if(!GetCursorPos(&pt))return;
    HANDLE menu=CreatePopupMenu();
    if(!menu)return;
    AppendMenuW(menu,0,1,L"Open Kambingan Ledger");
    AppendMenuW(menu,0,2,hkBound?L"Pause F8 capture":L"Enable F8 capture");
    AppendMenuW(menu,0x800,0,NULL);
    AppendMenuW(menu,0,3,L"Exit");
    SetForegroundWindow(window);
    int action=TrackPopupMenu(menu,0x182,pt.x,pt.y,0,window,NULL);
    DestroyMenu(menu);
    PostMessageW(window,0,0,0);
    if(action==1)hkShow();
    else if(action==2)hkEnable(!hkBound);
    else if(action==3)hkQuit(window);
}
/* Keep the registered icon unchanged, even if Explorer restarts. No text,
   URL, or user details from the dashboard are passed to the Windows shell. */
static void hkReleaseNotice(void) {
    static const WCHAR title[]=L"Kambingan Ledger update";
    static const WCHAR message[]=L"A newer Windows release is available. Review the update banner on your Ledger dashboard.";
    hkNotify notice={0};
    notice.size=sizeof(notice);
    notice.window=hkTray.window;
    notice.id=hkTray.id;
    notice.flags=0x10; /* NIF_INFO */
    notice.infoFlags=0x91; /* NIIF_INFO | NIIF_NOSOUND | NIIF_RESPECT_QUIET_TIME */
    memcpy(notice.infoTitle,title,sizeof(title));
    memcpy(notice.info,message,sizeof(message));
    Shell_NotifyIconW(1,&notice); /* NIM_MODIFY */
}
static LRESULT hkProc(HWND window,UINT msg,WPARAM w,LPARAM l) {
    if(hkTaskbar&&msg==hkTaskbar){
        Shell_NotifyIconW(0,&hkTray);
        return 0;
    }
    switch(msg){
    case hkCallback:
        if(w==1&&!hkClosing){
            if(l==0x0202)hkShow(); /* left button released */
            else if(l==0x0205)hkMenu(window);
        }
        return 0;
    case hkUpdate:if(!hkClosing)hkReleaseNotice();return 0;
    case hkReopen:hkShow();return 0;
    case 0x0312:if(w==hkKey)hkTake();return 0;
    case 0x0010:hkQuit(window);return 0;
    case 0x0002:
        if(hkBound)UnregisterHotKey(window,hkKey);
        Shell_NotifyIconW(2,&hkTray);
        PostQuitMessage(0);
        return 0;
    }
    return DefWindowProcW(window,msg,w,l);
}
static void runDesktop(void) {
    HANDLE app=GetModuleHandleW(NULL);
    ClassInfo wc={0};
    wc.size=sizeof(wc);wc.proc=hkProc;wc.instance=app;wc.name=hkClass;
    wc.icon=LoadIconW(app,(const WCHAR *)1);
    if(!wc.icon)wc.icon=LoadIconW(NULL,(const WCHAR *)32512);
    if(!RegisterClassExW(&wc))goto fail;
    HWND window=CreateWindowExW(0,hkClass,hkTitle,0,0,0,0,0,NULL,NULL,app,NULL);
    if(!window)goto fail;
    hkTray.size=sizeof(hkTray);hkTray.window=window;
    hkTray.id=1;hkTray.flags=7;hkTray.event=hkCallback;
    hkTray.icon=wc.icon;
    memcpy(hkTray.tip,hkTitle,sizeof(hkTitle));
    hkTaskbar=RegisterWindowMessageW(L"TaskbarCreated");
    if(!Shell_NotifyIconW(0,&hkTray)){DestroyWindow(window);goto fail;}
    uintptr_t token=0;
    hkGdiInput gdi={1,NULL,0,1};
    hkEncoder=!GdiplusStartup(&token,&gdi,NULL);
    hkEnable(1);
    hkShow();
    Msg m;
    while(GetMessageW(&m,NULL,0,0)>0){TranslateMessage(&m);DispatchMessageW(&m);}
    if(hkEncoder)GdiplusShutdown(token);
    /* Only reference-counted PNGs can still be in use by in-flight HTTP writes. */
    hkAcquire(&hkGuard);
    while(hkCount){
        hkDrop(hkFrames[hkHead]);
        hkFrames[hkHead]=NULL;
        hkHead=(hkHead+1)%hkSlots;
        --hkCount;
    }
    hkUsed=0;
    hkRelease(&hkGuard);
    return;
fail:
    MessageBoxW(NULL,L"Could not create Kambingan Ledger's tray icon. Check that the Windows desktop is running and try again.",hkTitle,0x10);
}
#endif
