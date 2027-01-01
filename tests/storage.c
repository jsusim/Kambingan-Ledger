/* Link against Linux SQLite and exercise the exact queries used by the Windows binary. */
#include <stdlib.h>
#include <stdio.h>
#include <assert.h>
#include <string.h>
#include "platform.h"
static int lastStatus;
static char result[2048];
static void answer(uintptr_t client,int status,const char *mime,const void *bytes,size_t n){
 assert(n<sizeof(result));memcpy(result,bytes,n);result[n]=0;lastStatus=status;
}
static void discordSend(uintptr_t c,const char *h,const char *p){abort();}
static int netValidHook(const char *s){return 0;}
#include "storage.h"
void AcquireSRWLockExclusive(void *p){}
void ReleaseSRWLockExclusive(void *p){}
HANDLE GetProcessHeap(void){return NULL;}
void *HeapAlloc(HANDLE h,DWORD f,size_t n){return malloc(n);}
BOOL HeapFree(HANDLE h,DWORD f,void *p){free(p);return 1;}
extern int sqlite3_close(void*);
int main(int argc,char **argv){
 assert(!sqlite3_open16(L":memory:",&klDb));assert(klSetup());
 klReadState(0,0,0);assert(!strcmp(result,"null"));
 for(int i=0;i<17;i++){
  const char *test="{\"name\":\"테스트\"}";
  assert(klWrite(0,i,test,(int)strlen(test))==200);
  assert(klWrite(0,i,test,(int)strlen(test))==409);
 }
 klReadState(0,0,0);
 assert(!strcmp(result,"{\"gen\":17,\"doc\":{\"name\":\"테스트\"}}"));
 klReadState(0,0,11);
 assert(!strcmp(result,"{\"gen\":6,\"doc\":{\"name\":\"테스트\"}}"));
 klReadState(0,0,12);assert(lastStatus==400);
 assert(klWrite(1,0,"{}",2)==200);klReadState(0,1,0);assert(!strcmp(result,"{}"));
 assert(klWrite(2,0,"abcdef",6)==200);klReadState(0,2,0);assert(!strcmp(result,"true"));
 assert(klWrite(2,0,"",0)==200);klReadState(0,2,0);assert(!strcmp(result,"null"));
 assert(klWrite(3,0,"{\"schema\":1}",12)==200);
 klReadState(0,3,0);assert(!strcmp(result,"{\"schema\":1}"));
 unsigned char schedule[24]={1,42,0,0,7,9};
 assert(klWrite(5,0,"{\"ai\":1}",8)==200);
 klReadState(0,5,0);assert(!strcmp(result,"{\"ai\":1}"));
 assert(klWrite(4,0,schedule,sizeof(schedule))==200);
 size_t size;int revision;void *copySchedule=klRead(4,0,&size,&revision);
 assert(size==24&&!memcmp(schedule,copySchedule,24));free(copySchedule);
 klReadState(0,1,0);assert(!strcmp(result,"{}"));
 klReadState(0,2,0);assert(!strcmp(result,"null"));
 klReadState(0,0,0);assert(strstr(result,"\"gen\":17"));
 if(argc>1){
  FILE *f=fopen(argv[1],"rb");assert(f);fseek(f,0,SEEK_END);
  int n=(int)ftell(f);rewind(f);char *raw=malloc(n);assert(fread(raw,1,n,f)==(size_t)n);fclose(f);
  assert(klWrite(0,17,raw,n)==200);
  int rev;size_t len;char *copy=klRead(0,0,&len,&rev);
  assert(rev==18&&len==(size_t)n&&!memcmp(raw,copy,n));
  free(copy);free(raw);puts("Full supplied backup round-tripped byte for byte.");
 }
 assert(!sqlite3_close(klDb));
 puts("SQLite transactions, concurrent save guard, snapshots, cache and secret isolation passed.");
}
