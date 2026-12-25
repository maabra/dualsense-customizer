// Reference contours for editions whose print is traced from product photographs.
// Each edition keeps its own file, so picking one downloads only that artwork.
const traces={};
const ready=new Set();

// Drawing code reads contours by key ("gt-shell", "gta-leaves"). A missing key
// is a normal answer: it means that surface has no traced artwork.
export const traceLayers=key=>Object.hasOwn(traces,key)?traces[key]:undefined;
export const tracesReady=id=>ready.has(traceFile(id));
export function addTraces(id,data){Object.assign(traces,data);ready.add(traceFile(id));}

// Color variants of one design share its print, and therefore one file.
const families=['gta','astro','wolverine','yotei'];
export const traceFile=id=>families.find(family=>id.startsWith(family))||id;
