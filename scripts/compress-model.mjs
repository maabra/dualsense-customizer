// Repacks a GLB's embedded images as lossless WebP and checks that no pixel changed.
// sharp is only needed here, so it isn't a project dependency:
//   npm install --no-save sharp && node scripts/compress-model.mjs input.glb output.glb
import {readFile,writeFile} from 'node:fs/promises';
import sharp from 'sharp';

const [,,input,output]=process.argv;
if(!input||!output)throw new Error('Usage: compress-model.mjs <input.glb> <output.glb>');
const file=await readFile(input),jsonLength=file.readUInt32LE(12);
const gltf=JSON.parse(file.subarray(20,20+jsonLength)),binary=file.subarray(28+jsonLength);
const views=gltf.bufferViews.map(({byteOffset=0,byteLength})=>binary.subarray(byteOffset,byteOffset+byteLength));

await Promise.all(gltf.images.map(async image=>{
  const source=views[image.bufferView];
  // "exact" keeps color under transparent pixels, which materials here still sample.
  const packed=await sharp(source).webp({lossless:true,effort:5,exact:true}).toBuffer();
  const [before,after]=await Promise.all([source,packed].map(data=>sharp(data).ensureAlpha().raw().toBuffer()));
  if(!before.equals(after))throw new Error(`Image in buffer view ${image.bufferView} changed`);
  views[image.bufferView]=packed;image.mimeType='image/webp';
}));

const extension='EXT_texture_webp';
gltf.textures=gltf.textures.map(({source,extensions,...texture})=>({...texture,extensions:{...extensions,[extension]:{source:source??extensions?.[extension]?.source}}}));
for(const key of ['extensionsUsed','extensionsRequired'])gltf[key]=[...new Set([...(gltf[key]||[]),extension])];

const padded=(data,fill)=>Buffer.concat([data,Buffer.alloc((4-data.length%4)%4,fill)]);
let offset=0;
const chunks=views.map((view,i)=>{
  Object.assign(gltf.bufferViews[i],{byteOffset:offset,byteLength:view.length});
  const chunk=padded(view,0);offset+=chunk.length;return chunk;
});
gltf.buffers=[{byteLength:offset}];
const json=padded(Buffer.from(JSON.stringify(gltf)),0x20),header=Buffer.alloc(20),binaryHeader=Buffer.alloc(8);
[0x46546c67,2,28+json.length+offset,json.length,0x4e4f534a].forEach((value,i)=>header.writeUInt32LE(value,i*4));
binaryHeader.writeUInt32LE(offset,0);binaryHeader.writeUInt32LE(0x004e4942,4);
await writeFile(output,Buffer.concat([header,json,binaryHeader,...chunks]));
console.log(`${input}: ${file.length} bytes, ${output}: ${28+json.length+offset} bytes`);
