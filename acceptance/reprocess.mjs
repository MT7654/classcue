import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile, mkdir, writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {newLesson, apply} from '../src/model.ts'

const origin=process.env.CLASSCUE_URL
if(origin!=='https://classcue-lessons.maltoh12345.chatgpt.site')throw Error('Expected private ClassCue origin')
const folder=process.env.CLASSCUE_EVIDENCE
await mkdir(folder,{recursive:true})
const l=newLesson('Science'), report={origin,inputs:[],checks:[]}
async function post(endpoint,type,body){
 const r=await fetch(origin+'/api/'+endpoint,{method:'POST',redirect:'error',headers:{'OAI-Sites-Authorization':'Bearer '+globalThis.classCueSiteAccess,'Content-Type':type},body})
 if(!r.ok)throw Error('App returned HTTP '+r.status)
 return r.json()
}
try{
 for(const [id,path] of [['A','evidence/repair/deployed-physical/play-A.wav'],['C','evidence/repair/release-room/play-C.wav']]){
  const bytes=await readFile(path)
  const {text}=await post('transcribe','audio/wav',bytes)
  const {ops}=await post('extract','application/json',JSON.stringify({source:id,text,items:l.items,concepts:l.concepts}))
  const segment={id,text,start:0,end:0,status:'pending'}
  l.segments.push(segment);apply(l,segment,ops)
  report.inputs.push({id,sha256:createHash('sha256').update(bytes).digest('hex'),sourceFile:path,words:text.split(/\s+/).length,recognized:text.match(/question|homework|page|explain|puddle|disappear\w*|evaporat\w*/gi)})
 }
 const q2=l.items.find(i=>i.question==='2'),q3=l.items.find(i=>i.question==='3')
 assert.match(l.segments[1].text,/puddle/i);assert.match(l.segments[1].text,/explain|disappear/i)
 assert.equal(l.items.length,2);assert.ok(q2&&!q2.concept);assert.equal(q3?.page,'32')
 const concept=l.concepts.find(c=>c.id===q3.concept);assert.equal(concept?.segment,'A')
 report.checks.push('The identical earlier failed microphone WAV now includes the second instruction about the puddle.')
 report.checks.push('With a recorded teaching turn supplied separately, only Q3 links to teaching A. Both questions still cite instruction C.')
 assert.equal(q2.instruction,'C');assert.equal(q3.instruction,'C')
}catch(error){report.failure=error.message;process.exitCode=1}
await writeFile(join(folder,'run.json'),JSON.stringify(report,null,2));console.log(report.checks,report.failure||'')

