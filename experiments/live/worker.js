import {createTilawa} from '@tilawa/core/web'
let engine,session
async function processMessage({type,base,pronunciation,samples}){
  if(type==='init'){
    const reference=await (await fetch(base+'reference/ref-v3.json')).json()
    engine=await createTilawa({tier:'lite',reference,assetBase:base,wasmPaths:base,threads:1,telemetry:false,
      onProgress:({stage,fraction})=>postMessage({stage,fraction})})
    postMessage({verses:reference.ayahs.filter(a=>a.s===1)})
  }else if(type==='start'){
    session?.dispose()
    session=engine.startMemorization({surah:1,fromAyah:1,toAyah:7},
      {confirm:{after:'next-word'},pronunciation})
    session.subscribe(event=>{
      if(event.type==='checker'||event.type==='position')postMessage({event})
    })
  }else if(type==='audio'){
    await session.pushAudio(samples,16000)
  }else if(type==='end'){
    await session.end()
    session.dispose()
    session=null
    postMessage({done:true})
  }
}
let queue=Promise.resolve()
onmessage=({data})=>{
  queue=queue.then(()=>processMessage(data)).catch(()=>postMessage({error:true}))
}
