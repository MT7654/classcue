import assert from 'node:assert/strict'
import {randomInt} from 'node:crypto'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {mkdtemp, readFile, writeFile, unlink, rmdir} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {openBrowser, lesson, waitFor} from './browser-tools.mjs'

const origin=process.env.CLASSCUE_URL||'http://127.0.0.1:5187'
const dir=process.env.CLASSCUE_EVIDENCE||'evidence/repair/challenge'
const {browser,page,button,snap}=await openBrowser(origin,dir)
const temp=await mkdtemp(join(tmpdir(),'classcue-challenge-'))
const subject=['Geography','Astronomy','Ecology','Geometry'][randomInt(4)]
const report={origin,subject,mode:'Newly synthesized controlled speech through the live app',checks:[]}
const run=promisify(execFile)
const file=join(temp,'challenge.wav')
async function speak(words){
  const code=`Add-Type -AssemblyName System.Speech
$s=[System.Speech.Synthesis.SpeechSynthesizer]::new()
try {
  $fmt=[System.Speech.AudioFormat.SpeechAudioFormatInfo]::new(24000,[System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen,[System.Speech.AudioFormat.AudioChannel]::Mono)
  $s.SetOutputToWaveFile($env:CLASSCUE_WAVE_FILE,$fmt)
  $s.Speak($env:CLASSCUE_TEACHER_TURN)
} finally { $s.Dispose() }`
  await run('powershell.exe',['-NoProfile','-Command',code],{windowsHide:true,env:{...process.env,CLASSCUE_WAVE_FILE:file,CLASSCUE_TEACHER_TURN:words}})
  const wav64=(await readFile(file)).toString('base64')
  await unlink(file)
  await page.evaluate(wav64=>window.speakFixture({wav64}),wav64)
}
async function committed(n){
  return waitFor(async()=>{const l=await lesson(page,subject);if(l?.segments.some(s=>s.status==='failed'))throw Error(l.segments.at(-1).error);return l?.segments.length>=n&&l.segments.every(s=>s.status==='done')&&l})
}
try{
  await page.locator('#subject').fill(subject)
  await button('Start lesson').click()
  await button('Pause microphone').waitFor()
  // Select novel details only after the lesson has started.
  const original=randomInt(35,59),updated=randomInt(63,96)
  const due=['Tuesday','Thursday','Saturday','Sunday'][randomInt(4)]
  report.assignment={original,updated,due}
  await speak('For homework, read page '+original+' for '+due+'.')
  const first=await committed(1)
  assert.equal(first.items.length,1);assert.equal(first.items[0].page,String(original));assert.equal(first.items[0].due.toLowerCase().includes(due.toLowerCase()),true)
  await speak('A correction. Read page '+updated+' instead. Keep the same deadline.')
  const second=await committed(2)
  assert.equal(second.items.length,1);assert.equal(second.items[0].id,first.items[0].id);assert.equal(second.items[0].page,String(updated))
  assert.equal(second.items[0].due,first.items[0].due);assert.equal(second.items[0].source.due,first.items[0].source.due)
  assert.equal(second.items[0].source.page,second.segments[1].id);assert.equal(second.concepts.length,0)
  report.checks.push('A new spoken page correction preserves the item ID, deadline and original deadline source.')
  await speak('Also, for homework, draw a map of the neighbourhood for Monday.')
  const multiple=await committed(3)
  assert.equal(multiple.items.length,2)
  await speak('That one is due Friday.')
  const ambiguous=await committed(4)
  assert.deepEqual(ambiguous.items,multiple.items)
  assert.ok(ambiguous.notes.some(note=>note.source===ambiguous.segments[3].id))
  report.checks.push('An ambiguous spoken deadline left both assignments intact and produced a source-linked clarification.')
  await button('End lesson').click()
  await page.locator('[data-action=home]').waitFor();await page.reload();await button('Open lesson').click()
  const saved=await lesson(page,subject)
  assert.deepEqual(saved.items,ambiguous.items);report.checks.push('The independent assignments, correction and clarification survive reopening.')
  report.transcripts=saved.segments.map(s=>s.text);report.items=saved.items;report.clarifications=saved.notes
  await snap('reopened-challenge')
}catch(error){report.failure=error.message;process.exitCode=1}
finally{await browser.close();await unlink(file).catch(()=>{});await rmdir(temp);await writeFile(join(dir,'run.json'),JSON.stringify(report,null,2));console.log(report)}

