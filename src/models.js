export const models=[
  {id:'original',name:'Original',description:'Detailed 4K surface textures. Best on a computer.',megabytes:36.6},
  {id:'low',name:'Low Definition',description:'Loads faster and uses less memory. Best on phones.',megabytes:7.2},
];
export const modelById=id=>models.find(model=>model.id===id)||models[0];

/** Phones, metered connections and low-memory devices do better with the small model. */
export function suggestedModel(){
  const phone=matchMedia('(max-width:760px),(pointer:coarse) and (max-height:540px)').matches;
  return phone||navigator.connection?.saveData||navigator.deviceMemory<=2?'low':'original';
}
