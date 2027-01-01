/* Local-only HTTP transport for the bundled single HTML document. Each launch
   has its own port and token. The fragment is never sent in the request URL.
   No generic static file serving, CORS permissions, or shell command strings. */
#pragma once
#include "platform.h"

static void route(uintptr_t client,const char *method,const char *path,char *body,size_t length);

typedef struct {
    unsigned short family, port;
    uint32_t address;
    unsigned char pad[8];
} srvAddr;
_Static_assert(sizeof(srvAddr)==16 && sizeof(uintptr_t)==8,"Win64");

extern int WSAStartup(unsigned short, void *);
extern uintptr_t WSASocketW(int,int,int,void *,unsigned int,DWORD);
extern int setsockopt(uintptr_t,int,int,const char *,int);
extern int bind(uintptr_t,const srvAddr *,int);
extern int getsockname(uintptr_t,srvAddr *,int *);
extern int listen(uintptr_t,int);
extern uintptr_t accept(uintptr_t,srvAddr *,int *);
extern int recv(uintptr_t,char *,int,int);
extern int send(uintptr_t,const char *,int,int);
extern int closesocket(uintptr_t);
extern HANDLE GetProcessHeap(void);
extern void *HeapAlloc(HANDLE,DWORD,size_t);
extern BOOL HeapFree(HANDLE,DWORD,void *);
extern BOOL CloseHandle(HANDLE);
extern void Sleep(DWORD);
extern HANDLE CreateThread(void *,size_t,DWORD (*)(void *),void *,DWORD,DWORD *);
extern LONG srvMakeGuid(void *) __asm__("CoCreateGuid");
extern LONG SHGetFolderPathW(HWND,int,HANDLE,DWORD,WCHAR *);
extern DWORD GetFileAttributesW(const WCHAR *);

enum {srvMaxBody=16*1024*1024, srvMaxHeader=16384, srvWorkers=8};
static char srvHost[24], srvToken[33];

static size_t srvLen(const char *p){
    size_t n=0;
    while(p[n]) ++n;
    return n;
}
static int srvEq(const char *a,const char *b){
    while(*a && *a==*b){++a;++b;}
    return *a==*b;
}
static char *srvAppend(char *out,const char *value){
    while(*value)*out++=*value++;
    return out;
}
static char *srvDecimal(char *out,size_t value){
    char digits[24]; int n=0;
    do{digits[n++]=(char)('0'+value%10);value/=10;}while(value);
    while(n)*out++=digits[--n];
    return out;
}
static int srvWrite(uintptr_t client,const void *data,size_t count,uint64_t started){
    const char *s=data;
    while(count){
        if(GetTickCount64()-started>20000)return 0;
        int done=send(client,s,(int)(count>65536?65536:count),0);
        if(done<=0)return 0;
        s+=done; count-=(size_t)done;
    }
    return 1;
}
static void answer(uintptr_t client,int status,const char *mime,const void *data,size_t length){
    /* Only application-generated response headers are allowed. */
    if(!mime || srvLen(mime)>110 || status<100 || status>599)return;
    for(const char *p=mime;*p;++p)if(*p<' '||*p>'~')return;
    char header[768];
    char *p=srvDecimal(srvAppend(header,"HTTP/1.1 "),(size_t)status);
    p=srvAppend(p,status==200?" OK":status==204?" No Content":status==404?" Not Found":
                status==403?" Forbidden":status==409?" Conflict":status<400?" Success":" Error");
    p=srvAppend(srvAppend(p,"\r\nContent-Type: "),mime);
    p=srvDecimal(srvAppend(p,"\r\nContent-Length: "),length);
    p=srvAppend(p,"\r\nConnection: close\r\nCache-Control: no-store\r\n"
        "X-Content-Type-Options: nosniff\r\nReferrer-Policy: no-referrer\r\n"
        "X-Frame-Options: DENY\r\nCross-Origin-Resource-Policy: same-origin\r\n"
        "Cross-Origin-Opener-Policy: same-origin\r\n"
        "Content-Security-Policy: frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'none'\r\n\r\n");
    uint64_t started=GetTickCount64();
    if(srvWrite(client,header,(size_t)(p-header),started)&&length)
        srvWrite(client,data,length,started);
}
static char *srvLine(char **cursor){
    char *s=*cursor,*p=s;
    while(*p && *p!='\r')++p;
    if(!*p||p[1]!='\n')return NULL;
    *p=0;*cursor=p+2;
    return s;
}
static int srvAuthorized(const char *key){
    if(!key||srvLen(key)!=32)return 0;
    unsigned diff=0;
    for(int i=0;i<32;++i)diff|=(unsigned)(key[i]^srvToken[i]);
    return !diff;
}
typedef struct {
    char *method,*path;
    size_t length;
} srvRequest;

/* Mutate the header copy into NUL-terminated fields. Enforce one request per
   socket, a single unambiguous length, and a pinned localhost authority. */
static int srvParse(char *raw,size_t end,srvRequest *r){
    for(size_t i=0;i<end;++i){
        unsigned char c=(unsigned char)raw[i];
        if(c=='\r' && i+1<end && raw[i+1]=='\n'){++i;continue;}
        if(c!='\t' && (c<32 || c>=127))return 400;
    }
    char *s=raw,*line=srvLine(&s);
    if(!line)return 400;
    char *p=line;
    while(*p&&*p!=' ')++p;
    if(!*p)return 400;
    *p++=0;
    const int get=srvEq(line,"GET");
    if(!get && !srvEq(line,"POST"))return 405;
    r->method=line;
    r->path=p;
    if(*p!='/'||p[1]=='/')return 400;
    while(*p&&*p!=' '){
        if(*p=='\t'||*p=='#'||*p=='\\'||p-r->path>=4096)return 400;
        ++p;
    }
    if(!*p)return 400;
    *p++=0;
    if(!srvEq(p,"HTTP/1.1"))return 400;
    char *key=NULL;
    int host=0,origin=0,haveLength=0;
    r->length=0;
    while((line=srvLine(&s)) && *line){
        for(p=line;*p&&*p!=':';++p){
            if(*p<=' ')return 400;
            if(*p>='A'&&*p<='Z')*p+=(char)('a'-'A');
        }
        if(p==line||!*p)return 400;
        *p++=0;
        while(*p==' '||*p=='\t')++p;
        char *stop=p+srvLen(p);
        while(stop>p&&(stop[-1]==' '||stop[-1]=='\t'))*--stop=0;
        if(srvEq(line,"host")){
            if(host++||!srvEq(p,srvHost))return 403;
        }else if(srvEq(line,"origin")){
            char expected[40];
            *srvAppend(srvAppend(expected,"http://"),srvHost)=0;
            if(origin++||!srvEq(p,expected))return 403;
        }else if(srvEq(line,"x-ledger-token")){
            if(key)return 400;
            key=p;
        }else if(srvEq(line,"transfer-encoding")||srvEq(line,"expect"))return 400;
        else if(srvEq(line,"content-length")){
            if(haveLength++||!*p)return 400;
            for(;*p;++p){
                if(*p<'0'||*p>'9')return 400;
                r->length=10*r->length+(size_t)(*p-'0');
                if(r->length>srvMaxBody)return 413;
            }
        }
    }
    if(!line||s!=raw+end||(get?r->length!=0:!haveLength))return 400;
    if(!host||(!(get&&srvEq(r->path,"/"))&&!srvAuthorized(key)))return 403;
    return 0;
}

static int srvServe(uintptr_t client,char *raw){
    const DWORD timeout=5000;
    if(setsockopt(client,0xffff,0x1005,(const char*)&timeout,4)||
       setsockopt(client,0xffff,0x1006,(const char*)&timeout,4))return 0;
    const uint64_t started=GetTickCount64();
    size_t used=0,end=0;
    while(!end){
        if(used==srvMaxHeader)return 431;
        if(GetTickCount64()-started>12000)return 408;
        int n=recv(client,raw+used,(int)(srvMaxHeader-used),0);
        if(n<=0)return 0;
        size_t i=used>3?used-3:0;
        used+=(size_t)n;
        for(;i+3<used;++i)if(raw[i]=='\r'&&raw[i+1]=='\n'&&raw[i+2]=='\r'&&raw[i+3]=='\n'){
            end=i+4;break;
        }
    }
    raw[used]=0;
    srvRequest r;
    int code=srvParse(raw,end,&r);
    if(code)return code;
    size_t got=used-end;
    if(got>r.length)return 400;
    char *body=HeapAlloc(GetProcessHeap(),0,r.length+1);
    if(!body)return 503;
    memcpy(body,raw+end,got);
    while(got<r.length){
        if(GetTickCount64()-started>15000)break;
        int n=recv(client,body+got,(int)(r.length-got),0);
        if(n<=0)break;
        got+=(size_t)n;
    }
    body[got]=0;
    if(got==r.length)route(client,r.method,r.path,body,r.length);
    volatile char *sensitive=body;
    for(size_t i=0;i<got;++i)sensitive[i]=0;
    HeapFree(GetProcessHeap(),0,body);
    return got==r.length?0:408;
}
static DWORD srvWorker(void *arg){
    uintptr_t listener=(uintptr_t)arg;
    char *header=HeapAlloc(GetProcessHeap(),0,srvMaxHeader+1);
    if(!header)return 0;
    for(;;){
        srvAddr peer={0};int size=(int)sizeof(peer);
        uintptr_t client=accept(listener,&peer,&size);
        if(client==UINTPTR_MAX){Sleep(100);continue;}
        if(size==16 && peer.family==2 && peer.address==0x0100007fu){
            int error=srvServe(client,header);
            if(error)answer(client,error,"text/plain","Request rejected",16);
            memset(header,0,srvMaxHeader+1);
        }
        closesocket(client);
    }
}
static int startServer(void){
    uint32_t guid[4]={0};
    if(srvMakeGuid(guid)<0)return 0;
    const char *hex="0123456789abcdef";
    for(int i=0;i<16;i++){
        unsigned v=((unsigned char*)guid)[i];
        srvToken[2*i]=hex[v>>4]; srvToken[2*i+1]=hex[v&15];
    }
    uint64_t wsadata[64]={0};
    if(WSAStartup(0x0202,wsadata))return 0;
    /* NO_HANDLE_INHERIT keeps the socket private. OVERLAPPED is required
       for SO_SNDTIMEO and SO_RCVTIMEO, even for synchronous send and recv. */
    uintptr_t s=WSASocketW(2,1,6,NULL,0,0x81);
    if(s==UINTPTR_MAX)return 0;
    srvAddr addr={2,0,0x0100007fu,{0}};
    int yes=1,len=16;
    if(setsockopt(s,0xffff,-5,(const char*)&yes,4)||
       bind(s,&addr,16)||getsockname(s,&addr,&len)||len!=16||
       !addr.port||addr.address!=0x0100007fu||listen(s,32)){
        closesocket(s);return 0;
    }
    unsigned port=(addr.port>>8)|((addr.port&255u)<<8);
    *srvDecimal(srvAppend(srvHost,"127.0.0.1:"),port)=0;
    unsigned count=0;
    for(int i=0;i<srvWorkers;++i){
        HANDLE thread=CreateThread(NULL,0,srvWorker,(void *)s,0,NULL);
        if(thread){CloseHandle(thread);++count;}
    }
    if(!count)closesocket(s);
    return count!=0;
}

static int srvLaunch(int folder,const WCHAR *relative,const WCHAR *args){
    WCHAR path[260];
    if(SHGetFolderPathW(NULL,folder,NULL,0,path)!=0||!path[0]||path[1]!=':')return 0;
    unsigned i=0;
    while(i<260&&path[i])++i;
    while(i<259&&*relative)path[i++]=*relative++;
    if(i>=260||*relative)return 0;
    path[i]=0;
    DWORD attributes=GetFileAttributesW(path);
    if(attributes==0xffffffffu||(attributes&16))return 0;
    return (intptr_t)ShellExecuteW(NULL,L"open",path,args,NULL,1)>32;
}
static int openLedger(void){
    if(!srvHost[0])return 0;
    char url[104];
    char *p=srvAppend(url,"--app=http://");
    p=srvAppend(p,srvHost);
    *srvAppend(srvAppend(p,"/#key="),srvToken)=0;
    WCHAR args[104];
    for(unsigned i=0;i<sizeof(url);++i){
        args[i]=(WCHAR)url[i];
        if(!url[i])break;
    }
    /* Standard Program Files (x86), Program Files, per-user Local AppData. */
    static const int folders[]={0x2a,0x26,0x1c};
    for(int browser=0;browser<2;++browser){
        const WCHAR *exe=browser?L"\\Google\\Chrome\\Application\\chrome.exe":
                                  L"\\Microsoft\\Edge\\Application\\msedge.exe";
        for(int i=0;i<3;++i)if(srvLaunch(folders[i],exe,args))return 1;
    }
    return (intptr_t)ShellExecuteW(NULL,L"open",args+6,NULL,NULL,1)>32;
}
