import sharp from 'sharp'
import {gzipSync} from 'node:zlib'
import {writeFileSync} from 'node:fs'
const band=name=>sharp('.cache/'+name).greyscale().raw().toBuffer()
const [land,alt]=await Promise.all([band('land.png'),sharp('.cache/elev-hi.jpg').greyscale().resize(5400,2700).raw().toBuffer()])
for(let i=0;i<alt.length;i++)alt[i]=land[i]<115?0:Math.min(255,alt[i]+1)
writeFileSync('public/earth.bin',gzipSync(alt,{level:9}))
