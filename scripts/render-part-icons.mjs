// Renders the part pictures shown in the menu from the real controller model.
// Run "npm run part-icons" after changing the model, lighting or part list.
import {writeFile} from 'node:fs/promises';
import {createServer} from 'vite';
import {chromium} from '@playwright/test';
import {iconSheet} from '../src/part-icons.js';

const output=new URL(`../public/${iconSheet}`,import.meta.url);
const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'});
await server.listen();
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:800,height:600}});
  await page.addInitScript(()=>localStorage.setItem('dualsense-studio-preferences-v1',JSON.stringify({model:'low',skipChooser:true})));
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForFunction(()=>document.querySelector('.save-design button')?.disabled===false,null,{timeout:60000});
  const image=await page.evaluate(async()=>{
    // Vite serves modules by URL, so these imports share state with the running app.
    const store=await import('/src/store.js'),{defaults,parentPart,targetsFor}=await import('/src/catalog.js');
    const {iconColumns,iconKeys,iconRows}=await import('/src/part-icons.js');
    const cell={width:264,height:198},room={width:248,height:182};
    // Black parts are drawn in graphite so they stand out on the dark cards.
    // Glossy caps keep the symbols underneath sharp.
    const design=Object.fromEntries(Object.entries(defaults()).map(([part,selection])=>[part,
      selection.id==='black'||part==='mute'?{id:'custom',hex:['trim','mute'].includes(part.split('-')[0])?'#747981':'#4c4f56',finish:'satin'}:['buttons','dpad'].includes(parentPart(part))?{...selection,finish:'gloss'}:selection]));
    store.studio.value.apply(design);
    const views={rear:[0,.05,-1],triggers:[0,.75,.66],sticks:[0,.3,1]};
    const mutePill=[269,456,462,154];
    const sheet=document.createElement('canvas');
    sheet.width=cell.width*iconColumns;sheet.height=cell.height*iconRows;
    const ctx=sheet.getContext('2d');ctx.imageSmoothingQuality='high';
    /** Finds the drawn pieces from left to right, ignoring the trigger clips that show as specks. */
    function silhouettes(shot,key){
      const thinnest=parentPart(key)==='triggers'?20:1;
      const shotCtx=shot.getContext('2d'),size=shot.width;
      if(key==='mute')keepMutePill(shotCtx);
      const {data}=shotCtx.getImageData(0,0,size,size),found=[];
      let piece=null;
      for(let x=0;x<size;x++){
        let top=size,bottom=-1;
        for(let y=0;y<size;y++)if(data[(y*size+x)*4+3]>24){top=Math.min(top,y);bottom=y;}
        if(bottom-top+1<thinnest){piece=null;continue;}
        if(!piece)found.push(piece={left:x,width:0,top,bottom});
        piece.width=x-piece.left+1;piece.top=Math.min(piece.top,top);piece.bottom=Math.max(piece.bottom,bottom);
      }
      const widest=Math.max(...found.map(({width})=>width));
      return found.filter(({width})=>width>widest*.1).map(({left,width,top,bottom})=>({left,width,top,height:bottom-top+1}));
    }
    // The model joins the mute button to the flat plate behind it. Keep only the button.
    function keepMutePill(shotCtx){
      const [x,y,width,height]=mutePill;
      shotCtx.globalCompositeOperation='destination-in';
      shotCtx.beginPath();shotCtx.roundRect(x,y,width,height,height*.42);shotCtx.fill();
    }
    iconKeys.forEach((key,index)=>{
      const shot=store.studio.value.capture({width:1000,height:1000,only:{parts:targetsFor(key),direction:views[parentPart(key)]||[0,.06,1]}});
      const group=parentPart(key),spread=['sticks','triggers'].includes(key);
      const pieces=silhouettes(shot,key);
      if(!pieces.length)throw new Error(`Nothing was drawn for ${key}.`);
      // Sticks and triggers sit far apart, so move the pair together to draw it larger.
      let width=0;
      for(const piece of pieces){
        piece.offset=spread?width+(width?piece.width*.22:0):piece.left-pieces[0].left;
        width=piece.offset+piece.width;
      }
      const top=Math.min(...pieces.map(piece=>piece.top)),height=Math.max(...pieces.map(piece=>piece.top+piece.height))-top;
      // One scale for both axes, centered on what is actually visible.
      const scale=Math.min(room.width/width,room.height/height)*(key==='mute'?.8:1);
      const x=(index%iconColumns+.5)*cell.width-width*scale/2,y=(Math.floor(index/iconColumns)+.5)*cell.height-height*scale/2;
      // Printed symbols need more contrast to read at menu size.
      ctx.filter=['buttons','dpad'].includes(group)?'brightness(.78) contrast(1.9)':'none';
      for(const piece of pieces)ctx.drawImage(shot,piece.left,piece.top,piece.width,piece.height,
        x+piece.offset*scale,y+(piece.top-top)*scale,piece.width*scale,piece.height*scale);
    });
    return sheet.toDataURL('image/webp',.9);
  });
  await writeFile(output,Buffer.from(image.split(',')[1],'base64'));
  console.log('Rendered the part pictures.');
}finally{await browser.close();await server.close();}
