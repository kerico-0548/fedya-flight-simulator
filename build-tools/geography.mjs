import {readFileSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'
const cities=JSON.parse(readFileSync('.cache/cities.geojson')).features.map(
 ({properties:p,geometry:{coordinates:[x,y]}})=>[+y.toFixed(4),+x.toFixed(4),p.NAME_RU||p.NAME,p.POP_MAX||8000])
cities.sort((a,b)=>b[3]-a[3])
writeFileSync('public/cities.json',JSON.stringify(cities))
await sharp('.cache/marble.jpg').resize(3072,1536).webp({quality:89}).toFile('public/globe.webp')
