import {names,operator} from './parse.mjs'
export const ops=[...new Set(names.map(operator))]
export const entries=(r,op)=>Object.entries(r[2]).filter(([n])=>!op||operator(n)===op)
export const sum=(r,op,k)=>r[5]?.[op]?.[k]??entries(r,op).reduce((s,[,v])=>s+v[k],0)
export const output=(r,op)=>op?sum(r,op,2):+(r[3][2]-r[4][2]).toFixed(1)
export function missing(rows){
 const gaps=[]
 for(let i=1;i<rows.length;i++){
  for(let t=Date.parse(rows[i-1][0])+86400000;t<Date.parse(rows[i][0]);t+=86400000)gaps.push(new Date(t).toISOString().slice(0,10))
 }
 return gaps
}
export function compare(history,op,size){
 if(history.length<size*2)return null
 const first=history.slice(-2*size,-size),last=history.slice(-size)
 function pair(fn){
  const avg=rows=>rows.reduce((s,r)=>s+fn(r),0)/size
  const from=avg(first),to=avg(last),diff=to-from
  return {from,to,diff,pct:from>0?100*diff/from:null}
 }
 const fields=names.filter(n=>(!op||op===operator(n))&&[...first,...last].every(r=>r[2][n])).map(n=>({name:n,...pair(r=>r[2][n][2])})).sort((a,b)=>a.diff-b.diff)
 return {first,last,fields,total:pair(r=>output(r,op))}
}
