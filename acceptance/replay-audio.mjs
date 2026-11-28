import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'

// Compare the energy envelope of the actual media blob played by Chrome with
// each teacher input. Input-device and VAD lead-in can shift the first samples.
function envelope(path){
 const wav=readFileSync(path), start=wav.indexOf('data')+8
 assert.ok(start>=8)
 const values=[]
 for(let p=start;p+480<=wav.length;p+=480){
  let energy=0
  for(let i=0;i<240;i++)energy+=wav.readInt16LE(p+2*i)**2
  values.push(Math.sqrt(energy/240))
 }
 return values
}
function correlation(a,b,offset){
 let sumA=0,sumB=0,sqA=0,sqB=0,cross=0,n=0
 for(let i=20;i<b.length-20;i++){
  const j=i+offset
  if(j<0||j>=a.length)continue
  const x=a[j],y=b[i]
  sumA+=x;sumB+=y;sqA+=x*x;sqB+=y*y;cross+=x*y;n++
 }
 return (n*cross-sumA*sumB)/Math.sqrt((n*sqA-sumA*sumA)*(n*sqB-sumB*sumB))
}
const dir=process.argv[2]||'evidence/deployed-live'
const results={}
for(const label of 'ACD'){
 const played=envelope(join(dir,'play-'+label+'.wav'))
 const scores={}
 for(const candidate of 'ABCDE'){
  const input=envelope('public/sample/'+candidate+'.wav')
  const offsets=Array.from({length:121},(_,i)=>i-60)
  scores[candidate]=Math.max(...offsets.map(n=>correlation(played,input,n)))
 }
 assert.equal(Object.keys(scores).sort((a,b)=>scores[b]-scores[a])[0],label)
 assert.ok(scores[label]>.85)
 results[label]=Object.fromEntries(Object.entries(scores).map(([c,v])=>[c,Number(v.toFixed(3))]))
}
writeFileSync(join(dir,'playback-comparison.json'),JSON.stringify(results,null,2))
console.log('The played media matched original clips A, C and D.',results)

