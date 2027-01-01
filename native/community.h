/* Community checks live in the tray process so a minimized, suspended or
   closed dashboard doesn't disable the timer. Only the compiled HTTPS
   destinations may be requested. Page bodies never enter SQLite. */
#pragma once
#include "community-sources.h"
extern HANDLE CreateEventW(void *,BOOL,BOOL,const WCHAR *);
extern BOOL SetEvent(HANDLE);
extern DWORD WaitForSingleObject(HANDLE,DWORD);

enum {
    cmCount=sizeof klSources/sizeof *klSources, cmMagic=0x4b4c4301,
    cmHour=3600000, cmCooldown=300000,
    cmPending=0, cmSaved=1, cmFailed=2
};
_Static_assert(cmCount>0 && cmCount<=32,"Limit the number of enabled sources");
typedef struct {
    uint64_t attempt;
    DWORD magic,hours,outcome,reserved;
} CmSchedule;
static CmSchedule cmSchedule;
static uintptr_t cmGuard;
static HANDLE cmSignal;
static int cmRunning,cmManual;
static uint64_t cmBatch;
static NetPage cmPages[cmCount];

static uint64_t cmNow(void){
    uint64_t t;
    GetSystemTimeAsFileTime(&t);
    return t/10000u-11644473600000ULL;
}
/* Acquire cmGuard before using shared state. No network I/O while locked.
   Persist only the schedule, the attempt time and result category. */
static int cmPersist(void){
    return klWrite(4,0,&cmSchedule,sizeof cmSchedule);
}
static uint64_t cmDue(uint64_t now){
    if(!cmSchedule.hours)return 0;
    if(!cmSchedule.attempt||cmSchedule.attempt>now+cmCooldown)return now;
    uint64_t wait=cmSchedule.hours*cmHour;
    if(cmSchedule.outcome==cmFailed)wait=cmHour;
    /* Interrupted check, or a successful tray-only batch which was never
       acknowledged by the UI before exiting. Re-fetch after the cooldown. */
    else if(cmSchedule.outcome==cmPending&&!cmRunning&&!cmBatch)wait=cmCooldown;
    return cmSchedule.attempt+wait;
}
static void cmBegin(uint64_t now,int manual){
    cmRunning=1;
    cmManual=manual;
    cmSchedule.attempt=now;
    cmSchedule.outcome=cmPending;
    cmPersist();
}
/* A single worker takes the whole batch. The prior results remain readable
   until its replacement is ready and no partially filled batch is exposed. */
static void cmTick(void){
    uint64_t now=cmNow();
    AcquireSRWLockExclusive(&cmGuard);
    uint64_t due=cmDue(now);
    if(!cmRunning&&due&&now>=due)cmBegin(now,0);
    int run=cmRunning;
    ReleaseSRWLockExclusive(&cmGuard);
    if(!run)return;

    NetPage next[cmCount]={0};
    int usable=0;
    for(unsigned i=0;i<cmCount;i++){
        AcquireSRWLockExclusive(&cmGuard);
        int enabled=cmManual||cmSchedule.hours;
        ReleaseSRWLockExclusive(&cmGuard);
        if(!enabled)break;
        netFetch(0,klSources[i].host,klSources[i].path,0,0,&next[i]);
        if(next[i].data)usable++;
    }
    AcquireSRWLockExclusive(&cmGuard);
    for(unsigned i=0;i<cmCount;i++){
        if(cmPages[i].data)HeapFree(GetProcessHeap(),0,cmPages[i].data);
        cmPages[i]=next[i];
    }
    cmBatch=cmSchedule.attempt;
    cmRunning=cmManual=0;
    if(!usable){
        cmSchedule.outcome=cmFailed;
        cmPersist();
    }
    ReleaseSRWLockExclusive(&cmGuard);
}
static DWORD cmWorker(void *unused){
    (void)unused;
    for(;;){
        cmTick();
        /* Wall clock, not elapsed ticks, determines the due time. The short
           wake interval also catches up after modern Windows sleep. */
        if(WaitForSingleObject(cmSignal,30000)==0xffffffffu)Sleep(30000);
    }
}
static void communityStart(void){
    size_t n;
    int rev;
    void *raw=klRead(4,0,&n,&rev);
    if(rev<0)return; /* Never reinterpret a read error as automatic opt-in. */
    cmSchedule=(CmSchedule){0,cmMagic,12,cmPending,0};
    if(raw){
        CmSchedule candidate={0};
        if(n==sizeof candidate)memcpy(&candidate,raw,n);
        HeapFree(GetProcessHeap(),0,raw);
        if(candidate.magic==cmMagic&&candidate.outcome<=cmFailed&&
           (candidate.hours==12||candidate.hours==24||!candidate.hours))
            cmSchedule=candidate;
        else cmSchedule.hours=0;
    }
    cmSignal=CreateEventW(NULL,0,0,NULL);
    if(!cmSignal)return;
    HANDLE thread=CreateThread(NULL,0,cmWorker,0,0,NULL);
    if(thread)CloseHandle(thread);
    else{CloseHandle(cmSignal);cmSignal=NULL;}
}
static int cmStamp(const char *s,uint64_t t){
    char expected[24];
    *srvDecimal(expected,t)=0;
    return t&&klEqual(s,expected);
}
static void communityRead(uintptr_t c,const char *path){
    if(!cmSignal){klResult(c,503);return;}
    if(klEqual(path,"/community")){
        char json[256+cmCount*40];
        AcquireSRWLockExclusive(&cmGuard);
        char *p=srvDecimal(srvAppend(json,"{\"hours\":"),cmSchedule.hours);
        p=srvAppend(srvAppend(p,",\"running\":"),cmRunning?"true":"false");
        p=srvDecimal(srvAppend(p,",\"attempt\":"),cmSchedule.attempt);
        p=srvDecimal(srvAppend(p,",\"next\":"),cmDue(cmNow()));
        p=srvDecimal(srvAppend(p,",\"batch\":"),cmBatch);
        p=srvAppend(p,",\"ok\":[");
        unsigned count=0;
        for(unsigned i=0;i<cmCount;i++)if(cmPages[i].data&&klLen(klSources[i].key)<=32){
            if(count++)*p++=',';
            *p++='"';p=srvAppend(p,klSources[i].key);*p++='"';
        }
        *srvAppend(p,"]}")=0;
        ReleaseSRWLockExclusive(&cmGuard);
        klJson(c,200,json);
        return;
    }
    /* Optional batch parameter prevents mixing responses across a swap. */
    for(unsigned i=0;i<cmCount;i++){
        const char *tail=path;
        if(!netPrefix(&tail,"/community/")||!netPrefix(&tail,klSources[i].key))continue;
        int pinned=*tail!=0;
        if(pinned&&!netPrefix(&tail,"?batch="))continue;
        int status=404;
        char *copy=0;DWORD n=0;
        AcquireSRWLockExclusive(&cmGuard);
        if(pinned&&!cmStamp(tail,cmBatch))status=409;
        else if(cmPages[i].data){
            n=cmPages[i].size;
            copy=HeapAlloc(GetProcessHeap(),0,n);
            if(copy)memcpy(copy,cmPages[i].data,n);
            else status=503;
        }
        ReleaseSRWLockExclusive(&cmGuard);
        if(copy){
            answer(c,200,"text/plain; charset=utf-8",copy,n);
            HeapFree(GetProcessHeap(),0,copy);
        }else klResult(c,status);
        return;
    }
    klResult(c,404);
}
/* POST /community accepts the exact ASCII bodies below. Only 'now' can
   start a manual fetch. The UI sends done:<batch> after saving sanitized
   results or retry:<batch> if none could be used. Stale ACKs are ignored. */
static void communityPost(uintptr_t c,const char *body,size_t n){
    if(!cmSignal){klResult(c,503);return;}
    if(!n||n>32||klLen(body)!=n){klResult(c,400);return;}
    int status=400,wake=0;
    AcquireSRWLockExclusive(&cmGuard);
    CmSchedule old=cmSchedule;
    if(klEqual(body,"now")){
        uint64_t now=cmNow();
        if(cmRunning)status=409;
        else if(old.attempt&&old.attempt<=now+cmCooldown&&now<old.attempt+cmCooldown)status=429;
        else {cmBegin(now,1);wake=1;status=200;}
    }else if(klEqual(body,"12")||klEqual(body,"24")||klEqual(body,"0")){
        cmSchedule.hours=(DWORD)klNumber(body);
        status=cmPersist();wake=1;
    }else if(klPrefix(body,"done:")||klPrefix(body,"retry:")){
        int retry=body[0]=='r';
        if(cmRunning||!cmStamp(body+(retry?6:5),cmBatch))status=409;
        else if(old.outcome!=cmPending)status=200;
        else{
            cmSchedule.outcome=retry?cmFailed:cmSaved;
            status=cmPersist();
        }
    }
    if(status!=200)cmSchedule=old;
    ReleaseSRWLockExclusive(&cmGuard);
    if(wake&&status==200)SetEvent(cmSignal);
    klResult(c,status);
}
