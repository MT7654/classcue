import assert from 'node:assert/strict'
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import {join,basename} from 'node:path'
import {tmpdir} from 'node:os'
import {openBrowser,lesson,waitFor,sleep,recordScreen} from './browser-tools.mjs'
const origin=process.env.CLASSCUE_URL||'http://127.0.0.1:5181'
const live=process.argv.includes('--live')
const mode=live?'live':'fixture'
const dir=process.env.CLASSCUE_EVIDENCE||'evidence/'+mode
const rawDir=process.env.CLASSCUE_FRAMES||join(tmpdir(),'classcue-screen-'+basename(dir))
const results=[],latencies=[],boundaries=[]
const {browser,page,snap}=await openBrowser(origin,dir)
const recording=await recordScreen(page,rawDir)
const failedChecks=[]; const check=(name,fn)=>{try{fn();results.push(name);console.log('PASS',name)}catch(e){failedChecks.push({name,detail:e.message});console.log('FAIL',name,e.message)}}
const click=async(pattern)=>{
  const el=page.locator('button,summary,a').filter({hasText:pattern}).first()
  await el.click()
}
const now=()=>lesson(page)
const mark=(name,file,when)=>recording.mark(name,file,when)
const pendingErrors=[]
page.on('pageerror',e=>pendingErrors.push(e.message))
async function speech(letter){
  const began=Date.now()
  await page.evaluate(letter=>window.speakFixture(letter),letter)
  mark('input '+letter,'public/sample/'+letter+'.wav',await page.evaluate(()=>window.fixtureBegan)||began)
}
async function committed(count,subject){
  return waitFor(async()=>{const l=await lesson(page,subject);if(l?.segments.some(s=>s.status==='failed'))throw Error(JSON.stringify(l.segments.filter(s=>s.status==='failed')));return l?.segments.filter(s=>s.status==='done').length>=count?l:null})
}
async function advance(letter,n){
  if(live) await speech(letter)
  else await click(/next turn/i)
  const end=Date.now()
  if(live)await sleep(1600); const l=await committed(n); if(live)await page.waitForLoadState('networkidle')
  await sleep(200)
  if(live){const measured=await page.evaluate(()=>({speechEndToRenderedCommitMs:Math.round((window.commitMarks.filter(t=>t>=window.fixtureSpeechEnd).at(-1)??NaN)-window.fixtureSpeechEnd),inputToHearingSpeechMs:window.hearingAt==null?null:window.hearingAt-window.fixtureBegan,voicePhases:window.voicePhases}));latencies.push({letter,...measured,fromEndOfWavToPollMs:Date.now()-end})}
  return l
}
async function play(pattern,letter){
  const before=await page.evaluate(()=>window.played.length)
  await click(pattern)
  const out=join(dir,'play-'+letter+'.wav')
  await page.waitForFunction(before=>window.played.length>before && window.played.at(-1).ended,before,{timeout:22000})
  const rec=await page.evaluate(async()=>{const r=window.played.at(-1);const bytes=Uint8Array.from(await r.payload);let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));return {start:r.start,end:r.end,b64:btoa(binary)}})
  const bytes=Buffer.from(rec.b64,'base64')
  mark('play '+letter,out,await page.evaluate(()=>window.played.at(-1).playingAt))
  await writeFile(out,bytes)
  boundaries.push({clip:letter,start:rec.start,end:rec.end})
  if(!live)check('Exact original '+letter+' played to its end',()=>assert.ok(bytes.equals(source[letter])))
}
const source=Object.fromEntries(await Promise.all('ACD'.split('').map(async k=>[k,await readFile('public/sample/'+k+'.wav')])))
let failure
try{
  await snap('lessons-desktop')
  if(process.env.CLASSCUE_FILM_TAKE)await sleep(1800)
  if(live){
    await page.locator('input').first().fill('Science')
    await click(/start lesson/i)
    await waitFor(()=>page.evaluate(()=>!!window.testMic.last))
  }else await click(/open sample/i)
  await sleep(600)
  const A=await advance('A',1);check('A teaches only',()=>{assert.equal(A.items.length,0);assert.equal(A.concepts.length,1)})
  const B=await advance('B',2);check('B remains classwork',()=>assert.equal(B.items.length,0))
  const C=await advance('C',3)
  check('C assigns two required questions on page 32',()=>{assert.equal(C.items.length,2);for(const i of C.items){assert.equal(i.page,'32');assert.equal(i.requirement,'required')}})
  await snap('before-correction')
  const D=await advance('D',4);const q2=D.items.find(i=>/2|two/i.test(i.question)),q3=D.items.find(i=>/3|three/i.test(i.question))
  check('D updates same homework IDs with correct scope',()=>{assert.deepEqual(C.items.map(i=>i.id),D.items.map(i=>i.id));assert.equal(q2.requirement,'optional');assert.ok(!q2.due);assert.match(q3.due,/friday/i);assert.equal(q3.requirement,'required');assert.equal(q3.source.due,D.segments[3].id);assert.equal(q2.source.requirement,D.segments[3].id)})
  check('Only Q3 links to the earlier example',()=>{assert.ok(!q2.concept);assert.equal(q3.concept,A.concepts[0].id)})
  await snap('after-correction');await sleep(1200)
  await page.setViewportSize({width:390,height:844});await snap('live-mobile');await page.setViewportSize({width:1280,height:900})
  const E=await advance('E',5);check('E preserves next lesson wording on separate ruler reminder',()=>{assert.equal(E.items.length,3);const item=E.items.find(x=>x.requirement==='material');assert.match(item.task,/ruler/i);assert.match(item.due,/next lesson/i);assert.deepEqual(E.items.find(x=>x.id===q3.id),q3)})
  if(live)check('Each spoken turn shows microphone feedback, transcription and lesson processing',()=>{
    for(const turn of latencies){
      assert.ok(turn.inputToHearingSpeechMs>=0 && turn.inputToHearingSpeechMs!==null)
      for(const phase of ['Hearing speech','Transcribing with OpenAI','Checking lesson for updates'])assert.ok(turn.voicePhases.includes(phase),phase)
    }
  })
  await click(/end lesson/i)
  await waitFor(async()=>{const l=await now();return l.state!=='live'})
  
  assert.ok(await page.evaluate(()=>window.testMic.streams.every(s=>s.getTracks().every(t=>t.readyState==='ended'))))
  if(live)results.push('Ending releases all microphone tracks'); await page.reload();await sleep(350)
  if(!(await page.locator('button,summary').filter({hasText:/puddle disappears|explain why/i}).count()))await click(/^open lesson$/i)
  await page.locator('[data-action=expand][data-id="'+q3.id+'"]').click()
  await snap('homework-desktop')
  await play(/hear the explanation/i,'A')
  assert.equal(await page.locator('#clip p').innerText(),A.segments[0].text)
  await play(/hear the instruction/i,'C')
  assert.equal(await page.locator('#clip p').innerText(),C.segments[2].text)
  await play(/hear the change/i,'D')
  assert.equal(await page.locator('#clip p').innerText(),D.segments[3].text)
  results.push('All three reopened players displayed their own source transcript')
  
  assert.equal(await page.evaluate(()=>window.testMic.requests),0);results.push('Opening homework never requested a microphone')
  await page.setViewportSize({width:390,height:844});await snap('homework-mobile')
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));results.push('390 px layout fits')
  await page.setViewportSize({width:640,height:450});await snap('zoom-reflow')
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));results.push('Reflow at equivalent of 1280 px / 200% zoom fits')
  await page.keyboard.press('Tab');assert.ok(await page.evaluate(()=>document.activeElement.matches('button,summary,input,select,a,[tabindex]')));results.push('Tab reaches a focusable control')
  await page.setViewportSize({width:1280,height:900})
  await click(/record answer/i);await speech('H');await click(/stop.*(answer|record)|finish.*(answer|record)/i)
  await click(/play.*(answer|rehearsal)|listen.*answer/i);await sleep(650);await click(/discard.*(answer|rehearsal)/i)
  const afterPractice=await now();assert.deepEqual(afterPractice.items,E.items);results.push('Private rehearsal recorded, played and discarded without changing homework')
  await click(/mark complete/i);await waitFor(async()=>(await now()).items.find(i=>i.id===q3.id).done)
  await page.reload();await sleep(300)
  assert.ok((await now()).items.find(i=>i.id===q3.id).done);results.push('Completion persisted after reload')
  await page.locator('[data-action=open]').first().click()
  const restoredToggle=page.locator('[data-action=expand][data-id="'+q3.id+'"]')
  await restoredToggle.waitFor()
  if ((await restoredToggle.getAttribute('aria-expanded'))!=='true') await restoredToggle.click()
  await click(/undo completion/i);await waitFor(async()=>!(await now()).items.find(i=>i.id===q3.id).done);results.push('Undo persisted')
}catch(e){failure=e.message;console.log('FAIL',failure);console.log((await page.locator('body').innerText()).slice(0,4200));await snap('failure')}
finally{
  await recording.stop()
  if(!failure&&failedChecks.length)failure=JSON.stringify(failedChecks);const l=await now().catch(()=>null)
  await mkdir(dir,{recursive:true});await writeFile(join(dir,'run.json'),JSON.stringify({origin,browser:browser.version(),mode,results,failure,latencies,boundaries,segments:l?.segments,items:l?.items,pendingErrors},null,2))
  await browser.close()
}
if(failure)process.exitCode=1







