/* Portable in-memory capture queue tests. Unreferenced Win32 UI, graphics and
   network functions are discarded. No actual screenshots or files are used.
   From desktop/tests on x64 Linux:
   gcc -Os -ffunction-sections -fdata-sections -fshort-wchar -fno-builtin \
       -Wl,--gc-sections hotkey.c -o /tmp/hotkey-check && /tmp/hotkey-check
*/
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <assert.h>
#include "../native/platform.h"
static char reply[512];
static int status, midflight;
static unsigned releases;
static void answer(uintptr_t client,int code,const char *mime,const void *bytes,size_t count);
static int openLedger(void){return 1;}
#include "../native/hotkey.h"

BOOL HeapFree(HANDLE h,DWORD flags,void *p) {
    (void)h;(void)flags;
    free(p);
    ++releases;
    return 1;
}
HANDLE GetProcessHeap(void){return (void*)1;}
void hkAcquire(void *guard) {
    assert(*(uintptr_t*)guard==0);
    *(uintptr_t*)guard=1;
}
void hkRelease(void *guard) {
    assert(*(uintptr_t*)guard==1);
    *(uintptr_t*)guard=0;
}
static void answer(uintptr_t c,int code,const char *mime,const void *bytes,size_t count) {
    assert(hkGuard==0);
    if(midflight&&code==200&&strcmp(mime,"image/png")==0){
        /* Model another worker acknowledging the image during a retry. */
        unsigned old=releases;
        midflight=0;
        hotRoute(c,"/ack","2");
        assert(releases==old);
    }
    status=code;
    assert(count<sizeof(reply));
    memcpy(reply,bytes,count);
    reply[count]=0;
}
static hkFrame *makeFrame(void) {
    hkFrame *f=malloc(sizeof(*f)+4);
    assert(f);
    f->size=4;f->refs=1;
    memcpy(f->bytes,"test",4);
    return f;
}
static int notified;
BOOL Shell_NotifyIconW(DWORD mode,hkNotify *notice) {
    assert(mode==1&&notice!=&hkTray&&notice->size==sizeof(*notice));
    assert(notice->window==hkTray.window&&notice->id==1);
    assert(notice->flags==0x10&&notice->infoFlags==0x91);
    assert(notice->infoTitle[0]=='K'&&notice->info[0]=='A');
    ++notified;
    return 1;
}
int main(void) {
    hkTray.window=(HWND)1;hkTray.id=1;hkTray.flags=7;
    hkReleaseNotice();
    assert(notified==1&&hkTray.flags==7&&!hkTray.info[0]);
    memset(&hkTray,0,sizeof(hkTray));
    hkBound=1;
    hotRoute(1,"/hotkey",NULL);
    assert(status==200);
    assert(!strcmp(reply,"{\"bound\":true,\"queued\":0,\"id\":0,\"timestamp\":0,\"error\":\"\"}"));
    hkSetError(L"Test query.");
    hotRoute(1,"/hotkey",NULL);
    assert(strstr(reply,"Test query."));
    for(unsigned i=0;i<8;i++)assert(hkPush(makeFrame(),1700000000001ULL+i));
    assert(!hkPush(makeFrame(),1700000000010ULL));
    assert(releases==1);
    hotRoute(1,"/hotkey","");
    assert(!strcmp(reply,"{\"bound\":true,\"queued\":8,\"id\":1,\"timestamp\":1700000000001,\"error\":\"\"}"));
    assert(hkPending()==8&&hkUsed==32);
    hotRoute(1,"/capture?id=2","");
    assert(status==409);
    hotRoute(1,"/capture?id=1","");
    assert(!strcmp(reply,"test")&&hkPending()==8);
    hotRoute(1,"/ack","01");assert(status==409);
    hotRoute(1,"/ack","4294967297");assert(status==409);
    hotRoute(1,"/ack","-1");assert(status==409);
    hotRoute(1,"/ack","1");
    assert(status==200&&!strcmp(reply,"{\"ok\":true}")&&hkPending()==7&&releases==2);
    hotRoute(1,"/ack","1");
    assert(status==200&&hkPending()==7&&releases==2);
    midflight=1;
    hotRoute(1,"/capture?id=2","");
    assert(status==200&&!strcmp(reply,"test")&&hkPending()==6&&releases==3);
    assert(hkPush(makeFrame(),1700000000011ULL));
    for(int i=3;i<=9;i++){
        char s[8]={0};
        s[0]='0'+i;
        hotRoute(1,"/ack",s);
        assert(status==200&&releases==1u+(unsigned)i);
    }
    hotRoute(1,"/capture?id=9","");
    assert(status==409);
    hkFrame *big=makeFrame();
    big->size=hkMax+1;
    assert(!hkPush(big,1));
    assert(!hkPending()&&!hkUsed&&releases==11);
    puts("Hotkey queue passed status, timestamps, FIFO, idempotence, concurrent transfer, size limits and release tests.");
    return 0;
}
