/* Link against Linux SQLite and exercise the exact queries used by the Windows binary. */
#include <stdlib.h>
#include <stdio.h>
#include <unistd.h>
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
extern int sqlite3_open(const char*,void**);
static void testArchives(void){
 char file[]=".ledger-backup-test-XXXXXX";
 int fd=mkstemp(file);assert(fd>=0&&!close(fd));
 assert(!sqlite3_open(file,&klArchive));
 klArchiveReady=klArchiveSetup();assert(klArchiveReady);
 klBackups(0);assert(lastStatus==200&&!strcmp(result,"[]"));
 klBackupRead(0,0);assert(lastStatus==400);
 klBackupRead(0,1);assert(lastStatus==404);
 assert(klBeforeRestore(-1)==400&&klBeforeRestore(0)==200&&klBeforeRestore(1)==409);
 /* Simulate a v1.2 launch then an upgrade with a full/unwritable disk. */
 const char doc[]="{\"data\":{\"old\":true},\"name\":\"테스트\"}";
 assert(klWrite(0,0,doc,sizeof doc-1)==200);
 assert(klWrite(2,0,"dummy-protected-value",21)==200);
 assert(!sqlite3_exec(klArchive,"PRAGMA query_only=ON",0,0,0));
 klUpgradeBlocked=!klMarkUpgrade(KL_STORAGE_RELEASE);assert(klUpgradeBlocked);
 klReadState(0,0,0);assert(strstr(result,"\"backupBlocked\":true")&&strstr(result,doc));
 assert(klWrite(0,1,"{}",2)==500&&klBeforeRestore(1)==500);
 klBackups(0);assert(lastStatus==200&&!strcmp(result,"[]"));
 assert(!sqlite3_exec(klArchive,"PRAGMA query_only=OFF",0,0,0));
 klUpgradeBlocked=!klMarkUpgrade(KL_STORAGE_RELEASE);assert(!klUpgradeBlocked);
 klReadState(0,0,0);assert(!strstr(result,"backupBlocked"));
 /* Beta 3 -> v1.3. The same committed revision is already archived.
    Reopening on v1.3 must not add a second copy or reset any settings. */
 assert(KL_STORAGE_RELEASE>10302);
 assert(klSql("PRAGMA user_version=10302"));
 assert(klMarkUpgrade(KL_STORAGE_RELEASE));
 assert(!klMarkUpgrade(10302));
 klReadState(0,0,0);assert(strstr(result,doc));
 klReadState(0,2,0);assert(!strcmp(result,"true"));
 /* Actual close and reopen, with the SQL trigger already installed. */
 assert(!sqlite3_close(klArchive));klArchive=0;
 assert(!sqlite3_open(file,&klArchive)&&klArchiveSetup());
 klBackups(0);assert(lastStatus==200&&!strncmp(result,"[[1,1,",6)&&strstr(result,",1]]"));
 klBackupRead(0,1);assert(lastStatus==200&&!strcmp(result,doc));
 assert(!strstr(result,"dummy-protected-value"));
 /* Simulate the power going out between the copy and the version change. */
 assert(klSql("PRAGMA user_version=0"));assert(klMarkUpgrade(KL_STORAGE_RELEASE));
 assert(klBeforeRestore(0)==409&&klBeforeRestore(2)==409);
 klBackupRead(0,2);assert(lastStatus==404);
 for(int i=1;i<=16;i++)assert(klWrite(0,i,"{}",2)==200);
 assert(klMarkUpgrade(KL_STORAGE_RELEASE)); /* restart, no duplicate */
 klBackupRead(0,2);assert(lastStatus==404);
 klBackupRead(0,1);assert(lastStatus==200&&!strcmp(result,doc));
 klReadState(0,0,11);assert(!strstr(result,doc));
 assert(klBeforeRestore(17)==200&&klBeforeRestore(17)==200);
 klBackupRead(0,2);assert(lastStatus==200&&!strcmp(result,"{}"));
 klBackupRead(0,3);assert(lastStatus==404);
 for(int i=18;i<=26;i++){
  assert(klWrite(0,i-1,"{}",2)==200);
  assert(klBeforeRestore(i)==200);
 }
 /* A stream of restores may evict old restores but never an upgrade. */
 klBackupRead(0,1);assert(lastStatus==200&&!strcmp(result,doc));
 klBackupRead(0,3);assert(lastStatus==404);
 klBackupRead(0,4);assert(lastStatus==200);
 for(int i=1;i<=4;i++){
  assert(klWrite(0,25+i,"{}",2)==200);
  assert(klMarkUpgrade(KL_STORAGE_RELEASE+i));
 }
 klBackupRead(0,1);assert(lastStatus==404);
 klBackupRead(0,4);assert(lastStatus==200);
 klBackups(0);assert(lastStatus==200&&!strncmp(result,"[[15,1,",7)&&strstr(result,",19]]"));
 assert(!klMarkUpgrade(KL_STORAGE_RELEASE)); /* Older binary cannot overwrite a newer schema. */
 klArchiveReady=0;
 assert(klBeforeRestore(30)==500);
 klBackups(0);assert(lastStatus==500);
 klBackupRead(0,4);assert(lastStatus==500);
 klArchiveReady=1;
 assert(!sqlite3_close(klDb));assert(!sqlite3_open16(L":memory:",&klDb)&&klSetup());
 assert(klMarkUpgrade(KL_STORAGE_RELEASE)); /* App reinstalled with an empty primary */
 klBackupRead(0,4);assert(lastStatus==200);
 assert(!sqlite3_close(klArchive)&&!remove(file));klArchive=0;klArchiveReady=0;
 puts("Pre-upgrade and restore backups, crash retry, retention, blocked saves and isolation passed.");
}
int main(int argc,char **argv){
 assert(!sqlite3_open16(L":memory:",&klDb));assert(klSetup());
 testArchives();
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
