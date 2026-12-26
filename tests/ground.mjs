import {chromium} from 'playwright'
import {preview} from 'vite'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
mkdirSync('.cache',{recursive:true})
const url=process.argv[2]
const server=url?null:await preview({build:{outDir:'docs'},preview:{host:'127.0.0.1'}})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844},deviceScaleFactor:1})
page.setDefaultTimeout(58000)
const errors=[]
page.on('pageerror',err=>errors.push(String(err)))
page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,200))})
const tap=x=>page.tap(x)
const shot=async n=>{await page.waitForTimeout(380);await page.screenshot({path:'.cache/'+n+'.jpg',quality:94})}
try{
 await page.goto(url||server.resolvedUrls.local[0])
 await page.waitForSelector('.endpoint')
 await shot('parking-menu')
 await page.waitForFunction(()=>navigator.serviceWorker.controller!==null)
 await page.context().setOffline(true)
 await page.reload()
 await tap('[data-do="start"]')
 await page.waitForSelector('#speed:not(:empty)')
 await shot('parking')
 await page.waitForTimeout(3700)
 await shot('traffic-pass')
 await tap('#comm')
 assert.equal(await page.locator('#transmit').innerText(),'Запросить руление')
 await tap('#sequence')
 await tap('#metar')
 await tap('#transmit')
 await shot('comm')
 assert.match(await page.locator('#transcript').innerText(),/Рулите/)
 await tap('#atcClose')
 await page.setViewportSize({width:844,height:390})
 await tap('#cam');await tap('#cam')
 await shot('taxi')
 await tap('#mini')
 await shot('taximap')
 await tap('[data-key="close"]')
 await page.tap('#power',{position:{x:26,y:101}})
 await page.waitForFunction(()=>Number(document.querySelector('#speed').textContent)>0)
 await tap('#ap')
 for(let i=0;i<3;i++)await tap('#rate')
 await page.waitForFunction(()=>Number.parseInt(document.querySelector('#alt').textContent)>320)
 await tap('#comm');await shot('air-radio')
 assert.match(await page.locator('#transcript').innerText(),/взлёт разрешён/i)
 await tap('#atcClose');await tap('#skip');await tap('#ap')
 await tap('#comm')
 await tap('#transmit')
 assert.match(await page.locator('#transcript').innerText(),/посадка разрешена/)
 assert.deepEqual(errors,[])
 console.log('Offline Chrome: request, traffic, weather, manual taxi, autopilot, takeoff and arrival OK')
} catch(err){
 console.error(errors)
 await shot('ground-error')
 throw err
}finally{await browser.close();await server?.close()}
