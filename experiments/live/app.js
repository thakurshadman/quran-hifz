import {journal} from './journal.js'
import {connect} from "./bridge.js"
import {startMicrophone,prepareMicrophone} from '@tilawa/core/web'
const $=id=>document.getElementById(id)
const action=$('action'), status=$('status'), settings=$('settings')
const base=new URL('./',location.href).href
let policy, engine, verses, session, mic, prepared, mode, position, locked, failed
const flags=new Map()
let log
const shown=new Set()
function clearLog(){
  log=null
  $('journal').open=false
  shown.clear()
  $('journal').hidden=true
  $('entries').replaceChildren()
  $('count').textContent=''
  $('meta').textContent=''
}
function displayLog(done=false){
  if(!log || !policy.reveal(mode,done))return
  $('journal').hidden=false
  $('meta').textContent=log.title
  $('count').textContent='('+log.records.length+')'
  $('entries').replaceChildren(...log.records.slice().reverse().map(line=>{
    const item=document.createElement('li')
    item.textContent=line
    return item
  }))
  $('save').disabled=false
  $('clear').disabled=!done
}
$('clear').onclick=clearLog
$('save').onclick=()=>{
  if(!log || $('journal').hidden)return
  const a=document.createElement('a')
  a.download='hifz-session.txt'
  a.href=URL.createObjectURL(new Blob([log.text()],{type:'text/plain'}))
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),10000)
}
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
  if(!failed && log){
    for(const e of done?alerts:alerts.slice(-1)){
      if(!shown.has(e.id)){
        log.alert(e,done)
        shown.add(e.id)
      }
    }
  }
  if(done){
    displayLog(true)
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
    log?.change(e)
    const old=flags.get(e.id)
    flags.set(e.id,e)
    if(!failed && mode!==2 && e.state==='confirmed' && old?.state!=='confirmed' && $('buzz').checked)
    {
      log?.buzz(e)
      navigator.vibrate?.(60)
    }
    render()
    displayLog()
  }
}
function release(){
  prepared?.release()
  prepared=null
  mic=null
  if(failed && mode===2)clearLog()
  else displayLog(true)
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
    catch {clearLog();reset();status.textContent='Could not finish. Please retry.'}
    finally {release()}
    return
  }
  reset()
  mode=selected()
  clearLog()
  settings.disabled=true
  status.textContent='Allow microphone access to begin'
  try {
    prepared=prepareMicrophone()
    session=engine.start($('level').selectedIndex===1)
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
    mic=await startMicrophone(session,{prepared,
      onLevel:db=>$('meter').style.setProperty('--level',Math.min(100,Math.max(0,(db+65)*1.8))+'%'),
      onError:interrupt})
    log=journal(mode,$('level').selectedIndex===1)
    displayLog()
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
    engine=await connect(base,p=>{
      status.textContent='Preparing '+p.stage+' · '+Math.round(p.fraction*100)+'%'
    },event,()=>{
      if(!engine)return
      failed=true
      prepared?.release()
      release()
      engine=null
      status.textContent='Tracking interrupted. Reload to try again.'
      action.onclick=()=>location.reload()
      action.textContent='Reload'
    })
    verses=engine.verses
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
