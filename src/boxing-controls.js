function createBoxingControls(options) {
  'use strict';
  const held=new Map();let guard=false;
  const has=side=>Array.from(held.values()).includes(side);
  const wantsGuard=()=>has('block')||(has('left')&&has('right'));
  function setGuard(on){if(on!==guard){guard=on;options.onGuard?.(on);}}
  function press(side,id=side){
    if(!['left','right','block'].includes(side)||held.has(id))return;
    held.set(id,side);
    // Start on pointer/key DOWN, with no chord timer or release delay.
    // A second side converts the uncommitted attack into a block in combat.
    if(wantsGuard()){
      if(!guard){setGuard(true);options.onInput('block',{id,chord:true});}
    }else options.onInput(side,{id});
  }
  function release(id,cancel=false){
    const side=held.get(id);if(!side)return;held.delete(id);
    if(cancel)options.onCancel?.(side,id);
    setGuard(wantsGuard());
  }
  function clear(){held.clear();setGuard(false);}
  return {press,release,tick(){},clear,snapshot:()=>({guard,pending:null,left:has('left'),right:has('right'),space:has('block'),immediate:true})};
}
