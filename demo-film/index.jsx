import React from 'react';
import {AbsoluteFill, Audio, Composition, Img, Sequence, interpolate, registerRoot, staticFile, useCurrentFrame} from 'remotion';

const fps=24, navy='#17283e', blue='#1848a1', line='#c5cabb';
const scenes=[
 [0,8,'THE CLASSROOM','A correction can be easy to miss.','For students with dyslexia, copying from the board and listening to a change can compete for attention.','evaporation.jpg'],
 [8,14,'LIVE LESSON','Listen with permission.','The teacher speaks. OpenAI transcribes the lesson and identifies the work to take home.','lessons-desktop.png'],
 [14,23,'THE ASSIGNMENT','Two questions on page 32.','Question three refers back to the puddle example from class.','before-correction.png'],
 [23,30,'SPOKEN CORRECTION','Then the teacher changes it.','Listen for which question becomes optional, and which one gets the deadline.','before-correction.png'],
 [30,37,'UPDATED HOMEWORK','Friday belongs to Q3.','ClassCue edits the existing rows. Q2 has no deadline.','after-correction.png'],
 [37,43,'MATERIALS','Pack a ruler.','“Next lesson” stays attached to the materials reminder.','complete.jpg'],
 [43,52,'BACK AT HOME','Hear the earlier explanation.','Reopen Q3 and play the teacher’s original voice from the lesson.','replaying.jpg'],
 [52,59,'STUDENT PRACTICE','Finish on your own.','Replay the instruction, practise privately, then mark the homework complete.','complete.jpg']
];
const clips=[[0,'opening'],[8,'start'],[14,'C'],[23,'D'],[30,'result'],[37,'reminder'],[40.4,'E'],[43,'play-A'],[52,'close']];
const caps=[
 [0,2.2,'For students with dyslexia,'],[2.2,4.5,'copying homework while listening'],[4.5,6.3,'can mean missing a correction.'],
 [8,10.9,'With permission, ClassCue listens.'],[10.9,13.4,'Here is the assignment.'],
 [14,18.55,'For homework, do questions two and three on page thirty-two.'],[18.55,22.15,'For question three, explain why the puddle disappears.'],
 [23,24.4,'One change.'],[24.4,27.05,'Question two is optional.'],[27.05,29.45,'Only question three is due Friday.'],
 [30,32.5,'Question two is optional.'],[32.5,36.1,'Only question three gets Friday.'],
 [37,39.5,'One more thing to bring.'],[40.4,42.7,'Bring a ruler next lesson.'],
 [43.3,46.1,'Think of the puddle after the rain.'],[46.1,49.9,'Water at the surface changes into water vapor.'],[49.9,51.45,'That’s evaporation.'],
 [52,55.8,'At home, the student can practise a private answer'],[55.8,58.9,'and mark the question complete.']
];
function Shot({scene,i}){
 const frame=useCurrentFrame(),[,end,tag,title,body,file]=scene;
 const reveal=interpolate(frame,[0,10],[0,1],{extrapolateRight:'clamp'});
 const detail=i>=2;
 const crop=i<5?{width:1320,left:-583,top:-380}:i===6?{width:1000,left:-58,top:-355}:{width:1000,left:-58,top:i===5?-230:-132};
 return <div style={{position:'absolute',inset:'114px 64px 114px',display:'flex',alignItems:'center',gap:42,opacity:reveal,transform:'translateY('+((1-reveal)*14)+'px)'}}>
  <div style={{width:420,flexShrink:0}}><div style={{fontSize:17,fontWeight:700,letterSpacing:2,color:blue}}>{tag}</div><h1 style={{fontSize:66,lineHeight:1.04,letterSpacing:-3,margin:'20px 0 22px',color:i===4?blue:navy}}>{title}</h1><p style={{fontSize:25,lineHeight:1.38,color:'#405167',margin:0}}>{body}</p>{i===4&&<div style={{marginTop:28,fontWeight:650,color:blue}}>4.1 s from speech to update</div>}</div>
  <div style={{flex:1,position:'relative',overflow:'hidden',height:detail?365:395,border:'1px solid '+line,borderRadius:18,boxShadow:'0 16px 46px #192c4417',background:i===5?'#e2eee4':'#f8f6ee'}}>
  {file?<Img src={staticFile(file)} style={detail?{position:'absolute',...crop}:{width:'100%',height:'100%',objectFit:i===0?'cover':'contain'}}/>:<div style={{padding:44}}><div style={{color:blue,fontSize:18,fontWeight:700}}>MY HOMEWORK</div><hr style={{border:0,borderTop:'1px solid '+line,margin:'30px 0'}}/><div style={{fontSize:46,fontWeight:700}}>Bring a ruler</div><div style={{marginTop:22,fontSize:28}}>Materials · Next lesson</div></div>}</div>
 </div>
}
function Film(){const frame=useCurrentFrame(),sec=frame/fps,caption=caps.find(([s,e])=>sec>=s&&sec<e)?.[2];return <AbsoluteFill style={{fontFamily:'Segoe UI, Arial, sans-serif',background:'linear-gradient(130deg,#faf8ef,#edf3ee)',color:navy}}>
 <div style={{position:'absolute',top:35,left:64,right:64,display:'flex',alignItems:'center',gap:10,fontWeight:750,fontSize:29}}><span style={{display:'grid',placeItems:'center',width:40,height:40,borderRadius:12,background:'#ffce55'}}>≋</span>ClassCue<span style={{marginLeft:'auto',fontSize:16,fontWeight:600,color:'#526071'}}>Powered by OpenAI</span></div>
 {scenes.map((s,i)=><Sequence key={i} from={s[0]*fps} durationInFrames={(s[1]-s[0])*fps}><Shot scene={s} i={i}/></Sequence>)}
 {clips.map(([s,name])=><Sequence key={name} from={Math.round(s*fps)}><Audio src={staticFile(name+'.wav')}/></Sequence>)}
 {caption&&<div style={{position:'absolute',bottom:39,left:40,right:40,textAlign:'center'}}><span style={{display:'inline-block',fontSize:26,lineHeight:1.35,fontWeight:600,color:'white',background:navy,borderRadius:10,padding:'9px 20px'}}>{caption}</span></div>}
 <div style={{position:'absolute',bottom:0,height:5,background:blue,width:100*frame/(59*fps-1)+'%'}}/></AbsoluteFill>}
registerRoot(()=> <Composition id="ClassCue" component={Film} durationInFrames={59*fps} fps={fps} width={1280} height={720}/>);

