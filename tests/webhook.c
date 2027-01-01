/* End-to-end local transport fixture. Windows networking and DPAPI are
   doubles. The HTTP parser, SQLite blob operations, URL validation, request
   construction, payload lengths and acknowledgement paths are production code.
   No outgoing connection, real credential or player data is used. */
#include <assert.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include "server.h"
#include "network.h"
#include "storage.h"

#define HOST "127.0.0.1:54321"
#define TOKEN "0123456789abcdef0123456789abcdef"
#define SAVED "1234567890123456789/fake_saved_for_unit_tests_abcdefghijklmnopqrstuvwxyz-0123456789_test"
#define ONCE "123456789012345678/fake_one_time_for_unit_tests_abcdefghijklmnopqrstuvwxyz-0123456789_test"
#define HOOK "https://discord.com/api/webhooks/" SAVED
#define REPORT "{\"embeds\":[{\"title\":\"Farming · 한국어 · 日本語 · 12 div/h\",\"description\":\"+4 Div\\n⏱ 20 min\"}],\"allowed_mentions\":{\"parse\":[]}}"

static const char *requestBytes,*expectedPath;
static size_t remaining,used;
static char reply[2048];
static int posts,unprotectFails,protectFails,invalidBlob;
static DWORD statusCode=200,failAt,winError;
static const char *receipt="{\"author\":{\"id\":\"1234567890123456789\"},\"id\":\"1234567890123456788\",\"content\":\"private\"}";
static size_t offset;
extern int sqlite3_open(const char*,void**);
extern int sqlite3_close(void*);
void AcquireSRWLockExclusive(void *p){}
void ReleaseSRWLockExclusive(void *p){}
HANDLE GetProcessHeap(void){return (HANDLE)1;}
void *HeapAlloc(HANDLE h,DWORD flags,size_t n){return malloc(n);}
BOOL HeapFree(HANDLE h,DWORD flags,void *p){free(p);return 1;}
uint64_t GetTickCount64(void){return 0;}
DWORD GetLastError(void){return winError;}

/* The fixture's stub only recognises this one synthetic binary blob, including
   embedded NULs. The saved URL must be stored with its final terminator. */
static const unsigned char marker[]={0,0xb4,2,0,0,0xc8,0x55};
static unsigned char *plain;
static size_t plainSize;
BOOL CryptProtectData(KlBlob *src,const WCHAR *label,KlBlob *entropy,void *unused,void *prompt,DWORD flags,KlBlob *out){
 assert(src->cb==sizeof(HOOK)&&!memcmp(src->ptr,HOOK,sizeof(HOOK)));
 assert(flags==1&&!entropy&&!prompt);
 if(protectFails)return 0;
 out->cb=sizeof marker;
 out->ptr=malloc(out->cb);
 memcpy(out->ptr,marker,out->cb);
 return 1;
}
BOOL CryptUnprotectData(KlBlob *src,WCHAR **label,KlBlob *entropy,void *unused,void *prompt,DWORD flags,KlBlob *out){
 assert(src->cb==sizeof marker&&!memcmp(src->ptr,marker,sizeof marker));
 assert(flags==1&&!entropy&&!prompt);
 if(unprotectFails)return 0;
 assert(!plain);
 plainSize=out->cb=sizeof(HOOK);
 plain=out->ptr=malloc(plainSize);
 memcpy(plain,HOOK,plainSize);
 if(invalidBlob)plain[plainSize-1]='X';
 return 1;
}
void *LocalFree(void *p){
 if(p==plain){
  for(size_t i=0;i<plainSize;i++)assert(!plain[i]);
  plain=NULL;
 }
 free(p);
 return NULL;
}

/* Force fragmented request reads and reply writes, including across UTF-8
   sequences, so the checks use byte lengths rather than character counts. */
int setsockopt(uintptr_t a,int b,int c,const char *d,int n){return 0;}
int recv(uintptr_t c,char *out,int n,int flags){
 if(n>11)n=11;
 if((size_t)n>remaining)n=(int)remaining;
 memcpy(out,requestBytes,n);requestBytes+=n;remaining-=n;
 return n;
}
int send(uintptr_t c,const char *s,int n,int flags){
 if(n>7)n=7;
 assert(used+n<sizeof reply);
 memcpy(reply+used,s,n);used+=n;reply[used]=0;
 return n;
}
static void route(uintptr_t c,const char *method,const char *path,char *body,size_t n){
 assert(!body[n]);
 if(klEqual(path,"/hook")){
  if(klEqual(method,"GET"))return klReadState(c,2,0);
  return klSetHook(c,body,n);
 }
 assert(klEqual(method,"POST")&&(klEqual(path,"/once")||klEqual(path,"/post")));
 klSend(c,klEqual(path,"/once"),body,n);
}
static const char *request(const char *path,const char *body,int expected){
 char raw[4096],header[srvMaxHeader+1];
 int len=snprintf(raw,sizeof raw,
  "%s %s HTTP/1.1\r\nHost: " HOST "\r\nOrigin: http://" HOST
  "\r\nX-Ledger-Token: " TOKEN "\r\nContent-Type: text/plain;charset=UTF-8\r\nContent-Length: %zu\r\n\r\n%s",
  body?"POST":"GET",path,body?strlen(body):0,body?body:"");
 assert(len>0&&(size_t)len<sizeof raw);
 requestBytes=raw;remaining=len;used=0;
 assert(!srvServe(0,header)&&!remaining&&used&&!plain);
 assert(!strstr(reply,"123456789012345678")&&!strstr(reply,"private"));
 assert(!strstr(reply,"fake_")&&!strstr(reply,"Farming"));
 int code=0;
 assert(sscanf(reply,"HTTP/1.1 %d",&code)==1);
 if(code!=expected)fprintf(stderr,"%s expected HTTP %d, received %d\n",path,expected,code);
 assert(code==expected);
 const char *p=strstr(reply,"\r\n\r\n");assert(p);
 return p+4;
}
static int same(const WCHAR *u,const char *s){
 while(*s&&*u==(unsigned char)*s){++s;++u;}
 return !*s&&!*u;
}
HANDLE WinHttpOpen(const WCHAR *agent,DWORD type,const WCHAR *p,const WCHAR *b,DWORD async){
 assert(expectedPath&&agent&&*agent);offset=0;if(failAt==1)return 0;
 return (HANDLE)1;
}
BOOL WinHttpSetTimeouts(HANDLE h,int a,int b,int c,int d){return 1;}
HANDLE WinHttpConnect(HANDLE h,const WCHAR *host,unsigned short port,DWORD unused){
 assert(same(host,"discord.com")&&port==443);
 return (HANDLE)2;
}
HANDLE WinHttpOpenRequest(HANDLE h,const WCHAR *verb,const WCHAR *path,const WCHAR *v,const WCHAR *r,const WCHAR **a,DWORD flags){
 assert(same(verb,"POST")&&same(path,expectedPath)&&flags==0x00800000);
 return (HANDLE)3;
}
BOOL WinHttpSetOption(HANDLE h,DWORD key,void *v,DWORD n){return 1;}
BOOL WinHttpSendRequest(HANDLE h,const WCHAR *headers,DWORD n,void *data,DWORD bytes,DWORD total,uintptr_t ctx){
 assert(bytes==sizeof(REPORT)-1&&total==bytes&&!memcmp(data,REPORT,bytes));
 if(failAt==2)return 0;
 posts++;
 return 1;
}
BOOL WinHttpReceiveResponse(HANDLE h,void *p){return failAt!=3;}
BOOL WinHttpQueryHeaders(HANDLE h,DWORD field,const WCHAR *s,void *v,DWORD *n,DWORD *index){
 if(field==36&&statusCode==429){
  assert(*n>=sizeof L"5");
  memcpy(v,L"5",sizeof L"5");
  *n=sizeof L"5"-sizeof(WCHAR);
  return 1;
 }
 if(field!=(19u|0x20000000u))return 0;
 *(DWORD*)v=statusCode;
 return 1;
}
BOOL WinHttpReadData(HANDLE h,void *data,DWORD n,DWORD *received){
 if(failAt==4)return 0;
 size_t bytes=strlen(receipt)-offset;
 if(bytes>5)bytes=5;
 assert(n>=bytes);
 memcpy(data,receipt+offset,bytes);offset+=bytes;*received=bytes;return 1;
}
BOOL WinHttpCloseHandle(HANDLE h){return 1;}
int main(void){
 strcpy(srvHost,HOST);strcpy(srvToken,TOKEN);
 char db[]="/tmp/kl-delivery-test-XXXXXX";
 int fd=mkstemp(db);assert(fd>=0&&!close(fd));
 assert(!sqlite3_open(db,&klDb)&&klSetup());
 assert(!strcmp(request("/hook",NULL,200),"null"));
 request("/post",REPORT,404);
 request("/hook","https://example.invalid/invalid",400);
 request("/hook",HOOK,200);
 assert(!strcmp(request("/hook",NULL,200),"true"));
 assert(!sqlite3_close(klDb));
 assert(!sqlite3_open(db,&klDb)&&klSetup());
 assert(!strcmp(request("/hook",NULL,200),"true"));
 assert(!posts);
 expectedPath="/api/v10/webhooks/" SAVED "?wait=true";
 assert(strstr(request("/post",REPORT,200),"\"ok\":true")&&posts==1);
 expectedPath="/api/v10/webhooks/" ONCE "?wait=true";
 request("/once","https://discord.com/api/v10/webhooks/" ONCE "?wait=true\n" REPORT,200);
 assert(posts==2);
 expectedPath=NULL;
 request("/once","missing separator",400);
 request("/post","invalid payload",400);
 unprotectFails=1;
 request("/post",REPORT,422);
 unprotectFails=0;invalidBlob=1;
 request("/post",REPORT,400);
 invalidBlob=0;protectFails=1;
 request("/hook",HOOK,500);
 protectFails=0;
 assert(posts==2);
 /* Neither one-time delivery nor failed storage changed the saved destination. */
 expectedPath="/api/v10/webhooks/" SAVED "?wait=true";
 statusCode=429;
 assert(!strcmp(request("/post",REPORT,429),"{\"ok\":false,\"retry_after\":5}"));
 statusCode=200;request("/post",REPORT,200);
 assert(posts==4);
 for(failAt=1;failAt<=4;failAt++){
  winError=failAt==2?12007:12002;
  const char *res=request("/post",REPORT,502);
  assert(strstr(res,winError==12002?"12002":"12007"));
  assert(strstr(res,"\"phase\":")[8]==('0'+failAt));
 }
 failAt=winError=0;
 receipt="{\"author\":{\"id\":\"1234567890123456789\"}}";
 assert(strstr(request("/post",REPORT,502),"\"http\":200"));
 receipt="<html>private</html>";
 request("/post",REPORT,502);
 receipt="{\"message\":\"private\",\"code\":50027}";
 statusCode=401;
 assert(strstr(request("/post",REPORT,401),"\"api\":50027"));
 statusCode=403;receipt="{\"code\":50013,\"message\":\"private\"}";
 assert(strstr(request("/post",REPORT,403),"\"api\":50013"));
 statusCode=503;
 assert(strstr(request("/post",REPORT,502),"\"http\":503"));
 int attempts=posts;
 expectedPath=NULL;
 request("/hook","",200);
 assert(!strcmp(request("/hook",NULL,200),"null"));
 request("/post",REPORT,404);
 assert(posts==attempts);
 assert(!sqlite3_close(klDb)&&!unlink(db));
 puts("Saved webhook fixture passed: UTF-8, SQLite reopen, one-time isolation, storage failures, rate limit and removal.");
 return 0;
}
