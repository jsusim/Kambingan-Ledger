'use strict'
const SessionPause=(()=>{
 const {valid,finish,limit}=PauseIntervals
 const paused=s=>Array.isArray(s.pauses)&&s.pauses.at(-1)?.[1]===null
 // Commit once per user action. A running display clock never triggers a save.
 function change(s,action,now=Date.now()){
  if(action==='reset'){delete s.pauses;return ''}
  if(!valid(s))return 'Reset breaks before recording another one.'
  const pair=s.pauses?.at(-1)
  if(action==='undo'&&pair){
   s.pauses.pop()
   if(!s.pauses.length)delete s.pauses
   return ''
  }
  if(action==='resume'&&paused(s)){
   if(now<pair[0])return 'Check your PC clock or undo the break.'
   if(now===pair[0])return change(s,'undo')
   pair[1]=now
   return ''
  }
  if(action!=='pause'||paused(s))return 'Check the current timer and try again.'
  if(!s.frames.length)return 'Capture a starting balance first.'
  if(s.frames.some(f=>f.t>now)||pair?.[1]>now)return 'Check the capture times and your PC clock first.'
  if(s.pauses?.length>=limit)return 'Break limit reached. Finish this run before starting another.'
  s.pauses??=[]
  s.pauses.push([now,null])
  return ''
 }
 function panel(s,r){
  if(!valid(s))return '<div class="notice">Break times need review. Only elapsed rates are available. <button data-session-clock="reset">Reset breaks</button></div>'
  const pair=s.pauses?.at(-1),onBreak=paused(s)
  const status=onBreak
   ?`Paused for <span id="breakTimer" data-from="${pair[0]}">${elapsed(Math.max(0,Date.now()-pair[0]))}</span>`
   :pair&&pair[1]>=r.end?'Break recorded':'Session timer'
  const tip=onBreak?'Resume before scanning again. F8 stays available.'
   :pair&&pair[1]>=r.end?'Scan again to measure active time after this break.'
   :'Main Div/h includes breaks. Active Div/h removes breaks between scans.'
  const time=r.pausedMs?`<div class="small break-summary">Through last scan &nbsp;·&nbsp; ${elapsed(r.activeMs)} active &nbsp;·&nbsp; ${elapsed(r.pausedMs)} paused${r.activeRate!=null?` &nbsp;·&nbsp; <b>${fmt(r.activeRate)} net div/active hour</b>`:''}</div>`:''
  return `<div class="panel row break-panel${onBreak?' on-break':''}">
    <div><b>${status}</b><div class="small">${tip}</div>${time}
    ${r.pauseWarning?`<div class="small gold">${esc(r.pauseWarning)} Active rate unavailable.</div>`:''}</div>
    <div class="hl">${pair?'<button class="link" data-session-clock="undo">Undo last break</button>':''}
    <button id="toggleSessionPause" class="${onBreak?'primary':''}" data-session-clock="${onBreak?'resume':'pause'}">${onBreak?'Resume timer':'Pause timer'}</button></div></div>`
 }
 if(typeof document!=='undefined'){
  document.addEventListener('click',e=>{
   const button=e.target.closest('button[data-session-clock]')
   if(!button||button.disabled||demo||page!=='session')return
   if(conflict)return toast('Resolve the save conflict first.')
   const action=button.dataset.sessionClock
   if((action==='undo'||action==='reset')&&!confirm('Count this time as active? All snapshots and elapsed rates will stay the same.'))return
   const error=change(data.s,action)
   if(error)return toast(error)
   save()
   $('toggleSessionPause')?.focus?.({preventScroll:true})
  })
  setInterval(()=>{
   if(document.hidden||page!=='session'||demo||!paused(data.s))return
   const timer=$('breakTimer')
   if(timer)timer.textContent=elapsed(Math.max(0,Date.now()-Number(timer.dataset.from)))
  },1000)
 }
 return {valid,paused,finish,change,panel}
})()
