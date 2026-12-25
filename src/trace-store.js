// Reference contours for editions whose print is traced from product photographs.
// Each edition keeps its own file, so picking one downloads only that artwork.
const traces={};
const ready=new Set();

// Drawing code reads contours by key ("gt-shell", "gta-relief"). A missing key
// is a normal answer: it means that surface has no traced artwork.
export const traceLayers=key=>Object.hasOwn(traces,key)?traces[key]:undefined;
export const tracesReady=id=>ready.has(id);
export function addTraces(id,data){Object.assign(traces,data);ready.add(id);}

// Both GTA variants share one mold, and therefore one file.
export const traceFile=id=>id.startsWith('gta')?'gta':id;
