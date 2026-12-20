import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',...(process.env.AUDIO?['--use-file-for-fake-audio-capture='+process.env.AUDIO]:[])]})
try{
const page=await browser.newPage({viewport:{width:375,height:740}})
page.on('pageerror',e=>console.log(e.message))
page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,400))})
await page.addInitScript(()=>{const d=navigator.mediaDevices; const open=d.getUserMedia.bind(d);d.getUserMedia=async opts=>{window.testStream=await open(opts);return window.testStream}})
page.on("response",r=>{if(r.status()>=400)console.log(r.status(),r.url())})
page.setDefaultTimeout(180000);await page.goto('http://localhost:4180/')
const btn=page.locator('#action')
await page.waitForSelector('#action:enabled')
console.log(await page.locator('#status').innerText())
assert.equal(await btn.innerText(),'Start reciting')
for(const mode of [0,2,1]){
 if(mode) {await page.getByText('Exam',{exact:true}).click();await page.selectOption('#when',String(mode))}
 await btn.click()
 await page.waitForSelector('#action:enabled')
 assert.equal(await btn.innerText(),'Finish')
 await page.waitForTimeout(process.env.AUDIO?13000:500)
 console.log(mode,await page.locator('#status').innerText())
 if(mode===2)assert.match(await page.locator("#status").innerText(),/^Listening/)
 if(mode===2)assert.equal(await page.locator('#feedback').innerText(),'')
 if(mode)assert.equal(await page.locator('#verse').innerText(),'')
 await btn.click()
 await page.waitForSelector('#action:enabled')
 assert.ok(await page.evaluate(()=>window.testStream.getTracks().every(t=>t.readyState==="ended")))
 if(process.env.AUDIO)assert.match(await page.locator("#status").innerText(),/Reached ayah/)
 console.log(await page.locator('#status').innerText())
}
}finally{await browser.close()}
