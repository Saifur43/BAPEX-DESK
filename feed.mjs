import {drops} from './periods.mjs'
const site='https://saifur43.github.io/BAPEX-DESK/'
const escapeXML=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
export function feed(rows){
 const groups=new Map()
 for(const a of drops(rows,'',5)){
  if(!groups.has(a.date))groups.set(a.date,[])
  groups.get(a.date).push(a)
 }
 const entries=[...groups].slice(0,30).map(([day,list])=>{
  list.sort((a,b)=>a.pct-b.pct)
  const lines=list.map(a=>a.name+' down '+(-a.pct).toFixed(1)+'% from '+a.old.toFixed(1)+' to '+a.gas.toFixed(1)+' MMCFD')
  const title=day+' | '+lines[0]+(list.length>1?' and '+(list.length-1)+' more':'')
  const url=rows.find(r=>r[0]===day)[1]
  return '<entry><id>'+site+'alerts/'+day+'</id><title>'+escapeXML(title)+'</title><updated>'+day+'T08:00:00+06:00</updated><link href="'+escapeXML(url)+'"/><summary>'+escapeXML(lines.join('. '))+'</summary></entry>'
 })
 return '<?xml version="1.0" encoding="utf-8"?>\n<feed xmlns="http://www.w3.org/2005/Atom"><title>BAPEX DESK | Daily gas drops of 5% or more</title><id>'+site+'alerts.xml</id><author><name>BAPEX DESK</name></author><link rel="self" href="'+site+'alerts.xml"/><link href="'+site+'"/><updated>'+rows.at(-1)[0]+'T08:00:00+06:00</updated>'+entries.join('\n')+'</feed>'
}
