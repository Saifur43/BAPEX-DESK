import {productivity,label,prior} from './periods.mjs'
const count=n=>n==null?'N/A':n.toLocaleString('en-US',{minimumFractionDigits:1,maximumFractionDigits:1})
const growth=n=>n==null?'N/A':(n>0?'+':'')+count(n)+'%'
const ratio=n=>n==null?'N/A':n.toFixed(2)
const fraction=n=>n==null?null:n/100
const source='https://petrobangla.org.bd/pages/reports'
const days=p=>p.count+' of '+p.expected+(p.expected===1?' day':' days')
const context=p=>p.scope+'   /   '+label(p.key)+'   /   '+days(p)+(p.count<p.expected?'   /   Partial coverage':'')
const trend=h=>h.map(r=>[label(r.key),r.count,r.expected,r.gas,fraction(r.change),r.wells,r.prod,r.cond])
const headers=['Period','Reports','Days','Gas (MMCFD)','Growth','Wells','MMCFD / well','BBLD']
const facts=p=>[
 'Gas and condensate are average daily rates. Gas excludes imported R-LNG. Missing reports are excluded.',
 'Growth compares average gas with the prior calendar period. Blank or N/A means unavailable.',
 'Productivity is reported gas divided by producing well-days. Published subtotals may differ from rounded field sums.'
]
export async function workbook(ExcelJS,p,f,h){
 const wb=new ExcelJS.Workbook()
 wb.creator='BAPEX DESK'
 function section(name,title,cols,widths,rows,formats){
  const s=wb.addWorksheet(name,{views:[{state:'frozen',ySplit:5,showGridLines:false}],pageSetup:{fitToPage:true,fitToWidth:1,fitToHeight:0,orientation:'landscape',paperSize:9,printTitlesRow:'1:5'}})
  const fill=argb=>({type:'pattern',pattern:'solid',fgColor:{argb:'FF'+argb}})
  widths.forEach((w,i)=>s.getColumn(i+1).width=w)
  function strip(index,text,bg,color,size,height){
   s.mergeCells(index,1,index,cols.length)
   let cell=s.getCell(index,1);cell.value=text;cell.fill=fill(bg);cell.font={name:'Calibri',size,bold:true,color:{argb:'FF'+color}}
   cell.alignment={vertical:'middle',indent:1,wrapText:true};s.getRow(index).height=height
  }
  strip(1,'BAPEX DESK    /    '+title,'12354B','FFFFFF',16,34)
  strip(2,context(p),'E3F4F0','105954',11,26)
  strip(3,'Petrobangla  |  Section I  |  '+source,'F2F6F9','446071',10,21)
  const head=s.getRow(5);head.values=cols;head.height=29
  head.eachCell(c=>{c.font={bold:true,color:{argb:'FFFFFFFF'}};c.fill=fill('076E62');c.alignment={vertical:'middle',indent:1}})
  for(const [i,v] of rows.entries()){
   const row=s.addRow(v);row.height=21
   for(let j=0;j<cols.length;j++){
    const c=row.getCell(j+1);c.fill=fill(i%2?'EDF4F7':'FFFFFF');c.alignment={vertical:'middle',indent:1,horizontal:typeof v[j]==='number'?'right':'left'}
    c.font={name:'Calibri',size:11,color:{argb:'FF153849'},bold:j===0}
    if(formats[j])c.numFmt=formats[j]
   }
  }
  s.autoFilter={from:'A5',to:{row:5+rows.length,column:cols.length}}
  return {s,strip}
 }
 const dec='#,##0.0',pct='+0.0%;[Red](0.0%);0.0%',two='0.00'
 const summary=section('Summary',p.kind+' production summary',headers,[22,14,12,22,16,14,21,16],trend([p,...h.filter(x=>x.key===prior(p.key))]),[null,null,null,dec,pct,dec,two,dec])
 summary.strip(10,'Coverage and interpretation','076E62','FFFFFF',12,25)
 facts(p).forEach((text,i)=>summary.strip(11+i,text,'F0F6F8','264256',11,29))
 const sorted=f.filter(v=>v.change!=null).sort((a,b)=>a.change-b.change)
 summary.strip(16,'Largest field decline','12354B','FFFFFF',12,25)
 summary.strip(17,sorted[0]?.change<0?sorted[0].name+'   /   '+growth(sorted[0].change)+' vs prior period':'No comparable field decline.','F0F6F8','244154',12,30)
 section('Field averages','Field performance',['Field','Operator','Reports','Avg gas (MMCFD)','Growth','Avg wells','MMCFD / well','Avg BBLD'],[33,16,13,24,16,16,20,18],f.map(v=>[v.name,v.op,v.count,v.gas,fraction(v.change),v.wells,v.prod,v.cond]),[null,null,null,dec,pct,dec,two,dec])
 section('Production history',p.kind+' history through '+label(p.key),headers,[22,14,12,22,16,14,21,16],trend(h.filter(v=>v.key<=p.key)),[null,null,null,dec,pct,dec,two,dec])
 const daily=section('Daily reports','Daily detail',['Period end','Gas (MMCFD)','Wells','MMCFD / well','Condensate (BBLD)','Source'],[21,22,13,20,26,30],p.daily.map(v=>[new Date(v.date+'T00:00:00Z'),v.gas,v.wells,productivity(v.gas,v.wells),v.cond,v.url?{text:'Petrobangla PDF',hyperlink:v.url}:'Manual import']),['dd mmm yyyy',dec,'0',two,dec])
 daily.s.getColumn(6).eachCell((c,i)=>{if(i>5)c.font={underline:true,color:{argb:'FF086E86'}}})
 return wb.xlsx.writeBuffer()
}
export function pdfReport(PDF,p,f,h){
 const doc=new PDF({unit:'pt',format:'a4',compress:true})
 const navy='#12354B',teal='#00776A',ink='#18394B',muted='#526B78',red='#AD472F',white='#FFFFFF'
 const rect=(x,y,w,height,c)=>doc.setFillColor(c).rect(x,y,w,height,'F')
 const text=(str,x,y,size=10,c=ink,b=false,align='left')=>doc.setFont('helvetica',b?'bold':'normal').setFontSize(size).setTextColor(c).text(String(str),x,y,{align})
 function head(title,n){
  rect(0,0,596,97,navy);rect(0,97,596,4,teal)
  text('BAPEX DESK    /    '+p.kind.toUpperCase()+' REPORT',32,25,10,'#96E9D2',true)
  text(title,32,55,21,white,true);text(context(p),32,79,11,white)
  doc.setDrawColor('#C8D8DE').line(32,796,563,796)
  text('Petrobangla  /  Daily reports  /  Section I',32,816,9,muted)
  doc.link(32,803,210,16,{url:source})
  text(n+' / 2',562,816,9,muted,true,'right')
 }
 function row(a,y,style='even',fields=false){
  const coords=fields?[39,189,268,337,402,468,554]:[39,195,271,354,415,483,554]
  rect(32,y,531,21,style==='head'?teal:style==='even'?'#EEF4F7':white)
  a.forEach((v,i)=>text(v,coords[i],y+14,fields?8.7:9.5,style==='head'?white:String(v).startsWith('-')?red:ink,style==='head'||!i,i<2?'left':'right'))
 }
 head('Gas production summary',1)
 ;[['Avg gas / MMCFD',count(p.gas)],['Growth',growth(p.change)],['MMCFD / well',ratio(p.prod)],['Avg BBLD',count(p.cond)]].forEach(([k,v],i)=>{
  rect(32+i*134,120,128,62,'#E9F5F3');text(k,42+i*134,140,9,muted,true);text(v,42+i*134,165,17,v.startsWith('-')?red:teal,true)
 })
 const recent=h.filter(v=>v.key<=p.key).slice(0,10)
 text('Average gas by period  (MMCFD)',32,214,13,navy,true)
 const max=Math.max(...recent.map(v=>v.gas),1)
 recent.slice().reverse().forEach((v,i)=>{
  const w=525/recent.length,x=35+w*i+w*.15,height=v.gas/max*90
  rect(x,335-height,w*.7,height,v===p?teal:'#81BCB8')
  text(count(v.gas),x+w*.35,329-height,8,ink,true,'center')
  text(v.kind==='Daily'?v.key.slice(5):v.kind==='Monthly'?v.key.slice(2):v.key,x+w*.35,349,8,muted,false,'center')
 })
 text('Historical comparison',32,382,13,navy,true)
 row(['Period','Days','Avg gas','Growth','Wells','Per well','BBLD'],394,'head')
 recent.forEach((v,i)=>row([label(v.key),v.count+'/'+v.expected,count(v.gas),growth(v.change),count(v.wells),ratio(v.prod),count(v.cond)],415+i*21,i%2?'odd':'even'))
 const drop=f.filter(v=>v.change<0).sort((a,b)=>a.change-b.change)[0]
 rect(32,642,531,52,'#EFF5F6');text('Largest percentage decline vs prior period',43,660,10,muted,true)
 text(drop?drop.name+'   '+growth(drop.change)+'    /    '+count(drop.gas)+' MMCFD':'No comparable decline',43,681,12,drop?red:ink,true)
 facts(p).forEach((v,i)=>text(v,32,721+i*18,9,muted))
 doc.addPage();head('Field performance',2)
 text('Reported averages',32,132,14,navy,true)
 text('Gas in MMCFD   /   Condensate in BBLD   /   Growth vs '+label(prior(p.key)),32,152,10,muted)
 row(['Field','Operator','Days','Gas','Growth','Wells','Per well'],170,'head',true)
 f.forEach((v,i)=>row([v.name,v.op,v.count,count(v.gas),growth(v.change),count(v.wells),ratio(v.prod)],191+i*21,i%2?'odd':'even',true))
 text('Reading the figures',32,690,13,navy,true)
 text('Days count reports containing that field. A missing field does not contribute a zero to the average.',32,711,10,muted)
 text('Per well shows MMCFD per producing well. Zero producing wells give no ratio.',32,729,10,muted)
 text('Partial periods can affect growth. A decline alone does not establish the cause.',32,747,10,muted)
 text('Source   '+source,32,773,10,teal,true)
 return doc.output('arraybuffer')
}
async function library(file){
 await new Promise((resolve,reject)=>{
  const s=document.createElement('script');s.src=new URL(file,import.meta.url).href;s.onload=resolve;s.onerror=reject;document.head.append(s)
 })
}
export async function download(id,p,f,h){
 const excel=id==='excel'
 if(excel&&!window.ExcelJS)await library('./exceljs.min.js')
 if(!excel&&!window.jspdf)await library('./jspdf.umd.min.js')
 const bytes=excel?await workbook(window.ExcelJS,p,f,h):pdfReport(window.jspdf.jsPDF,p,f,h)
 const a=document.createElement('a')
 a.download='BAPEX-'+p.scope.replaceAll(' ','-')+'-'+p.key+(excel?'.xlsx':'.pdf')
 a.href=URL.createObjectURL(new Blob([bytes],{type:excel?'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':'application/pdf'}))
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
