/* Optional, authenticated public guide lookups. The only variable part of a
   destination is one ASCII guide ID from an indexed source. No URL parser,
   decoding, caller headers, redirects or cookies on the public request. */
#pragma once

enum { researchMaxURL=410, researchInterval=750 };
static uintptr_t researchGuard;
static uint64_t researchNext;
static int researchBusy;

static const WCHAR *researchTarget(const char *body,size_t n,WCHAR *path){
    /* Match the whole literal scheme, authority and route prefix. Return
       a compiled host and copy only the validated path to WinHTTP. */
    enum { fixedURL, articleSlug, guideID };
#define GUIDE(host,route,kind) {L##host,"https://" host route,sizeof("https://" host)-1,sizeof("https://" host route)-1,kind}
    static const struct {
        const WCHAR *host;
        const char *prefix;
        size_t pathStart,idStart;
        int kind;
    } guides[]={
        GUIDE("farmofexile.com","/poe2/article/",articleSlug),
        GUIDE("exilesbase.com","/ru/blog/poe2-",articleSlug),
        GUIDE("www.poe2way.com","/atlas/farming/guide?view=",guideID),
        GUIDE("exileworkbench.com","/farming/strongboxes",fixedURL),
        GUIDE("exileworkbench.com","/farming/atlas-rush",fixedURL),
        GUIDE("goffmeta.com","/poe-2/guides/poe-2-atlas-and-waystones-guide",fixedURL),
        GUIDE("poe2fun.com","/guides/poe2-conquerors-castle-farming-guide",fixedURL),
        GUIDE("poexile.com","/farming/loot/",fixedURL)
    };
#undef GUIDE
    if(!body||!n||n>researchMaxURL)return NULL;
    for(size_t i=0;i<sizeof guides/sizeof *guides;i++){
        size_t id=guides[i].idStart,end=n,k=0;
        int kind=guides[i].kind;
        if(kind==fixedURL ? n!=id : n<=id)continue;
        while(k<id&&body[k]==guides[i].prefix[k])k++;
        if(k!=id)continue;
        if(kind==articleSlug&&body[end-1]=='/'){
            end--;
            if(end==id)return NULL;
        }
        for(k=id;k<end;k++){
            char x=body[k];
            if((x>='a'&&x<='z')||(x>='0'&&x<='9')||x=='-')continue;
            if(kind==guideID&&((x>='A'&&x<='Z')||x=='_'))continue;
            return NULL;
        }
        size_t j=0;
        for(k=guides[i].pathStart;k<n;k++)path[j++]=(WCHAR)body[k];
        path[j]=0;
        return guides[i].host;
    }
    return NULL;
}

static void researchFetch(uintptr_t c,char *body,size_t n){
    WCHAR path[researchMaxURL+1];
    const WCHAR *host=researchTarget(body,n,path);
    if(!host){netFail(c,400);return;}
    AcquireSRWLockExclusive(&researchGuard);
    uint64_t now=GetTickCount64();
    int error=researchBusy?409:(now<researchNext?429:0);
    if(!error){
        researchBusy=1;
        researchNext=now+researchInterval;
    }
    ReleaseSRWLockExclusive(&researchGuard);
    if(error){netFail(c,error);return;}

    NetPage page={0};
    netFetch(0,host,path,NULL,0,&page);
    if(page.data){
        answer(c,200,"text/plain; charset=utf-8",page.data,page.size);
        HeapFree(GetProcessHeap(),0,page.data);
    }else netFail(c,502);
    AcquireSRWLockExclusive(&researchGuard);
    researchBusy=0;
    ReleaseSRWLockExclusive(&researchGuard);
}
