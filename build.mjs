import {feed} from './feed.mjs'
import fs from 'node:fs'
import {openDB} from './database.mjs'
import {collect,pdfBytes} from './source.mjs'
import {parse} from './parse.mjs'
import assert from 'node:assert/strict'
import seed from './data.json' with {type:'json'}
const db=openDB(':memory:')
db.add(seed)
if(process.argv.includes('--sync')){
 const result=await collect(db)
 console.log(result)
 if(result.errors.length)throw Error('One or more PDFs failed validation. Previous deployment retained.')
 if(process.env.GITHUB_EVENT_NAME==='workflow_dispatch'){
  const latest=db.all().at(-1)
  const [day,url]=latest
  const parsed=await parse(await pdfBytes(url),url,day)
  assert.deepEqual(parsed,latest,'Latest report differs from the archive. Check for a revised PDF.')
  console.log('Verified latest PDF and all field values for',day)
 }
 if(result.added)fs.writeFileSync('data.json',JSON.stringify(db.all()))
}
fs.mkdirSync('public',{recursive:true})
for(const f of ['data.json','app.mjs','style.css','parse.mjs','analysis.mjs','views.mjs','periods.mjs','exports.mjs','exceljs.min.js','jspdf.umd.min.js','ExcelJS-LICENSE.txt','jsPDF-LICENSE.txt','pdf.min.mjs','pdf.worker.min.mjs','LICENSE']){
 fs.copyFileSync(f,'public/'+f)
}
const html=fs.readFileSync('index.html','utf8').replace('<html lang','<html data-static lang').replace('Independent dashboard','Imports are stored in this browser only. Independent dashboard')
fs.writeFileSync('public/index.html',html)

fs.writeFileSync('public/alerts.xml',feed(db.all()))
db.db.close()
