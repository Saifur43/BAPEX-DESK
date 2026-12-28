import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {names,operator} from './parse.mjs'
export const valid=url=>typeof url==='string'&&/^https:\/\/objectstorage\.ap-dcc-gazipur-1\.oraclecloud15\.com\/n\/[\w-]+\/b\/V2Ministry\/o\/office-petrobangla\/\d{4}\/\d{1,2}\/[\w-]+\.pdf$/.test(url)
function validate(row){
 const [day,url,f,t,l]=row
 if(![5,6].includes(row.length)||typeof day!=='string'||!/^(19|20)\d\d-\d\d-\d\d$/.test(day)||new Date(day).toISOString().slice(0,10)!==day||(url!==''&&!valid(url)))throw Error('Bad report header')
 if(names.some(n=>n!=='Rupganj'&&!Object.hasOwn(f,n))||Object.keys(f).some(n=>!names.includes(n)))throw Error('Unknown field list')
 if(row[5]&&Object.keys(row[5]).sort().join(',')!=='BAPEX,BGFCL,SGFL')throw Error('Invalid operators')
 for(const v of [t,l,...Object.values(f),...Object.values(row[5]||{})])if(!Array.isArray(v)||v.length!==6||v.some(x=>!Number.isFinite(x)||x<0)||!Number.isInteger(v[0]))throw Error('Bad production data')
 for(const [op,v] of Object.entries(row[5]||{})){
  const gas=Object.entries(f).filter(([n])=>operator(n)===op).reduce((s,[,a])=>s+a[2],0)
  if(Math.abs(gas-v[2])>.5)throw Error('Operator subtotal mismatch')
 }
 const sum=k=>Object.values(f).reduce((s,v)=>s+v[k],0)
 if(Math.abs(sum(2)+l[2]-t[2])>.6||sum(0)!==t[0]||t[5]!==100||l[0]!==0)throw Error('Totals mismatch')
}
export function openDB(file){
 const db=new DatabaseSync(file)
 db.exec(readFileSync(new URL('./schema.sql',import.meta.url),'utf8'))
 const insert=db.prepare('INSERT INTO reports(day,pdf,wells,domestic_capacity,domestic_gas,imported_rlng,total_gas,condensate,payload) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(day) DO NOTHING')
 const upgrade=db.prepare("UPDATE reports SET payload=? WHERE day=? AND pdf=? AND json_array_length(payload)=5")
 const field=db.prepare('INSERT INTO production VALUES(?,?,?,?,?,?,?,?,?)')
 function add(rows){
  db.exec('BEGIN IMMEDIATE')
  try{
   let added=0
   for(const r of rows){
    validate(r)
    const [d,url,f,t,l]=r
    if(!insert.run(d,url,t[0],t[1]-l[1],+(t[2]-l[2]).toFixed(1),l[2],t[2],t[3],JSON.stringify(r)).changes){if(r[5]&&url)upgrade.run(JSON.stringify(r),d,url);continue}
    for(const [n,v] of Object.entries(f))field.run(d,n,operator(n),...v)
    added++
   }
   db.exec('COMMIT')
   return added
  }catch(e){db.exec('ROLLBACK');throw e}
 }
 return {db,add,all:()=>db.prepare('SELECT payload FROM reports ORDER BY day').all().map(x=>JSON.parse(x.payload))}
}
