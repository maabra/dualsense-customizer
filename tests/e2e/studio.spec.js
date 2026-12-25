import {readFile} from 'node:fs/promises';
import {expect,test} from '@playwright/test';

const PREFERENCES='dualsense-studio-preferences-v1';
async function openStudio(page,path='/'){
  await page.addInitScript(key=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({model:'low',skipChooser:true}));},PREFERENCES);
  await page.goto(path);
  await expect(page.locator('.save-design button')).toBeEnabled({timeout:30000});
}
const partTile=(page,key)=>page.locator(`[data-part="${key}"]`);
async function openPart(page,key){await partTile(page,key).click();}
const swatch=(page,name)=>page.locator('.swatch',{hasText:name});

let problems;
test.beforeEach(({page})=>{
  problems=[];
  page.on('pageerror',error=>problems.push(error.message));
});
test.afterEach(()=>expect(problems).toEqual([]));

test('asks for a model once, then remembers it',async({page})=>{
  await page.goto('/');
  const dialog=page.getByRole('dialog',{name:'Choose a 3D model'});
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeVisible();
  await dialog.getByText('Low Definition').click();
  await dialog.getByText('Remember this').click();
  await dialog.getByRole('button',{name:'Continue'}).click();
  await expect(page.locator('.save-design button')).toBeEnabled({timeout:30000});
  await page.reload();
  await expect(page.locator('.save-design button')).toBeEnabled({timeout:30000});
  await expect(dialog).toBeHidden();
});

test('works when the browser blocks storage',async({page})=>{
  await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Blocked','SecurityError');}}));
  await page.goto('/');
  await expect(page.getByRole('dialog',{name:'Choose a 3D model'})).toBeVisible();
});

test('changes can be undone, redone and survive a reload',async({page})=>{
  await openStudio(page);
  await openPart(page,'touchpad');
  await swatch(page,'Cosmic Red').click();
  await expect(page.getByRole('button',{name:'Undo'})).toBeEnabled();
  await swatch(page,'Nova Pink').click();
  await page.waitForTimeout(500);
  await page.keyboard.press('Control+z');
  await expect(swatch(page,'Cosmic Red')).toHaveAttribute('aria-pressed','true');
  await page.keyboard.press('Control+Shift+z');
  await expect(swatch(page,'Nova Pink')).toHaveAttribute('aria-pressed','true');
  await page.reload();
  await expect(partTile(page,'touchpad')).toContainText('Nova Pink');
});

test('a shared link opens once and never overwrites later edits',async({page})=>{
  await openStudio(page);
  await openPart(page,'touchpad');
  await swatch(page,'Cosmic Red').click();
  await page.getByRole('button',{name:'All parts'}).click();
  await page.evaluate(()=>{location.hash='#d=1.32d16d.black*25&name=Night';});
  await expect(page.locator('#toast')).toContainText('Opened “Night”');
  await expect(partTile(page,'touchpad')).toContainText('Midnight Black');
  expect(new URL(page.url()).hash).toBe('');
  await page.getByRole('button',{name:'Back to mine'}).click();
  await expect(partTile(page,'touchpad')).toContainText('Cosmic Red');
  await page.reload();
  await expect(partTile(page,'touchpad')).toContainText('Cosmic Red');
  await page.evaluate(()=>{location.hash='#d=broken';});
  await expect(page.locator('#toast')).toContainText('incomplete or damaged');
  await expect(partTile(page,'touchpad')).toContainText('Cosmic Red');
});

test('clicking the 3D controller opens the part under the pointer',async({page})=>{
  await openStudio(page);
  await page.getByRole('button',{name:'Front',exact:true}).click();
  await page.waitForTimeout(900);
  const box=await page.locator('#canvas-wrap').boundingBox();
  await page.mouse.click(box.x+box.width/2,box.y+box.height*.38);
  await expect(page.locator('.selected-part-heading h2')).toHaveText('Touchpad');
  // Dragging orbits instead of selecting.
  await page.getByRole('button',{name:'All parts'}).click();
  await page.mouse.move(box.x+box.width/2,box.y+box.height*.38);await page.mouse.down();
  await page.mouse.move(box.x+box.width/2+80,box.y+box.height*.38,{steps:4});await page.mouse.up();
  await expect(page.locator('.appearance-menu')).toBeHidden();
  await expect(page.locator('.view-controls [aria-pressed=true]')).toHaveCount(0);
});

test('an edition downloads only its own artwork and recovers from a failed download',async({page})=>{
  const requested=[];
  page.on('request',request=>{const match=/traces\/([\w-]+)\.json/.exec(request.url());if(match&&!request.url().includes('import'))requested.push(match[1]);});
  await openStudio(page);
  await page.route('**/traces/gt.json*',route=>route.abort(),{times:1});
  await openPart(page,'touchpad');
  await page.getByRole('button',{name:'Editions'}).click();
  await page.getByLabel('Search editions').fill('gran');
  const card=page.locator('.edition-card');
  await expect(card).toHaveCount(1);
  await card.click();
  await expect(page.locator('#toast')).toContainText('could not be loaded');
  await expect(card).toBeEnabled();
  const response=page.waitForResponse('**/traces/gt.json*');
  await card.click();
  expect((await response).ok()).toBe(true);
  expect([...new Set(requested)]).toEqual(['gt']);
});

test('designs can be saved, restored, exported and imported',async({page})=>{
  await openStudio(page);
  await openPart(page,'touchpad');await swatch(page,'Galactic Purple').click();
  await page.getByRole('tab',{name:'Designs'}).click();
  await page.getByLabel('Design name').fill('Purple pad');
  await page.getByRole('button',{name:'Save',exact:true}).click();
  const saved=page.getByRole('button',{name:'Open Purple pad'});
  await expect(saved.locator('img')).toBeVisible();
  const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:/Export to a file/}).click()]);
  const file=await download.path();
  await page.getByRole('button',{name:/Start over/}).click();
  await expect(partTile(page,'touchpad')).toContainText('Original White');
  await page.getByText('Import from a file').locator('..').locator('input').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{}')});
  await expect(page.locator('#toast')).toContainText('isn’t a design');
  await page.locator('input[accept*=json]').setInputFiles({name:'design.json',mimeType:'application/json',buffer:await readFile(file)});
  await expect(partTile(page,'touchpad')).toContainText('Galactic Purple');
  await page.getByRole('button',{name:'Delete Purple pad'}).click();
  await expect(saved).toBeHidden();
  await page.locator('#toast').getByRole('button',{name:'Undo'}).click();
  await expect(saved).toBeVisible();
});

test('a texture can be imported and removed',async({page})=>{
  await openStudio(page);
  await openPart(page,'touchpad');
  await page.getByRole('button',{name:'Custom',exact:true}).click();
  const input=page.locator('.upload-label input');
  await input.setInputFiles({name:'broken.png',mimeType:'image/png',buffer:Buffer.from('nope')});
  await expect(page.locator('#toast')).toContainText('could not be read');
  await input.setInputFiles('public/textures/reference/1011_albedo.jpeg');
  await expect(page.locator('#toast')).toContainText('Texture added to touchpad');
  await page.getByRole('button',{name:'Remove imported texture'}).click();
  await expect(page.locator('.selection-info')).not.toContainText('Imported texture');
});

test('images export at the chosen size',async({page})=>{
  await openStudio(page);
  await page.keyboard.press('s');
  const dialog=page.getByRole('dialog',{name:'Save an image'});
  await dialog.getByText('Square').click();await dialog.getByText('None').click();
  const [download]=await Promise.all([page.waitForEvent('download'),dialog.getByRole('button',{name:'Save PNG'}).click()]);
  const png=await readFile(await download.path());
  expect([png.readUInt32BE(16),png.readUInt32BE(20)]).toEqual([1600,1600]);
  await expect(dialog).toBeHidden();
});

test('randomizing keeps locked parts',async({page})=>{
  await openStudio(page);
  await openPart(page,'touchpad');await swatch(page,'Cosmic Red').click();
  await page.getByRole('button',{name:'Keep this part when randomizing'}).click();
  await page.getByRole('button',{name:'All parts'}).click();
  await page.locator('#randomize-header').click();
  await expect(partTile(page,'shell')).toContainText('Custom #');
  await expect(partTile(page,'touchpad')).toContainText('Cosmic Red');
});

test('the light bar follows on a connected controller',async({page})=>{
  await page.addInitScript(()=>{
    window.sent=[];
    const device={opened:false,productName:'DualSense Wireless Controller',collections:[{outputReports:[{reportId:2}]}],
      async open(){this.opened=true;},async close(){this.opened=false;},async sendReport(id,data){window.sent.push([id,...data.slice(44,47)]);}};
    Object.defineProperty(navigator,'hid',{value:Object.assign(new EventTarget(),{requestDevice:async()=>[device]})});
  });
  await openStudio(page);
  await page.getByRole('tab',{name:'Light bar'}).click();
  await page.getByRole('button',{name:'Connect',exact:true}).click();
  await expect(page.getByRole('button',{name:'Disconnect'})).toBeVisible();
  await page.getByRole('button',{name:'Player 2'}).click();
  await expect.poll(()=>page.evaluate(()=>window.sent)).toEqual([[2,0,0x72,0xff],[2,0xff,0x33,0x4f]]);
});

test('the preview comes back after the graphics context is lost',async({page})=>{
  await openStudio(page);
  await page.evaluate(()=>{const canvas=document.querySelector('canvas');window.lose=canvas.getContext('webgl2').getExtension('WEBGL_lose_context');window.lose.loseContext();});
  await expect(page.getByRole('alert')).toContainText('3D preview paused');
  await page.evaluate(()=>window.lose.restoreContext());
  await expect(page.getByRole('alert')).toBeHidden();
  await page.keyboard.press('s');
  await expect(page.getByAltText('Preview of the exported image')).toBeVisible();
});

test.describe('on a phone',()=>{
  test.use({viewport:{width:390,height:780},hasTouch:true,isMobile:true});
  test('the drawer opens with a part and closes when done',async({page})=>{
    await openStudio(page);
    await page.getByRole('tab',{name:'Customize'}).tap();
    await partTile(page,'rear').tap();
    await expect(page.getByRole('button',{name:'Rear',exact:true})).toHaveAttribute('aria-pressed','true');
    await swatch(page,'Cobalt Blue').tap();
    await page.getByRole('button',{name:'Done'}).tap();
    await expect(page.locator('.panel-scroll')).toBeHidden();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  });
});
