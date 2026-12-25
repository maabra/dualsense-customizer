import {addTraces,traceFile,tracesReady} from './trace-store.js';

const urls=import.meta.glob('./traces/*.json',{query:'?url',import:'default',eager:true});
const pending=new Map();

/** Downloads one edition's contours. Repeated calls share a request; failures can be retried. */
export function loadTraces(id){
  if(tracesReady(id))return Promise.resolve();
  if(!pending.has(id)){
    const url=urls[`./traces/${traceFile(id)}.json`];
    const request=fetch(url).then(response=>{
      if(!response.ok)throw new Error(`Edition artwork request failed (${response.status})`);
      return response.json();
    }).then(data=>addTraces(id,data)).finally(()=>pending.delete(id));
    pending.set(id,request);
  }
  return pending.get(id);
}
