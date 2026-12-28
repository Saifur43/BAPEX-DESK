import {entries,output,sum} from './analysis.mjs'
import {operator} from './parse.mjs'
export const productivity=(gas,wells)=>wells>0?gas/wells:null
export const growth=(a,b)=>a!=null&&b>0?100*(a-b)/b:null
const avg=(a,k)=>a.length?a.reduce((s,r)=>s+r[k],0)/a.length:null
export function label(key){
 if(key.length===4)return key
 return new Date(key+(key.length===7?'-01':'')+'T00:00:00Z').toLocaleDateString('en-GB',{timeZone:'UTC',year:'numeric',month:'short',day:key.length===10?'numeric':undefined})
}
export function prior(key){
 const d=new Date(key.padEnd(4,'0')+(key.length===4?'-01-01':key.length===7?'-01':'')+'T00:00:00Z')
 if(key.length===4)d.setUTCFullYear(d.getUTCFullYear()-1)
 else if(key.length===7)d.setUTCMonth(d.getUTCMonth()-1)
 else d.setUTCDate(d.getUTCDate()-1)
 return d.toISOString().slice(0,key.length)
}
export function periods(rows,op,kind){
 const groups=new Map(),length={Daily:10,Monthly:7,Yearly:4}[kind]
 for(const r of rows){
  const key=r[0].slice(0,length)
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push(r)
 }
 const out=new Map()
 for(const [key,items] of groups){
  const daily=items.map(r=>({date:r[0],gas:output(r,op),wells:op?sum(r,op,0):r[3][0],cond:op?sum(r,op,3):r[3][3],url:r[1]}))
  const gas=avg(daily,'gas'),wells=avg(daily,'wells'),cond=avg(daily,'cond')
  const prev=out.get(prior(key))
  const year=+key.slice(0,4)
  const expected=length===10?1:length===7?new Date(Date.UTC(year,+key.slice(-2),0)).getUTCDate():(Date.UTC(year+1,0,1)-Date.UTC(year,0,1))/86400000
  out.set(key,{key,kind,scope:op||'All operators',op,items,daily,gas,wells,cond,prod:productivity(gas,wells),count:items.length,expected,change:growth(gas,prev?.gas),previous:prev?.gas??null,prevCount:prev?.count??0})
 }
 return [...out.values()].reverse()
}
function byField(p){
 const map=new Map()
 for(const row of p?.items||[])for(const [field,v] of entries(row,p.op)){
  if(!map.has(field))map.set(field,[])
  map.get(field).push(v)
 }
 return map
}
export function breakdown(p,prev){
 const before=byField(prev)
 return [...byField(p)].map(([name,a])=>{
  const gas=avg(a,2),wells=avg(a,0),old=avg(before.get(name)||[],2)
  return {name,op:operator(name),count:a.length,gas,wells,prod:productivity(gas,wells),cond:avg(a,3),change:growth(gas,old)}
 }).sort((a,b)=>b.gas-a.gas)
}
export function drops(rows,op,limit){
 const list=[]
 for(let i=rows.length-1;i>0;i--){
  const r=rows[i],b=rows[i-1]
  if(prior(r[0])!==b[0])continue
  const check=(name,v,w)=>{
   const pct=growth(v,w)
   if(pct!=null&&pct<=-limit)list.push({name,date:r[0],pct,gas:v,old:w})
  }
  check(op||'Domestic gas',output(r,op),output(b,op))
  for(const [n,v] of entries(r,op))check(n,v[2],b[2][n]?.[2])
 }
 return list
}
