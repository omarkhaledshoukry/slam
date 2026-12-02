function createSpriteRenderer(context) {
  'use strict';
  const {root,g,preferences,camera}=context,$=id=>document.getElementById('gs-'+id);
  const canvas=document.createElement('canvas');canvas.id='gs-combat';canvas.className='gs-combat';canvas.setAttribute('aria-hidden','true');
  root.insertBefore(canvas,root.querySelector('.gs-vignette'));
  const ctx=canvas.getContext('2d',{alpha:true,desynchronized:true});
  const fx=document.createElementNS('http://www.w3.org/2000/svg','svg');fx.id='gs-contact-art';fx.classList.add('gs-contact-art');fx.setAttribute('viewBox','0 0 1600 900');fx.setAttribute('aria-hidden','true');root.insertBefore(fx,$('hitzones'));
  const loaded={},pending={},lastFrames={enemy:'loading',left:0,right:0};
  const legacyFamilies=['tony','roxy','caps','editor','rocky'];
  let activeFamily='tony',nextFamily=null;
  let ready=false,error='',idleClock=0,width=0,height=0,guardMix=0;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
  const ease=t=>1-Math.pow(1-clamp(t,0,1),3);
  const start=$('start'),startLabel=start.textContent;start.disabled=true;start.textContent='LOADING THE FIGHTERS…';root.dataset.spriteState='loading';
  const familyOf=op=>op?.sprite||legacyFamilies[op?.type||0]||'tony';
  const stateNames=family=>[family,family+'_bruised',family+'_battered'];
  function prune(){
    const keep=new Set(['hands',...stateNames(activeFamily),...(nextFamily?stateNames(nextFamily):[])]);
    for(const name of Object.keys(loaded))if(!keep.has(name))delete loaded[name];
  }
  function ensure(name){
    if(loaded[name])return Promise.resolve();if(pending[name])return pending[name];
    const a=SpriteAssets.atlases[name];if(!a)return Promise.reject(new Error('Missing '+name+' sprite atlas.'));
    pending[name]=new Promise((resolve,reject)=>{
      const img=new Image();img.decoding='async';
      img.onload=()=>{loaded[name]={...a,image:img,frames:[]};delete pending[name];prune();resolve();};
      img.onerror=()=>{delete pending[name];reject(new Error('Could not decode '+name+' sprite atlas.'));};img.src=a.data;
    });return pending[name];
  }
  function isReadyFor(op){return stateNames(familyOf(op)).every(name=>!!loaded[name]);}
  function prepare(op){
    const family=familyOf(op);activeFamily=family;nextFamily=null;prune();root.dataset.spriteState=isReadyFor(op)?'ready':'loading';
    return Promise.all(stateNames(family).map(ensure)).then(()=>{if(activeFamily===family)root.dataset.spriteState='ready';return true;}).catch(e=>{error=e.message;root.dataset.spriteState='error';$('feedback').textContent=error;return false;});
  }
  function prefetch(op){
    nextFamily=familyOf(op);prune();return Promise.all(stateNames(nextFamily).map(ensure)).catch(()=>{});
  }
  const promise=Promise.all(['hands',...stateNames('tony')].map(ensure)).then(()=>{ready=true;root.dataset.spriteState='ready';start.disabled=false;start.textContent=startLabel;}).catch(e=>{error=e.message;root.dataset.spriteState='error';start.textContent='RELOAD TO LOAD ART';$('feedback').textContent=error;console.error(e);});
  function resize(){
    const r=root.getBoundingClientRect();if(!r.width||!r.height)return;
    const dpr=Math.min(window.devicePixelRatio||1,3,Math.sqrt(5000000/(r.width*r.height)));
    const w=Math.max(1,Math.round(r.width*dpr)),h=Math.max(1,Math.round(r.height*dpr));
    if(w!==width||h!==height){canvas.width=width=w;canvas.height=height=h;}
    ctx.setTransform(w/1600,0,0,h/900,0,0);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  }
  function bindWorld(){fx.replaceChildren();for(const name of ['speedlines','impact']){const n=$(name);if(n)fx.appendChild(n);}}
  // Cache cells only for the active fighter, keeping all state atlases light.
  function cell(name,frame){
    const a=loaded[name];if(!a)return null;
    if(!a.frames[frame]){
      const col=frame%a.columns,row=Math.floor(frame/a.columns),margin=1;
      const sx=Math.round(a.width*col/a.columns)+margin,ex=Math.round(a.width*(col+1)/a.columns)-margin;
      const sy=Math.round(a.height*row/a.rows)+margin;
      const ey=sy+Math.round((Math.round(a.height*(row+1)/a.rows)-margin-sy)*(a.frameCrop?.height||1));
      const picture=document.createElement('canvas');picture.width=ex-sx;picture.height=ey-sy;
      picture.getContext('2d').drawImage(a.image,sx,sy,ex-sx,ey-sy,0,0,picture.width,picture.height);a.frames[frame]=picture;
    }
    return a.frames[frame];
  }
  let currentAtlas='';
  function drawFrame(name,frame,x,y,w,h,options={}){
    const im=cell(name,frame);if(!im)return;
    ctx.save();ctx.globalAlpha=options.alpha??1;
    if(options.flip){ctx.translate(1600,0);ctx.scale(-1,1);}
    if(options.rotation){ctx.translate(x+w*.5,y+h*.65);ctx.rotate(options.rotation);ctx.translate(-x-w*.5,-y-h*.65);}
    ctx.drawImage(im,x,y,w,h);ctx.restore();
  }
  root.dataset.animationSkin='rigid';
  const lastPoses={};
  function handPose(age,duration=.225,from=null){
    const guard={frame:0,x:620,y:355,w:800,r:-.045};
    const keys=[
      {t:0,...(from||guard)},
      {t:.018,frame:2,x:660,y:380,w:800,r:-.065},
      {t:.035,frame:3,x:655,y:300,w:905,r:-.045},
      {t:.060,frame:4,x:620,y:255,w:970,r:-.025},
      {t:.083,frame:5,x:600,y:275,w:970,r:.015},
      {t:.112,frame:6,x:630,y:300,w:950,r:.035},
      {t:.161,frame:7,x:650,y:335,w:855,r:-.025},
      {t:.225,...guard}
    ];
    let a=keys[0],b=keys[1];for(let i=1;i<keys.length;i++){if(age<keys[i].t){a=keys[i-1];b=keys[i];break;}a=keys[i];b=keys[Math.min(i+1,keys.length-1)];}
    const t=ease((age-a.t)/Math.max(.001,b.t-a.t));return {frame:a.frame,x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t),w:lerp(a.w,b.w,t),r:lerp(a.r,b.r,t)};
  }
  function drawHand(side,p){drawFrame('hands',p.frame,p.x,p.y,p.w,p.w,{flip:side==='left',rotation:p.r});lastFrames[side]=p.frame;lastPoses[side]={...p};}
  function draw(dt){
    canvas.style.transform=camera.frame.near.css;fx.style.transform=camera.frame.near.css;ctx.clearRect(0,0,1600,900);if(!ready)return;
    if(!g.paused&&g.freeze<=0)idleClock+=dt;
    const home=g.phase==='home',type=home?0:(g.op?.type||0),damage=home?0:clamp(g.lineIndex,0,2),family=home?'tony':familyOf(g.op);
    const name=family+(damage===1?'_bruised':damage===2?'_battered':'');
    if(currentAtlas!==name){if(loaded[currentAtlas])loaded[currentAtlas].frames=[];currentAtlas=name;}
    root.dataset.damageState=['fresh','bruised','battered'][damage];root.dataset.opponentAtlas=name;root.dataset.attackType=g.op?.attack||'punch';
    const action=g.action,age=action?g.clock-action.start:0;
    const isDown=['rounddown','ko','between','won'].includes(g.phase),attack=g.enemyAttack,attackAge=attack?g.clock-attack.start:0,attacking=!!attack&&g.phase==='playing';
    const lively=preferences.motion&&!isDown&&g.phase!=='getup';
    const sway=lively?Math.sin(idleClock*2.6+type*.8):0,bob=lively?Math.sin(idleClock*5.2+type*.5):0;
    const atlas=loaded[name];if(!atlas){lastFrames.enemy=name+':loading';root.dataset.spriteEnemy=lastFrames.enemy;return;}
    const aspect=(atlas.width/atlas.columns)/(atlas.height/atlas.rows*(atlas.frameCrop?.height||1));
    let h=home?765:900,w=h*aspect,cx=home?1200:800,base=home?980:1190,pose=0,rotation=0,flip=false;
    cx+=sway*(home?12:25);base+=bob*8;rotation=lively?sway*.016:0;
    if(!home&&g.phase==='intro'){const p=ease((g.clock-g.phaseStart)/.65);base+=lerp(120,0,p);}
    const cycle=(idleClock+type*.35)%3.8;
    if(lively&&cycle>1.1&&cycle<1.42)pose=1;else if(lively&&cycle>2.70&&cycle<3.02)pose=2;
    if(isDown){
      const t=['rounddown','ko'].includes(g.phase)?g.clock-g.phaseStart:2;pose=t<.15?(g.hitSide>0?5:6):8;
      if(t>.15){const fall=ease((t-.15)/.70);base+=fall*610;cx+=g.hitSide*fall*160;rotation=g.hitSide*fall*.24;}
    }else if(g.phase==='getup'){
      const rise=clamp((g.clock-g.phaseStart-.10)/.95,0,1),p=ease(rise);
      base+=(1-p)*610;cx+=g.hitSide*(1-p)*160;rotation=g.hitSide*(1-p)*.24;
      pose=rise<.42?8:rise<.88?7:0;
    }else if(g.phase==='defeated'||g.phase==='lost'){pose=4;h*=1.10;w=h*aspect;}
    else if(attacking){
      flip=attack.side==='left';
      const launch=Math.max(.04,attack.impactAt-.12);
      if(attackAge<launch){pose=3;cx+=Math.sin(attackAge/launch*Math.PI)*18;rotation+=.025;}
      else if(attackAge<attack.impactAt+.14){pose=4;const reach=attackAge<attack.impactAt?ease((attackAge-launch)/.12):1-ease((attackAge-attack.impactAt)/.14);h*=1+reach*.08;w=h*aspect;}
      else pose=7;
    }else if(action?.hit&&['strike','fix'].includes(action.kind)){
      const since=age-action.impactAt;if(since<.20)pose=g.hitSide>0?5:6;
      cx+=clamp(g.headX,-90,90)*.70+g.bodyX*.30;rotation+=clamp(g.headX,-90,90)*.0012;
    }
    ctx.save();if(flip){ctx.translate(1600,0);ctx.scale(-1,1);cx=1600-cx;}
    ctx.translate(cx,base-h*.35);ctx.rotate(rotation);ctx.translate(-cx,-base+h*.35);
    // Rigid artwork only: no mesh deformation, stretching or wavy skin.
    drawFrame(name,pose,cx-w/2,base-h,w,h);
    ctx.restore();lastFrames.enemy=name+':'+pose;
    if(!home){
      const target=(g.guarding||g.clock<=g.guardUntil)?1:0;
      if(!g.paused)guardMix+=(target-guardMix)*(1-Math.exp(-24*dt));
      const contact=g.enemyContact,contactAge=contact?g.clock-contact.start:10;
      const recoil=contact?.blocked?(1-clamp(contactAge/.20,0,1)):0;
      let left={frame:guardMix>.4?8:(lively&&Math.sin(idleClock*2.9)>.8?1:0),x:lerp(620,500,guardMix),y:lerp(355,265,guardMix)+bob*4+recoil*23,w:lerp(800,860,guardMix),r:lerp(-.045,-.025,guardMix)};
      let right={...left,y:left.y+(lively?Math.sin(idleClock*5.8+1)*6:0)};
      let punching=null,latestPunch=-Infinity;
      for(const side of ['left','right']){
        const arm=g.arms?.[side];if(!arm)continue;
        const age=g.clock-arm.start;
        if(age<arm.duration){const p=handPose(age,arm.duration,arm.from);if(side==='left')left=p;else right=p;if(arm.start>=latestPunch){punching=side;latestPunch=arm.start;}}
      }
      // Shield takes priority over both recovery tracks.
      if(target&&guardMix>.3){left.frame=right.frame=8;}
      if(contact&&!contact.blocked){const flinch=(1-clamp(contactAge/.26,0,1))*130;left.y+=flinch;right.y+=flinch;}
      if(['defeated','lost'].includes(g.phase)){const fall=g.phase==='lost'?1:ease((g.clock-g.phaseStart)/.5);left.y+=fall*430;right.y+=fall*430;}
      if(punching==='left'){drawHand('right',right);drawHand('left',left);}else{drawHand('left',left);drawHand('right',right);}
      root.dataset.guard=String(guardMix>.5);
    }
    root.dataset.spriteEnemy=lastFrames.enemy;root.dataset.spriteHands=lastFrames.left+','+lastFrames.right;
  }
  resize();return {draw,resize,bindWorld,promise,prepare,prefetch,isReadyFor,get ready(){return ready;},get error(){return error;},get frames(){return {...lastFrames};},get cachedSheets(){return Object.keys(loaded).length;},handPose,captureHand:side=>lastPoses[side]?{...lastPoses[side]}:null};
}
