#include "platform.h"
#include "bundle.h"
#include "server.h"
#include "network.h"
#include "storage.h"
#include "hotkey.h"
#include "community.h"
#include "ollama.h"
#include "research.h"
extern BOOL PostMessageW(HWND,UINT,WPARAM,LPARAM);
extern LONG CoInitializeEx(void*,DWORD);
extern void CoUninitialize(void);

static void route(uintptr_t c,const char *method,const char *path,char *body,size_t n){
 if(klEqual(method,"GET")){
  if(klEqual(path,"/")){answer(c,200,"text/html; charset=utf-8",klHtml,sizeof(klHtml)-1);return;}
  if(klEqual(path,"/community")||klPrefix(path,"/community/"))return communityRead(c,path);
  if(klEqual(path,"/ai/cache"))return klReadState(c,5,0);
  if(klEqual(path,"/ai/models"))return aiModels(c);
  if(klPrefix(path,"/updates/"))return updateRoute(c,path);
  if(klEqual(path,"/backups"))return klBackups(c);
  if(klPrefix(path,"/backup?id="))return klBackupRead(c,klNumber(path+11));
  if(klEqual(path,"/state"))return klReadState(c,0,0);
  if(klPrefix(path,"/older?step="))return klReadState(c,0,klNumber(path+12));
  if(klEqual(path,"/quotes"))return klReadState(c,1,0);
  if(klEqual(path,"/guides"))return klReadState(c,3,0);
  if(klEqual(path,"/hook"))return klReadState(c,2,0);
  if(klEqual(path,"/hotkey")||klPrefix(path,"/capture?id="))return hotRoute(c,path,body);
  if(klPrefix(path,"/feed/"))return feedRoute(c,path);
 }else if(klEqual(method,"POST")){
  if(klEqual(path,"/community"))return communityPost(c,body,n);
  if(klPrefix(path,"/backup?rev="))return klResult(c,klBeforeRestore(klNumber(path+12)));
  if(klEqual(path,"/updates/notice")){
   if(n!=1||body[0]!='1')return klResult(c,400);
   return klResult(c,hkTray.window&&PostMessageW(hkTray.window,hkUpdate,0,0)?200:503);
  }
  if(klEqual(path,"/ack"))return hotRoute(c,path,body);
  if(klEqual(path,"/hook"))return klSetHook(c,body,n);
  if(klEqual(path,"/once")||klEqual(path,"/post"))return klSend(c,klEqual(path,"/once"),body,n);
  if(klEqual(path,"/research"))return researchFetch(c,body,n);
  if(klEqual(path,"/ai/analyze"))return aiAnalyze(c,body,n);
  if(klEqual(path,"/guides")||klEqual(path,"/ai/cache")){
   if(n<2||n>1048576||body[0]!='{'||body[n-1]!='}')return klResult(c,400);
   return klResult(c,klWrite(klEqual(path,"/guides")?3:5,0,body,(int)n));
  }
  int quotes=klEqual(path,"/quotes");
  if(quotes||klPrefix(path,"/save?rev=")){
   int rev=quotes?0:klNumber(path+10);
   if(rev<0||n<2||body[0]!='{'||body[n-1]!='}'){klResult(c,400);return;}
   return klResult(c,klWrite(quotes,rev,body,n));
  }
 }
 klResult(c,404);
}
static void fatal(const WCHAR *msg){MessageBoxW(0,msg,L"Kambingan Ledger",0x10);ExitProcess(1);}
void start(void){
 HANDLE single=CreateMutexW(0,0,L"Local\\KambinganLedgerDesktop01");
 if(!single)fatal(L"Windows could not open the local app lock.");
 if(GetLastError()==183){
  HWND w=FindWindowW(L"KambinganLedgerDesktopHost",0);
  if(w)PostMessageW(w,0x8002,0,0);
  else MessageBoxW(0,L"Ledger is already starting. Check the notification area.",L"Kambingan Ledger",0);
  ExitProcess(0);
 }
 if(CoInitializeEx(0,2)<0)fatal(L"Windows could not initialize the desktop interface.");
 if(!klOpen())fatal(L"Could not open the database in Local AppData. Check free space and folder permissions.");
 communityStart();
 if(!startServer())fatal(L"Could not start the local-only dashboard. Check access to the Windows loopback interface.");
 runDesktop();
 CoUninitialize();
 ExitProcess(0);
}
