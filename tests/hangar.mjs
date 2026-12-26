import {chromium} from 'playwright'
import {preview} from 'vite'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
mkdirSync('.cache',{recursive:true})
const url=process.argv[2]
const server=url?null:await preview({build:{outDir:'docs'},preview:{host:'127.0.0.1'}})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844}})
page.setDefaultTimeout(75000)
const errors=[]
page.on('pageerror',err=>errors.push(String(err)))
page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,480))})
const tap=x=>page.locator('[data-do="'+x+'"]:visible').first().tap()
const shot=async n=>{await page.waitForTimeout(570);await page.screenshot({path:'.cache/'+n+'.jpg',quality:94})}
const pilot=()=>page.evaluate(()=>JSON.parse(localStorage['fedya-pilot']))
const back=async()=>{await tap('pause');await tap('home')}
try{
 await page.addInitScript(()=>{
  // Observe real playback without replacing Web Audio.
  const start=AudioBufferSourceNode.prototype.start
  window.clips=[]
  AudioBufferSourceNode.prototype.start=function(...args){
   if(this.buffer&&!this.loop)window.clips.push(this.buffer.duration)
   return start.apply(this,args)
  }
  const play=HTMLMediaElement.prototype.play
  HTMLMediaElement.prototype.play=function(...args){
   window.track=this
   return play.apply(this,args)
  }
 })
 await page.goto(url||server.resolvedUrls.local[0])
 await page.waitForSelector('.endpoint')
 await page.waitForFunction(()=>navigator.serviceWorker.controller!==null)
 await page.context().setOffline(true);await page.reload()
 await tap('tab:1')
 await page.waitForSelector('.missionGrid')
 assert.equal(await page.locator('.job:enabled').count(),1)
 assert.equal(await page.locator('.job:disabled').count(),23)
 await shot('missions-live')
 await page.waitForFunction(()=>window.track?.currentTime>.08)
 const range=await page.evaluate(async()=>{
  const r=await fetch('./audio/menu.mp3',{headers:{Range:'bytes=10-17'}})
  return [r.status,(await r.arrayBuffer()).byteLength]
 })
 assert.deepEqual(range,[206,8])
 await tap('tab:0');await tap('model:3')
 assert.equal(await page.locator('[data-do="start"]').count(),0)
 await tap('hangar:3')
 assert.equal(await page.locator('[data-do="buy:3"]').count(),0)
 await tap('close')
 await tap('settings');await tap('difficulty:2');await tap('quality:0');await tap('spawn:1')
 await tap('toggle:trees');await tap('toggle:clouds');await tap('close')
 // A saved pilot from 1.1. No test hooks or credit edits in application code.
 await page.evaluate(()=>localStorage['fedya-pilot']=JSON.stringify({done:[0,1,2,3,4,5],flights:6,xp:1420,km:950,log:[]}))
 await page.reload();await tap('tab:1');await tap('job:6');await tap('jobPlane:3:6')
 await tap('inspect:3');await page.waitForSelector('.preview canvas')
 await shot('hangar-live')
 await tap('buy:3');await shot('purchase-live')
 await tap('confirm:3:buy')
 assert.equal((await pilot()).cash,0)
 await tap('accept:6')
 await page.waitForSelector('#speed:not(:empty)')
 await page.waitForFunction(()=>window.clips.some(t=>t>4.8&&t<5.7))
 assert.ok(await page.evaluate(()=>window.track.paused))
 assert.ok(await page.locator('#skip').isHidden())
 await page.tap('#ap')
 assert.ok(!await page.locator('#ap').evaluate(b=>b.classList.contains('lit')))
 await back()
 await page.reload();await tap('tab:3');await tap('hangar:3')
 await tap('sell:3');await tap('confirm:3:sell')
 assert.equal((await pilot()).cash,16000)
 assert.deepEqual((await pilot()).owned,[])
 await tap('hangar:6');await tap('buy:6');await tap('confirm:6:buy')
 assert.equal((await pilot()).cash,4000)
 await tap('tab:0');await tap('settings')
 await tap('quality:1');await tap('difficulty:1')
 await tap('toggle:trees');await tap('toggle:clouds');await tap('close')
 await page.setViewportSize({width:844,height:390})
 await tap('start');await page.waitForSelector('#speed:not(:empty)')
 await shot('f16-live')
 await page.tap('#skip');await page.tap('#cam');await page.tap('#cam')
 await shot('f16-approach')
 await back()
 console.log('Offline music, radio, mission locks, old saves, 747 purchase and sale, F-16 flight OK')
 assert.deepEqual(errors,[])
} catch(err){console.error(errors.slice(0,3));await shot('hangar-error');throw err}
finally{await browser.close();if(server)await server.close()}
