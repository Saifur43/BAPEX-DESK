import {valid} from './database.mjs'
const source='https://petrobangla.org.bd/pages/reports'
export async function list(p){
 const res=await fetch(source+(p>1?'?page='+p:''),{signal:AbortSignal.timeout(15000)})
 if(!res.ok)throw Error()
 const text=(await res.text()).replace(/[০-৯]/g,c=>String(c.charCodeAt(0)-2534))
 const a=[]
 for(const row of text.split('</tr>')){
 if(!row.includes('গ্যাস'))continue
 const m=row.match(/data-column="title">\s*(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})\s*</)
 const url=row.match(/href="(https:\/\/objectstorage[^"]+\.pdf)"/)?.[1]
 if(m&&valid(url))a.push(['20'+m[3].slice(-2)+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0'),url])
 }
 if(!a.length)throw Error()
 return a
}
export async function pdfBytes(link){
 if(!valid(link))throw Error('Not a Petrobangla PDF')
 const res=await fetch(link,{redirect:'error',signal:AbortSignal.timeout(25000)})
 if(!res.ok)throw Error('Cannot download PDF')
 return new Uint8Array(await res.arrayBuffer())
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

