import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {openBrowser,lesson,waitFor,sleep} from './browser-tools.mjs'
const origin=process.env.CLASSCUE_URL||'http://127.0.0.1:5181'
const dir=process.env.CLASSCUE_EVIDENCE||'evidence/resilience'
const {browser,page,button,snap}=await openBrowser(origin,dir)
const passes=[],requests=[]; page.on('response',r=>{if(r.url().includes('/api/'))requests.push([new URL(r.url()).pathname,r.status()])})
const mark=s=>{passes.push(s);console.log('PASS',s)}
const fresh=async()=>lesson(page,'History')
const capture=letter=>page.evaluate(l=>window.speakFixture(l),letter)
async function ready(n){
  return waitFor(async()=>{const l=await fresh();if(l?.segments.some(s=>s.status==='failed'))throw Error(l.segments.find(s=>s.status==='failed').error);return l?.segments.length>=n&&l.segments.every(s=>s.status==='done')&&l})
}
let failure
try{
  await page.evaluate(()=>window.testMic.deny=true)
  await page.locator('#subject').fill('History')
  await button('Start lesson').click()
  await page.locator('#notice').filter({hasText:/microphone unavailable/i}).waitFor();await snap('mic-denied')
  await page.evaluate(()=>window.testMic.deny=false)
  await button('Start lesson').click();await button('Pause microphone').waitFor()
  mark('Denied mic surfaces recovery and a second Start succeeds')
  await sleep(1200);assert.equal((await fresh()).items.length,0);assert.equal((await fresh()).segments.length,0);mark('Silent capture produces no turn or homework')
  await capture('F');const F=await ready(1);assert.equal(F.items.length,1);assert.equal(F.items[0].page,'28');assert.match(F.items[0].due,/wednesday/i);assert.equal(F.items[0].requirement,'required')
  await button('Pause microphone').click();assert.ok(await page.evaluate(()=>window.testMic.last.dest.stream.getTracks().every(t=>t.readyState==='ended')))
  await capture('H');await button('Resume microphone').click();await sleep(400)
  await capture('G');const G=await ready(2)
  assert.equal(G.items.length,1);assert.equal(G.items[0].id,F.items[0].id);assert.equal(G.items[0].page,'82');assert.match(G.items[0].due,/Wednesday/i);assert.equal(G.concepts.length,0)
  assert.ok(!G.segments.some(s=>/ukulele|purple/i.test(s.text)))
  mark('Paused distinctive phrase omitted and capture resumed')
  mark('Fresh live history assignment retains stable ID, Wednesday deadline and requirement after correction to page 82')
  await snap('fresh-assignment')
  // Induce loss only at the browser's real transcription boundary.
  await page.route('**/api/transcribe',route=>route.abort('internetdisconnected'))
  await capture('E')
  await waitFor(async()=>(await fresh())?.segments.some(s=>s.status==='failed'))
  await button('End lesson').click();await waitFor(async()=>(await fresh()).state==='interrupted')
  await page.reload();await button('Open lesson').click()
  await button('Retry processing').waitFor()
  assert.equal((await fresh()).items[0].page,'82')
  mark('Network loss persists audio and previous homework across reload with visible retry')
  await page.unroute('**/api/transcribe')
  for(let attempt=0;attempt<2;attempt++){
    const event=page.waitForResponse(r=>r.url().endsWith('/api/extract') || (r.url().endsWith('/api/transcribe')&&!r.ok()),{timeout:65000})
    await button('Retry processing').click();const response=await event
    if(response.ok())break
    await sleep(450)
  }
  await waitFor(async()=>(await fresh()).segments.every(s=>s.status==='done'),8000)
  mark('Retry transcribes saved audio after reconnection')
  await page.locator('[data-action=expand]').first().click()
  await page.getByText('No linked teaching example.').waitFor();assert.equal(await button('Hear the explanation').count(),0)
  mark('Unsupported teaching example has an explanation and no dead playback action')
  await page.locator('[data-action=home]').click();await button('Open sample lesson').click();await button('Next turn').click();await page.getByText('Evaporation',{exact:true}).waitFor()
  await button('End lesson').click();await page.locator('[data-action=home]').click()
  const sample=await lesson(page,'Science')
  const countAudio=()=>page.evaluate(async prefix=>{
    const db=await new Promise(r=>{const x=indexedDB.open('classcue-lessons');x.onsuccess=()=>r(x.result)})
    const count=await new Promise(r=>{const x=db.transaction('audio').objectStore('audio').count(IDBKeyRange.bound(prefix+'/',prefix+'/\uffff'));x.onsuccess=()=>r(x.result)});db.close();return count
  },sample.id)
  assert.ok((await countAudio())>0)
  page.once('dialog',dlg=>dlg.accept())
  await page.locator('[data-action=delete]').filter({visible:true}).first().click()
  await waitFor(async()=>(await countAudio())===0)
  assert.ok(!(await lesson(page,'Science')));mark('Confirmed sample deletion removed lesson and stored audio')
}catch(e){failure=e.message;console.log('FAIL',failure);await snap('failure')}
finally{await writeFile(dir+'/run.json',JSON.stringify({origin,passes,failure,requests,segments:(await fresh())?.segments},null,2));await browser.close()}
if(failure)process.exitCode=1



