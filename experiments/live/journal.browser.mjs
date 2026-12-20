import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']})
try{
  const page=await browser.newPage({viewport:{width:375,height:740}})
  await page.addInitScript(()=>{
    window.Worker=class {
      constructor(){window.testWorker=this}
      postMessage(m){
        if(m.type==='init')this.onmessage({data:{verses:[]}})
        if(m.type==='end')this.onmessage({data:{done:true}})
      }
    }
  })
  await page.goto('http://localhost:3000/')
  const send=state=>page.evaluate(state=>testWorker.onmessage({data:{event:{
    type:'checker',id:'example',state,errorClass:'omitted_word',location:{ayah:7,word:3},timeMs:1110
  }}}),state)
  for(const delayed of [false,true]){
    if(delayed){
      await page.getByText('Exam',{exact:true}).click()
      await page.selectOption('#when','2')
    }
    await page.click('#action')
    await page.waitForSelector('#action:enabled')
    assert.equal(await page.innerText('#action'),'Finish')
    await send('suspected')
    await send('confirmed')
    await send('confirmed')
    assert.equal(await page.locator('#journal').isHidden(),delayed)
    assert.equal(await page.locator('#entries li').count(),delayed?0:3)
    await page.click('#action')
    await page.waitForSelector('#action:enabled')
    await page.locator('summary').click()
    assert.match(await page.innerText('#entries'),delayed?/Shown in final review/:/Live alert shown/)
    const download=page.waitForEvent('download')
    await page.click('#save')
    const file=await download
    assert.equal(file.suggestedFilename(),'hifz-session.txt')
    await page.click('#clear')
    assert.ok(await page.locator('#journal').isHidden())
  }
}finally{await browser.close()}
