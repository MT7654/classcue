import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {openBrowser,lesson,waitFor} from './browser-tools.mjs'
const origin=process.env.CLASSCUE_URL||'http://127.0.0.1:5184'
const dir=process.env.CLASSCUE_EVIDENCE||'evidence/fixture'
const {browser,page,button}=await openBrowser(origin,dir)
try{
  await button('Open sample lesson').click()
  await button('Pause screen updates').click()
  await button('Next turn').click()
  await waitFor(async()=>(await lesson(page))?.concepts.length===1)
  assert.ok(await page.getByText('Waiting for a teaching example.').isVisible())
  await button('Resume screen updates').click()
  await button('Hear teaching clip').click()
  const player=await page.locator('#clip audio').elementHandle()
  for(let n=2;n<=4;n++){
    await button('Next turn').click()
    await waitFor(async()=>(await lesson(page))?.segments.length===n)
  }
  assert.ok(await player.evaluate(el=>el.isConnected))
  await button('End lesson').click()
  const before=await lesson(page),q3=before.items.find(i=>i.question==='3')
  await page.locator('[data-action=expand][data-id="'+q3.id+'"]').click()
  await button('Edit homework').click();await page.locator('input[name=page]').fill('33')
  await button('Save edit').click()
  await page.getByText(/Edited by you/).waitFor()
  const item=(await lesson(page)).items.find(i=>i.id===q3.id)
  assert.equal(item.page,'33');assert.equal(item.due,'Friday');assert.equal(item.instruction,q3.instruction)
  assert.deepEqual(item.manual,['page']);assert.deepEqual(item.changes,q3.changes)
  await button('Hear the change').click();assert.ok(await page.locator('#clip audio').evaluate(el=>!el.paused))
  await writeFile(dir+'/edit-and-hold.json',JSON.stringify({origin,checks:['View holds concept during ingestion and catches up on resume','Selected player remains mounted during incoming turns','Manual page edit retains source and due, labels edited field, and correction still plays']},null,2))
  console.log('All three fixture edit and screen-hold tests passed')
}finally{await browser.close()}
