// This script and the bundled tracker run inside one async function.
// Site sign-in, browser storage of runs and the folder bridge are not used.
const launchKey=/^#key=([0-9a-f]{32})$/.exec(location.hash)?.[1]
const desktopToken=launchKey||sessionStorage.getItem('kl-key')
if(!desktopToken||!/^[0-9a-f]{32}$/.test(desktopToken))throw Error('Launch KambinganLedger.exe or open Ledger from the Windows tray.')
if(launchKey){
 try{sessionStorage.setItem('kl-key',desktopToken)}catch{}
 history.replaceState(null,'','/')
}
if(navigator.locks){
 await new Promise((resolve,reject)=>navigator.locks.request('kambingan-main',{ifAvailable:true},lock=>{
  if(!lock){reject(Error('Ledger is already open. Use the first Ledger window, or close it and refresh this one.'));return}
  resolve()
  return new Promise(()=>{})
 }).catch(reject))
}
const desktopRequest=(path,options={})=>{
 if(!/^\/[a-z]/.test(path))throw Error('Invalid desktop route')
 return fetch(path,{...options,cache:'no-store',referrerPolicy:'same-origin',credentials:'omit',redirect:'error',
  signal:options.signal||AbortSignal.timeout(20000),headers:{'X-Ledger-Token':desktopToken}})
}
const desktopPost=(path,body)=>desktopRequest(path,{method:'POST',body})
async function readStore(path){
 const res=await desktopRequest(path)
 if(!res.ok)throw Error('Could not open the local database. Open Ledger from the tray and retry.')
 return res.json()
}
const [initial,cacheAtStart,hasHook]=await Promise.all([readStore('/state'),readStore('/quotes').catch(()=>null),readStore('/hook')])
let storeGen=initial?.gen||0
const desktopStore=initial?.doc||{}
const scope='desktop'
const get=(key,d)=>key==='market'?(cacheAtStart||d):(desktopStore[key]??d)
let writing=null,saveError=false,autoDirty=false
function put(key,v){
 if(key==='market'){
  desktopPost('/quotes',JSON.stringify(v)).then(r=>{if(!r.ok)throw Error()}).catch(()=>toast('New prices work for this session. Could not cache them on disk.'))
  return true
 }
 desktopStore[key]=v
 autoDirty=true
 if(loaded){clearTimeout(delayed);delayed=setTimeout(sync,100)}
 return true
}
function save(){
 rev++;dirty=true;desktopStore.data=data;autoDirty=true
 clearTimeout(delayed);delayed=setTimeout(sync,10)
 render()
}
function sync(){
 if(writing)return writing
 if(conflict)return Promise.resolve(false)
 if(!autoDirty&&!dirty)return Promise.resolve(true)
 writing=(async()=>{
  try{
   while(autoDirty||dirty){
    autoDirty=false;dirty=false;busy=true
    const body=JSON.stringify({...desktopStore,data,savedAt:Date.now()})
    const res=await desktopPost('/save?rev='+storeGen,body)
    if(res.status===409){conflict=true;throw Error('A newer save exists. Export your history before reopening.')}
    if(!res.ok)throw Error('Could not write to disk.')
    storeGen++
    saveError=false;cloud='Saved on this PC'
    if(!dirty)AutoPost.flush()
   }
   return true
  }catch{
   saveError=true;dirty=true;cloud='Save pending'
   return false
  }finally{busy=false;writing=null;render()}
 })()
 return writing
}
function resolveConflict(){backupHistory()}

