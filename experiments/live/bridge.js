// Buffer 200 ms of resampled audio per message to keep mic controls responsive.
export function connect(base,progress,notify,interrupt){
  return new Promise((resolve,reject)=>{
    const worker=new Worker(new URL('./worker.js',import.meta.url),{type:'module'})
    let finish,fail
    function fault(){
      worker.terminate()
      reject(Error('Model unavailable'))
      fail?.(Error('Recognition interrupted'))
      interrupt()
    }
    worker.onerror=fault
    worker.onmessage=({data})=>{
      if(data.error)return fault()
      if(data.event)notify(data.event)
      if(data.done)finish?.([])
      if(data.stage)progress(data)
      if(data.verses)resolve({verses:data.verses,start})
    }
    worker.postMessage({type:'init',base})
    function start(pronunciation){
      worker.postMessage({type:'start',pronunciation})
      let buffer=new Float32Array(3200),used=0
      function flush(){
        const samples=buffer.slice(0,used)
        worker.postMessage({type:'audio',samples},[samples.buffer])
        used=0
      }
      return {
        state:'active',
        async pushAudio(samples,rate){
          if(rate!==16000)throw Error('Unexpected sample rate')
          for(const value of samples){
            buffer[used++]=value
            if(used===buffer.length)flush()
          }
          return []
        },
        end(){
          if(used)flush()
          return new Promise((ok,no)=>{
            finish=ok
            fail=no
            worker.postMessage({type:'end'})
          })
        },
        dispose(){this.state='disposed';finish=fail=null}
      }
    }
  })
}
