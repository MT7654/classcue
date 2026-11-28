// Reads the private Sites service credential from stdin and never logs it.
import {join} from 'node:path'
import {tmpdir} from 'node:os'
const mode=['fresh','fixture','accessibility','edit','challenge','reprocess'].find(key=>process.argv.includes('--'+key))||'live'
process.env.CLASSCUE_URL='https://classcue-lessons.maltoh12345.chatgpt.site'
process.env.CLASSCUE_EVIDENCE ||= 'evidence/deployed-'+mode
process.env.CLASSCUE_FRAMES ||= join(tmpdir(),'classcue-site-'+mode)
if(process.stdin.isTTY)process.stdin.setRawMode(true)
process.stderr.write('Ready for private Site access on hidden stdin.\n')
let token=''
for await(const chunk of process.stdin){
 token+=chunk.toString()
 if(/[\r\n]/.test(token))break
}
process.stdin.pause()
globalThis.classCueSiteAccess=token.trim()
if(!globalThis.classCueSiteAccess)throw Error('Private Site access required')
if(mode==='fresh')await import('./resilience.mjs')
else if(mode==='challenge')await import('./challenge.mjs')
else if(mode==='reprocess')await import('./reprocess.mjs')
else if(mode==='accessibility')await import('./accessibility.mjs')
else if(mode==='edit')await import('./manual-edit.mjs')
else{if(mode==='live')process.argv.push('--live');await import('./student.mjs')}

