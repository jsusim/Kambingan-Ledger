/* Run on Linux: gcc -Inative -std=c11 -fshort-wchar -fno-builtin tests/market-network.c -o /tmp/kl-market && /tmp/kl-market
   Transport is an in-memory fixture. No external HTTP requests. */
#include <assert.h>
#include <stdlib.h>
#include <string.h>
#include "platform.h"
static void answer(uintptr_t,int,const char *,const void *,size_t);
#include "network.h"
DWORD GetLastError(void){return 0;}

static int updating,opens,http,answered,redirectsDisabled,postSeen,readOnce,large;
static const WCHAR *dest,*agent;
static int eq(const WCHAR *a,const WCHAR *b){
 while(*a&&*a==*b){++a;++b;}return *a==*b;
}
static void answer(uintptr_t c,int status,const char *mime,const void *data,size_t n){
 (void)c;(void)mime;
 answered=status;
 if(status==429&&postSeen){
  const char *expected="{\"ok\":false,\"retry_after\":3.5}";
  assert(n==strlen(expected)&&!memcmp(data,expected,n));
 }
 if(status==200&&postSeen){
  assert(n==strlen("{\"ok\":true,\"id\":true}"));
  assert(!memcmp(data,"{\"ok\":true,\"id\":true}",n));
 }else if(status==200&&updating){
  assert(!strcmp(mime,"application/json")&&n==10&&!memcmp(data,"{\"data\":1}",10));
 }else if(status==200){
  const char *expect="KLM1\tDATE\tmax-age=60\n{\"data\":1}";
  assert(n==strlen(expect)&&!memcmp(data,expect,n));
 }
}
uint64_t GetTickCount64(void){return 0;}
HANDLE GetProcessHeap(void){return (HANDLE)1;}
void *HeapAlloc(HANDLE h,DWORD flags,size_t n){return malloc(n);}
BOOL HeapFree(HANDLE h,DWORD flags,void *data){free(data);return 1;}
HANDLE WinHttpOpen(const WCHAR *a,DWORD flags,const WCHAR *p,const WCHAR *q,DWORD async){
 agent=a;++opens;readOnce=0;redirectsDisabled=0;return (HANDLE)1;
}
BOOL WinHttpSetTimeouts(HANDLE h,int a,int b,int c,int d){return a>0&&b>0&&c>0&&d>0;}
HANDLE WinHttpConnect(HANDLE h,const WCHAR *host,unsigned short port,DWORD unused){
 assert(port==443);dest=host;return (HANDLE)2;
}
HANDLE WinHttpOpenRequest(HANDLE h,const WCHAR *verb,const WCHAR *path,const WCHAR *a,const WCHAR *b,const WCHAR **c,DWORD flags){
 assert(flags==0x00800000);postSeen=eq(verb,L"POST");
 if(postSeen){
  assert(eq(agent,L"DiscordBot (https://github.com/jsusim/Kambingan-Ledger, 1.4) KambinganLedgerDesktop"));
  assert(eq(dest,L"discord.com"));
  assert(eq(path,L"/api/v10/webhooks/123456789012345678/ABCDEFGHIJKLMNOPQRSTUVWXYZabcdef_123?wait=true"));
 }else if(updating==1){
  assert(eq(dest,L"api.github.com")&&eq(path,L"/repos/jsusim/Kambingan-Ledger/releases?per_page=30"));
 }else if(updating==2){
  assert(eq(dest,L"raw.githubusercontent.com")&&eq(path,L"/jsusim/Kambingan-Ledger/main/data/strategy-guide-v1.4.json"));
 }else{
  assert(eq(dest,L"poe.ninja"));
  assert(eq(path,L"/poe2/api/economy/exchange/current/overview?league=Conquerors%20of%20Wraeclast&type=Currency"));
 }
 return (HANDLE)3;
}
BOOL WinHttpSetOption(HANDLE h,DWORD key,void *value,DWORD n){
 if(key==63&&n==sizeof(DWORD)&&(*(DWORD*)value&2))redirectsDisabled=1;
 return 1;
}
BOOL WinHttpSendRequest(HANDLE h,const WCHAR *headers,DWORD n,void *data,DWORD size,DWORD total,uintptr_t ctx){
 assert(redirectsDisabled);
 if(postSeen)assert(size==2&&total==2&&!memcmp(data,"{}",2));else assert(!data&&!size&&!total);
 return 1;
}
BOOL WinHttpReceiveResponse(HANDLE h,void *p){return 1;}
BOOL WinHttpQueryHeaders(HANDLE h,DWORD key,const WCHAR *header,void *buffer,DWORD *len,DWORD *index){
 if(key==(19u|0x20000000u)){*(DWORD*)buffer=http;return 1;}
 const WCHAR *s=key==36?L"3.5":key==11?L"DATE":L"max-age=60";int n=0;
 while(*s)((WCHAR*)buffer)[n++]=*s++;
 *len=2*n;return 1;
}
BOOL WinHttpReadData(HANDLE h,void *data,DWORD n,DWORD *received){
 if(postSeen){
  const char *body="{\"id\":\"1234567890123456789\"}";
  if(readOnce++){*received=0;return 1;}
  assert(n>=strlen(body));memcpy(data,body,strlen(body));*received=strlen(body);return 1;
 }
 if(large){*received=n;return 1;}
 if(readOnce++){*received=0;return 1;}
 memcpy(data,"{\"data\":1}",10);*received=10;return 1;
}
BOOL WinHttpCloseHandle(HANDLE h){return 1;}
int main(void){
 const char *normal="https://discord.com/api/webhooks/123456789012345678/ABCDEFGHIJKLMNOPQRSTUVWXYZabcdef_123";
 const char *versioned="https://discord.com/api/v10/webhooks/123456789012345678/ABCDEFGHIJKLMNOPQRSTUVWXYZabcdef_123?wait=true";
 const char *bad[]={"","http://discord.com/api/webhooks/123456789012345678/ABCDEFGHIJKLMNOPQRSTUVWXYZabcdef_123",
 "https://discord.com.example.invalid/api/webhooks/123456789012345678/ABCDEFGHIJKLMNOPQRSTUVWXYZabcdef_123",
 "https://discord.com/api/webhooks/123456789012345678/ABCDEFGHIJKLMNOPQRSTUVWXYZabcdef_123?wait=false",
 "https://discord.com/api/webhooks/123456789012345678/ABCDEFGHIJKLMNOPQRSTUVWXYZabcdef_123\r\n",
 "https://discord.com/api/webhooks/123456789012345678/ABCDEFGHIJKLMNOPQRSTUVWXYZabcdef_123/..","https://discord.com/api/webhooks/1234/a"};
 for(unsigned i=0;i<sizeof bad/sizeof *bad;i++){discordSend(0,bad[i],"{}");assert(answered==400&&!opens);}
 feedRoute(0,"/feed/nj-Currency?anything");assert(answered==404&&!opens);
 http=200;feedRoute(0,"/feed/nj-Currency");assert(answered==200&&opens==1);
 large=1;feedRoute(0,"/feed/nj-Currency");assert(answered==502&&opens==2);
 large=0;discordSend(0,normal,"{}");assert(answered==200&&opens==3);
 http=302;discordSend(0,versioned,"{}");assert(answered==502&&opens==4);
 http=429;discordSend(0,versioned,"{}");assert(answered==429&&opens==5);
 http=200;updating=1;
 updateRoute(0,"/updates/releases?user=1");assert(answered==404&&opens==5);
 updateRoute(0,"/updates/releases");assert(answered==200&&opens==6);
 updating=2;updateRoute(0,"/updates/guides");assert(answered==200&&opens==7);
 http=302;updateRoute(0,"/updates/guides");assert(answered==502&&opens==8);
 return 0;
}
