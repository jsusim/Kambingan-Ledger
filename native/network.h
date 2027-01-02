/* Authenticated loopback routes for public quotes and opt-in Discord posts.
   These are fixed HTTPS destinations. No caller-provided URL, proxy, headers
   or server redirects can select another host. Leave Windows TLS checks on. */
#pragma once
#include "platform.h"

extern HANDLE GetProcessHeap(void);
extern void *HeapAlloc(HANDLE,DWORD,size_t);
extern BOOL HeapFree(HANDLE,DWORD,void *);
extern HANDLE WinHttpOpen(const WCHAR *,DWORD,const WCHAR *,const WCHAR *,DWORD);
extern HANDLE WinHttpConnect(HANDLE,const WCHAR *,unsigned short,DWORD);
extern HANDLE WinHttpOpenRequest(HANDLE,const WCHAR *,const WCHAR *,const WCHAR *,const WCHAR *,const WCHAR **,DWORD);
extern BOOL WinHttpSetTimeouts(HANDLE,int,int,int,int);
extern BOOL WinHttpSetOption(HANDLE,DWORD,void *,DWORD);
extern BOOL WinHttpSendRequest(HANDLE,const WCHAR *,DWORD,void *,DWORD,DWORD,uintptr_t);
extern BOOL WinHttpReceiveResponse(HANDLE,void *);
extern BOOL WinHttpQueryHeaders(HANDLE,DWORD,const WCHAR *,void *,DWORD *,DWORD *);
extern BOOL WinHttpReadData(HANDLE,void *,DWORD,DWORD *);
extern BOOL WinHttpCloseHandle(HANDLE);

#include "discord.h"

static int netEqual(const char *s,const char *p){
    while(*s && *s==*p){++s;++p;}
    return *s==*p;
}
static int netPrefix(const char **s,const char *p){
    const char *v=*s;
    while(*p) if(*v++!=*p++)return 0;
    *s=v;
    return 1;
}
static int netValidHook(const char *s){
    if(!s || !netPrefix(&s,"https://discord.com/api/"))return 0;
    netPrefix(&s,"v10/");
    if(!netPrefix(&s,"webhooks/") || *s<'1'||*s>'9')return 0;
    int n=0;
    while(*s>='0'&&*s<='9'){++s;if(++n>20)return 0;}
    if(n<15 || *s!='/')return 0;
    ++s;n=0;
    while((*s>='a'&&*s<='z')||(*s>='A'&&*s<='Z')||(*s>='0'&&*s<='9')||*s=='_'||*s=='-'){
        ++s;if(++n>250)return 0;
    }
    if(*s=='/')++s;
    return n>=30 && (!*s||netEqual(s,"?wait=true"));
}
static void netFail(uintptr_t client,int status){
    static const char msg[]="{\"ok\":false}";
    answer(client,status,"application/json",msg,sizeof msg-1);
}

/* A tiny plain-text prefix carries bounded Last-Modified and Cache-Control
   values to the local parser. Never forward arbitrary headers to the UI. */
static DWORD netHeader(HANDLE req,DWORD key,char *out){
    WCHAR text[256];
    DWORD bytes=sizeof text;
    if(!WinHttpQueryHeaders(req,key,0,text,&bytes,0) || bytes>sizeof text)return 0;
    DWORD n=0;
    while(n<bytes/sizeof(WCHAR) && text[n]){
        if(text[n]<32||text[n]>126)return 0;
        out[n]=(char)text[n];++n;
    }
    return n;
}
/* Forward only the numeric wait time, never a webhook response body or
   other headers. Discord may return a fraction of a second. */
static void discordLimit(uintptr_t client,HANDLE req){
    char delay[256],reply[64]="{\"ok\":false,\"retry_after\":";
    DWORD length=netHeader(req,36,delay); /* WINHTTP_QUERY_RETRY_AFTER */
    if(!length||length>12||delay[0]=='.'||delay[length-1]=='.')return netFail(client,429);
    int dot=0;
    for(DWORD i=0;i<length;i++){
        if(delay[i]=='.'&&!dot)dot=1;
        else if(delay[i]<'0'||delay[i]>'9')return netFail(client,429);
    }
    DWORD left=0;
    while(left+1<length&&delay[left]=='0'&&delay[left+1]!='.')left++;
    DWORD offset=0;while(reply[offset])offset++;
    while(left<length)reply[offset++]=delay[left++];
    reply[offset++]='}';
    answer(client,429,"application/json",reply,offset);
}
/* The community worker borrows this same transport. It only issues GET
   to its compiled list of HTTPS sources and receives plain bytes, never
   a browser document or a set of headers from a third party. */
typedef struct {char *data;DWORD size;} NetPage;
static void netFetch(uintptr_t client,const WCHAR *host,const WCHAR *path,const char *post,DWORD postSize,NetPage *page){
    if(page){
        page->data=0;page->size=0;
        if(post||postSize)return;
    }
    HANDLE session=0,connection=0,req=0;
    char *buf=0;
    DWORD code=0,len=sizeof code,phase=1;
    int status=502;
    const uint64_t started=GetTickCount64();
    /* WINHTTP_OPTION_DISABLE_FEATURE: cookies, redirects and automatic auth.
       Fresh handles keep personal requests and public quotes isolated. */
    DWORD disabled=1|2|4,compression=1|2;
    const WCHAR *agent=post?
        L"DiscordBot (https://github.com/jsusim/Kambingan-Ledger, 1.4) KambinganLedgerDesktop":
        L"KambinganLedgerDesktop/1.4";
    session=WinHttpOpen(agent,4,0,0,0); /* AUTOMATIC_PROXY */
    if(!session || !WinHttpSetTimeouts(session,3000,4000,4500,6300))goto finish;
    connection=WinHttpConnect(session,host,443,0);
    if(!connection)goto finish;
    req=WinHttpOpenRequest(connection,post?L"POST":L"GET",path,0,0,0,0x00800000u);
    if(!req || !WinHttpSetOption(req,63,&disabled,sizeof disabled))goto finish;
    if(!post)WinHttpSetOption(req,118,&compression,sizeof compression);
    const WCHAR *headers=post?L"Content-Type: application/json; charset=utf-8\r\nAccept: application/json\r\n":
         L"Accept: application/json, text/html;q=0.9, */*;q=0.1\r\nAccept-Language: en\r\n";
    phase=2;
    if(!WinHttpSendRequest(req,headers,0xffffffffu,(void*)post,postSize,postSize,0))goto finish;
    phase=3;
    if(!WinHttpReceiveResponse(req,0)||
       !WinHttpQueryHeaders(req,19u|0x20000000u,0,&code,&len,0))goto finish;
    if(post&&code==429){discordLimit(client,req);status=0;goto finish;}
    if(post){
        dcResponse(client,req,code,started);
        status=0;goto finish;
    }
    if(code!=200){
        if(code==400||code==401||code==403||code==404||code==429)status=(int)code;
        goto finish;
    }
    const DWORD limit=(page?2u:8u)*1024u*1024u;
    buf=(char*)HeapAlloc(GetProcessHeap(),0,limit+600u);
    if(!buf)goto finish;
    DWORD used=0;
    if(!page){
        memcpy(buf,"KLM1\t",5);
        used=5;
        used+=netHeader(req,11u,buf+used); /* WINHTTP_QUERY_LAST_MODIFIED */
        buf[used++]='\t';
        used+=netHeader(req,49u,buf+used); /* WINHTTP_QUERY_CACHE_CONTROL */
        buf[used++]='\n';
    }
    const DWORD prefix=used;
    for(;;){
        if(GetTickCount64()-started>12000u)goto finish;
        DWORD n=0,left=limit+1u-(used-prefix);
        if(!WinHttpReadData(req,buf+used,left>65536?65536:left,&n))goto finish;
        if(!n)break;
        used+=n;
        if(used-prefix>limit)goto finish;
    }
    if(used>prefix){
        if(page){
            /* Keep only the actual content between checks. HTML stays in
               process memory and never enters the local database. */
            page->data=HeapAlloc(GetProcessHeap(),0,used);
            if(page->data){memcpy(page->data,buf,used);page->size=used;}
        }else answer(client,200,"text/plain; charset=utf-8",buf,used);
        status=0;
    }
finish:
    if(post&&status){
        DWORD err=GetLastError();
        dcError(client,502,phase,err,0,0);
        status=0;
    }
    if(buf)HeapFree(GetProcessHeap(),0,buf);
    if(req)WinHttpCloseHandle(req);
    if(connection)WinHttpCloseHandle(connection);
    if(session)WinHttpCloseHandle(session);
    if(status&&!page)netFail(client,status);
}
/* Public read-only metadata. Neither the host nor the request can come
   from a release, a guide pack, a query string or a local ledger. */
static void updateRoute(uintptr_t client,const char *path){
    NetPage page;
    if(netEqual(path,"/updates/releases"))
        netFetch(client,L"api.github.com",L"/repos/jsusim/Kambingan-Ledger/releases?per_page=30",0,0,&page);
    else if(netEqual(path,"/updates/guides"))
        netFetch(client,L"raw.githubusercontent.com",L"/jsusim/Kambingan-Ledger/main/data/strategy-guide-v1.4.json",0,0,&page);
    else return netFail(client,404);
    if(!page.data)return netFail(client,502);
    answer(client,200,"application/json",page.data,page.size);
    HeapFree(GetProcessHeap(),0,page.data);
}
static void netRequest(uintptr_t client,const WCHAR *host,const WCHAR *path,const char *post,DWORD postSize){
    netFetch(client,host,path,post,postSize,NULL);
}
static void feedRoute(uintptr_t client,const char *path){
    /* Unrecognized slugs, extra query parameters and other leagues fail
       closed. Each slug has a constant host and a constant path. */
#define KL_NINJA(t) {"/feed/nj-" #t,L"poe.ninja",L"/poe2/api/economy/exchange/current/overview?league=Conquerors%20of%20Wraeclast&type=" L## #t}
    static const struct {const char *key;const WCHAR *host,*path;} sources[]={
        KL_NINJA(Currency),KL_NINJA(Fragments),KL_NINJA(Breach),
        KL_NINJA(Abyss),KL_NINJA(Ritual),KL_NINJA(Forgemarks),
        KL_NINJA(Expedition),KL_NINJA(Verisium),KL_NINJA(Delirium),
        {"/feed/prices",L"poe2economy.com",L"/data/v1/conquerors-of-wraeclast/prices.json"},
        {"/feed/uniques",L"poe2economy.com",L"/data/v1/conquerors-of-wraeclast/uniques.json"},
        {"/feed/tablets",L"poe2fun.com",L"/crafting/tablets"},
        {"/feed/t15",L"www.poe2way.com",L"/db/item/waystone-tier-15/en"},
        {"/feed/t16",L"www.poe2way.com",L"/db/item/waystone-tier-16/en"}
    };
#undef KL_NINJA
    for(size_t i=0;i<sizeof sources/sizeof *sources;i++){
        if(netEqual(path,sources[i].key)){
            netRequest(client,sources[i].host,sources[i].path,0,0);
            return;
        }
    }
    netFail(client,404);
}
static void discordSend(uintptr_t client,const char *hook,const char *payload){
    if(!netValidHook(hook)||!payload||*payload!='{'){netFail(client,400);return;}
    DWORD len=0;
    while(payload[len])if(++len>48000){netFail(client,400);return;}
    if(payload[len-1]!='}'){netFail(client,400);return;}
    WCHAR path[320];
    const char *s=hook;
    netPrefix(&s,"https://discord.com/api/");
    netPrefix(&s,"v10/");
    netPrefix(&s,"webhooks/");
    const char *prefix="/api/v10/webhooks/",*tail="?wait=true";
    unsigned n=0;
    while(*prefix)path[n++]=(WCHAR)*prefix++;
    while(*s && *s!='?')path[n++]=(WCHAR)*s++;
    if(path[n-1]=='/')--n;
    while(*tail)path[n++]=(WCHAR)*tail++;
    path[n]=0;
    netRequest(client,L"discord.com",path,payload,len);
    volatile WCHAR *p=path;
    while(n)p[--n]=0;
}
