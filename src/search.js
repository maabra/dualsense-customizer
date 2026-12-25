// "yotei", "ragnarok" and "spider man" should find Yōtei, Ragnarök and Spider-Man.
export const searchKey=text=>text.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[’']/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
export function matchesSearch(name,query){
  const key=searchKey(name);
  return searchKey(query).split(' ').every(word=>key.includes(word));
}
