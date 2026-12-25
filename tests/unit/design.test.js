import test from 'node:test';
import assert from 'node:assert/strict';
import {advancedParts,catalog,defaults,matchesStandardPreset} from '../../src/catalog.js';
import {createDesign,decodeDesign,designFromHash,designFromJson,designHash,encodeDesign,normalizeDesign} from '../../src/design.js';

const keys=advancedParts.map(([key])=>key);
function sample(){
  const parts=defaults();
  parts['shell-left']={id:'custom',hex:'#12ab9f',finish:'gloss'};
  parts.touchpad={id:'yotei-gold',finish:'original',printFinish:'metallic'};
  parts['rear-left']={id:'007',finish:'satin'};
  return createDesign(parts,'#ff334f','Night & day');
}

test('compact links round-trip every selection, finish and name',()=>{
  const design=sample();
  assert.deepEqual(designFromHash(designHash(design)),design);
  for(const {id} of catalog){
    const uniform=createDesign(Object.fromEntries(keys.map(key=>[key,{id,finish:'matte'}])),'#ffffff');
    assert.deepEqual(decodeDesign(encodeDesign(uniform)),uniform);
  }
});
test('compact links are much shorter than the original format',()=>{
  const design=sample();
  assert.ok(designHash(design).length*5<encodeURIComponent(JSON.stringify(design)).length);
});
test('original #build= links still open',()=>{
  const design=sample();
  assert.deepEqual(designFromHash('#build='+encodeURIComponent(JSON.stringify(design))),design);
});
test('damaged links are rejected instead of half applied',()=>{
  for(const hash of ['','#d=','#d=1','#d=1.zz','#d=2.0072ff.black','#d=1.0072ff.black*','#d=1.0072ff.nope*25','#d=1.0072ff.black*99','#d=%E0%A4%A','#build=1','#build=%7B','#build=%7B%22version%22%3A9%7D'])assert.equal(designFromHash(hash),null,hash);
});
test('untrusted values fall back to safe ones',()=>{
  const design=normalizeDesign({version:3,light:'red;}',name:'x'.repeat(200),parts:{
    'shell-left':{id:'custom',hex:'url(evil)',finish:'nope'},touchpad:{id:'__proto__'},ps:'black',mute:null,'made-up':{id:'black'},
  }});
  assert.equal(design.light,'#0072ff');
  assert.equal(design.name.length,48);
  assert.deepEqual(design.parts['shell-left'],{id:'custom',finish:'original',hex:'#c5f36b'});
  assert.deepEqual(design.parts.touchpad,defaults().touchpad);
  assert.deepEqual(Object.keys(design.parts),keys);
});
test('files that are not designs are refused',()=>{
  for(const text of ['','null','[]','{}','{"version":3,"parts":{}}','not json'])assert.equal(designFromJson(text),null,text);
});
test('version 1 groups and uniform colors migrate to the retail layout',()=>{
  const groups=['shell','touchpad','buttons','dpad','trim','rear','sticks','triggers','create','options','ps','mute'];
  const {parts}=normalizeDesign({version:1,parts:Object.fromEntries(groups.map(key=>[key,{id:'cosmic',finish:'original'}]))});
  assert.equal(parts['shell-right'].id,'cosmic');
  assert.equal(parts['trim-left'].id,'black');
});
test('the untouched controller counts as Original White, not as a mix',()=>{
  assert.ok(matchesStandardPreset(defaults()));
});
