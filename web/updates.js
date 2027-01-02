'use strict'
const DesktopUpdates=(()=>{
 const version='v1.4', repo='https://github.com/jsusim/Kambingan-Ledger', key='update-prefs-v1'
 const day=86400000
 // Only compare our desktop release tags. Beta 10 follows beta 9, and
 // a stable release supersedes a beta with the same base version.
 function parts(tag){
  const match=typeof tag==='string'&&/^v(\d{1,5})\.(\d{1,5})(?:\.(\d{1,5}))?(?:-beta(?:[.-]?(\d{1,5}))?)?$/.exec(tag)
  return match?[+match[1],+match[2],+(match[3]||0),tag.includes('-beta')?0:1,+(match[4]||0)]:null
 }
 function newer(a,b){
  const l=parts(a),r=parts(b)
  if(!l||!r)return false
  for(let i=0;i<l.length;i++)if(l[i]!==r[i])return l[i]>r[i]
  return false
 }
 function choose(rows,betas){
  if(!Array.isArray(rows))throw Error('Invalid release list')
  let best=''
  for(const r of rows.slice(0,30)){
   const tag=r?.tag_name
   if(!parts(tag)||r.draft||(!betas&&(r.prerelease||tag.includes('-beta')))||!newer(tag,best||version))continue
   if(!Array.isArray(r.assets)||!r.assets.some(a=>a?.state==='uploaded'&&a.size>0&&/^Kambingan-Ledger[-\w.]*-Windows-x64\.zip$/i.test(a.name)))continue
   best=tag
  }
  return best
 }
 const prefs={auto:true,tray:true,notified:'',guides:true,betas:false,latest:'',skip:'',remind:'',until:0,releaseAt:0,guideAt:0,success:0,guideSuccess:0,...get(key,{})}
 const store=()=>put(key,prefs)
 let busy=null,releaseNote='',guideNote=''
 const visible=(p,now)=>newer(p.latest,version)&&p.skip!==p.latest&&!(p.remind===p.latest&&p.until>now)&&(!p.latest.includes('-beta')||p.betas)
 const openLink=()=>`<a class="klButton" href="${repo}/releases/tag/${prefs.latest}" rel="noopener noreferrer" target="_blank">View update ↗</a>`
 // Never forward GitHub text or links to Windows. Manual checks already show
 // results in the dialog. The banner works even if Windows suppresses a toast.
 async function notifyWindows(manual){
  const tag=prefs.latest
  if(manual||!prefs.auto||!prefs.tray||prefs.notified===tag||!visible(prefs,Date.now()))return
  try{
   const result=await desktopPost('/updates/notice','1')
   if(result.ok&&prefs.latest===tag&&visible(prefs,Date.now()))prefs.notified=tag
  }catch{/* The release check itself succeeded. */}
 }
 let rendered=null
 function announcement(){
  const node=$('releaseNotice')
  const tag=visible(prefs,Date.now())?prefs.latest:''
  if(tag===rendered)return
  rendered=tag
  const badge=$('versionBadge')
  badge.className='link'+(tag?' klNewRelease':'')
  badge.textContent='Desktop '+version+' · '+(tag?'Update available '+tag:'Updates')
  node.hidden=!tag
  node.innerHTML=node.hidden?'':`<div class="klBanner"><div><b>Desktop ${esc(prefs.latest)} is available</b><div class="small">Optional download on GitHub. Back up history and exit from the tray before replacing Ledger.</div></div><div class="hl">${openLink()}<button data-action="deferRelease">Remind tomorrow</button><button class="link" data-action="skipRelease">Skip version</button></div></div>`
 }
 function dismiss(skip){
  if(!parts(prefs.latest))return
  if(skip)prefs.skip=prefs.latest
  else{prefs.remind=prefs.latest;prefs.until=Date.now()+day;prefs.notified=''}
  store();announcement()
 }
 function dialog(){
  const g=GuideSync.status(),canView=newer(prefs.latest,version)&&(!prefs.latest.includes('-beta')||prefs.betas)
  const check=(id,label,field)=>`<label><input id="${id}" type="checkbox" ${prefs[field]?'checked':''} ${busy?'disabled':''}>${label}</label>`
  const when=t=>t?'Last successful check · '+stamp(t):'No successful check yet'
  show('Desktop & guide updates',`<div class="klUpdate">
   <div class="row"><h3>Windows x64 · ${version}</h3>${canView?openLink():''}</div>
   <p>${esc(releaseNote|| (canView?'Available · '+prefs.latest:'Checks for public Windows ZIPs on GitHub.'))}</p>
   <small>${esc(when(prefs.success))}</small>
   <div class="desktopChecks">${check('checkDaily','Check for releases daily','auto')}${check('checkTray','Show a Windows notification when daily checks find a new release','tray')}${check('checkBetas','Include beta releases','betas')}</div>
   ${prefs.skip||prefs.remind?'<button class="link" id="resetRelease">Clear skipped and postponed versions</button>':''}
   <p class="small">Updates are optional. Review the release, back up History, exit from the tray and extract the new ZIP. Ledger never installs a release for you.</p>
   <h3 class="sep">Reviewed strategies · v0.${g.revision}</h3>
   <p>${esc(g.source)} · ${g.count} guides · ${esc(g.date)}</p>
   <p>${esc(guideNote||'Newer compatible guide data can replace these defaults. The bundled guides work offline.')}</p>
   <small>${esc(when(prefs.guideSuccess))}</small>
   <div class="desktopChecks">${check('dailyGuides','Check for reviewed guide data every 12 hours','guides')}</div>
   <p class="small">Checks run while this dashboard is open and catch up on launch. Only public GitHub files are requested. Community source checks have separate settings under Strategies.</p>
   <div class="btnrow"><a target="_blank" rel="noopener noreferrer" href="${repo}/releases">Releases ↗</a><button class="primary" id="checkBoth" ${busy?'disabled':''}>${busy?'Checking…':'Check both now'}</button></div>
  </div>`)
  for(const [id,field] of [['checkDaily','auto'],['checkTray','tray'],['checkBetas','betas'],['dailyGuides','guides']]){
   $(id).onchange=e=>{
    prefs[field]=e.target.checked
    if(field==='betas'){prefs.latest='';prefs.releaseAt=0;releaseNote='Check again to apply the new release filter.'}
    store();announcement();dialog()
   }
  }
  if($('resetRelease'))$('resetRelease').onclick=()=>{prefs.remind=prefs.skip='';store();announcement();dialog()}
  $('checkBoth').onclick=()=>run(true)
 }
 function run(manual=false){
  if(busy)return busy
  const now=Date.now(),due=(t,gap)=>!t||now<t||now-t>=gap
  const app=manual||prefs.auto&&due(prefs.releaseAt,day)
  const guides=manual||prefs.guides&&due(prefs.guideAt,day/2)
  announcement()
  if(!app&&!guides)return
  const jobs=[]
  if(app){
   prefs.releaseAt=now
   jobs.push((async()=>{
    try{
     const r=await desktopRequest('/updates/releases')
     if(!r.ok)throw Error()
     prefs.latest=choose(await r.json(),prefs.betas)
     prefs.success=Date.now()
     announcement()
     await notifyWindows(manual)
     releaseNote=prefs.latest?'Available · '+prefs.latest:'No newer compatible Windows release found.'
    }catch{releaseNote='Couldn’t check GitHub. The last successful result is kept.'}
   })())
  }
  if(guides){
   prefs.guideAt=now
   jobs.push((async()=>{
    try{
     const result=await GuideSync.refresh()
     guideNote=result.message
     if(result.ok)prefs.guideSuccess=Date.now()

    }catch{guideNote='Guide check unavailable. Your current guides are still in use.'}
   })())
  }
  busy=Promise.all(jobs).finally(()=>{
   busy=null;store();announcement()
   if($('modal').open&&$('checkBoth'))dialog()
  })
  if($('modal').open&&$('checkBoth'))dialog()
  return busy
 }
 function init(){
  announcement()
  setTimeout(()=>run(),5000)
  setInterval(()=>run(),900000)
 }
 return {init,dialog,run,version,dismiss,choose,newer,visible}
})()
