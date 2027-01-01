/* Run on Linux in the source directory:
   gcc -O2 -ffreestanding -fno-builtin -fshort-wchar -ffunction-sections -fdata-sections \
       -Wl,--gc-sections tests/server.c -o /tmp/test-server && /tmp/test-server
   Application networking is replaced with memory buffers. No actual socket,
   installed browser, ledger, screenshots or Discord endpoint is accessed. */
#include "../native/server.h"
#include <assert.h>
#include <string.h>
#include <stdio.h>
#include <stdlib.h>

#define HOST "127.0.0.1:54321"
#define TOKEN "0123456789abcdef0123456789abcdef"
#define COMMON "Host: " HOST "\r\n"
#define AUTH COMMON "x-ledger-token: " TOKEN "\r\n"
#define POST "POST /save?rev=0 HTTP/1.1\r\n"
#define GET "GET / HTTP/1.1\r\n"
#define GETD "GET /capture?id=235 HTTP/1.1\r\n"
#define PLAIN "Content-Type: text/plain;charset=UTF-8\r\n"
static int valid,readMax;
static const char *source;
static size_t remaining;
static char out[4096],*o;
static unsigned int launches;

int setsockopt(uintptr_t a,int b,int c,const char *d,int n){
    (void)a;(void)b;(void)c;(void)d;(void)n;return 0;
}
int recv(uintptr_t a,char *dest,int n,int flags){
    (void)a;(void)flags;
    if(n>readMax)n=readMax;
    if((size_t)n>remaining)n=(int)remaining;
    memcpy(dest,source,n);source+=n;remaining-=n;
    return n;
}
int send(uintptr_t a,const char *s,int n,int flags){
    (void)a;(void)flags;
    if(n>3)n=3; /* Exercise the short write path on every response. */
    assert(o+n<out+sizeof(out));
    memcpy(o,s,n);o+=n;*o=0;return n;
}
uint64_t GetTickCount64(void){return 0;}
HANDLE GetProcessHeap(void){return NULL;}
void *HeapAlloc(HANDLE h,DWORD flags,size_t n){(void)h;(void)flags;return malloc(n);}
BOOL HeapFree(HANDLE h,DWORD flags,void *p){(void)h;(void)flags;free(p);return 1;}
LONG SHGetFolderPathW(HWND h,int folder,HANDLE user,DWORD flags,WCHAR *path){
    (void)h;(void)folder;(void)user;(void)flags;
    memcpy(path,L"C:\\Program Files",sizeof(L"C:\\Program Files"));
    return 0;
}
DWORD GetFileAttributesW(const WCHAR *path){assert(path[1]==':');return 0x20;}
HANDLE ShellExecuteW(HWND h,const WCHAR *op,const WCHAR *file,const WCHAR *args,const WCHAR *cwd,int show){
    (void)h;(void)op;(void)cwd;assert(show==1);
    char url[120];
    const WCHAR *p=args?args:file;
    for(size_t i=0;;++i){assert(i<sizeof url);url[i]=(char)p[i];if(!p[i])break;}
    assert(strcmp(url,args?"--app=http://" HOST "/#key=" TOKEN:"http://" HOST "/#key=" TOKEN)==0);
    ++launches;
    return (HANDLE)(uintptr_t)(args?31:33); /* Exercise every browser fallback. */
}

static void route(uintptr_t client,const char *m,const char *path,char *body,size_t n){
    assert(m[0]=='P'||m[0]=='G');
    assert(body[n]==0);
    if(m[0]=='P'){
        assert(strcmp(path,"/save?rev=0")==0);
        if(n==srvMaxBody){
            for(size_t i=0;i<n;++i)assert(body[i]=='x');
        }else assert(n==7&&strcmp(body,"{\"a\":1}")==0);
    }else{
        assert(!n);
        assert(!strcmp(path,"/")||!strcmp(path,"/capture?id=235"));
    }
    valid++;
    answer(client,200,"text/plain","ready",5);
}
static void test(const char *req,int code){
    source=req;remaining=strlen(req);o=out;valid=0;
    char header[srvMaxHeader+1];
    int actual=srvServe(0,header);
    if(actual!=code){fprintf(stderr,"expected %d got %d: %.200s\n",code,actual,req);abort();}
    if(!code){
        assert(valid==1);
        assert(strstr(out,"Cache-Control: no-store"));
        assert(strstr(out,"X-Content-Type-Options: nosniff"));
        assert(strstr(out,"Content-Length: 5\r\n"));
        assert(strstr(out,"frame-ancestors 'none'"));
        assert(!strstr(out,"Allow-Origin"));
        assert(strstr(out,"\r\n\r\nready"));
    }else assert(!valid);
}
int main(void){
    strcpy(srvToken,TOKEN);strcpy(srvHost,HOST);
    for(readMax=1;readMax<1000;readMax*=2){
        test(GET COMMON "\r\n",0);
        test(GETD AUTH "\r\n",0);
        test(GETD COMMON "\r\n",403);
        test(GETD AUTH "X-Ledger-Token: " TOKEN "\r\n\r\n",400);
        test(GETD COMMON "X-Ledger-Token: " TOKEN "0\r\n\r\n",403);
        test(GETD AUTH "Origin: http://example.org\r\n\r\n",403);
        test(GET "Host: 127.0.0.1:55555\r\n\r\n",403);
        test(GET COMMON COMMON "\r\n",403);
        test(POST AUTH PLAIN "Origin: http://" HOST "\r\nContent-length: 7\r\n\r\n{\"a\":1}",0);
        test(POST AUTH "Content-length: 16777217\r\n\r\n",413);
        test(POST AUTH "Content-length: 5\r\nContent-length:5\r\n\r\nhello",400);
        test(POST AUTH "Transfer-Encoding: chunked\r\n\r\n",400);
        test(POST AUTH "Content-Length: 7\r\n\r\nshort",408);
        test(POST AUTH "\r\n",400);
    }
    const char header[]=POST AUTH PLAIN "Content-Length: 16777216\r\n\r\n";
    size_t total=sizeof(header)-1+srvMaxBody;
    char *large=malloc(total+1);
    assert(large);
    memcpy(large,header,sizeof(header)-1);
    memset(large+sizeof(header)-1,'x',srvMaxBody);
    large[total]=0;
    test(large,0);
    free(large);
    assert(openLedger()&&launches==7);
    puts("Verified loopback request boundaries, token, host, origin, query, 16 MiB body, short writes and launch URL.");
    return 0;
}
