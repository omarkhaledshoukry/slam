function createEnemyDirector(config,random) {
  'use strict';
  random=random||Math.random;
  let profile=null,active=null,sequence=[],counters=[],nextCheck=Infinity,side=0,serial=0;
  const stats={checks:0,attacks:0,counters:0,contacts:0};
  const range=pair=>pair[0]+random()*(pair[1]-pair[0]);
  function reset(now,name,round=0) {
    profile=config.opponents[name]||config.defaults;active=null;sequence=[];counters=[];side=0;
    nextCheck=now+profile.grace;Object.keys(stats).forEach(k=>stats[k]=0);
    return profile;
  }
  function stop(){active=null;sequence=[];counters=[];nextCheck=Infinity;}
  function pickPattern(){
    const entries=Object.entries(profile.patterns),sum=entries.reduce((n,[,w])=>n+w,0);let roll=random()*sum;
    for(const [name,weight] of entries){roll-=weight;if(roll<0)return name;}
    return entries[entries.length-1][0];
  }
  function start(now,strike,reason=null) {
    const windup=strike.windup??range(profile.windup);
    active={id:++serial,start:now,impactAt:windup,duration:windup+(strike.recovery??profile.recovery),side:side++%2?'right':'left',hit:false,reason,pattern:strike.pattern||'counter'};
    stats.attacks++;if(reason)stats.counters++;return active;
  }
  function counter(now,reason){
    // A mistake cannot cancel an attack already in flight or postpone its hit.
    counters.push(reason);
    if(!active){sequence=[];return start(now,{windup:profile.counterWindup,recovery:profile.recovery},counters.shift());}
    return active;
  }
  function tick(now,onContact) {
    if(!profile)return null;
    if(active){
      if(!active.hit&&now>=active.start+active.impactAt){active.hit=true;stats.contacts++;onContact(active);}
      if(active&&now>=active.start+active.duration)active=null;
      else return active;
    }
    if(counters.length){sequence=[];return start(now,{windup:profile.counterWindup},counters.shift());}
    if(sequence.length)return start(now,sequence.shift());
    if(now<nextCheck)return null;
    // One Bernoulli trial per cadence, never a per-frame probability or catch-up burst.
    nextCheck=now+profile.interval+range([-profile.jitter,profile.jitter]);stats.checks++;
    if(random()>=profile.chance)return null;
    const pattern=pickPattern();sequence=(config.patterns[pattern]||config.patterns.single).map(s=>({...s,pattern}));
    return start(now,sequence.shift());
  }
  return {reset,stop,counter,tick,get active(){return active;},get profile(){return profile;},snapshot:()=>({profile,nextCheck,active:active?{...active}:null,pendingCounters:counters.length,pendingStrikes:sequence.length,stats:{...stats}})};
}
