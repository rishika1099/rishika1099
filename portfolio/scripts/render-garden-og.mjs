// Render a static social card from the same flower stickers as the contact garden.
// Run from portfolio/: node scripts/render-garden-og.mjs (requires ../tests dependencies).
import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
const require = createRequire(new URL('../../tests/package.json', import.meta.url));
const { chromium } = require('@playwright/test');
const root = fileURLToPath(new URL('../', import.meta.url));
const image = async name => `data:image/webp;base64,${(await fs.readFile(`${root}public/garden/${name}.webp`)).toString('base64')}`;
const font = (await fs.readFile(`${root}src/app/fonts/Cattalague.ttf`)).toString('base64');
// One of every flower sticker. Related varieties share a scale, while
// sunflowers and tall stems rise above tulips and low-growing flowers.
const backFlowers = ['chicory-blue','rose-pink','iris-purple','cherry-blossom','lavender','rose-yellow','sunflower','cosmos-magenta','rose-white','tansy-yellow','peony-pink','morning-glory-blue','rose-red','fireweed-magenta','cornflower-blue','rose-lavender','knapweed-purple','poppy-red','rose-peach'];
const frontFlowers = ['tulip-orange','pansy-purple','daisy-white','tulip-purple','lily-of-the-valley','tulip-red','bellflower-blue','tulip-white','clover-pink','tulip-striped','daffodil-yellow','tulip-pink','forget-me-not','tulip-yellow','marigold-orange'];
const heights = {
  'chicory-blue':280, 'iris-purple':246, 'cherry-blossom':292,
  lavender:246, sunflower:325, 'cosmos-magenta':267, 'tansy-yellow':265,
  'peony-pink':229, 'morning-glory-blue':235, 'fireweed-magenta':310,
  'cornflower-blue':235, 'knapweed-purple':235, 'poppy-red':230,
  'rose-lavender':190, 'pansy-purple':128, 'daisy-white':177,
  'lily-of-the-valley':133, 'bellflower-blue':180, 'clover-pink':130,
  'daffodil-yellow':180, 'forget-me-not':142, 'marigold-orange':182,
};
const heightFor = name => heights[name] ?? (name.startsWith('rose-') ? 225 : 184);
const jitter = [0,-8,7,-3,9,-5,3,-9,6,-4,8,-7,4,1,-6,5,-2,7,-3];
let garden = '';
for (const [row, flowers] of [backFlowers, frontFlowers].entries()) {
  for (let i=0; i<flowers.length; i++) {
    const name=flowers[i];
    const x=42+i*(1116/(flowers.length-1))+jitter[(i+row*4)%jitter.length];
    garden += `<img data-flower="${name}" src="${await image(name)}" style="left:${x}px;bottom:${row ? -7 : -2}px;height:${heightFor(name)}px">`;
  }
}
for(let i=0;i<14;i++) garden += `<img src="${await image(i%2?'grass-7':'fern-1')}" style="left:${i*94}px;bottom:-20px;height:${70+i%3*17}px">`;
const butterflies = await Promise.all([['kind',220,168,58,-18],['excited',980,125,64,15],['sweet',870,347,45,-12]].map(async([m,x,y,w,a])=>`<img class="butterfly" src="${await image('butterfly-'+m)}" style="left:${x}px;top:${y}px;width:${w}px;transform:rotate(${a}deg)">`));
const html = `<html><head><style>
@font-face{font-family:Name;src:url(data:font/ttf;base64,${font})}*{box-sizing:border-box}body{margin:0;width:1200px;height:630px;overflow:hidden;background:radial-gradient(ellipse at 50% 20%,#fffdf5 15%,#fff2e4 65%,#f3dce1);color:#514451}.title{position:absolute;top:142px;left:0;width:1200px;text-align:center;font:112px/1.3 Name,cursive;margin:0;font-weight:400}.ground{position:absolute;bottom:-25px;width:100%;height:68px;background:#a1b791;border-radius:50% 50% 0 0}.garden img{position:absolute;width:auto;transform:translateX(-50%)}.butterfly{position:absolute;height:auto}
</style></head><body><h1 class="title">Rishika</h1>${butterflies.join('')}<div class="ground"></div><div class="garden">${garden}</div></body></html>`;
const browser=await chromium.launch();
try {
 const page=await browser.newPage({viewport:{width:1200,height:630},deviceScaleFactor:2});
 await page.setContent(html);
 await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()))});
 const png=await page.screenshot();
 await sharp(png).resize(1200,630).jpeg({quality:94,mozjpeg:true}).toFile(`${root}public/og-garden-v1.jpg`);
 console.log('Created public/og-garden-v1.jpg (1200 x 630)');
} finally {await browser.close()}
