// Browsers can block localStorage entirely, and then merely reading the property throws.
// Fall back to memory so the studio still works, just without remembering anything.
function memoryStorage(){
  const entries=new Map();
  return {getItem:key=>entries.get(key)??null,setItem:(key,value)=>{entries.set(key,String(value));}};
}
let available;
try{available=globalThis.localStorage;}catch{}
export const storage=available??memoryStorage();
