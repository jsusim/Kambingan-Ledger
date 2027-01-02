/* One private database per Windows user. Reads and updates are serialized.
   Keep previous committed states. Never put credentials into a state or export. */
#pragma once
extern int sqlite3_open16(const void*,void**);
extern int sqlite3_exec(void*,const char*,void*,void*,void*);
extern int sqlite3_prepare_v2(void*,const char*,int,void**,const char**);
extern int sqlite3_step(void*);
extern int sqlite3_finalize(void*);
extern int sqlite3_bind_blob(void*,int,const void*,int,void*);
extern int sqlite3_bind_int(void*,int,int);
extern int sqlite3_column_int(void*,int);
extern const void *sqlite3_column_blob(void*,int);
extern int sqlite3_column_bytes(void*,int);
extern int sqlite3_changes(void*);
extern DWORD GetEnvironmentVariableW(const WCHAR*,WCHAR*,DWORD);
extern BOOL CreateDirectoryW(const WCHAR*,void*);
extern void AcquireSRWLockExclusive(void*);
extern void ReleaseSRWLockExclusive(void*);
extern HANDLE GetProcessHeap(void);
extern void *HeapAlloc(HANDLE,DWORD,size_t);
extern BOOL HeapFree(HANDLE,DWORD,void*);
typedef struct {DWORD cb;unsigned char *ptr;} KlBlob;
extern BOOL CryptProtectData(KlBlob*,const WCHAR*,KlBlob*,void*,void*,DWORD,KlBlob*);
extern BOOL CryptUnprotectData(KlBlob*,WCHAR**,KlBlob*,void*,void*,DWORD,KlBlob*);
extern void *LocalFree(void*);
static void *klDb,*klLock,*klArchive;
static int klArchiveReady,klUpgradeBlocked;
static size_t klLen(const char *p){size_t n=0;while(p[n])n++;return n;}
static int klEqual(const char *a,const char *b){while(*a&&*a==*b)a++,b++;return *a==*b;}
static int klPrefix(const char *a,const char *b){while(*b)if(*a++!=*b++)return 0;return 1;}
static int klNumber(const char *s){
 if(!*s)return -1;
 int n=0;
 while(*s){if(*s<'0'||*s>'9'||n>99999999)return -1;n=10*n+(*s++-'0');}
 return n;
}
static char *klDigits(char *p,unsigned n){if(n>=10)p=klDigits(p,n/10);*p++='0'+n%10;return p;}
static int klSql(const char *sql){return sqlite3_exec(klDb,sql,0,0,0)==0;}
static int klSetup(void){
 return klSql("PRAGMA synchronous=FULL; PRAGMA secure_delete=ON; PRAGMA busy_timeout=3000;"
  "CREATE TABLE IF NOT EXISTS states(rev INTEGER PRIMARY KEY, doc BLOB NOT NULL);"
  "CREATE TABLE IF NOT EXISTS aux(k INTEGER PRIMARY KEY, val BLOB NOT NULL);"
  "CREATE TRIGGER IF NOT EXISTS trim_versions AFTER INSERT ON states BEGIN DELETE FROM states WHERE rev<=new.rev-12; END;");
}
/* The archive is deliberately independent of states and its rolling trigger.
   Copy only a committed ledger document. Credentials, feeds, and all other
   aux rows stay out of the archive. Never accept document bytes from a backup
   request. All archive operations run under klLock or before server startup. */
static int klArchiveSetup(void){
 return sqlite3_exec(klArchive,
  "PRAGMA synchronous=FULL; PRAGMA secure_delete=ON; PRAGMA busy_timeout=3000;"
  "CREATE TABLE IF NOT EXISTS copies(id INTEGER PRIMARY KEY AUTOINCREMENT,"
  " reason INTEGER NOT NULL, created INTEGER NOT NULL, rev INTEGER NOT NULL, doc BLOB NOT NULL);"
  "CREATE TRIGGER IF NOT EXISTS trim_copies AFTER INSERT ON copies BEGIN "
  " DELETE FROM copies WHERE id IN (SELECT id FROM copies WHERE reason=NEW.reason "
  " ORDER BY id DESC LIMIT -1 OFFSET CASE NEW.reason WHEN 1 THEN 4 ELSE 8 END); END;",0,0,0)==0;
}
static int klSnapshotLocked(int reason,int expected){
 void *src=0,*dst=0;int status=500;
 if(sqlite3_prepare_v2(klDb,"SELECT rev,doc FROM states ORDER BY rev DESC LIMIT 1",-1,&src,0))return 500;
 int step=sqlite3_step(src);
 if(step==101)status=expected>0?409:200; /* Empty PC, nothing to preserve. */
 if(step==100){
  int rev=sqlite3_column_int(src,0);
  const void *doc=sqlite3_column_blob(src,1);
  int n=sqlite3_column_bytes(src,1);
  if(expected>=0&&rev!=expected)status=409;
  else if(klArchiveReady&&doc&&n>0&&n<=16777216&&
    !sqlite3_prepare_v2(klArchive,
     "INSERT INTO copies(reason,created,rev,doc) SELECT ?1,CAST(strftime('%s','now') AS INTEGER),?2,?3 "
     "WHERE NOT EXISTS(SELECT 1 FROM copies WHERE id=(SELECT max(id) FROM copies WHERE reason=?1) "
     "AND rev=?2 AND doc=?3)",-1,&dst,0)&&
    !sqlite3_bind_int(dst,1,reason)&&!sqlite3_bind_int(dst,2,rev)&&
    !sqlite3_bind_blob(dst,3,doc,n,0)&&sqlite3_step(dst)==101)status=200;
 }
 /* Keep src alive until the SQLITE_STATIC binding in dst has been released. */
 if(sqlite3_finalize(dst))status=500;
 if(sqlite3_finalize(src))status=500;
 return status;
}
static int klBeforeRestore(int expected){
 if(expected<0)return 400;
 AcquireSRWLockExclusive(&klLock);
 int status=klUpgradeBlocked?500:klSnapshotLocked(2,expected);
 ReleaseSRWLockExclusive(&klLock);
 return status;
}
/* Increase for each desktop release. v1.2 and earlier have user_version 0.
   Commit the independent archive first. A crash before the marker commits
   simply retries the same idempotent snapshot on the next launch. */
#define KL_STORAGE_RELEASE 10400
static int klMarkUpgrade(int version){
 void *st=0;int prior=-1,ok=0;
 if(!klSql("BEGIN IMMEDIATE"))return 0;
 if(!sqlite3_prepare_v2(klDb,"PRAGMA user_version",-1,&st,0)&&sqlite3_step(st)==100)
  prior=sqlite3_column_int(st,0);
 if(!sqlite3_finalize(st)&&prior>=0){
  if(prior==version)ok=1;
  else if(prior<version&&klSnapshotLocked(1,-1)==200){
   char set[48]="PRAGMA user_version=";
   *klDigits(set+klLen(set),(unsigned)version)=0;
   ok=klSql(set);
  }
 }
 if(ok&&klSql("COMMIT"))return 1;
 klSql("ROLLBACK");return 0;
}
static int klOpen(void){
 WCHAR path[260];DWORD n=GetEnvironmentVariableW(L"LOCALAPPDATA",path,260);
 if(n<3||n>210)return 0;
 const WCHAR *p=L"\\Kambingan Ledger";
 while(*p)path[n++]=*p++;
 path[n]=0;
 if(!CreateDirectoryW(path,0)&&GetLastError()!=183)return 0;
 DWORD folder=n;
 p=L"\\Ledger.sqlite3";while(*p)path[n++]=*p++;
 path[n]=0;
 if(sqlite3_open16(path,&klDb)||!klSetup())return 0;
 n=folder;p=L"\\Backups.sqlite3";while(*p)path[n++]=*p++;
 path[n]=0;
 klArchiveReady=!sqlite3_open16(path,&klArchive)&&klArchiveSetup();
 /* Preserve read/export access even if an upgrade cannot proceed. */
 klUpgradeBlocked=!klMarkUpgrade(KL_STORAGE_RELEASE);
 return 1;
}
/* Valid revision is required for compare-and-swap. An old view can never
   replace data from a newer view. Aux keys 1..4 hold quotes, DPAPI bytes, parsed guide data and scheduler metadata. */
static int klWrite(int kind,int rev,const void *buf,int n){
 if(!kind&&klUpgradeBlocked)return 500;
 void *st=0;int rc=500;
 const char *query=kind?"INSERT OR REPLACE INTO aux(k,val) VALUES(?1,?2)":
  "INSERT INTO states(rev,doc) SELECT ?1+1,?2 WHERE ?1=COALESCE((SELECT max(rev) FROM states),0)";
 AcquireSRWLockExclusive(&klLock);
 if(!sqlite3_prepare_v2(klDb,query,-1,&st,0)&&!sqlite3_bind_int(st,1,kind?kind:rev)&&
    !sqlite3_bind_blob(st,2,buf,n,0)&&sqlite3_step(st)==101)rc=sqlite3_changes(klDb)==1?200:409;
 if(sqlite3_finalize(st)!=0)rc=500;
 ReleaseSRWLockExclusive(&klLock);
 return rc;
}
static void *klRead(int kind,int older,size_t *length,int *rev){
 void *st=0;unsigned char *out=0;*length=0;*rev=-1;
 const char *query=kind?"SELECT k,val FROM aux WHERE k=?1":"SELECT rev,doc FROM states ORDER BY rev DESC LIMIT 1 OFFSET ?1";
 AcquireSRWLockExclusive(&klLock);
 if(!sqlite3_prepare_v2(klDb,query,-1,&st,0)&&!sqlite3_bind_int(st,1,kind?kind:older)){
  int rc=sqlite3_step(st);
  if(rc==101)*rev=0;
  if(rc==100){
   const void *raw=sqlite3_column_blob(st,1);
   int n=sqlite3_column_bytes(st,1);
   if(n==0&&kind==2)*rev=0;
   else if(raw&&n>0&&n<=16777216){
    out=HeapAlloc(GetProcessHeap(),0,n+1);
    if(out){memcpy(out,raw,n);out[n]=0;*length=n;*rev=sqlite3_column_int(st,0);}
   }
  }
 }
 sqlite3_finalize(st);ReleaseSRWLockExclusive(&klLock);return out;
}
static void klJson(uintptr_t c,int status,const char *s){answer(c,status,"application/json; charset=utf-8",s,klLen(s));}
static void klResult(uintptr_t c,int status){klJson(c,status,status==200?"{\"ok\":true}":"{\"ok\":false}");}
/* List compact [id, reason, Unix seconds, revision] tuples, newest first.
   12 x (4 unsigned 32-bit values + punctuation) fit in 640 bytes. */
static void klBackups(uintptr_t c){
 char out[640],*p=out;*p++='[';
 void *st=0;int step=0;
 AcquireSRWLockExclusive(&klLock);
 if(klArchiveReady&&!sqlite3_prepare_v2(klArchive,
    "SELECT id,reason,created,rev FROM copies ORDER BY id DESC LIMIT 12",-1,&st,0)){
  while((step=sqlite3_step(st))==100){
   if(p!=out+1)*p++=',';
   *p++='[';
   for(int i=0;i<4;++i){
    if(i)*p++=',';
    p=klDigits(p,(unsigned)sqlite3_column_int(st,i));
   }
   *p++=']';
  }
 }
 if(sqlite3_finalize(st))step=0;
 ReleaseSRWLockExclusive(&klLock);
 *p++=']';*p=0;
 if(step==101)klJson(c,200,out);else klResult(c,500);
}
static void klBackupRead(uintptr_t c,int id){
 if(id<=0){klResult(c,400);return;}
 void *st=0,*copy=0;int status=500,n=0;
 AcquireSRWLockExclusive(&klLock);
 if(klArchiveReady&&!sqlite3_prepare_v2(klArchive,"SELECT doc FROM copies WHERE id=?1",-1,&st,0)&&
    !sqlite3_bind_int(st,1,id)){
  int step=sqlite3_step(st);
  if(step==101)status=404;
  if(step==100){
   const void *raw=sqlite3_column_blob(st,0);
   n=sqlite3_column_bytes(st,0);
   if(raw&&n>0&&n<=16777216&&(copy=HeapAlloc(GetProcessHeap(),0,n))){
    memcpy(copy,raw,n);status=200;
   }
  }
 }
 if(sqlite3_finalize(st))status=500;
 ReleaseSRWLockExclusive(&klLock);
 if(status==200)answer(c,200,"application/json; charset=utf-8",copy,n);
 else klResult(c,status);
 if(copy)HeapFree(GetProcessHeap(),0,copy);
}
static void klReadState(uintptr_t c,int kind,int older){
 if(older<0||older>=12){klResult(c,400);return;}
 int rev;size_t n;
 char *buf=klRead(kind,older,&n,&rev);
 if(rev<0){klResult(c,500);return;}
 if(!buf){klJson(c,200,"null");return;}
 if(kind==2)klJson(c,200,"true");
 else if(kind==1||kind==3||kind==5)answer(c,200,"application/json",buf,n);
 else{
  char *out=HeapAlloc(GetProcessHeap(),0,n+64);
  if(!out)klResult(c,500);
  else{
   memcpy(out,"{\"gen\":",7);char *p=klDigits(out+7,(unsigned)rev);
   if(klUpgradeBlocked){
    const char *flag=",\"backupBlocked\":true";while(*flag)*p++=*flag++;
   }
   memcpy(p,",\"doc\":",7);p+=7;memcpy(p,buf,n);p+=n;*p++='}';
   answer(c,200,"application/json; charset=utf-8",out,p-out);
   HeapFree(GetProcessHeap(),0,out);
  }
 }
 HeapFree(GetProcessHeap(),0,buf);
}
static void klForget(void *p,size_t n){volatile unsigned char *q=p;while(n--)*q++=0;}
static void klSetHook(uintptr_t c,char *url,size_t n){
 if(!n){klResult(c,klWrite(2,0,"",0));return;}
 if(n>400||klLen(url)!=n||!netValidHook(url)){klResult(c,400);return;}
 KlBlob in={(DWORD)n+1,(unsigned char*)url},out={0};
 int rc=500;
 if(CryptProtectData(&in,L"Kambingan Ledger",0,0,0,1,&out)){
  rc=klWrite(2,0,out.ptr,out.cb);LocalFree(out.ptr);
 }
 klForget(url,n);klResult(c,rc);
}
static void klSend(uintptr_t c,int once,char *body,size_t n){
 if(!n||n>65536||klLen(body)!=n){klResult(c,400);return;}
 if(once){
  char *p=body;while(*p&&*p!='\n')p++;
  if(*p!='\n'||p-body>400){klResult(c,400);return;}
  *p++=0;
  if(netValidHook(body)&&*p=='{')discordSend(c,body,p);
  else klResult(c,400);
  klForget(body,p-body);return;
 }
 int rev;size_t len;
 void *raw=klRead(2,0,&len,&rev);
 if(!raw){klResult(c,404);return;}
 KlBlob in={(DWORD)len,raw},out={0};
 if(CryptUnprotectData(&in,0,0,0,0,1,&out)){
  if(out.cb&&out.cb<402&&!out.ptr[out.cb-1]&&netValidHook((char*)out.ptr)&&body[0]=='{')discordSend(c,(char*)out.ptr,body);
  else klResult(c,400);
  klForget(out.ptr,out.cb);LocalFree(out.ptr);
 }else klResult(c,422); /* Saved destination cannot be unlocked on this account. */
 HeapFree(GetProcessHeap(),0,raw);
}
