import { readFile, writeFile, mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { apply, newLesson } from '../src/model.ts'

// Exercises the same HTTP endpoints and reducer as the browser, without a microphone.
const origin = process.env.CLASSCUE_URL || 'http://127.0.0.1:5173'
const results = []
const checks = []
function check(name, test) {
  try { test(); checks.push({name, passed:true}) }
  catch (err) { checks.push({name, passed:false, detail:err.message}) }
}
async function post(endpoint, type, body) {
  const res = await fetch(origin + endpoint, {method:'POST', headers:{'Content-Type':type}, body})
  const payload = await res.json()
  if (!res.ok) throw Error(endpoint + ' HTTP ' + res.status + ' ' + (payload.error || ''))
  return payload
}
async function run(subject, letters) {
  const l = newLesson(subject)
  let earlierIds
  for (const id of letters) {
    const audio = await readFile(new URL('../public/sample/' + id + '.wav', import.meta.url))
    const started = performance.now()
    const {text} = await post('/api/transcribe','audio/wav',audio)
    const {ops} = await post('/api/extract','application/json',JSON.stringify({source:id,text,items:l.items,concepts:l.concepts}))
    const segment = {id, start:0, end:0, text, status:'pending'}
    l.segments.push(segment)
    apply(l,segment,ops)
    const ids = l.items.map(i=>i.id)
    results.push({subject,id,text,elapsedMs:Math.round(performance.now()-started),ops,items:structuredClone(l.items)})
    if ('AB'.includes(id)) check(id+' leaves zero homework',()=>assert.equal(ids.length,0))
    if (id==='A') check('A teaches evaporation',()=>assert.match(JSON.stringify(l.concepts),/evaporat/i))
    if (id==='C') {
      earlierIds = ids
      check('C assigns Q2 and Q3 on page 32',()=>assert.deepEqual(l.items.map(i=>[i.question,i.page,i.requirement]),[['2','32','required'],['3','32','required']]))
      check('Only Q3 links to A',()=>{assert.ok(!l.items[0].concept);assert.equal(l.items[1].concept,l.concepts[0].id)})
    }
    if (id==='D') check('D patches only the intended fields on the same items',()=>{
      assert.deepEqual(ids,earlierIds); const [q2,q3]=l.items
      assert.equal(q2.requirement,'optional');assert.ok(!q2.due);assert.equal(q3.requirement,'required');assert.match(q3.due,/Friday/i)
      assert.equal(q3.source.due,'D');assert.equal(q2.source.requirement,'D')
    })
    if (id==='E') check('E adds a separate materials reminder',()=>{assert.equal(ids.length,3);assert.equal(l.items[2].requirement,'material');assert.match(l.items[2].due,/next lesson/i)})
    if (id==='F') earlierIds=ids
    if (id==='G') check('Novel history assignment changes 28 to 82, keeping Wednesday and its ID',()=>{
      assert.equal(earlierIds.length,1);assert.deepEqual(ids,earlierIds);assert.equal(results.at(-2).items[0].page,'28');assert.equal(l.items[0].page,'82');assert.match(l.items[0].due,/Wednesday/i);assert.equal(l.concepts.length,0)
    })
  }
}
for (const [subject,turns] of [['Science','ABCDE'],['History','FG']]) {
  try { await run(subject,turns) }
  catch(e) {checks.push({name:subject+' service execution',passed:false,detail:e.message})}
}
await mkdir('evidence',{recursive:true})
await writeFile('evidence/service.json',JSON.stringify({origin,mode:'Controlled WAV via app HTTP endpoints',results,checks},null,2))
console.log(checks)
if (checks.some(c=>!c.passed)) process.exitCode=1

