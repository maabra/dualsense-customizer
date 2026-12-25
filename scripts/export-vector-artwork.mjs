import {readFile,readdir,mkdir,rm,writeFile} from 'node:fs/promises';
import {VectorCanvas} from './vector-canvas.mjs';

// Run the app's own drawing modules against an SVG-backed canvas, so the app and
// the SVG masters always share one authoring implementation.
globalThis.document={createElement:()=>new VectorCanvas()};
const {addTraces,traceFile,tracesReady}=await import('../src/trace-store.js');
const {createEditionReliefCanvas,tracedEditions}=await import('../src/catalog-artwork.js');
const {createEditionCanvas,recreatedEditions}=await import('../src/edition-artwork.js');

const traceDirectory=new URL('../src/traces/',import.meta.url);
for(const file of await readdir(traceDirectory)){
  const data=JSON.parse(await readFile(new URL(file,traceDirectory),'utf8'));
  for(const [key,entry] of Object.entries(data)){
    const layers=entry.source?data[entry.source]:entry;
    if(!layers?.some(layer=>layer.paths.length))throw new Error(`Empty reference vector layer: ${file} ${key}`);
  }
  addTraces(file.replace('.json',''),data);
}
for(const id of tracedEditions)if(!tracesReady(traceFile(id)))throw new Error(`Missing reference contours for ${id}`);

const groups=[
  ['shell','shell-left'],['rear','rear-left'],['trim','trim-left'],['touchpad','touchpad'],['ps','ps'],
  ...['triangle','circle','cross','square'].map(name=>['buttons','button-'+name]),
  ...['up','right','down','left'].map(name=>['dpad','dpad-'+name]),
];
// Thousands of identical carbon-weave tiles collapse into one SVG pattern.
const carbonWeave='<svg xmlns="http://www.w3.org/2000/svg" width="4096" height="2661" viewBox="0 0 4096 2661"><defs><pattern id="weave" width="91.02" height="91.02" patternUnits="userSpaceOnUse"><rect width="91.02" height="91.02" fill="#111214"/><path fill="#333436" d="M-91.02 0.0h45.51v22.76h-45.51z"/><path fill="#4a4b4e" d="M-91.02 0.0h45.51v6.83h-45.51z"/><path fill="#333436" d="M0.0 0.0h45.51v22.76h-45.51z"/><path fill="#4a4b4e" d="M0.0 0.0h45.51v6.83h-45.51z"/><path fill="#333436" d="M-68.27 22.76h45.51v22.76h-45.51z"/><path fill="#4a4b4e" d="M-68.27 22.76h45.51v6.83h-45.51z"/><path fill="#333436" d="M22.76 22.76h45.51v22.76h-45.51z"/><path fill="#4a4b4e" d="M22.76 22.76h45.51v6.83h-45.51z"/><path fill="#333436" d="M-45.51 45.51h45.51v22.76h-45.51z"/><path fill="#4a4b4e" d="M-45.51 45.51h45.51v6.83h-45.51z"/><path fill="#333436" d="M45.51 45.51h45.51v22.76h-45.51z"/><path fill="#4a4b4e" d="M45.51 45.51h45.51v6.83h-45.51z"/><path fill="#333436" d="M-22.76 68.27h45.51v22.76h-45.51z"/><path fill="#4a4b4e" d="M-22.76 68.27h45.51v6.83h-45.51z"/><path fill="#333436" d="M68.27 68.27h45.51v22.76h-45.51z"/><path fill="#4a4b4e" d="M68.27 68.27h45.51v6.83h-45.51z"/></pattern></defs><rect width="4096" height="2661" fill="url(#weave)"/><circle cx="1399" cy="1330" r="260" fill="none" stroke="#b4b7b9" stroke-width="22.5"/><circle cx="2697" cy="1330" r="260" fill="none" stroke="#b4b7b9" stroke-width="22.5"/></svg>';

const directory=new URL('../public/artwork-vectors/',import.meta.url);
await rm(directory,{recursive:true,force:true});
const manifest={
  description:'Resolution-independent artwork masters. Artwork is approximate, not factory-authenticated. Same drawing code as the app; native UV placement is defined by the shared model UV charts.',
  rights:'../RIGHTS.md',editions:{},
};
for(const id of recreatedEditions){
  await mkdir(new URL(id+'/',directory),{recursive:true});
  const files={};
  const save=async(name,svg)=>{files[name]=`${id}/${name}.svg`;await writeFile(new URL(files[name],directory),svg);};
  for(const [group,part] of groups){
    const canvas=createEditionCanvas(id,part,group,'high');
    if(!canvas)continue;
    const name=['buttons','dpad'].includes(group)?part:group;
    await save(name,id==='gt'&&group==='trim'?carbonWeave:canvas.toSVG());
    const relief=createEditionReliefCanvas(canvas,id,group);
    if(relief)await save('relief-'+name,relief.toSVG());
  }
  manifest.editions[id]=files;
}
await writeFile(new URL('manifest.json',directory),JSON.stringify(manifest,null,2));
console.log(`Exported SVG masters for ${Object.keys(manifest.editions).length} editions.`);
