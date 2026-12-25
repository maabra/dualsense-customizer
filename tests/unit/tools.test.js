import test from 'node:test';
import assert from 'node:assert/strict';
import {stat,readFile} from 'node:fs/promises';
import {advancedParts,byId,defaults,parentPart} from '../../src/catalog.js';
import {bluetoothReport,crc32,lightBarPayload} from '../../src/controller-link.js';
import {createDesign,normalizeDesign} from '../../src/design.js';
import {createHistory} from '../../src/history.js';
import {LIBRARY_KEY,readLibrary,uniqueName,writeLibrary} from '../../src/library.js';
import {models} from '../../src/models.js';
import {hslToHex,randomDesign,randomStyles} from '../../src/randomize.js';
import {matchesSearch} from '../../src/search.js';
import {readPreferences} from '../../src/preferences.js';

const memory=(entries={})=>({getItem:key=>entries[key]??null,setItem:(key,value)=>{entries[key]=value;}});

test('history undoes, redoes and drops the redo branch after a new change',()=>{
  const history=createHistory('a',2);
  assert.equal(history.undo(),null);
  history.commit('b');assert.equal(history.commit('b'),false);history.commit('c');
  assert.equal(history.undo(),'b');assert.equal(history.redo(),'c');assert.equal(history.undo(),'b');
  history.commit('d');assert.equal(history.canRedo,false);
  history.commit('e');history.commit('f');
  assert.deepEqual([history.undo(),history.undo(),history.undo()],['e','d',null]);
});

test('every random style yields a valid design and respects locks',()=>{
  const current=createDesign(defaults(),'#0072ff');
  const locked=new Set(['touchpad','stick-left']);
  for(const {id} of randomStyles)for(let i=0;i<200;i++){
    const next=randomDesign(id,current,{locked});
    assert.deepEqual(next.parts.touchpad,current.parts.touchpad);
    assert.deepEqual(next.parts['stick-left'],current.parts['stick-left']);
    const clean=normalizeDesign({version:3,...next});
    for(const [key] of advancedParts){assert.equal(clean.parts[key].id,next.parts[key].id);assert.equal(clean.parts[key].hex,next.parts[key].hex);}
    assert.equal(clean.light,next.light);
  }
});
test('random editions use one artwork per area, which bounds graphics memory',()=>{
  for(let i=0;i<100;i++){
    const {parts}=randomDesign('editions',createDesign(defaults(),'#0072ff'));
    const perGroup=new Map();
    for(const [key,{id}] of Object.entries(parts)){
      assert.equal(byId[id].type,'edition');
      assert.equal(perGroup.get(parentPart(key))??id,id);perGroup.set(parentPart(key),id);
    }
    assert.ok(new Set(perGroup.values()).size<=2);
  }
});
test('hsl conversion',()=>{
  assert.equal(hslToHex(0,1,.5),'#ff0000');assert.equal(hslToHex(-240,1,.5),'#00ff00');assert.equal(hslToHex(600,1,.5),'#0000ff');
});

test('search ignores accents, apostrophes and punctuation',()=>{
  assert.ok(matchesSearch('Ghost of Yōtei · Gold','yotei gold'));
  assert.ok(matchesSearch('God of War Ragnarök','RAGNAROK '));
  assert.ok(matchesSearch('Marvel’s Spider-Man 2','marvels spider man'));
  assert.ok(matchesSearch('LISA',''));
  assert.ok(!matchesSearch('LISA','gold'));
});

test('library survives corrupt data and full storage',()=>{
  const design=createDesign(defaults(),'#0072ff'),entry={id:'1',name:'Blue',savedAt:5,thumbnail:'data:image/jpeg;base64,AA',design};
  const storage=memory();
  assert.ok(writeLibrary(storage,[entry]));
  assert.deepEqual(readLibrary(storage),[entry]);
  assert.deepEqual(readLibrary(memory({[LIBRARY_KEY]:'{oops'})),[]);
  const mixed=[null,{id:'2',design:{}},{...entry,thumbnail:'javascript:alert(1)'}];
  assert.deepEqual(readLibrary(memory({[LIBRARY_KEY]:JSON.stringify(mixed)})),[{...entry,thumbnail:''}]);
  assert.equal(writeLibrary({setItem(){throw new Error('QuotaExceededError');}},[entry]),false);
  assert.equal(uniqueName(' blue ',[entry]),'blue 2');
  assert.equal(uniqueName('',[]),'My design');
});
test('preferences ignore unknown values',()=>{
  assert.deepEqual(readPreferences(memory()),{model:null,skipChooser:false,backdrop:'studio'});
  assert.deepEqual(readPreferences(memory({'dualsense-studio-preferences-v1':'{"model":"huge","skipChooser":true,"backdrop":"x"}'})),{model:null,skipChooser:false,backdrop:'studio'});
});

test('light bar reports flag only the light bar and carry a valid checksum',()=>{
  const payload=lightBarPayload('#12ab9f');
  assert.equal(payload.length,47);
  assert.deepEqual([...payload].flatMap((value,i)=>value?[[i,value]]:[]),[[1,4],[44,0x12],[45,0xab],[46,0x9f]]);
  assert.equal(crc32(new TextEncoder().encode('123456789')),0xcbf43926);
  const report=bluetoothReport(payload,17);
  assert.equal(report.length,77);
  assert.deepEqual([report[0],report[1],report[46]],[0x10,0x10,0x12]);
  assert.equal(new DataView(report.buffer).getUint32(73,true),crc32([0xa2,0x31,...report.subarray(0,73)]));
});

test('the chooser states the real download sizes',async()=>{
  for(const {id,megabytes} of models){
    const {size}=await stat(new URL(`../../public/models/dualsense-${id}.glb`,import.meta.url));
    assert.equal(megabytes,Math.round(size/1e5)/10);
  }
});
test('every edition has a thumbnail',async()=>{
  for(const entry of Object.values(byId))if(entry.type==='edition')assert.ok((await readFile(new URL(`../../public/thumbnails/${entry.id}.webp`,import.meta.url))).length>500,entry.id);
});
