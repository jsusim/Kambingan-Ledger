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
static void *klDb,*klLock;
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
static int klOpen(void){
 WCHAR path[260];DWORD n=GetEnvironmentVariableW(L"LOCALAPPDATA",path,260);
 if(n<3||n>210)return 0;
 const WCHAR *p=L"\\Kambingan Ledger";
 while(*p)path[n++]=*p++;
 path[n]=0;
 if(!CreateDirectoryW(path,0)&&GetLastError()!=183)return 0;
 p=L"\\Ledger.sqlite3";while(*p)path[n++]=*p++;
 path[n]=0;
 return !sqlite3_open16(path,&klDb)&&klSetup();
}
/* Valid revision is required for compare-and-swap. An old view can never
   replace data from a newer view. Aux keys 1..4 hold quotes, DPAPI bytes, parsed guide data and scheduler metadata. */
static int klWrite(int kind,int rev,const void *buf,int n){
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
 }else klResult(c,500);
 HeapFree(GetProcessHeap(),0,raw);
}
