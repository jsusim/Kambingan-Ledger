/* Private helpers for native/network.h. Only a Boolean receipt or safe
   numeric diagnostics leave this process. Never relay a returned Discord
   message, address, channel, ID, redirect target or Windows error string. */
#pragma once
static char *dcNum(char *p,DWORD v){
    if(v>=10)p=dcNum(p,v/10);
    *p++=(char)('0'+v%10);
    return p;
}
static void dcError(uintptr_t client,int status,DWORD phase,DWORD win,DWORD http,DWORD api){
    char out[112],*p=out;
#define DC_PUT(s) do{const char *v=(s);while(*v)*p++=*v++;}while(0)
    DC_PUT("{\"ok\":false,\"phase\":");p=dcNum(p,phase);
    DC_PUT(",\"win\":");p=dcNum(p,win);
    DC_PUT(",\"http\":");p=dcNum(p,http);
    DC_PUT(",\"api\":");p=dcNum(p,api);
    *p++='}';
#undef DC_PUT
    answer(client,status,"application/json",out,p-out);
}
static int dcSpace(char c){return c==' '||c=='\r'||c=='\n'||c=='\t';}
static size_t dcSkip(const char *buf,size_t n,size_t i){
    while(i<n&&dcSpace(buf[i]))i++;
    return i;
}
/* Inspect top-level fields only. A nested author ID or an ID in the
   quoted embed text cannot stand in for the created message's ID. */
static DWORD dcField(const char *s,size_t n,int success){
    size_t i=dcSkip(s,n,0);
    if(i==n||s[i++]!='{')return 0;
    int depth=1;
    DWORD result=0;
    while(i<n){
        char ch=s[i++];
        if(ch=='{'||ch=='[')depth++;
        else if(ch=='}'||ch==']'){
            if(!--depth)return ch=='}'&&dcSkip(s,n,i)==n?result:0;
        }else if(ch=='"'){
            size_t key=i;
            while(i<n&&s[i]!='"'){
                if(s[i]=='\\'&&++i==n)return 0;
                if((unsigned char)s[i]<32)return 0;
                ++i;
            }
            if(i==n)return 0;
            size_t size=i++-key;
            if(depth!=1)continue;
            if(success){
                if(size!=2||s[key]!='i'||s[key+1]!='d')continue;
            }else if(size!=4||s[key]!='c'||s[key+1]!='o'||s[key+2]!='d'||s[key+3]!='e')continue;
            size_t p=dcSkip(s,n,i);
            if(p>=n||s[p++]!=':')continue;
            p=dcSkip(s,n,p);
            if(success&&(p==n||s[p++]!='"'))return 0;
            size_t a=p;
            DWORD value=0;
            while(p<n&&s[p]>='0'&&s[p]<='9'){
                if(!success&&p-a<6)value=value*10+(DWORD)(s[p]-'0');
                ++p;
            }
            if(a==p||s[a]=='0'||result)return 0;
            if(success){
                if(p-a<15||p-a>20||p==n||s[p++]!='"')return 0;
                value=1;
            }else if(p-a>6)return 0;
            p=dcSkip(s,n,p);
            if(p>=n||(s[p]!=','&&s[p]!='}'))return 0;
            result=value;i=p;
        }
    }
    return 0;
}
static void dcResponse(uintptr_t client,HANDLE req,DWORD http,uint64_t started){
    const DWORD limit=65536;
    int success=http==200;
    DWORD field=0,error=0,used=0;
    if(success||http==400||http==401||http==403||http==404){
        char *bytes=HeapAlloc(GetProcessHeap(),0,limit);
        if(bytes){
            while(used<limit&&GetTickCount64()-started<24000){
                DWORD count=0;
                if(!WinHttpReadData(req,bytes+used,limit-used,&count)){error=GetLastError();break;}
                if(!count){field=dcField(bytes,used,success);break;}
                used+=count;
            }
            volatile char *privateBytes=bytes;
            while(used)privateBytes[--used]=0;
            HeapFree(GetProcessHeap(),0,bytes);
        }
    }
    if(success&&field){
        static const char accepted[]="{\"ok\":true,\"id\":true}";
        answer(client,200,"application/json",accepted,sizeof accepted-1);
    }else{
        int local=http==400||http==401||http==403||http==404?(int)http:502;
        dcError(client,local,4,error,http,success?0:field);
    }
}
