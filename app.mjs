import {draw,management,alerts} from './views.mjs'
import {productivity} from './periods.mjs'
let multi=false,notices=false
import {ops,entries,sum,output,missing,compare} from './analysis.mjs'
const staticSite=document.documentElement.hasAttribute('data-static')
const range=a=>date(a[0][0])+' – '+date(a.at(-1)[0])
let analysis=false,result,metrics=[]
import {parse,names,operator} from './parse.mjs?v=2'
const $=id=>document.getElementById(id),num=(v,d=1)=>v==null?'—':v.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d}),date=d=>new Date(d+'T00:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}),dom=r=>+(r[3][2]-r[4][2]).toFixed(1)
$('feed').hidden=!staticSite
const get=async url=>{let r=await fetch(url);if(!r.ok)throw Error('Unavailable');return r.json()}
const seed=await get('./data.json'),map=new Map(seed.map(r=>[r[0],r]))
let rows,cur,period=30,reports=false,cloud=false,busy=false,series=[],filtered=[]
const pending=JSON.parse(localStorage.getItem('pb-v1')||'[]').filter(r=>Array.isArray(r)&&/^\d{4}-\d\d-\d\d$/.test(r[0])&&!r[1]&&r[2]&&Object.keys(r[2]).every(n=>names.includes(n)))
pending.forEach(r=>map.set(r[0],r))
function refresh(d){
rows=[...map.values()].sort((a,b)=>a[0].localeCompare(b[0]))
$('date').innerHTML=rows.slice().reverse().map(r=>'<option value="'+r[0]+'">'+date(r[0])+'</option>').join('')
$('date').value=d||rows.at(-1)[0];render()
}
const delta=v=>v==null?'—':'<span class="'+(v<0?'neg':'pos')+'">'+(v>0?'+':'')+num(v)+'</span>'
function svg(vals,w,h,large,color){
const nums=vals.filter(x=>x!=null)
if(!nums.length)return 'No values available'
let min=Math.min(...nums),max=Math.max(...nums),pad=(max-min)*.12||1
min-=pad;max+=pad
let left=large?57:2,right=w-(large?24:2),bottom=h-(large?32:4)
let x=i=>left+(right-left)*i/Math.max(1,vals.length-1),y=v=>7+(bottom-7)*(max-v)/(max-min)
let grid='',line='',dots='',area='',start
for(let i=0;i<5&&large;i++){
let v=min+(max-min)*i/4
grid+='<path stroke="#e3eaee" stroke-dasharray="4 4" d="M'+left+' '+y(v)+' H'+right+'"/><text x="'+(left-9)+'" y="'+(y(v)+4)+'" text-anchor="end">'+num(v,max-min<10?1:0)+'</text>'
}
vals.forEach((v,i)=>{
if(v==null)return
let first=vals[i-1]==null,last=vals[i+1]==null
if(first)start=x(i)
let cmd=(first?'M':'L')+x(i)+' '+y(v)+' '
line+=cmd;area+=cmd+(last?'V'+bottom+' H'+start+' Z ':'')
if(large&&(last||first))dots+='<circle cx="'+x(i)+'" cy="'+y(v)+'" r="4" fill="'+color+'" stroke="white"/>'
})
if(large){let count=Math.min(w<480?3:6,vals.length)
for(let i=0;i<count;i++){let k=Math.round(i*(vals.length-1)/Math.max(count-1,1));grid+='<text text-anchor="middle" x="'+x(k)+'" y="'+(h-6)+'">'+date(series[k][0]).slice(0,-5)+'</text>'}}
return '<svg viewBox="0 0 '+w+' '+h+'" fill="#5b7280" font-size="12"><defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#00a58d" stop-opacity=".23"/><stop offset="1" stop-color="#00a58d" stop-opacity=".01"/></linearGradient></defs>'+grid+(large?'<path fill="url(#g)" d="'+area+'"/>':'')+'<path fill="none" stroke="'+color+'" stroke-width="'+(large?2.8:2)+'" stroke-linejoin="round" d="'+line+'"/>'+dots+'</svg>'
}
function plot(){
if(multi){draw(rows.slice(0,rows.indexOf(cur)+1),$('op').value);return}
if(reports||analysis||notices||!cur)return
const key=$('metric').value,k=$('metric').selectedIndex,unit=k===2?'BBLD':k===3?'wells':k===4?'MMCFD / well':'MMCFD'
$('unit').textContent=unit
const vals=series.map(r=>k===4?productivity(metrics[0](r),metrics[3](r)):k<4?metrics[k](r):r[2][key]?.[2])
const box=$('plot'),w=box.clientWidth
box.innerHTML=svg(vals,w,236,true,'#008473')
const show=i=>$('caption').textContent=date(series[i][0])+'   ·   '+num(vals[i],k===3?0:k===4?2:1)+' '+unit+'   ·   '+series.length+' reports'
show(vals.length-1)
box.onpointermove=e=>show(Math.max(0,Math.min(vals.length-1,Math.round((e.clientX-box.getBoundingClientRect().left-57)/(w-81)*(vals.length-1)))))
box.onpointerleave=()=>show(vals.length-1)
}
function render(){
cur=map.get($('date').value)
const ix=rows.indexOf(cur),prior=rows[ix-1],op=$('op').value
const history=rows.slice(0,ix+1)
series=history.filter(r=>!period||Date.parse(cur[0])-Date.parse(r[0])<period*86400000)
$('dash').hidden=reports||analysis||multi||notices;$('date').hidden=reports||notices
$('grid').hidden=multi||notices
$('download').hidden=multi||notices
$('overlay').hidden=!multi;$('notifications').hidden=!notices
$('multi').classList.toggle('active',multi);$('alerts').classList.toggle('active',notices)
alerts(rows,op)
$('compare').hidden=!analysis;$('storage').hidden=!reports
$('overview').classList.toggle('active',!reports&&!analysis&&!multi&&!notices);$('archive').classList.toggle('active',reports);$('analysis').classList.toggle('active',analysis)
$('title').textContent=multi?'Compare fields':notices?'Alerts':reports?'Production reports':analysis?'Decline monitor':op?op+' production':'Gas production'
$('heading').textContent=reports?rows.length+' daily reports':analysis?'Field comparison':'Field breakdown'
$('search').placeholder=reports?'Search date (YYYY-MM-DD)':'Search fields or operators'
if(multi){plot();return}
if(notices)return
if(reports){
 management(rows,op)
 const gaps=missing(rows)
 $('dbstate').textContent=staticSite?'Daily archive · All operators':cloud?'SQLite database':'Browser copy'
 $('stats').textContent=rows.length+' reports · '+rows.reduce((s,r)=>s+Object.keys(r[2]).length,0).toLocaleString('en-US')+' field records · '+date(rows[0][0])+' to '+date(rows.at(-1)[0])
 $('missing').textContent=(gaps.length?'Missing dates ('+gaps.length+')  '+gaps.slice(0,8).map(date).join(', ')+(gaps.length>8?' …':''):'No gaps between first and last report.')+(pending.length?' '+pending.length+' additional reports stored only in this browser.':'')
}else if(analysis){
 const size=+$('window').value,limit=parseInt($('limit').value)
 result=compare(history,op,size)
 $('dates').textContent=result?range(result.first)+' vs '+range(result.last)+' · '+size+' available reports per period · MMCFD. Fields need values in both full periods.':'Select a later report or a shorter comparison period. This needs '+size*2+' reports.'
 $('comparison').innerHTML=result?[['Earlier average',num(result.total.from)],['Latest average',num(result.total.to)],['Net change',delta(result.total.diff)],['Fields down ≥ '+limit+'%',result.fields.filter(v=>v.pct!=null&&v.pct<=-limit).length]].map(([label,value])=>'<div>'+label+'<b>'+value+'</b></div>').join(''):''
}else{
 const choices=[op?op+' gas':'Domestic gas',op?'Capacity':'R-LNG','Condensate','Producing wells','Gas per well',...names.filter(n=>!op||operator(n)===op)]
 const metric=$('metric'),prev=metric.value
 metric.replaceChildren(...choices.map(n=>new Option(n,n)))
 if(choices.includes(prev))metric.value=prev
 metrics=[r=>output(r,op),r=>op?sum(r,op,1):r[4][2],r=>op?sum(r,op,3):r[3][3],r=>op?sum(r,op,0):r[3][0]]
 $('cards').innerHTML=metrics.map((fn,i)=>'<div class="card"><label>'+choices[i]+'</label><b>'+num(fn(cur),i===3?0:1)+' <small>'+['MMCFD','MMCFD','BBLD',''][i]+'</small></b>'+svg(series.slice(-20).map(fn),100,42,false,['#008473','#4276c7','#c58426','#8068bc'][i])+'<small>'+(prior?delta(fn(cur)-fn(prior))+' vs '+date(prior[0]).slice(0,-5):'First report')+'</small></div>').join('')
 let top=entries(cur,op).sort((a,b)=>b[1][2]-a[1][2]).slice(0,6)
 $('bars').innerHTML=top.map(([n,v])=>'<button class="bar" data-name="'+n+'"><span class="row">'+n+'<b>'+num(v[2])+'</b></span><i><em style="width:'+100*v[2]/(top[0][1][2]||1)+'%"></em></i></button>').join('')
 plot()
}
table()
}
function table(){
 const q=$('search').value.toLowerCase().trim(),before=rows[rows.indexOf(cur)-1]
 const matches=n=>(n+' '+operator(n)).toLowerCase().includes(q)
 const head=reports?['Period end','Domestic gas','R-LNG','Condensate','Wells','Source']:analysis?['Gas field','Operator','Earlier avg','Latest avg','Change (MMCFD)','Change %','Alert']:['Gas field','Operator','Wells','Capacity','Gas (MMCFD)','MMCFD / well','vs prior','Condensate (BBLD)']
 $('thead').innerHTML='<tr>'+head.map(x=>'<th>'+x+'</th>').join('')+'</tr>'
 filtered=reports?rows.slice().reverse().filter(r=>(!$('from').value||r[0]>=$('from').value)&&(!$('to').value||r[0]<=$('to').value)&&(r[0].includes(q)||date(r[0]).toLowerCase().includes(q))):analysis?(result?.fields||[]).filter(v=>matches(v.name)):entries(cur,$('op').value).filter(([n])=>matches(n)).sort((a,b)=>b[1][2]-a[1][2])
 if(reports)$('heading').textContent=filtered.length+' daily reports'
 const max=analysis?Math.max(.01,...filtered.map(v=>Math.abs(v.diff))):0
 $('body').innerHTML=filtered.map(r=>{
 let cells
 if(analysis){
 const {name,from,to,diff,pct}=r
 cells=['<button class="link" data-name="'+name+'">'+name+'</button>',operator(name),num(from),num(to),'<span class="track"><i style="width:'+Math.abs(diff)*100/max+'%;background:'+(diff<0?'#cb654b':'#008473')+'"></i></span>'+delta(diff),pct==null?'—':delta(pct)+'%',pct!=null&&pct<=-parseInt($('limit').value)?'<span class="warning">Review</span>':'—']
 }else{
 let [n,v]=r,prev=before?.[2][n]?.[2]
 cells=reports?['<button class="link" data-day="'+n+'">'+date(n)+'</button>',num(dom(r)),num(r[4][2]),num(r[3][3]),r[3][0],v?'<a target="_blank" rel="noopener" href="'+v+'">PDF</a>':'Imported']:['<button class="link" data-name="'+n+'">'+n+'</button>',operator(n),v[0],v[1],num(v[2]),num(productivity(v[2],v[0]),2),delta(prev==null?null:v[2]-prev),num(v[3])]
 }
 return '<tr>'+cells.map(x=>'<td>'+x+'</td>').join('')+'</tr>'
 }).join('')||'<tr><td colspan="7">No matching records</td></tr>'
 $('download').disabled=!filtered.length
}
$('download').onclick=()=>{
const lines=[]
if(analysis){
 lines.push('Earlier start,Earlier end,Latest start,Latest end,Operator,Field,Earlier MMCFD,Latest MMCFD,Change MMCFD,Change %')
 for(const v of filtered)lines.push([result.first[0][0],result.first.at(-1)[0],result.last[0][0],result.last.at(-1)[0],operator(v.name),v.name,v.from,v.to,v.diff,v.pct].join(','))
}else{
lines.push('Period end,Operator,Field,Wells,Capacity MMCFD,Gas MMCFD,MMCFD per well,Condensate BBLD,Capacity share %,Output share %,PDF')
for(let r of reports?filtered:[cur])for(let [n,v] of reports?Object.entries(r[2]):filtered)lines.push([r[0],operator(n),n,...v.slice(0,3),productivity(v[2],v[0]),...v.slice(3),r[1]].join(','))
}
let a=document.createElement('a');a.download='BAPEX-'+(reports?'archive':analysis?'declines-'+cur[0]:cur[0])+'.csv';a.href=URL.createObjectURL(new Blob(['\ufeff'+lines.join('\r\n')],{type:'text/csv'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
$('frequency').onchange=()=>management(rows,$('op').value)
$('op').append(...ops.map(n=>new Option(n,n)))
$('op').onchange=()=>{$('search').value='';$('metric').selectedIndex=0;render()}
$('window').onchange=$('limit').onchange=render
$('from').onchange=$('to').onchange=table
$('reset').onclick=()=>{$('from').value=$('to').value=$('search').value='';table()}
$('metric').onchange=plot;$('date').onchange=render;$('search').oninput=table
$('period').onclick=e=>{if(e.target.tagName!=='BUTTON')return;period=parseInt(e.target.textContent)||0;for(let b of $('period').children)b.classList.toggle('on',b===e.target);render()}
function page(b,a=false,m=false,n=false){reports=b;analysis=a;multi=m;notices=n;$('search').value='';render();scrollTo(0,0)}
$('analysis').onclick=()=>page(false,true);$('archive').onclick=()=>page(true);$('alerts').onclick=()=>page(false,false,false,true);$('multi').onclick=()=>page(false,false,true);$('overview').onclick=()=>page(false)
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.day){$('op').value='';$('date').value=b.dataset.day;page(false)}if(b.dataset.name){if(analysis||notices)page(false);$('metric').value=b.dataset.name;plot();$('metric').scrollIntoView({block:'center'})}})
window.onresize=plot
const status=s=>$('status').textContent=s
async function persist(r){
 const res=await fetch('/saved',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(r)})
 if(!res.ok||!(await res.json()))throw Error('Database rejected report')
}
async function hydrate(){
 if(staticSite){
  const published=await get('./data.json?t='+Date.now())
  for(let r of published)map.set(r[0],r)
  return
 }
 const data=await get('/saved')
 if(data?.engine!=='SQLite')throw Error('Database unavailable')
 cloud=true
 data.rows.forEach(r=>map.set(r[0],r))
 for(const r of [...pending]){
  if(!map.has(r[0]))await persist(r)
  map.set(r[0],map.get(r[0])||r)
  pending.splice(pending.indexOf(r),1)
 }
 localStorage.setItem('pb-v1',JSON.stringify(pending))
}
async function save(r){
 if(map.has(r[0]))return false
 if(cloud)await persist(r)
 else{
  localStorage.setItem('pb-v1',JSON.stringify([...pending,r]))
  pending.push(r)
 }
 map.set(r[0],r);return true
}
async function sync(files){
 if(busy)return
 busy=true;$('sync').disabled=$('upload').disabled=true
 const old=cur[0],latest=rows.at(-1)[0],count=map.size
 status(files?'Reading PDF…':staticSite?'Loading published reports…':'Checking Petrobangla reports…')
 let issues=[],last
 try{
  try{await hydrate()}catch(e){cloud=false;issues.push('Storage unavailable')}
  const jobs=[]
  if(files)jobs.push(...files)
  else if(!staticSite)for(let p=1;p<=26;p++){
   let list=await get('/reports?page='+p)
   jobs.push(...list.filter(([d])=>!map.has(d)))
   if(p>=2&&list.some(([d])=>d<=latest))break
  }
  for(const job of jobs)try{
   let r
   if(files)r=await parse(new Uint8Array(await job.arrayBuffer()))
   else{
    let [day,url]=job
    status('Extracting '+date(day)+'…')
    const res=await fetch('/pdf?src='+encodeURIComponent(url));if(!res.ok)throw Error('PDF unavailable')
    r=await parse(new Uint8Array(await res.arrayBuffer()),url,day)
   }
   await save(r);last=r[0]
  }catch(e){issues.push((files?job.name:job[0])+' — '+e.message)}
  const added=map.size-count
  status('Petrobangla  ·  '+map.size+' reports  ·  '+(added?added+' added':files?'No additions':(staticSite?'Published data loaded ':'Checked ')+new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}))+(added&&files&&!cloud?' · Saved in browser':'')+(issues.length?' · '+issues[0]:''))
 }catch{status('Website check unavailable. Showing saved reports. Try again or import a PDF.')}
 finally{
  const selected=$('date').value
  refresh(files&&last?last:selected===latest?null:selected||old)
  alerts(rows,$('op').value,true)
  busy=false;$('sync').disabled=$('upload').disabled=false
 }
}
if(staticSite)$('sync').textContent='Refresh archive'
$('sync').onclick=()=>sync();$('upload').onclick=()=>$('file').click()
$('file').onchange=e=>{const f=[...e.target.files];e.target.value='';if(f.length)sync(f)}
refresh()
sync()
setInterval(()=>sync(),staticSite?900000:3600000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&staticSite)sync()})
