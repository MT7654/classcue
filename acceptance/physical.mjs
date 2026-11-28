import {chromium} from 'playwright'
import {mkdir,writeFile} from 'node:fs/promises'
import {lesson,sleep} from './browser-tools.mjs'

const hosted='https://classcue-lessons.maltoh12345.chatgpt.site'
const origin=process.env.CLASSCUE_URL || hosted
if(origin!==hosted && new URL(origin).hostname!=='127.0.0.1')throw Error('Unexpected test origin')
const diagnostic=process.argv.includes('--diagnose')
const dir=process.env.CLASSCUE_EVIDENCE || 'evidence/physical'
await mkdir(dir,{recursive:true})
let token=''
if(origin===hosted){
 if(process.stdin.isTTY)process.stdin.setRawMode(true)
 process.stderr.write('Ready for private Site access on hidden stdin.\n')
 for await(const data of process.stdin){token+=data;if(/[\r\n]/.test(token)) break}
 process.stdin.pause()
}
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--autoplay-policy=no-user-gesture-required'],ignoreDefaultArgs:['--mute-audio']})
const context=await browser.newContext({permissions:['microphone']})
const page=await context.newPage()
if(origin===hosted)await context.route(origin+'/**',async route=>{
 const response=await route.fetch({headers:{...route.request().headers(),'OAI-Sites-Authorization':'Bearer '+token.trim()},maxRedirects:0,timeout:65000})
 await route.fulfill({response})
})
const report={origin,started:new Date().toISOString(),browser:browser.version(),input:'HTMLAudioElement to Realtek system speakers; separate native getUserMedia microphone track. No digital connection between them.',turns:[],checks:{},requests:[]}
page.on('response',r=>{if(r.url().startsWith(origin+'/api/'))report.requests.push([new URL(r.url()).pathname,r.status()])})
const button=name=>page.getByRole('button',{name,exact:true})
const subject='Science · room test'
const current=()=>lesson(page,subject)
try{
 await page.goto(origin)
 await page.locator('#subject').waitFor();report.coverLoaded=await page.locator('.art-cover img').evaluateAll(async images=>{await Promise.all(images.map(i=>i.decode()));return images.some(i=>i.naturalWidth>0)})
 await page.addScriptTag({content:`window.roomTracks=[];window.roomPeak=0;
 const originalMic=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
 navigator.mediaDevices.getUserMedia=async constraints=>{
   const stream=await originalMic(${diagnostic ? "{audio:{channelCount:1,echoCancellation:false,noiseSuppression:false,autoGainControl:false}}" : "constraints"});
   window.roomTracks.push(...stream.getTracks());
   const context=new AudioContext();await context.resume();
   const input=context.createMediaStreamSource(stream), meter=context.createAnalyser();
   input.connect(meter);const data=new Float32Array(meter.fftSize);
   window.roomMeter=setInterval(()=>{meter.getFloatTimeDomainData(data);let sum=0;for(const v of data)sum+=v*v;window.roomPeak=Math.max(window.roomPeak,Math.sqrt(sum/data.length));},40);
   return stream;
 };`})
 await page.locator('#subject').fill(subject)
 await page.locator('[data-action=start]').click()
 await button('Pause microphone').waitFor({timeout:15000})
 report.checks.recording=await page.locator('#state').innerText()==='Recording'
 report.settings=await page.evaluate(()=>({aec:window.roomTracks[0].getSettings().echoCancellation,noiseSuppression:window.roomTracks[0].getSettings().noiseSuppression}));
 report.speakers=await page.evaluate(async()=>(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='audiooutput').map(d=>d.label));
 report.microphone=await page.evaluate(()=>window.roomTracks[0]?.label)
 let originalIds=[];const evidenceByTurn={}
 await sleep(2200)
 for(const id of (diagnostic?'A':'ABCDE')){
  const before=(await current()).segments.length
  await page.evaluate(()=>window.roomPeak=0)
  const speakerMs=await page.evaluate(async id=>{
    const response=await fetch('/sample/'+id+'.wav')
    if(!response.ok)throw Error('Speaker test source unavailable')
    const url=URL.createObjectURL(await response.blob()), speaker=new Audio(url)
    const output=new AudioContext(), source=output.createMediaElementSource(speaker)
    const gain=output.createGain(), limiter=output.createDynamicsCompressor()
    gain.gain.value=2.5;limiter.threshold.value=-3;limiter.knee.value=3;limiter.ratio.value=16
    source.connect(gain).connect(limiter).connect(output.destination)
    try{
      const ended=new Promise((resolve,reject)=>{speaker.onended=resolve;speaker.onerror=()=>reject(Error('Speaker playback failed'))})
      const began=performance.now()
      await output.resume();await speaker.play();await ended
      return Math.round(performance.now()-began)
    }finally{URL.revokeObjectURL(url);await output.close()}
  },id)
  const peak=await page.evaluate(()=>window.roomPeak)
  const afterSpeech=Date.now()
  const deadline=Date.now()+25000
  let state
  do{await sleep(300);state=await current();const heard=state.segments.slice(before).filter(s=>s.status==='done').map(s=>s.text).join(' ');const expectedWords={A:/evapora|vapou?r/i,B:/partner|minutes/i,C:/homework|page|puddle/i,D:/optional|friday/i,E:/ruler|next lesson/i};if(expectedWords[id].test(heard)&&state.segments.every(s=>s.status!=='pending'))break}while(Date.now()<deadline)
  const q2=state.items.find(i=>i.question==='2'),q3=state.items.find(i=>i.question==='3')
  const expected={A:state.concepts.some(c=>/evaporat/i.test(c.title+' '+c.explanation))&&!state.items.length,B:state.segments.slice(before).some(s=>/partner/i.test(s.text))&&!state.items.length,C:q2&&q3&&q2.page==='32'&&q3.page==='32'&&q2.requirement==='required'&&q3.requirement==='required'&&state.items.length===2,D:q2&&q3&&q3.requirement==='required'&&q2.requirement==='optional'&&!q2.due&&/friday/i.test(q3.due)&&originalIds.join()===state.items.map(i=>i.id).join(),E:state.items.some(i=>i.requirement==='material'&&/ruler/i.test(i.task)&&/next lesson/i.test(i.due))}
  evidenceByTurn[id]=state.segments.slice(before).map(s=>s.id)
  if(id==='C')originalIds=state.items.map(i=>i.id)
  const observedAfterPlaybackMs=Date.now()-afterSpeech
  if(id==='C'||id==='D')await page.screenshot({path:dir+'/'+(id==='C'?'before':'after')+'-correction.png'})
  report.turns.push({letter:id,speakerMs,observedAfterPlaybackMs,peakRms:Number(peak.toFixed(5)),newSegments:state.segments.length-before,expectedObserved:!!expected[id],totalHomework:state.items.length,homework:state.items.map(i=>({id:i.id,page:i.page,question:i.question,requirement:i.requirement,due:i.due,concept:i.concept}))})
  await writeFile(dir+'/progress.json',JSON.stringify({turns:report.turns,segments:state.segments.map(s=>({id:s.id,status:s.status,seconds:s.end-s.start,error:s.error,words:s.text.match(/evaporat\w*|puddle|vapou?r|question|homework|optional|friday|ruler|partner|minutes|bring|lesson|page|thirty|two|three/gi)}))},null,2))
  console.log('Room turn',id,'captured',state.segments.length-before,'expected outcome',!!expected[id],'peak RMS',peak.toFixed(4))
 }
 await button('End lesson').click()
 await page.locator('[data-action=home]').waitFor()
 report.checks.microphoneReleased=await page.evaluate(()=>window.roomTracks.every(t=>t.readyState==='ended'))
 await page.reload()
 await button('Open lesson').click()
 const l=await current(),q=l.items.find(i=>i.question==='3')
 const q2=l.items.find(i=>i.question==='2'),material=l.items.find(i=>i.requirement==='material')
 report.checks.onlyQ3LinksToTeaching=!!q?.concept&&!q2?.concept
 report.checks.scopedCorrection=!!q&&!!q2&&originalIds.includes(q.id)&&originalIds.includes(q2.id)&&
   q2.requirement==='optional'&&!q2.due&&q.requirement==='required'&&/friday/i.test(q.due)&&
   evidenceByTurn.D?.includes(q.source.due)&&evidenceByTurn.D?.includes(q2.source.requirement)
 report.checks.separateRulerReminder=l.items.length===3&&!!material&&/ruler/i.test(material.task)&&/next lesson/i.test(material.due)
 report.sources=l.segments.map(s=>({id:s.id,start:s.start,end:s.end,seconds:Number((s.end-s.start).toFixed(2)),words:s.text.trim().split(/\s+/).filter(Boolean).length,scienceWords:s.text.match(/evaporat\w*|puddle|vapou?r|question|homework|optional|friday|ruler/gi)||[],status:s.status}));
 if(q){
   const earlier=l.concepts.find(c=>c.id===q.concept);report.linkedSources={instruction:q.instruction,changes:q.changes,explanation:earlier?.segment};
   await page.locator('[data-action=expand][data-id="'+q.id+'"]').click()
   report.playbacks=[]
   for(const [id,label,source] of [['A','Hear the explanation',earlier?.segment],['C','Hear the instruction',q.instruction],['D','Hear the change',q.changes.at(-1)]]){
     if(!await button(label).count())continue
     await button(label).click()
     const player=page.locator('#clip audio')
     await page.waitForFunction(()=>document.querySelector('#clip audio')?.ended,{},{timeout:35000})
     const media=await player.evaluate(async a=>{
       const blob=await (await fetch(a.currentSrc)).blob()
       const data=await new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.readAsDataURL(blob)})
       return {rate:a.playbackRate,seconds:a.currentTime,data}
     })
     await writeFile(dir+'/play-'+id+'.wav',Buffer.from(media.data,'base64'))
     const matches=(evidenceByTurn[id]||[]).includes(source)
     const segment=l.segments.find(s=>s.id===source)
     report.playbacks.push({id,source,matches,rate:media.rate,seconds:media.seconds,start:segment?.start,end:segment?.end})
     if(id==='A')report.checks.reopenedOriginalExplanation=matches&&/evaporat|puddle|vapou?r/i.test(await page.locator('#clip p').innerText())
   }
   report.checks.allReopenedClips=report.playbacks.length===3&&report.playbacks.every(p=>p.matches&&p.rate===1)
 }
} catch(e){report.error=(token.trim()?String(e.message).replaceAll(token.trim(),'[redacted]'):String(e.message)).slice(0,220);console.error(report.error)}
finally{await browser.close();await writeFile(dir+(diagnostic?'/diagnostic.json':'/run.json'),JSON.stringify(report,null,2));console.log('Room evidence saved')}
if(report.error||!report.checks.recording||!report.checks.microphoneReleased||report.turns.some(t=>!t.expectedObserved)||(!diagnostic&&(!report.checks.reopenedOriginalExplanation||!report.checks.allReopenedClips||!report.checks.onlyQ3LinksToTeaching||!report.checks.scopedCorrection||!report.checks.separateRulerReminder)))process.exitCode=1

