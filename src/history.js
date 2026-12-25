// Undo history over serialized snapshots. Callers commit whenever a change has settled.
export function createHistory(initial,limit=80){
  let past=[],present=initial,future=[];
  return {
    get canUndo(){return past.length>0;},
    get canRedo(){return future.length>0;},
    commit(next){
      if(next===present)return false;
      past=[...past,present].slice(-limit);present=next;future=[];
      return true;
    },
    undo(){
      if(!past.length)return null;
      future=[present,...future];present=past.at(-1);past=past.slice(0,-1);
      return present;
    },
    redo(){
      if(!future.length)return null;
      past=[...past,present];present=future[0];future=future.slice(1);
      return present;
    },
  };
}
