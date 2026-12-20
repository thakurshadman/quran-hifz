// Keep only feedback metadata. Never retain the raw event or phoneme arrays.
const clock = ms => (Math.max(0, ms)/1000).toFixed(2)+'s'
const modes = ['Memorize','Exam (live)','Exam (at the end)']
export function journal(mode, extended, now=()=>performance.now()){
  const start=now()
  const records=[]
  const ids=new Map()
  const previous=new Map()
  const title='Al-Fatiha · Tilawa Lite · '+modes[mode]+' · '+
    (extended?'Pronunciation and tajweed included':'Memorization only')
  function add(e, label){
    if(!ids.has(e.id))ids.set(e.id, ids.size+1)
    const {ayah,word}=e.location
    records.push(clock(now()-start)+' · #'+ids.get(e.id)+' '+label+
      ' · Ayah '+ayah+', word '+word+' · '+e.errorClass.replaceAll('_',' ')+
      ' · Audio clock '+clock(e.timeMs))
  }
  return {
    title, records,
    change(e){
      if(previous.get(e.id)===e.state)return
      previous.set(e.id,e.state)
      add(e,({suspected:'Possible issue',confirmed:'Model confirmed',
        resolved:'Cleared',uncertain:'Uncertain'})[e.state] || 'Updated')
    },
    alert(e,done){add(e,done?'Shown in final review':'Live alert shown')},
    buzz(e){add(e,'Vibration requested')},
    text(){return [title,'Times are relative to session start. Audio clock is when the model reported the event.',
      ...(records.length?records:['No checker events.'])].join('\n')}
  }
}
