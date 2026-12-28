import {entries} from './analysis.mjs'
import {names,operator} from './parse.mjs'
import {periods,breakdown,prior,label,drops,productivity,growth} from './periods.mjs'
const $=id=>document.getElementById(id)
const fmt=(n,d=1)=>n==null?'—':n.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d})
const pct=x=>x==null?'—':'<span class="'+(x<0?'neg':'pos')+'">'+(x>0?'+':'')+fmt(x)+'%</span>'
const table=(headers,rows)=>'<table><thead><tr>'+headers.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody></table>'
const tr=(a,cls='')=>'<tr class="'+cls+'">'+a.map(v=>'<td>'+v+'</td>').join('')+'</tr>'
const palette=['#007d6d','#3961ca','#bd5616','#8b45af','#9c2c52']
let selected=['Bibiyana','Titas','Jalalabad'],ctx,summary,history,detail
export function draw(history,op){
 ctx={history,op}
 const total=+$('span').value,unit=$('measure').selectedIndex
 const end=Date.parse(history.at(-1)[0]),start=Math.max(Date.parse(history[0][0]),total?end-(total-1)*86400000:0)
 const dates=history.filter(r=>Date.parse(r[0])>=start)
 const choices=names.filter(n=>(!op||operator(n)===op)&&dates.some(r=>r[2][n]))
 selected=selected.filter(n=>choices.includes(n))
 if(!selected.length)selected=choices.slice().sort((a,b)=>(dates.at(-1)[2][b]?.[2]||0)-(dates.at(-1)[2][a]?.[2]||0)).slice(0,3)
 $('pick').innerHTML=choices.map(n=>'<button data-pick="'+n+'" aria-pressed="'+selected.includes(n)+'" style="--c:'+palette[selected.indexOf(n)]+'" '+(selected.length>=5&&!selected.includes(n)?'disabled':'')+'>'+n+'</button>').join('')
 const box=$('overlayPlot'),w=box.clientWidth,h=300
 const data=selected.map(n=>dates.map(r=>{
  const a=r[2][n]
  if(!a)return null
  return unit===1?productivity(a[2],a[0]):unit===2?growth(a[2],dates[0][2][n]?.[2]):a[2]
 }))
 const all=data.flat().filter(x=>x!=null)
 if(!all.length){box.textContent='No comparable values. Select a different field, date or metric.';$('legend').textContent='';return}
 const high=Math.max(...all),low=Math.min(...all),pad=(high-low)*.08||1
 const min=low-pad,max=high+pad,x=day=>66+(day-start)/Math.max(1,end-start)*(w-99),y=v=>12+(max-v)/(max-min)*(h-50)
 let g=''
 for(let i=0;i<=5;i++){
  const v=min+i*(max-min)/5
  g+='<path stroke="#dbe6ec" stroke-dasharray="4 4" d="M66 '+y(v)+' H'+(w-33)+'"/><text x="58" y="'+(y(v)+4)+'" text-anchor="end">'+fmt(v,max-min<5?2:1)+'</text>'
 }
 const count=Math.min(w<500?3:7,dates.length)
 for(let i=0;i<count;i++){
  const d=new Date(start+Math.round((end-start)/86400000*i/Math.max(count-1,1))*86400000)
  g+='<text x="'+x(+d)+'" y="289" text-anchor="middle">'+d.toLocaleDateString('en-GB',{month:'short',timeZone:'UTC',...(end-start>31536000000?{year:'2-digit'}:{day:'numeric'})})+'</text>'
 }
 data.forEach((line,j)=>{
  let path=''
  line.forEach((v,i)=>{
   if(v==null)return
   const day=Date.parse(dates[i][0]),cx=x(day),cy=y(v)
   const gap=line[i-1]==null||day-Date.parse(dates[i-1][0])>86400000
   path+=(gap?'M':'L')+cx+' '+cy+' '
   if(gap||line[i+1]==null||dates.length<15)g+='<circle fill="'+palette[j]+'" cx="'+cx+'" cy="'+cy+'" r="3"/>'
  })
  g+='<path d="'+path+'" fill="none" stroke="'+palette[j]+'" stroke-width="2.5" stroke-linejoin="round"/>'
 })
 box.innerHTML='<svg viewBox="0 0 '+w+' 300" font-size="12" fill="#546a7b">'+g+'<path id="marker" stroke="#748596" stroke-dasharray="4 4"/></svg>'
 function focus(i){
  const a=x(Date.parse(dates[i][0]))
  $('marker').setAttribute('d','M'+a+' 8V267')
  $('legend').innerHTML='<b>'+label(dates[i][0])+'</b>'+selected.map((n,j)=>'<span style="--c:'+palette[j]+'">'+n+' <b>'+fmt(data[j][i],unit===1?2:1)+'</b></span>').join('')
 }
 box.onpointermove=e=>{
  const at=e.clientX-box.getBoundingClientRect().left
  let nearest=0
  dates.forEach((r,i)=>{if(Math.abs(x(Date.parse(r[0]))-at)<Math.abs(x(Date.parse(dates[nearest][0]))-at))nearest=i})
  focus(nearest)
 }
 box.onpointerleave=()=>focus(dates.length-1)
 box.onpointerleave()
}
function redraw(){draw(ctx.history,ctx.op)}
$('measure').onchange=$('span').onchange=redraw
$('pick').onclick=e=>{
 const n=e.target.dataset.pick
 if(!n)return
 if(selected.includes(n)){if(selected.length>1)selected=selected.filter(v=>v!==n)}
 else if(selected.length<5)selected.push(n)
 redraw()
}
export function management(rows,op){
 const kind=$('frequency').value,old=$('cycle').value
 history=periods(rows,op,kind)
 $('cycle').replaceChildren(...history.map(p=>new Option(label(p.key),p.key)))
 if(history.some(p=>p.key===old))$('cycle').value=old
 report()
}
function clearExport(){
 const a=$('exportStatus').querySelector('a')
 if(a)URL.revokeObjectURL(a.href)
 $('exportStatus').replaceChildren()
}
function report(){
 summary=history.find(p=>p.key===$('cycle').value)
 detail=breakdown(summary,history.find(p=>p.key===prior(summary.key)))
 const p=summary
 $('reportNote').textContent=p.scope+' · '+label(p.key)+' · '+p.count+' of '+p.expected+' calendar days'+(p.count<p.expected?' (partial coverage)':'')
 $('figures').innerHTML=[['Avg gas · MMCFD',fmt(p.gas)],['Growth vs prior period',pct(p.change)],['MMCFD per well',fmt(p.prod,2)],['Condensate · BBLD',fmt(p.cond)]].map(([n,v])=>'<div>'+n+'<b>'+v+'</b></div>').join('')
 $('history').innerHTML=table(['Period','Days','Avg gas · MMCFD','Growth','Avg wells','MMCFD / well','Avg BBLD'],history.map(v=>tr(['<button class="link" data-period="'+v.key+'">'+label(v.key)+'</button>',v.count+' / '+v.expected,fmt(v.gas),pct(v.change),fmt(v.wells),fmt(v.prod,2),fmt(v.cond)],v===p?'selected':'')))
 $('basis').textContent='Growth compares average gas output with the preceding calendar '+({Daily:'day',Monthly:'month',Yearly:'year'}[p.kind])+'. Missing days are excluded. Per-well output divides total reported gas by total producing well-days. A dash indicates missing data or a zero denominator.'
 clearExport()
}
$('cycle').onchange=report
$('history').onclick=e=>{if(e.target.dataset.period){$('cycle').value=e.target.dataset.period;report()}}
for(const id of ['excel','pdf'])$(id).onclick=async()=>{
 const p=summary,f=detail,h=history
 $('excel').disabled=$('pdf').disabled=true
 clearExport()
 $('exportStatus').textContent='Preparing report…'
 try{
  const {download}=await import('./exports.mjs')
  const link=await download(id,p,f,h)
  $('exportStatus').replaceChildren('Report ready. ',link)
  link.click()
 }catch(e){console.error(e);$('exportStatus').textContent='Could not create the file. Reload and try again.'}
 finally{$('excel').disabled=$('pdf').disabled=false}
}
const threshold=$('threshold'),note=$('notify')
threshold.value=localStorage.getItem('bd-threshold')||'5%'
let watch
let capable='Notification' in window&&window.isSecureContext
function enabled(){return capable&&Notification.permission==='granted'&&localStorage.getItem('bd-notify')==='yes'}
function status(){
 note.disabled=!capable||Notification.permission==='denied'
 note.textContent=enabled()?'Turn off notifications':'Enable notifications'
 $('notice').textContent='Alerts compare consecutive calendar days for the selected operator and its fields. '+(note.disabled?'Browser alerts unavailable. Check site permissions or use this list.':enabled()?'Browser alerts are on while this tab stays open.':'Enable browser alerts for new reports while this tab stays open.')
}
export function alerts(rows,op,check=false){
 watch={rows,op}
 const limit=parseInt(threshold.value),list=drops(rows,op,limit),latest=rows.at(-1)[0],today=list.filter(a=>a.date===latest)
 $('badge').textContent=today.length||''
 $('alertDetail').textContent=label(latest)+' · '+(op||'All operators')+' · '+(rows.at(-2)?.[0]===prior(latest)?today.length+' drops of at least '+limit+'%':'Previous day unavailable')+' · Showing up to 100 recent alerts.'
 $('events').innerHTML=table(['Date','Field or total','Prior MMCFD','Latest MMCFD','Change'],list.slice(0,100).map(a=>tr([label(a.date),a.name,fmt(a.old),fmt(a.gas),pct(a.pct)])))||''
 if(!list.length)$('events').textContent='No drops match this threshold.'
 const last=localStorage.getItem('bd-last-seen')
 if(check){
  const fresh=last?list.filter(a=>a.date>last):[]
  if(fresh.length&&enabled()){
   const a=fresh[0]
   try{new Notification('BAPEX DESK · '+fresh.length+' production alerts',{body:label(a.date)+' · '+a.name+' down '+fmt(-a.pct)+'% to '+fmt(a.gas)+' MMCFD',tag:'bapex-drops'})}catch{capable=false;localStorage.setItem('bd-notify','no')}
  }
  if(!last||latest>last)localStorage.setItem('bd-last-seen',latest)
 }
 status()
}
threshold.onchange=()=>{localStorage.setItem('bd-threshold',threshold.value);alerts(watch.rows,watch.op)}
note.onclick=async()=>{
 if(enabled())localStorage.setItem('bd-notify','no')
 else try{if(await Notification.requestPermission()==='granted')localStorage.setItem('bd-notify','yes')}catch{capable=false}
 status()
}
