import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {readFile,readdir} from 'node:fs/promises';
import {VectorCanvas} from '../../scripts/vector-canvas.mjs';
globalThis.document={createElement:()=>new VectorCanvas()};
const {addTraces,traceFile,traceLayers}=await import('../../src/trace-store.js');
const {tracedEditions}=await import('../../src/catalog-artwork.js');
const {createEditionCanvas,recreatedEditions}=await import('../../src/edition-artwork.js');
const {advancedParts,parts}=await import('../../src/catalog.js');
const {iconKeys,iconPosition,iconSheet}=await import('../../src/part-icons.js');

const directory=new URL('../../src/traces/',import.meta.url);
const read=async file=>JSON.parse(await readFile(new URL(file,directory),'utf8'));
const groups=['shell','rear','trim','touchpad'];
const draw=id=>groups.map(group=>createEditionCanvas(id,group==='touchpad'?group:group+'-left',group,'low').toSVG());

test('every edition that uses contours is marked as needing a download',async()=>{
  // Drawing before and after the contours load must only differ for traced editions.
  const before=Object.fromEntries([...recreatedEditions].map(id=>[id,draw(id).join()]));
  for(const file of await readdir(directory))addTraces(file.replace('.json',''),await read(file));
  for(const id of recreatedEditions)assert.equal(draw(id).join()!==before[id],tracedEditions.has(id),id);
});
test('each contour file serves an edition and resolves its own references',async()=>{
  const files=(await readdir(directory)).map(file=>file.replace('.json','')).sort();
  assert.deepEqual(files,[...new Set([...tracedEditions].map(traceFile))].sort());
  for(const file of files)for(const [key,entry] of Object.entries(await read(file+'.json')))if(entry.source)assert.ok((await read(file+'.json'))[entry.source],key);
});
test('drawing twice gives the same picture',()=>{
  const stored=JSON.stringify(traceLayers('lisa-pad'));
  for(const id of recreatedEditions)assert.deepEqual(draw(id),draw(id),id);
  assert.equal(JSON.stringify(traceLayers('lisa-pad')),stored);
});

test('every part card has its own picture on the sheet',()=>{
  const keys=[...parts,...advancedParts].map(([key])=>key);
  for(const key of keys)assert.ok(iconKeys.includes(key),key);
  const positions=iconKeys.map(iconPosition);
  assert.equal(new Set(positions).size,iconKeys.length);
  assert.ok(existsSync(new URL(`../../public/${iconSheet}`,import.meta.url)));
});
