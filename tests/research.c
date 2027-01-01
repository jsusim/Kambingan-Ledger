/* Detail dispatch and rate control. The shared GET transport is tested
   separately by community-net.c with simulated WinHTTP. */
#include <assert.h>
#include <stdint.h>
#include <string.h>
#include <stdlib.h>
#include "platform.h"
static int status,requests,locked,outstanding,reenter,fail;
static uint64_t now;
static const char response[]="<p>한글 中文 Тест</p>";
static const char *targetHost,*targetPath;
static void answer(uintptr_t c,int code,const char *mime,const void *bytes,size_t n){
    assert(c==1&&!locked);
    status=code;
    if(code==200){
        assert(!strcmp(mime,"text/plain; charset=utf-8"));
        assert(n==sizeof response-1&&!memcmp(bytes,response,n));
    }else assert(!strcmp(mime,"application/json"));
}
#define netFetch unusedFetch
#include "network.h"
#undef netFetch
static void netFetch(uintptr_t,const WCHAR *,const WCHAR *,const char *,DWORD,NetPage *);
void AcquireSRWLockExclusive(void *);
void ReleaseSRWLockExclusive(void *);
#include "research.h"
void AcquireSRWLockExclusive(void *p){assert(p==&researchGuard&&!locked++);}
void ReleaseSRWLockExclusive(void *p){assert(p==&researchGuard&&locked--==1);}
uint64_t GetTickCount64(void){return now;}
HANDLE GetProcessHeap(void){return (HANDLE)1;}
BOOL HeapFree(HANDLE heap,DWORD flags,void *p){
    assert(heap==GetProcessHeap()&&!flags&&outstanding--==1);
    free(p);return 1;
}
static void match(const WCHAR *s,const char *expected){
    while(*expected)assert(*s++==*expected++);
    assert(!*s);
}
#define FARM "https://farmofexile.com/poe2/article/"
#define RU "https://exilesbase.com/ru/blog/poe2-"
#define KR "https://www.poe2way.com/atlas/farming/guide?view="
static void netFetch(uintptr_t c,const WCHAR *host,const WCHAR *path,const char *post,DWORD size,NetPage *page){
    assert(!c&&!locked&&researchBusy&&!post&&!size&&page);
    requests++;
    match(host,targetHost);match(path,targetPath);
    if(reenter){
        reenter=0;
        now+=1000;
        researchFetch(1,KR "nested",sizeof(KR "nested")-1);
        assert(status==409&&researchBusy&&!locked);
    }
    if(fail)return;
    page->size=sizeof response-1;
    page->data=malloc(page->size);outstanding++;
    memcpy(page->data,response,page->size);
}
static void check(char *url,size_t n,int expected){
    status=0;
    int before=requests;
    researchFetch(1,url,n);
    assert(status==expected&&!locked&&!outstanding&&!researchBusy);
    assert(requests==before+(expected==200||expected==502));
}
#define EXPECT(url,code) check(url,sizeof(url)-1,code)
int main(void){
    EXPECT("",400);
    EXPECT(FARM,400);
    EXPECT(FARM "/",400);
    EXPECT(KR,400);
    EXPECT(RU "/",400);
    EXPECT("http://farmofexile.com/poe2/article/abc",400);
    EXPECT("https://farmofexile.com@other.test/poe2/article/x",400);
    EXPECT("https://farmofexile.com.invalid/poe2/article/x",400);
    EXPECT("https://farmofexile.com:443/poe2/article/x",400);
    EXPECT("https://localhost/poe2/article/abc",400);
    EXPECT(FARM "../abc",400);
    EXPECT(FARM "abc%2fabc",400);
    EXPECT(FARM "abc/xyz",400);
    EXPECT(FARM "abc//",400);
    EXPECT(FARM "abc?other=z",400);
    EXPECT(FARM "abc#xyz",400);
    EXPECT(FARM "abc\x00xyz",400);
    EXPECT(FARM "Abc",400);
    EXPECT(RU "a_b",400);
    EXPECT(RU "abc\\xyz",400);
    EXPECT(RU "abc\r\nHost: bad",400);
    EXPECT(KR "abc&u=bad",400);
    EXPECT(KR "abc/",400);
    EXPECT(KR "abc#xyz",400);
    EXPECT(KR "한글",400);
    targetHost="farmofexile.com";targetPath="/poe2/article/abc-42/";
    EXPECT(FARM "abc-42/",200);
    now=749;EXPECT(FARM "abc-42/",429);
    now=750;targetHost="exilesbase.com";targetPath="/ru/blog/poe2-nuke-1";
    reenter=1;EXPECT(RU "nuke-1",200);
    targetHost="www.poe2way.com";targetPath="/atlas/farming/guide?view=AbC_09-1";
    fail=1;EXPECT(KR "AbC_09-1",502);
    fail=0;EXPECT(KR "AbC_09-1",429);
    now+=750;EXPECT(KR "AbC_09-1",200);
    /* Enforce the size boundary without relying on a trailing NUL. */
    char longURL[researchMaxURL+1]=FARM;
    memset(longURL+sizeof FARM-1,'a',sizeof longURL-(sizeof FARM-1));
    check(longURL,sizeof longURL,400);
    longURL[researchMaxURL]=0;
    targetHost="farmofexile.com";targetPath=longURL+sizeof("https://farmofexile.com")-1;
    now+=750;check(longURL,researchMaxURL,200);
    /* Each supplemental article is an exact destination, never a prefix. */
#define ARTICLE(host,path) do { \
        targetHost=host;targetPath=path;now+=750; \
        EXPECT("https://" host path,200); \
        EXPECT("https://" host path "/",400); \
        EXPECT("https://" host path "#tips",400); \
        EXPECT("https://" host path "?x=1",400); \
        EXPECT("https://" host path "-other",400); \
        EXPECT("https://" host path "\0new",400); \
        check("https://" host path,sizeof("https://" host path)-2,400); \
    } while(0)
    ARTICLE("exileworkbench.com","/farming/strongboxes");
    ARTICLE("exileworkbench.com","/farming/atlas-rush");
    ARTICLE("goffmeta.com","/poe-2/guides/poe-2-atlas-and-waystones-guide");
    ARTICLE("poe2fun.com","/guides/poe2-conquerors-castle-farming-guide");
    ARTICLE("poexile.com","/farming/loot/");
#undef ARTICLE
    EXPECT("https://exileworkbench.com/farming/rare-monsters",400);
    EXPECT("https://exileworkbench.com/farming/loot/",400);
    EXPECT("https://poexile.com/farming/atlas-rush",400);
    return 0;
}
