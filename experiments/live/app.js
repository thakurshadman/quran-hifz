import {createTilawa,prepareMicrophone} from '@tilawa/core/web'
const $=id=>document.getElementById(id)
const action=$('action'), status=$('status'), settings=$('settings')
const base=new URL('./',location.href).href
let policy, engine, verses, session, mic, prepared, mode, position, locked, failed
const flags=new Map()
const selected=()=>settings.querySelector(':checked').value==='practice'?0:Number($('when').value)
function reset(){
  $('verse').replaceChildren()
  $('feedback').textContent=''
  $('meter').hidden=true
  $('vibration').hidden=!navigator.vibrate || selected()===2
  flags.clear()
  position=null
  locked=false
  failed=false
}
settings.onchange=()=>{
  reset()
  const choice=selected()
  $('timing').hidden=!choice
  $('note').textContent=['Follow the words live. Pause for a breath whenever you need.',
    'Text stays hidden. Review prompts appear as you recite.',
    'Recite without interruptions. Review prompts appear after you finish.'][choice]
  if(engine) status.textContent='Ready when you are'
}
function render(done=false){
  if(!policy.reveal(mode,done)) return
  const alerts=[...flags.values()].filter(e=>policy.show_alert(mode,done,e.state==='confirmed',e.state==='resolved'))
  $('feedback').textContent=(done?alerts:alerts.slice(-1)).map(e=>
    'Review ayah '+e.location.ayah+', word '+e.location.word+' · '+e.errorClass.replaceAll('_',' ')).join('\n')
  if(done){
    status.textContent=failed?'Audio interrupted. Please try again.':!position?'No clear match. Try again.':
      'Reached ayah '+position.ayah+' · '+(alerts.length?alerts.length+' to review':'No confirmed alerts')
    if(failed) $('feedback').textContent=''
    return
  }
  if(!locked){
    $('verse').replaceChildren()
    status.textContent='Listening · Finding your place…'
    return
  }
  status.textContent='Ayah '+position.ayah+' of 7 · Word '+position.word
  if(!mode){
    $('verse').replaceChildren(...verses[position.ayah-1].w.map((word,i)=>{
      const el=document.createElement(i+1===position.word?'mark':'span')
      el.textContent=word+' '
      return el
    }))
  }
}
function event(e){
  if(e.type==='position'){
    locked=e.state==='locked' && !!e.observed[0]
    if(locked)position=e.observed[0].word
    render()
  }
  if(e.type==='checker'){
    const old=flags.get(e.id)
    flags.set(e.id,e)
    if(!failed && mode!==2 && e.state==='confirmed' && old?.state!=='confirmed' && $('buzz').checked)
      navigator.vibrate?.(60)
    render()
  }
}
function release(){
  prepared?.release()
  prepared=null
  mic=null
  session?.dispose()
  session=null
  settings.disabled=false
  $('meter').hidden=true
  action.disabled=false
  action.textContent='Start reciting'
}
async function toggle(){
  action.disabled=true
  if(mic){
    action.textContent='Reviewing…'
    try {await mic.stop();render(true)}
    catch {reset();status.textContent='Could not finish. Please retry.'}
    finally {release()}
    return
  }
  reset()
  mode=selected()
  settings.disabled=true
  status.textContent='Allow microphone access to begin'
  try {
    prepared=prepareMicrophone()
    session=engine.startMemorization({surah:1,fromAyah:1,toAyah:7},
      {confirm:{after:'next-word'},pronunciation:$('level').selectedIndex===1})
    session.subscribe(event)
    const current=session
    const interrupt=()=>{
      if(session!==current)return
      failed=true
      if(mic&&!action.disabled)void toggle()
    }
    const stream=await prepared.stream
    const [track]=stream.getAudioTracks()
    track.addEventListener('ended',interrupt,{once:true})
    if(track.readyState!=='live')throw Error('Microphone stopped')
    mic=await engine.listen(session,{prepared,
      onLevel:db=>$('meter').style.setProperty('--level',Math.min(100,Math.max(0,(db+65)*1.8))+'%'),
      onError:interrupt})
    $('meter').hidden=false
    status.textContent='Listening · Recite Al-Fatiha'
    action.textContent='Finish'
    action.disabled=false
    if(failed)await toggle()
  }catch(err){
    release()
    status.textContent='Microphone unavailable. Allow access in Safari or Chrome and retry.'
  }
}
window.addEventListener('pagehide',()=>{prepared?.release();mic?.stop().catch(()=>{})})
async function init(){
  action.disabled=true
  try{
    policy=(await WebAssembly.instantiate(await (await fetch('./policy.wasm')).arrayBuffer())).instance.exports
    const reference=await (await fetch('./reference/ref-v3.json')).json()
    verses=reference.ayahs.filter(a=>a.s===1)
    engine=await createTilawa({tier:'lite',reference,assetBase:base,wasmPaths:base,threads:1,telemetry:false,
      onProgress:p=>{status.textContent='Preparing '+p.stage+' · '+Math.round(p.fraction*100)+'%'}})
    settings.onchange()
    action.onclick=toggle
    action.textContent='Start reciting'
  }catch(e){
    console.error(e)
    status.textContent='Could not load the speech model. Check your connection.'
    action.textContent='Retry loading'
    action.onclick=init
  }
  action.disabled=false
}
init()
