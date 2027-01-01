'use strict'
// Build a template entirely from allowlisted choices. No logger, stack traces,
// session objects, free text, environment paths or webhook access.
const BugReport=(()=>{
 const options={
  issue:['Stash scan','Profit or timer','Market prices','Strategy guide','History or backup','Discord session report','Desktop or updates','Other'],
  method:['F8 capture','File import','Paste','Batch snapshot','Manual entry','Not applicable'],
  tab:['Not applicable','Currency','Currency flexible slots','Fragments','Delirium','Expedition','Ritual','Abyss','Normal 12 × 12','Quad 24 × 24','Custom'],
  symptom:['Count was missed','Wrong count or item','Unexpected total','Screen did not update','Action failed','App stopped responding','Other'],
  repeat:['Just once','Sometimes','Every time','Unsure']
 }
 function template(values,status){
  const choice=k=>options[k].includes(values[k])?values[k]:options[k][0]
  const guide=Number.isSafeInteger(status.revision)?'0.'+status.revision:'unknown'
  const screen=[status.width,status.height].every(n=>Number.isInteger(n)&&n>0&&n<=32768)?status.width+' × '+status.height+' logical pixels':'unavailable'
  const price=['Reference','Cached or incomplete','Checked'].includes(status.price)?status.price:'Unknown'
  const f8=['Ready','Paused','Checking','Queued'].includes(status.f8)?status.f8:'Unknown'
  return [
   '**Kambingan Ledger · Bug report**',
   DesktopUpdates.version+' · Windows x64 · Guides v'+guide,
   'Area · '+choice('issue'),'Observed · '+choice('symptom'),'Frequency · '+choice('repeat'),
   'Input · '+choice('method')+' · '+choice('tab'),
   'Display · '+screen,'F8 · '+f8+' · Prices · '+price,
   'Steps to reproduce · [add after pasting]',
   'Expected result · [add after pasting]'
  ].join('\n')
 }
 function open(){
  const labels={issue:'Area',method:'Input method',tab:'Stash layout',symptom:'What happened',repeat:'How often'}
  show('Report a bug',`<p>Choose what happened, then review the exact text below. Add details in Discord after pasting. Keep private screenshots, names, paths and webhook links out of public posts.</p>
    <div class="klReport">${Object.entries(options).map(([k,list])=>`<label>${labels[k]}<select id="bug-${k}">${list.map(x=>'<option>'+esc(x)+'</option>').join('')}</select></label>`).join('')}</div>
    <label>Report preview<textarea id="bugPreview" spellcheck="false" rows="11" readonly></textarea></label>
    <div class="small" role="status" id="bugStatus">No screenshots, history or logs are attached. Nothing is sent automatically.</div>
    <div class="btnrow"><a rel="noopener noreferrer" target="_blank" href="https://github.com/jsusim/Kambingan-Ledger/issues">GitHub Issues ↗</a><a rel="noopener noreferrer" target="_blank" class="klButton" href="https://discord.gg/qu4JAzJkyA">Open Discord ↗</a><button class="primary" id="bugCopy">Copy report</button></div>`,true)
  const preview=$('bugPreview'),feedback=$('bugStatus')
  function draw(){
   const badge=Companion.badge()
   preview.value=template(Object.fromEntries(Object.keys(options).map(k=>[k,$('bug-'+k).value])),{
    revision:GuideSync.status().revision,width:window.screen?.width,height:window.screen?.height,
    f8:badge==='F8 ready'?'Ready':badge==='F8 paused'?'Paused':badge.includes('queued')?'Queued':'Checking',
    price:!market.checked?'Reference':market.stale||market.warning?'Cached or incomplete':'Checked'
   })
   feedback.textContent='No screenshots, history or logs are attached. Nothing is sent automatically.'
  }
  for(const k of Object.keys(options))$('bug-'+k).onchange=draw
  draw()
  $('bugCopy').onclick=async()=>{
   try{await navigator.clipboard.writeText(preview.value);feedback.textContent='Copied. Paste into Discord or GitHub and complete the last two lines.'}
   catch{preview.focus();preview.select();feedback.textContent='Press Ctrl+C to copy the selected template.'}
  }
 }
 return {open,template}
})()
