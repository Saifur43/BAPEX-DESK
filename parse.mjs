export const names='Titas|Habiganj|Bakhrabad|Narsingdi|Meghna|Sylhet|Kailashtila #1 (Silicagel)|Kailashtila #2 (MSTE)|Rashidpur|Beanibazar|Salda|Fenchuganj|Shahbazpur|Semutung|Sundalpur|Srikail|Begumganj|Rupganj|Jalalabad|Maulavibazar|Bibiyana|Bangora'.split('|')
export const operator=n=>['BGFCL','SGFL','BAPEX','Chevron','Tullow'][[5,10,18,21,22].findIndex(v=>names.indexOf(n)<v)]
export async function parse(data,url='',expected=''){
 const pdf=await import('./pdf.min.mjs')
 pdf.GlobalWorkerOptions.workerSrc=new URL('./pdf.worker.min.mjs',import.meta.url).href
 const doc=await pdf.getDocument({data,isEvalSupported:false,verbosity:0}).promise
 try{
 const {items}=await (await doc.getPage(1)).getTextContent()
 const docHeight=(await doc.getPage(1)).view[3];const head=items.filter(i=>i.transform[5]>docHeight-22).sort((a,b)=>a.transform[4]-b.transform[4]).map(i=>i.str).join(' ')
 const match=head.replace('Units:', '').replace(/([A-Za-z])-(\d\d)\b/,'$1 20$2').match(/Date.*?-\s*(\d{1,2})\s*([A-Za-z]{3})[a-z]*[ ,]*(20\d\d)/i)
 if(!match)throw Error('Cannot read period end')
 const date=new Date(match[1]+' '+match[2]+' '+match[3]+' UTC').toISOString().slice(0,10)
 if(expected&&expected!==date)throw Error('Date mismatch')
 const a=items.map(x=>x.str.trim()).filter(Boolean)
 const p=a.slice(a.indexOf('Titas'),a.indexOf('II. Distribution'))
 const num=i=>p.slice(i,i+6).map(Number)
 const f={}
 for(const n of names){
 const i=p.indexOf(n)
 if(i<0&&n!=='Rupganj')throw Error('Missing '+n)
 if(i>=0)f[n]=num(i+1)
 }
 if(f.Rupganj?.every(v=>v===0))delete f.Rupganj
 const j=p.lastIndexOf('Sub-Total'),lng=num(j+1),t=num(j+7)
 const sum=k=>Object.values(f).reduce((s,v)=>s+v[k],0)
 if([t,lng,...Object.values(f)].some(v=>v.length!==6||v.some(x=>!Number.isFinite(x)||x<0))||Math.abs(sum(2)+lng[2]-t[2])>.6||sum(0)!==t[0]||t[5]!==100||lng[0]!==0)throw Error('Production totals do not reconcile')
 const parts=p.flatMap((v,k)=>v==='Sub-Total'?[num(k+1)]:[]).filter((a,i,all)=>!i||a.join()!==all[i-1].join())
 if(parts.length!==5||parts.some(a=>a.length!==6||a.some(x=>!Number.isFinite(x)||x<0)))throw Error('Unrecognized subtotals')
 return [date,url,f,t,lng,{BGFCL:parts[0],SGFL:parts[1],BAPEX:parts[2]}]
 }finally{await doc.destroy()}
}



