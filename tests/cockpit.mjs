import {chromium} from 'playwright'
import {preview} from 'vite'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
mkdirSync('.cache',{recursive:true})
const url=process.argv[2]
const server=url?null:await preview({build:{outDir:'docs'},preview:{host:'127.0.0.1'}})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:844,height:390}})
page.setDefaultTimeout(65000)
const errors=[]
page.on('pageerror',err=>errors.push(err))
page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
const tap=(name,value)=>page.tap('[data-'+name+'="'+value+'"]')
const cmd=k=>tap('do',k),key=k=>tap('key',k),device=k=>tap('device',k)
const shot=async n=>{await page.waitForTimeout(430);await page.screenshot({path:'.cache/'+n+'.jpg',quality:94})}
try{
 await page.goto(url||server.resolvedUrls.local[0])
 await page.waitForFunction(()=>navigator.serviceWorker.controller!==null)
 await page.context().setOffline(true);await page.reload()
 // Unlock the fleet only in the isolated Playwright test profile.
 await page.evaluate(()=>localStorage['fedya-pilot']=JSON.stringify({owned:[3,4,5,6,7]}))
 await page.reload()
 for(const i of [0,1,2,3,4,5,6,7]){
  if(i>=3){
   await cmd('settings');await cmd('quality:'+(i%3));await cmd('close')
   await cmd('hour');await cmd('choose:hour:'+(i%4))
  }
  await page.setViewportSize({width:844,height:390})
  await cmd('model:'+i)
  if(i===1){await cmd('hour');await cmd('choose:hour:3')}
  if(i===2){await cmd('hour');await cmd('choose:hour:1')}
  await cmd('start')
  await page.waitForSelector('#speed:not(:empty)')
  await shot('panel'+i)
  await device(i===2?'dial1':'pfd')
  assert.match(await page.locator('#avionics .panelHead').innerText(),/Авиагоризонт|Пилотажные/)
  await key('close')
  await device('map')
  await key('north');await key('rangeOut')
  await page.waitForFunction(()=>document.querySelector('[data-key="north"]').textContent.includes('Север'))
  await shot('map'+i);await key('close')
  await device('sys')
  await key('engine');await page.waitForSelector('[data-key="engine"][aria-pressed="false"]')
  await key('engine');await key('panelLight')
  await key('lights');await key('fd')
  await page.waitForSelector('[data-key="fd"][aria-pressed="false"]')
  await key('close');await device('fd')
  if(!i){
   await page.tap('#skip')
   await device('hdg')
   await page.tap('[data-adjust="hdg"][data-dir="1"]')
   await page.waitForSelector('#val-hdg.held')
   await page.tap('[data-adjust="alt"][data-dir="1"]')
   await page.tap('[data-adjust="ias"][data-dir="1"]')
   await page.waitForSelector('#val-alt.held')
   await page.waitForSelector('#val-ias.held')
   await shot('autopilot')
   await key('nav');await page.waitForSelector('[data-key="nav"][aria-pressed="true"]')
   await key('close')
  }
  await page.setViewportSize({width:390,height:844})
  await shot('portrait'+i)
  await page.tap('#systems');await shot('controls'+i);await key('close')
  await page.tap('#cam');await page.waitForSelector('#mini')
  await page.tap('#mini');await key('rangeIn');await key('close')
  await page.tap('#cam');await page.tap('#cam')
  await page.locator('[data-do="pause"]').first().tap();await cmd('home')
  console.log('Checked aircraft',i+1)
 }
 assert.deepEqual(errors,[])
} catch(err){await shot('cockpit-error');console.log(errors);throw err}
finally{await browser.close();if(server)await server.close()}
