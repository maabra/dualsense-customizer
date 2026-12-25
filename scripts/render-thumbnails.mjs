// Renders the edition thumbnails shown in the menu, using the app itself.
// Run "npm run thumbnails" after changing edition artwork or lighting.
import {mkdir,writeFile} from 'node:fs/promises';
import {createServer} from 'vite';
import {chromium} from '@playwright/test';

const directory=new URL('../public/thumbnails/',import.meta.url);
const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'});
await server.listen();
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
  await mkdir(directory,{recursive:true});
  const page=await browser.newPage({viewport:{width:800,height:600}});
  await page.addInitScript(()=>localStorage.setItem('dualsense-studio-preferences-v1',JSON.stringify({model:'low',skipChooser:true})));
  await page.goto(server.resolvedUrls.local[0]);
  // Vite serves modules by URL, so these imports share state with the running app.
  const ids=await page.evaluate(async()=>(await import('/src/store.js')).editions.map(entry=>entry.id));
  await page.waitForFunction(()=>document.querySelector('.save-design button')?.disabled===false,null,{timeout:60000});
  for(const id of ids){
    const image=await page.evaluate(async id=>{
      const store=await import('/src/store.js'),{loadTraces}=await import('/src/trace-loader.js');
      const {tracedEditions}=await import('/src/catalog-artwork.js'),{backdrops}=await import('/src/backdrops.js');
      if(tracedEditions.has(id))await loadTraces(id);
      store.choosePalette(store.editions.find(entry=>entry.id===id),Object.keys(store.build));
      await new Promise(resolve=>setTimeout(resolve,50));
      return store.studio.value.capture({width:360,height:240,backdrop:backdrops[0],thumbnail:true}).toDataURL('image/webp',.86);
    },id);
    await writeFile(new URL(id+'.webp',directory),Buffer.from(image.split(',')[1],'base64'));
  }
  console.log(`Rendered ${ids.length} thumbnails.`);
}finally{await browser.close();await server.close();}
