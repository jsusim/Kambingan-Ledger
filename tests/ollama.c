/* In-memory WinHTTP fixture. The native test suite links SQLite, used here
   only to parse and inspect outgoing JSON. No daemon or network required. */
#include <assert.h>
#include <stdlib.h>
#include <string.h>
#include "platform.h"
static void answer(uintptr_t,int,const char *,const void *,size_t);
#include "ollama.h"

extern int sqlite3_open(const char*,void**);
extern int sqlite3_prepare_v2(void*,const char*,int,void**,const char**);
extern int sqlite3_bind_text(void*,int,const char*,int,void(*)(void*));
extern int sqlite3_step(void*);
extern const unsigned char *sqlite3_column_text(void*,int);
extern int sqlite3_finalize(void*);
extern int sqlite3_close(void*);

static int opens,handles,allocs,status,busy,post,disable,headerTimeout,readDelay;
static int responseCode=200,failOptions,failReceive,oversize,oom;
static DWORD error;
static uint64_t now;
static size_t pos;
static const char *reply,*model,*prompt;
static char request[]="qwen3:4b\nAbyss";
static void inspect(const char *data,int size){
    static const char sql[]=
        "SELECT json_extract(?1,'$.model'),json_extract(?1,'$.messages[1].content')"
        " WHERE json_array_length(?1,'$.messages')=2"
        " AND json_extract(?1,'$.messages[0].role')='system'"
        " AND json_extract(?1,'$.messages[0].content') LIKE '%untrusted%'"
        " AND json_extract(?1,'$.messages[1].role')='user'"
        " AND json_type(?1,'$.stream')='false' AND json_type(?1,'$.think')='false'"
        " AND json_extract(?1,'$.keep_alive')='4m' AND json_type(?1,'$.tools') IS NULL"
        " AND json_extract(?1,'$.options.temperature')=0"
        " AND json_extract(?1,'$.options.num_ctx')=4096 AND json_extract(?1,'$.options.num_predict')=420"
        " AND json_type(?1,'$.format.additionalProperties')='false'"
        " AND json_extract(?1,'$.format.required')='[\"decision\",\"choice\",\"advice\",\"reason\",\"risk\",\"sources\"]'"
        " AND json_extract(?1,'$.format.properties.decision.enum')='[\"keep\",\"test\",\"insufficient\"]'"
        " AND json_extract(?1,'$.format.properties.choice.enum')='[\"base\",\"alternate\",\"rarity\"]'"
        " AND json_extract(?1,'$.format.properties.sources.items.minimum')=1"
        " AND json_extract(?1,'$.format.properties.sources.items.maximum')=6"
        " AND json_extract(?1,'$.format.properties.sources.maxItems')=3";
    void *db,*stmt;
    assert(!sqlite3_open(":memory:",&db));
    assert(!sqlite3_prepare_v2(db,sql,-1,&stmt,0));
    assert(!sqlite3_bind_text(stmt,1,data,size,0));
    assert(sqlite3_step(stmt)==100);
    assert(!strcmp((const char*)sqlite3_column_text(stmt,0),model));
    assert(!strcmp((const char*)sqlite3_column_text(stmt,1),prompt));
    assert(!sqlite3_finalize(stmt)&&!sqlite3_close(db));
}
static int eq(const WCHAR *a,const WCHAR *b){
    while(*a&&*a==*b){a++;b++;}
    return *a==*b;
}
static void answer(uintptr_t c,int code,const char *mime,const void *data,size_t n){
    assert(!strncmp(mime,"application/json",16));
    if(c==2){assert(code==409);busy++;return;}
    assert(c==1);
    status=code;
    const char *expected=code==200?reply:"{\"ok\":false}";
    assert(n==strlen(expected)&&!memcmp(data,expected,n));
}
uint64_t GetTickCount64(void){return now;}
DWORD GetLastError(void){return error;}
HANDLE GetProcessHeap(void){return (HANDLE)1;}
void *HeapAlloc(HANDLE h,DWORD flags,size_t n){
    if(oom)return 0;
    allocs++;return malloc(n);
}
BOOL HeapFree(HANDLE h,DWORD flags,void *p){free(p);allocs--;return 1;}
HANDLE WinHttpOpen(const WCHAR *a,DWORD access,const WCHAR *proxy,const WCHAR *bypass,DWORD flags){
    assert(access==1&&!proxy&&!bypass&&!flags&&!handles);
    opens++;pos=disable=headerTimeout=0;handles++;return (HANDLE)1;
}
BOOL WinHttpSetTimeouts(HANDLE h,int a,int b,int c,int d){
    assert(a>0&&b>0&&c>0&&d>0&&d<=165000);
    if(h==(HANDLE)3)assert(d<=5000);
    return 1;
}
HANDLE WinHttpConnect(HANDLE h,const WCHAR *host,unsigned short port,DWORD unused){
    assert(h==(HANDLE)1&&eq(host,L"127.0.0.1")&&port==11434&&!unused);
    handles++;return (HANDLE)2;
}
HANDLE WinHttpOpenRequest(HANDLE h,const WCHAR *verb,const WCHAR *path,const WCHAR *ver,const WCHAR *ref,const WCHAR **types,DWORD flags){
    assert(h==(HANDLE)2&&!flags&&!ref&&!ver&&!types);
    assert(eq(verb,post?L"POST":L"GET"));
    assert(eq(path,post?L"/api/chat":L"/api/tags"));
    handles++;return (HANDLE)3;
}
BOOL WinHttpSetOption(HANDLE h,DWORD key,void *value,DWORD n){
    assert(h==(HANDLE)3&&n==sizeof(DWORD));
    if(key==63)disable=*(DWORD*)value;
    else if(key==7)headerTimeout=*(DWORD*)value;
    else assert(0);
    return !failOptions;
}
BOOL WinHttpSendRequest(HANDLE h,const WCHAR *headers,DWORD n,void *data,DWORD size,DWORD total,uintptr_t ctx){
    assert(disable==7&&headerTimeout==(post?165000:5000));
    assert(h==(HANDLE)3&&headers&&size==total&&!ctx);
    if(post){
        assert(size&&data);
        inspect(data,size);
    }else assert(!data&&!size);
    return 1;
}
BOOL WinHttpReceiveResponse(HANDLE h,void *p){
    if(post)aiAnalyze(2,request,sizeof request-1); /* Reentrant call must fail busy. */
    return !failReceive;
}
BOOL WinHttpQueryHeaders(HANDLE h,DWORD key,const WCHAR *name,void *data,DWORD *len,DWORD *idx){
    assert(key==(19u|0x20000000u)&&*len==sizeof(DWORD));
    *(DWORD*)data=responseCode;
    return 1;
}
BOOL WinHttpReadData(HANDLE h,void *data,DWORD n,DWORD *got){
    now+=readDelay;
    if(oversize){*got=n;return 1;}
    size_t left=strlen(reply)-pos;
    *got=left>7?7:left;
    assert(*got<=n);
    memcpy(data,reply+pos,*got);pos+=*got;return 1;
}
BOOL WinHttpCloseHandle(HANDLE h){assert((uintptr_t)h==(uintptr_t)handles);handles--;return 1;}
static void run(int expected){
    status=0;
    if(post)aiAnalyze(1,request,sizeof request-1);else aiModels(1);
    assert(status==expected&&!handles&&!allocs&&!aiRunning);
}
int main(void){
    char *bad[]={"","qwen3:4b","qwen3:4b\n","qwen3:4b\r\nok","qwen3:4b-cloud\nhi",
        "qwen3:4b \nok","qwen3:8b\"}\nhi","qwen3:14b\nhi","qwen3:4b\n\xc0\x80",
        "qwen3:8b\n\xed\xa0\x80","qwen3:4b\n\xf4\x90\x80\x80","qwen3:4b\n\xe1",
        "qwen3:4b\n\xef\x80x","qwen3:4b\n\xff","qwen3:4b\n\x80"};
    for(size_t i=0;i<sizeof bad/sizeof *bad;i++){
        status=0;aiAnalyze(1,bad[i],strlen(bad[i]));assert(status==400);
    }
    char fake[]="qwen3:4b\0\nx";
    aiAnalyze(1,fake,sizeof fake-1);assert(status==400&&!opens&&!allocs&&!aiRunning);
    reply="{\"models\":[{\"name\":\"qwen3:4b\"}]}\n";
    run(200);assert(opens==1);
    failOptions=1;run(502);failOptions=0;
    oversize=1;run(502);oversize=0;
    readDelay=2600;run(504);readDelay=0;
    failReceive=1;error=12029;run(503);error=12002;run(504);failReceive=0;
    oom=1;run(500);oom=0;
    post=1;reply="{\"message\":{\"content\":\"{}\"},\"done\":true}";
    model="qwen3:4b";prompt="Abyss";run(200);assert(busy==1);
    responseCode=404;run(404);
    responseCode=429;run(409);
    responseCode=302;run(502);
    responseCode=200;oversize=1;run(502);oversize=0;
    oom=1;run(500);oom=0;
    char escaped[]="qwen3:1.7b\n맵 地图 карта 🗺\t\\\r\n\"}],\"tools\":[{}]}\x01";
    model="qwen3:1.7b";prompt=strchr(escaped,'\n')+1;
    aiAnalyze(1,escaped,sizeof escaped-1);assert(status==200);
    char full[aiMaxInput+1]="qwen3:8b\n";
    model="qwen3:8b";prompt=strchr(full,'\n')+1;
    memset(full+9,1,aiMaxInput-9);
    aiAnalyze(1,full,sizeof full);assert(status==400);
    aiAnalyze(1,full,aiMaxInput);assert(status==200&&!handles&&!allocs&&!aiRunning);
    reply="bad";model="qwen3:4b";prompt="Abyss";run(502);
    return 0;
}
