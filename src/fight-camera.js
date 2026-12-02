function createFightCamera(config) {
  'use strict';
  config=config||{};
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),smooth=(a,b,rate,dt)=>a+(b-a)*(1-Math.exp(-rate*dt));
  let near=0,far=0,x=0,y=0,targetX=0,targetY=0,baseline=null,source='mouse';
  let frame={near:{scale:1,x:0,y:0,angle:0,css:''},far:{scale:1,x:0,y:0,angle:0,svg:''},amount:0};
  function pointer(nx,ny){if(source==='gyro')return;targetX=clamp(nx,-1,1);targetY=clamp(ny,-1,1);}
  function leave(){if(source==='mouse')targetX=targetY=0;}
  function calibrate(){baseline=null;targetX=targetY=0;}
  function orientation(beta,gamma,angle=0){
    if(!Number.isFinite(beta)||!Number.isFinite(gamma))return false;
    const a=angle*Math.PI/180;
    const horizontal=gamma*Math.cos(a)+beta*Math.sin(a),vertical=beta*Math.cos(a)-gamma*Math.sin(a);
    if(!baseline||baseline.angle!==angle){baseline={horizontal,vertical,angle};targetX=targetY=0;}
    else{const delta=(a,b)=>((a-b+540)%360)-180;targetX=clamp(delta(horizontal,baseline.horizontal)/18,-1,1);targetY=clamp(delta(vertical,baseline.vertical)/18,-1,1);}
    source='gyro';return true;
  }
  function useMouse(){source='mouse';calibrate();}
  function step(dt,active,motion=true,shakeX=0,shakeY=0){
    const target=active&&motion?1:0;
    near=smooth(near,target,target?5.0:6.0,dt);far=smooth(far,target,target?2.8:5.5,dt);
    if(!motion)near=far=x=y=0;
    else{x=smooth(x,target?targetX:0,7,dt);y=smooth(y,target?targetY:0,7,dt);}
    if(!target&&near<.00005&&far<.00005)near=far=x=y=0;
    const ns=1+near*(config.foregroundZoom??.055),fs=1+far*(config.backgroundZoom??.025);
    // Both zooms share the fixed bottom-centre anchor. Only the rear layer overscans.
    const nx=shakeX-x*near*5,ny=shakeY-y*near*2,na=near*(.10-x*.13);
    const fx=shakeX-x*far*(config.parallaxX??17),fy=shakeY-y*far*(config.parallaxY??7),fa=far*(.035-x*.055);
    const overscan=1+far*.024;
    frame={amount:near,source,input:{x:targetX,y:targetY},near:{scale:ns,x:nx,y:ny,angle:na,css:'translate('+nx/16+'%,'+ny/9+'%) rotate('+na+'deg) scale('+ns+')'},far:{scale:fs,x:fx,y:fy,angle:fa,svg:'translate('+fx+' '+fy+') translate(800 900) rotate('+fa+') scale('+fs+') translate(-800 -900) translate(800 450) scale('+overscan+') translate(-800 -450)'}};
    return frame;
  }
  return {pointer,leave,orientation,calibrate,useMouse,step,get frame(){return frame;}};
}
