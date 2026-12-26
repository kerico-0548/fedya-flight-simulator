import {chromium} from 'playwright'
import {preview} from 'vite'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
mkdirSync('.cache',{recursive:true})
const url=process.argv[2]
const server=url?null:await preview({build:{outDir:'docs'},preview:{host:'127.0.0.1'}})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844},serviceWorkers:'block'})
page.setDefaultTimeout(28000)
const errors=[]
page.on('pageerror',err=>errors.push(String(err)))
const tap=x=>page.tap('[data-do="'+x+'"]:visible')
const shot=async n=>{await page.waitForTimeout(360);await page.screenshot({path:'.cache/'+n+'.jpg',quality:94})}
const pilot=()=>page.evaluate(()=>JSON.parse(localStorage['fedya-pilot']))
const promo=async code=>{
 await page.fill('#promoCode',code)
 await page.tap('#promotion button')
}
try{
 let count=0,mode='ok'
 const key='testing-only-for-browser-12345'
 // No live Google requests. Exercise the official format with a local glTF fixture.
 await page.route('https://tile.googleapis.com/**',r=>{
  count++
  const u=new URL(r.request().url())
  assert.equal(u.searchParams.get('key'),key)
  const headers={'access-control-allow-origin':'*'}
  if(mode==='error')return r.fulfill({status:403,headers,json:{error:'no billing'}})
  if(u.pathname.endsWith('root.json'))return r.fulfill({headers,json:{
   asset:{version:'1.1'},geometricError:1000,root:{
    boundingVolume:{sphere:[0,0,0,7000000]},geometricError:0,refine:'REPLACE',content:{uri:'mock.gltf?session=test'}
   }
  }})
  assert.equal(u.searchParams.get('session'),'test')
  return r.fulfill({headers,json:{asset:{version:'2.0',copyright:'Test terrain provider'},scene:0,scenes:[{nodes:[0]}],nodes:[{}]}})
 })
 await page.goto(url||server.resolvedUrls.local[0])
 await page.waitForSelector('.endpoint')
 await tap('tab:3');await tap('promo')
 await promo('incorrect')
 assert.match(await page.locator('#promotion [role=status]').innerText(),/Проверьте/)
 await promo(' fedya5m ')
 await page.waitForSelector('[data-do="close"]')
 assert.equal((await pilot()).cash,5000000)
 await shot('bonus')
 await page.reload();await tap('tab:3');await shot('bonus-hangar')
 await tap('promo');await promo('FEDYA5M')
 assert.match(await page.locator('#promotion [role=status]').innerText(),/уже/)
 assert.equal((await pilot()).cash,5000000)
 await tap('close');await tap('hangar:3');await tap('buy:3');await tap('confirm:3:buy')
 assert.equal((await pilot()).cash,4980000)
 await page.reload();await page.waitForSelector('.endpoint')
 await shot('bonus-home')
 assert.equal(count,0)
 console.log('Promo invalid, +5000000, re-open, duplicate, 747 purchase OK')
 for(mode of ['ok','error']){
  await tap('settings');await tap('spawn:1');await tap('maps')
  await page.fill('#mapsKey',key);await tap('mapsOn');await tap('close')
  assert.equal(await page.evaluate(k=>JSON.stringify(localStorage).includes(k),key),false)
  const n=count
  await tap('start');await page.waitForSelector('#speed:not(:empty)')
  assert.equal(count,n)
  await page.tap('#ap');await page.tap('#rate');await page.tap('#rate')
  if(mode==='ok'){
   await page.waitForSelector('#photoCredit:not([hidden])')
   assert.match(await page.locator('#photoCredit').innerText(),/Test terrain provider/)
  }else{
   await page.waitForSelector('#notice:has-text("Google Maps недоступны")')
   assert.equal(await page.locator('#photoCredit').count(),0)
  }
  await page.locator('[data-do="pause"]').first().tap()
  await tap('home')
  assert.ok(count>n)
 }
 assert.deepEqual(errors,[])
 console.log('Mocked Google Maps 3D Tiles: opt-in, root, session, dynamic attribution and outage fallback OK')
} catch(err){
 console.error(errors)
 await shot('bonus-error')
 throw err
}finally{await browser.close();await server?.close()}
