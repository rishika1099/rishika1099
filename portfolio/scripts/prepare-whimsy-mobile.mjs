// Prepare high-density portrait assets. Desktop source files are never modified.
import sharp from 'sharp';
import fs from 'node:fs/promises';
const names = ['about','blog','technical','poems','photos','contact','work'];
await fs.mkdir('public/art/mobile', { recursive: true });
for (const name of names) {
  const original = `public/art/originals/monet-${name}.webp`;
  const extension = `public/art/originals/monet-${name}-extended.webp`;
  const meta = await sharp(extension).metadata();
  // Retain every source pixel needed by portrait screens up to a 4:5 ratio.
  const width = Math.ceil(meta.height * .8);
  await sharp(extension).extract({left: Math.floor((meta.width-width)/2), top:0, width, height:meta.height})
    .webp({quality:95, smartSubsample:true, effort:6}).toFile(`public/art/mobile/monet-${name}-extended.webp`);
  // 1440px supplies 3 physical pixels per CSS pixel on a 480px phone.
  await sharp(original).resize({width:1440, withoutEnlargement:true})
    .webp({quality:95, smartSubsample:true, effort:6}).toFile(`public/art/mobile/monet-${name}.webp`);
  const before=(await fs.stat(original)).size+(await fs.stat(extension)).size;
  const after=(await fs.stat(`public/art/mobile/monet-${name}.webp`)).size+(await fs.stat(`public/art/mobile/monet-${name}-extended.webp`)).size;
  console.log(`${name}: ${before} -> ${after} bytes`);
}
