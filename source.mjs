import {valid} from './database.mjs'
import {get} from 'node:https'
import {setTimeout as delay} from 'node:timers/promises'
const source='https://petrobangla.org.bd/pages/reports'
async function download(url){
 for(let attempt=1;attempt<=3;attempt++){
  try{
   return await new Promise((resolve,reject)=>{
    get(url,{signal:AbortSignal.timeout(30000),headers:{'User-Agent':'BAPEX-DESK/1.0 (+https://github.com/Saifur43/BAPEX-DESK)'}},res=>{
     if(res.statusCode!==200){res.resume();reject(Error('HTTP '+res.statusCode));return}
     const bytes=[]
     res.on('data',chunk=>bytes.push(chunk))
     res.on('error',reject)
     res.on('end',()=>resolve(Buffer.concat(bytes)))
    }).on('error',reject)
   })
  }catch(e){
   console.warn('Download attempt',attempt,'failed for',url,e.message)
   if(attempt===3)throw e
   await delay(2000*attempt)
  }
 }
}
export async function list(p){
 const bytes=await download(source+(p>1?'?page='+p:''))
 const text=bytes.toString('utf8').replace(/[০-৯]/g,c=>String(c.charCodeAt(0)-2534))
 const a=[]
 for(const row of text.split('</tr>')){
 if(!row.includes('গ্যাস'))continue
 const m=row.match(/data-column="title">\s*(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})\s*</)
 const url=row.match(/href="(https:\/\/objectstorage[^"]+\.pdf)"/)?.[1]
 if(m&&valid(url))a.push(['20'+m[3].slice(-2)+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0'),url])
 }
 if(!a.length)throw Error('No daily PDF links found on page '+p)
 console.log('Listing',p,'has',a.length,'reports, newest',a[0][0])
 return a
}
export async function pdfBytes(link){
 if(!valid(link))throw Error('Not a Petrobangla PDF')
 return new Uint8Array(await download(link))
}
export async function collect(store,pages=2){
 const {parse}=await import('./parse.mjs')
 const days=new Set(store.all().map(r=>r[0]))
 const latest=[...days].at(-1)
 let added=0,errors=[]
 for(let p=1;p<=26;p++){
  const entries=await list(p)
  for(const [day,url] of entries){
   if(days.has(day))continue
   try{
    const row=await parse(await pdfBytes(url),url,day)
    added+=store.add([row]);days.add(day)
   }catch(e){errors.push(day+' '+e.message)}
  }
  if(p>=pages&&entries.some(([day])=>day<=latest))break
 }
 return {added,errors}
}

