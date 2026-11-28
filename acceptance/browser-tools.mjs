import {createRequire} from 'node:module'
import {mkdir, writeFile} from 'node:fs/promises'
import {join} from 'node:path'
const require=createRequire(import.meta.url)
export const sleep=ms=>new Promise(r=>setTimeout(r,ms))
export async function openBrowser(origin,dir){
  await mkdir(dir,{recursive:true})
  const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright')
  const options={channel:process.env.CHROME_CHANNEL||'chrome',headless:true,args:['--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding']}
  const content={viewport:{width:1280,height:900},reducedMotion:'reduce'}; const persistent=dir.endsWith('accessibility')?await chromium.launchPersistentContext('',{...options,...content}):null; const browser=persistent?.browser()||await chromium.launch(options); const context=persistent||await browser.newContext(content); const page=await context.newPage()
  page.setDefaultTimeout(7500)
  await page.addInitScript(()=>{
    // Only the input device is substituted. ClassCue captures, segments and sends the PCM.
    window.testMic={requests:0,streams:[],deny:false}
    navigator.mediaDevices.getUserMedia=async()=>{
      window.testMic.requests++
      if(window.testMic.deny) throw new DOMException('Permission denied','NotAllowedError')
      const ctx=new AudioContext({sampleRate:24000})
      await ctx.resume()
      let dest, feed
      if(typeof MediaStreamTrackGenerator === 'function' && typeof AudioData === 'function'){
        // A controlled microphone has its own clock. Supply a continuous stream
        // of timestamped PCM, including silence, independent of speaker rendering.
        const track=new MediaStreamTrackGenerator({kind:'audio'})
        dest={stream:new MediaStream([track])}
        const writer=track.writable.getWriter(),rate=24000,block=480
        let source, at=0, onEnd, frame=0, lastSpeech=0
        const origin=performance.now()
        feed=(buffer,last)=>new Promise(resolve=>{source=buffer.getChannelData(0);at=0;onEnd=resolve;lastSpeech=last})
        const tick=async()=>{
          if(track.readyState==='ended')return
          const samples=new Float32Array(block)
          if(source){
            if(at===0)window.fixtureBegan=Date.now()
            samples.set(source.subarray(at,at+block))
            if(at<=lastSpeech && lastSpeech<at+block)window.fixtureSpeechEnd=performance.now()+(lastSpeech-at)*1000/rate
            at+=block
          }
          const packet=new AudioData({format:'f32-planar',sampleRate:rate,numberOfChannels:1,numberOfFrames:block,timestamp:frame*20000,data:samples})
          try{await writer.write(packet)}finally{packet.close()}
          frame++
          if(source && at>=source.length){source=null;onEnd()}
          setTimeout(()=>tick().catch(()=>{}),Math.max(0,origin+frame*20-performance.now()))
        }
        void tick().catch(()=>{})
      }else dest=ctx.createMediaStreamDestination()
      window.testMic.streams.push(dest.stream)
      window.testMic.last={ctx,dest,feed}
      return dest.stream
    }
    window.speakFixture=async(letter)=>{
      const {ctx,dest,feed}=window.testMic.last
      const buffer=typeof letter==='string'
        ? await (await fetch('/sample/'+letter+'.wav')).arrayBuffer()
        : Uint8Array.from(atob(letter.wav64),c=>c.charCodeAt(0)).buffer
      const wav=await ctx.decodeAudioData(buffer)
      const pcm=wav.getChannelData(0);let last=pcm.length-1;while(last>0 && Math.abs(pcm[last])<0.008)last--;
      window.fixtureSpeechEnd=performance.now()+last*1000/wav.sampleRate
      window.hearingAt=null;window.captureFeedback?.disconnect();window.voicePhases=[]
      const pipeline=document.querySelector('#pipeline')
      window.captureFeedback=new MutationObserver(()=>{
        if(pipeline?.textContent && !window.voicePhases.includes(pipeline.textContent))window.voicePhases.push(pipeline.textContent)
        if(window.hearingAt==null && pipeline?.textContent==='Hearing speech')window.hearingAt=Date.now()
      })
      if(pipeline)window.captureFeedback.observe(pipeline,{childList:true,subtree:true,characterData:true})
      window.commitMarks=[];const signature=()=>['#concept','#items','#transcript'].map(sel=>document.querySelector(sel)?.textContent||'').join('|');let previous=signature();window.turnObserver?.disconnect();window.turnObserver=new MutationObserver(()=>{const next=signature();if(next!==previous){window.commitMarks.push(performance.now());previous=next}});window.turnObserver.observe(document.body,{childList:true,subtree:true,characterData:true});
      if(feed){if(dest.stream.active)await feed(wav,last);else await new Promise(r=>setTimeout(r,wav.duration*1000));return wav.duration}
      const source=ctx.createBufferSource(); source.buffer=wav;source.connect(dest)
      return new Promise(resolve=>{source.onended=()=>resolve(wav.duration);source.start()})
    }
    window.played=[]
    const original=HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play=function(){
      const rec={src:this.currentSrc||this.src,start:this.currentTime,began:performance.now(),ended:false}
      window.played.push(rec)
      this.addEventListener('playing',()=>{rec.playingAt=Date.now()},{once:true})
      this.addEventListener('ended',()=>{rec.end=this.currentTime;rec.ended=true},{once:true})
      rec.payload=fetch(rec.src).then(r=>r.arrayBuffer()).then(b=>Array.from(new Uint8Array(b)))
      return original.call(this)
    }
  })
  if(globalThis.classCueSiteAccess) {
    const allowedOrigin=new URL(origin).origin
    if(allowedOrigin!=='https://classcue-lessons.maltoh12345.chatgpt.site') throw Error('Unexpected private Site origin')
    await page.context().route(allowedOrigin+'/**',async route=>{
      const response=await route.fetch({headers:{...route.request().headers(),'OAI-Sites-Authorization':'Bearer '+globalThis.classCueSiteAccess},maxRedirects:0,timeout:65000})
      await route.fulfill({response})
    })
  }
  await page.goto(origin)
  await page.locator('#subject').waitFor()
  await page.locator('.art-cover img').evaluateAll(images=>Promise.all(images.map(image=>image.decode())))
  const button=(name)=>page.getByRole('button',{name,exact:true})
  const snap=async(name)=>page.screenshot({path:join(dir,name+'.png')})
  return {browser,page,button,snap}
}
export async function lesson(page,subject){
  return page.evaluate(async(subject)=>{
    const db=await new Promise((resolve,reject)=>{const q=indexedDB.open('classcue-lessons');q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error)})
    if(!db.objectStoreNames.contains('lessons')) {db.close();return null}
    const lessons=await new Promise(resolve=>{const q=db.transaction('lessons').objectStore('lessons').getAll();q.onsuccess=()=>resolve(q.result)})
    db.close();return lessons.filter(l=>!subject||l.subject===subject).sort((a,b)=>b.started-a.started)[0]
  },subject)
}
export async function waitFor(test,timeout=65000){
  const start=Date.now()
  while(Date.now()-start<timeout){const value=await test();if(value)return value;await sleep(150)}
  throw Error('Timed out waiting for committed state.')
}
export async function recordScreen(page,dir) {
  await mkdir(dir,{recursive:true})
  const client=await page.context().newCDPSession(page)
  const frames=[],events=[]
  let start=Date.now(),n=0
  const pending=[]
  client.on('Page.screencastFrame',e=>{
    void client.send('Page.screencastFrameAck',{sessionId:e.sessionId}).catch(()=>{})
    const file=String(n++).padStart(6,'0')+'.jpg'
    pending.push(writeFile(join(dir,file),Buffer.from(e.data,'base64')))
    frames.push({file,at:(Date.now()-start)/1000})
  })
  await client.send('Page.startScreencast',{format:'jpeg',quality:78,maxWidth:1280,maxHeight:900})
  return {mark:(name,audio,when=Date.now())=>events.push({name,audio,at:(when-start)/1000}),stop:async()=>{
    await client.send('Page.stopScreencast');await Promise.all(pending)
    await writeFile(join(dir,'timeline.json'),JSON.stringify({frames,events,end:(Date.now()-start)/1000}))
  }}
}



