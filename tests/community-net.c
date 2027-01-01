/* Test the tray worker deterministically with a simulated clock and WinHTTP.
   No external requests, persistent machine state or new dependencies. */
#include <assert.h>
#include <stdlib.h>
#include <stdio.h>
#include <string.h>
#include "platform.h"
#define answer unusedSocketAnswer
#include "server.h"
#undef answer
static void route(uintptr_t c,const char *method,const char *path,char *body,size_t n){abort();}
static int status;
static char response[3000],mime[64];
static void answer(uintptr_t c,int s,const char *type,const void *data,size_t n){
    assert(!c&&n<sizeof(response)&&strlen(type)<sizeof(mime));
    strcpy(mime,type);
    memcpy(response,data,n);response[n]=0;status=s;
}
#include "network.h"
DWORD GetLastError(void){return 0;}
/* Storage stubs stand in for the same aux key used by the application. */
static int klWrite(int,int,const void *,int);
static void *klRead(int,int,size_t *,int *);
#define klWrite unusedWrite
#define klRead unusedRead
#include "storage.h"
#undef klWrite
#undef klRead
#include "community.h"

static CmSchedule disk;
static int rows,dbError,locked,requests,mode,redirectsOff,readCount,active;
static unsigned source;
static uint64_t now=1800000000000ull;
static const char html[]="<title>Community</title> 한국어 中文";
static int klWrite(int kind,int rev,const void *p,int n){
    assert(locked&&kind==4&&rev==0&&n==sizeof disk);
    if(dbError)return 500;
    memcpy(&disk,p,n);rows=1;
    return 200;
}
static void *klRead(int kind,int offset,size_t *n,int *rev){
    assert(kind==4&&!offset);
    *n=0;*rev=rows;
    if(!rows)return NULL;
    void *p=HeapAlloc(GetProcessHeap(),0,sizeof disk);memcpy(p,&disk,sizeof disk);*n=sizeof disk;
    return p;
}
void AcquireSRWLockExclusive(void *p){assert(!locked++&&p==&cmGuard);}
void ReleaseSRWLockExclusive(void *p){assert(locked--==1&&p==&cmGuard);}
void GetSystemTimeAsFileTime(void *p){*(uint64_t*)p=(now+11644473600000ULL)*10000u;}
uint64_t GetTickCount64(void){return 0;}
HANDLE GetProcessHeap(void){return (HANDLE)1;}
void *HeapAlloc(HANDLE h,DWORD flags,size_t n){assert(n<=2*1024*1024+600);active++;return malloc(n);}
BOOL HeapFree(HANDLE h,DWORD flags,void *data){active--;free(data);return 1;}
HANDLE CreateEventW(void *a,BOOL manual,BOOL start,const WCHAR *n){assert(!manual&&!start);return (HANDLE)1;}
BOOL SetEvent(HANDLE h){assert(h==cmSignal);return 1;}
DWORD WaitForSingleObject(HANDLE h,DWORD ms){abort();}
void Sleep(DWORD ms){abort();}
HANDLE CreateThread(void *a,size_t n,DWORD(*fn)(void*),void *arg,DWORD f,DWORD *id){
    assert(fn==cmWorker);return (HANDLE)2;
}
BOOL CloseHandle(HANDLE h){return 1;}
HANDLE WinHttpOpen(const WCHAR *a,DWORD flags,const WCHAR *p,const WCHAR *q,DWORD async){
    assert(!locked&&cmRunning);
    source=requests++%cmCount;
    readCount=redirectsOff=0;
    return (HANDLE)1;
}
BOOL WinHttpSetTimeouts(HANDLE h,int a,int b,int c,int d){return a>0&&b>0&&c>0&&d>0;}
HANDLE WinHttpConnect(HANDLE h,const WCHAR *host,unsigned short port,DWORD unused){
    assert(port==443&&host==klSources[source].host);
    return (HANDLE)2;
}
HANDLE WinHttpOpenRequest(HANDLE h,const WCHAR *verb,const WCHAR *path,const WCHAR *a,const WCHAR *b,const WCHAR **c,DWORD flags){
    assert(flags==0x00800000&&verb[0]=='G'&&verb[1]=='E'&&verb[2]=='T'&&!verb[3]);
    assert(path==klSources[source].path);
    return (HANDLE)3;
}
BOOL WinHttpSetOption(HANDLE h,DWORD key,void *value,DWORD n){
    if(key==63&&n==sizeof(DWORD)&&(*(DWORD*)value&7)==7)redirectsOff=1;
    return 1;
}
BOOL WinHttpSendRequest(HANDLE h,const WCHAR *headers,DWORD n,void *data,DWORD len,DWORD total,uintptr_t ctx){
    assert(redirectsOff&&!data&&!len&&!total);return 1;
}
BOOL WinHttpReceiveResponse(HANDLE h,void *p){return 1;}
BOOL WinHttpQueryHeaders(HANDLE h,DWORD key,const WCHAR *header,void *buffer,DWORD *len,DWORD *index){
    assert(key==(19u|0x20000000u));
    *(DWORD*)buffer=(mode==1||(mode==2&&source==1))?302:200;
    return 1;
}
BOOL WinHttpReadData(HANDLE h,void *data,DWORD n,DWORD *received){
    if(mode==3){*received=n;return 1;}
    if(readCount++){*received=0;return 1;}
    memcpy(data,html,sizeof html-1);*received=sizeof html-1;return 1;
}
BOOL WinHttpCloseHandle(HANDLE h){return 1;}
static void post(const char *body,int expected){
    status=0;
    communityPost(0,body,strlen(body));
    assert(status==expected&&!locked);
}
static void readPage(const char *path,int expected){
    status=0;communityRead(0,path);
    assert(status==expected&&!locked);
}
static void restart(void){
    for(unsigned i=0;i<cmCount;i++){
        if(cmPages[i].data)HeapFree(0,0,cmPages[i].data);
        cmPages[i]=(NetPage){0};
    }
    cmRunning=cmManual=0;cmBatch=0;cmSignal=NULL;
    assert(!active);
    communityStart();
    assert(!active);
}
int main(void){
    restart();
    assert(cmSchedule.hours==12);
    cmTick();
    assert(requests==cmCount&&cmBatch==now&&active==cmCount);
    readPage("/community",200);
    assert(strstr(response,"\"hours\":12,\"running\":false,\"attempt\":1800000000000,\"next\":1800043200000,\"batch\":1800000000000,\"ok\":["));
    readPage("/community/farm?batch=1800000000000",200);
    assert(!strcmp(response,html)&&!strcmp(mime,"text/plain; charset=utf-8"));
    readPage("/community/farm?batch=123",409);
    readPage("/community/farm?query=custom",404);
    readPage("/community/../quotes",404);
    readPage("/community/https://example.org",404);
    post("6",400);post("000",400);post("now",429);
    communityPost(0,"12\0x",4);assert(status==400);
    post("done:1",409);
    post("done:1800000000000",200);
    post("done:1800000000000",200);
    assert(disk.outcome==cmSaved);
    restart();cmTick();assert(requests==cmCount&&!cmBatch);
    now+=12*cmHour-1;cmTick();assert(requests==cmCount);
    now++;mode=2;cmTick();assert(requests==cmCount*2&&active==cmCount-1);
    readPage("/community/kr",404);
    readPage("/community/farm",200);
    assert(!strcmp(response,html));
    post("24",200);assert(cmDue(now)==now+24*cmHour);
    /* Closing the process before JS could save a good result triggers
       recovery on the next launch, with cooldown, rather than a 24h wait. */
    restart();cmTick();assert(requests==cmCount*2);
    now+=cmCooldown;mode=1;cmTick();
    assert(requests==cmCount*3&&active==0&&cmDue(now)==now+cmHour);
    readPage("/community",200);assert(strstr(response,"\"ok\":[]"));
    restart();now+=cmHour-1;cmTick();assert(requests==cmCount*3);
    now++;mode=3;cmTick();
    assert(requests==cmCount*4&&!active&&cmDue(now)==now+cmHour);
    now+=cmHour;mode=0;cmTick();assert(requests==cmCount*5);
    char ack[40];snprintf(ack,sizeof ack,"retry:%llu",(unsigned long long)cmBatch);
    post(ack,200);assert(cmDue(now)==now+cmHour);
    post("0",200);restart();now+=4ull*24*cmHour;cmTick();
    assert(requests==cmCount*5&&cmDue(now)==0);
    post("now",200);post("now",409);
    cmTick();assert(requests==cmCount*6&&cmDue(now)==0);
    post("now",429);
    snprintf(ack,sizeof ack,"done:%llu",(unsigned long long)cmBatch);
    post(ack,200);assert(disk.outcome==cmSaved);
    dbError=1;post("12",500);dbError=0;
    assert(!cmSchedule.hours);
    post("24",200);
    restart();now+=23*cmHour;cmTick();assert(requests==cmCount*6);
    now+=3*cmHour;cmTick();assert(requests==cmCount*7);
    post(ack,409);
    restart();assert(!active);
    puts("Tray-only scheduling, sleep/boot catch-up, 12/24h/off, cooldown, retries, memory limits, batch IDs and fixed HTTPS destinations passed.");
    return 0;
}
