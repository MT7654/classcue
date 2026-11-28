import {openBrowser,waitFor,lesson,sleep} from './browser-tools.mjs'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const origin=process.env.CLASSCUE_URL||'http://127.0.0.1:5181'
const dir=process.env.CLASSCUE_EVIDENCE||'evidence/accessibility'
const {page,browser,snap}=await openBrowser(origin,dir)
const results=[]
async function keyboardActivate(action,options={}){
  const match=()=>page.evaluate(({action,id})=>{
    const el=document.activeElement
    return el?.dataset?.action===action&&(!id||el.dataset.id===id)
  },{action,id:options.id})
  for(let i=0;i<52&&!await match();i++) await page.keyboard.press('Tab')
  assert.ok(await match(),'Tab sequence did not reach '+action)
  const focus=await page.evaluate(()=>{const s=getComputedStyle(document.activeElement); return document.activeElement.matches(':focus-visible')&&s.outlineStyle!=='none'&&parseFloat(s.outlineWidth)>0})
  assert.ok(focus,'No visible keyboard outline on '+action)
  if(options.capture)await snap(options.capture)
  await page.keyboard.press('Enter');await sleep(180)
}
let failure
try{
  await keyboardActivate('sample',{capture:'start-with-keyboard'})
  for(let i=0;i<5;i++)await keyboardActivate('next')
  await keyboardActivate('end')
  const l=await lesson(page);const q3=l.items.find(i=>i.question==='3')
  await keyboardActivate('expand',{id:q3.id})
  await keyboardActivate('play',{id:l.concepts[0].segment})
  assert.ok(await page.locator('audio').evaluate(el=>!el.paused))
  await keyboardActivate('done',{id:q3.id})
  await waitFor(async()=>(await lesson(page)).items.find(i=>i.id===q3.id).done)
  results.push('Keyboard-only lesson start, five turns, end, Q3 expansion, earlier explanation playback and completion, with visible focus on each action')
  await page.keyboard.press('Control+=');await page.keyboard.press('Control+=');await page.keyboard.press('Control+=');await page.keyboard.press('Control+=')
  const settings=await page.context().newPage();await settings.goto('chrome://settings/appearance');await settings.evaluate(async()=>{await chrome.settingsPrivate.setDefaultZoom(2)}).catch(()=>{});await settings.close();await sleep(350);const realZoom=await page.evaluate(()=>window.devicePixelRatio)
  if(realZoom!==2)await page.evaluate(()=>document.documentElement.style.zoom='200%')
  await snap('200-percent')
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  results.push(realZoom===2?'Native 200% browser zoom fits':'CSS zoom at 200% fits. Native Chrome zoom did not activate via headless browser shortcut.')
  const restore=await page.context().newPage();await restore.goto('chrome://settings/appearance');await restore.evaluate(async()=>{await chrome.settingsPrivate.setDefaultZoom(1)}).catch(()=>{});await restore.close();await page.evaluate(()=>document.documentElement.style.zoom='');await page.setViewportSize({width:390,height:844})
  const buttons=await page.locator('button:visible').evaluateAll(els=>els.map(el=>({name:el.textContent.trim(),height:el.getBoundingClientRect().height,width:el.getBoundingClientRect().width})))
  await writeFile(dir+'/touch-targets.json',JSON.stringify(buttons,null,2))
  assert.ok(buttons.every(b=>b.height>=43&&b.width>=43));results.push('All visible homework button targets >= 43 CSS px at 390px')
}catch(e){failure=e.message;console.log(failure)}
finally{await writeFile(dir+'/run.json',JSON.stringify({results,failure},null,2));await browser.close();console.log(results)}
if(failure)process.exitCode=1

