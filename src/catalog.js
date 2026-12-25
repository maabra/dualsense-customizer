import { recreatedEditions } from './edition-artwork.js';
export const parts = [
  ['shell', 'Front shell', '◒'], ['touchpad', 'Touchpad', '▱'],
  ['buttons', 'Face buttons', '◈'], ['dpad', 'D-pad', '✚'],
  ['trim', 'Center trim', '⋁'], ['rear', 'Rear shell', '◓'],
  ['sticks', 'Thumbsticks', '⊙'], ['triggers', 'Triggers', '⌁'],
];
export const advancedParts = [
  ['shell-left','Left front shell','◐'], ['shell-right','Right front shell','◑'],
  ['touchpad','Touchpad','▱'], ['rear-left','Left rear shell','◐'], ['rear-right','Right rear shell','◑'],
  ['trim-left','Left center trim','⋁'], ['trim-right','Right center trim','⋁'],
  ['button-triangle','Triangle','△'], ['button-circle','Circle','○'], ['button-cross','Cross','×'], ['button-square','Square','□'],
  ['dpad-up','D-pad up','↑'], ['dpad-right','D-pad right','→'], ['dpad-down','D-pad down','↓'], ['dpad-left','D-pad left','←'],
  ['stick-left','Left thumbstick','⊙'], ['stick-right','Right thumbstick','⊙'],
  ['l1','L1 bumper','L1'], ['r1','R1 bumper','R1'], ['l2','L2 trigger','L2'], ['r2','R2 trigger','R2'],
  ['create','Create / Select','▯'], ['options','Options / Start','☰'], ['ps','PS button','PS'], ['mute','Mute button','−'],
];
export const groups = {
  shell:['shell-left','shell-right'], touchpad:['touchpad'],
  buttons:['button-triangle','button-circle','button-cross','button-square'],
  dpad:['dpad-up','dpad-right','dpad-down','dpad-left'],
  trim:['trim-left','trim-right'], rear:['rear-left','rear-right'],
  sticks:['stick-left','stick-right'], triggers:['l1','r1','l2','r2'],
};
export const parentPart = part => Object.keys(groups).find(key=>groups[key].includes(part)) || part;
export const targetsFor = part => part==='all'?advancedParts.map(([key])=>key):groups[part] || [part];
export const defaultId = part => ['trim','sticks','triggers','ps'].includes(parentPart(part)) ? 'black' : 'factory-white';
const color = (id, name, hex, finish = 'matte') => ({ id, name, hex, finish, type: 'standard' });
const edition = (id, name, hex, accent = '#202126', finish = 'satin') => ({ id, name, hex, accent, finish, type: 'edition', texture: null });
export const catalog = [
  color('factory-white', 'Original White', '#e5e7e7'),
  color('white', 'Classic White', '#e5e7e7'), color('black', 'Midnight Black', '#24252a'),
  color('cosmic', 'Cosmic Red', '#9c274b'), color('blue', 'Starlight Blue', '#62b9df'),
  color('purple', 'Galactic Purple', '#6552ad'), color('pink', 'Nova Pink', '#e84e99'),
  color('cobalt', 'Cobalt Blue', '#2546ac', 'metallic'), color('volcanic', 'Volcanic Red', '#ad343d', 'metallic'),
  color('silver', 'Sterling Silver', '#a7abad', 'metallic'), color('indigo', 'Chroma Indigo', '#6464af', 'metallic'),
  color('pearl', 'Chroma Pearl', '#f5f3ef', 'satin'), color('teal', 'Chroma Teal', '#529c8b', 'metallic'),
  color('techno', 'Techno Red', '#d51d32', 'gloss'), color('remix', 'Remix Green', '#93d149', 'gloss'),
  color('rhythm', 'Rhythm Blue', '#316fe9', 'gloss'),
  edition('anniversary', '30th Anniversary', '#a5a5a0', '#626361'),
  edition('gt', 'Gran Turismo', '#e3e4e0', '#27292d'),
  edition('wolverine-yellow', 'Wolverine · Battle Yellow', '#28292e', '#f5c72d'),
  edition('wolverine-metal', 'Wolverine · Adamantium', '#292a2f', '#b2b4b8', 'metallic'),
  edition('astro', 'Astro Bot', '#eef0f6', '#0953cf', 'satin'),
  edition('astro-joyful', 'Astro Bot · Joyful', '#eef0f6', '#0953cf', 'satin'),
  edition('spiderman', 'Marvel’s Spider-Man 2', '#b42832', '#202126'),
  edition('godofwar', 'God of War Ragnarök', '#c7cdd2', '#344d69'),
  edition('ff16', 'Final Fantasy XVI', '#222428', '#ae8e6d', 'matte'),
  edition('hogwarts', 'Hogwarts Legacy', '#29252b', '#a88a4b'),
  edition('lebron', 'LeBron James', '#26252c', '#d6ae38'),
  edition('concord', 'Concord', '#24262c', '#c4483e', 'matte'),
  edition('fortnite', 'Fortnite', '#368dd5', '#e1d930'),
  edition('helldivers', 'Helldivers 2', '#24272c', '#e3c536', 'matte'),
  edition('lastofus', 'The Last of Us', '#434843', '#c5bda4'),
  edition('deathstranding', 'Death Stranding 2', '#23272a', '#c27730'),
  edition('yotei-gold', 'Ghost of Yōtei · Gold', '#eee9e1', '#b8953d', 'matte'),
  edition('yotei-black', 'Ghost of Yōtei · Black', '#30322f', '#999992'),
  edition('marathon', 'Marathon', '#e4e7dc', '#b8d750'),
  edition('007', '007 First Light', '#c4ab74', '#262528', 'metallic'),
  edition('gta-black', 'GTA VI · Black', '#272530', '#b778ac'),
  edition('gta-white', 'GTA VI · White', '#e7ded6', '#d1a09f'),
  edition('lisa', 'LISA', '#e3d9e1', '#9c7ea3'),
  edition('camo', 'Gray Camouflage', '#777c76', '#393d38'),
  edition('genshin', 'Genshin Impact', '#eee9df', '#17566a'),
  edition('monsterhunter', 'Monster Hunter Wilds', '#b70932', '#bfb9c2', 'metallic'),
  edition('gow20', 'God of War · 20th Anniversary', '#dce0df', '#b6122a'),
  edition('iconblue', 'Icon Blue', '#0950b8', '#1572e5'),
];
export const byId = Object.fromEntries(catalog.map(x => [x.id, x]));
for(const entry of catalog)if(recreatedEditions.has(entry.id))entry.artwork='recreated';
// Retail colorways keep the black hardware. Chroma and Hyperpop have their
// own coordinated colors; individual-part painting still uses the chosen ink.
const twoToneColors=new Set(['factory-white','white','black','cosmic','blue','purple','pink','cobalt','volcanic','silver']);
export function standardPresetId(entry,part){
  // Factory white is the untouched controller, so every part keeps its own finish.
  if(['factory-white','white'].includes(entry.id))return defaultId(part)==='black'?'black':entry.id;
  return entry.type==='standard'&&twoToneColors.has(entry.id)&&['trim','sticks','triggers','ps','mute'].includes(parentPart(part))?'black':entry.id;
}
export function matchesStandardPreset(state){
  const first=state['shell-left'],entry=byId[first?.id];
  return entry?.type==='standard'&&advancedParts.every(([part])=>{
    const selection=state[part];
    return selection?.id===standardPresetId(entry,part)&&selection.finish===first.finish&&selection.printFinish===first.printFinish;
  });
}
export const defaults = () => Object.fromEntries(advancedParts.map(([key]) => [key, { id: defaultId(key), finish: 'original' }]));
export function paletteColor(entry, part) {
  return entry.type === 'edition' && ['trim', 'sticks', 'triggers', 'dpad', 'buttons','ps'].includes(parentPart(part)) ? entry.accent : entry.hex;
}
