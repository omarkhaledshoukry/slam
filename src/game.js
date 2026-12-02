(function GrammarSlamApp(){
'use strict';
const root=document.getElementById('gs');if(!root||root.dataset.ready==='1')return;
const originalRoot=root.outerHTML;
const originalCSS=document.getElementById('gs-style')?.textContent||Array.from(document.styleSheets||[]).map(sheet=>{try{return Array.from(sheet.cssRules).filter(rule=>rule.cssText.includes('#gs')).map(rule=>rule.cssText).join('\n');}catch(e){return '';}}).join('\n');
const originalJS=document.getElementById('gs-code')?.textContent||(createGrammarCore.toString()+'\nconst GrammarCore=createGrammarCore();\n'+createBoxingControls.toString()+'\n'+createEnemyDirector.toString()+'\n'+createFightCamera.toString()+'\n'+createInkArt.toString()+'\nconst InkArt=createInkArt();\n'+createSpriteAssets.toString()+'\nconst SpriteAssets=createSpriteAssets();\n'+createSpriteRenderer.toString()+'\n('+GrammarSlamApp.toString()+')();');
root.dataset.ready='1';
const DEFAULT_PACK=__PACK_JSON__;
const BACKGROUND=__BG_JSON__;
const README=__README_JSON__;
const COMBAT=__COMBAT_JSON__;
const $=id=>document.getElementById('gs-'+id);
let packText=DEFAULT_PACK,templates=GrammarCore.parsePack(packText),preferences={sound:true,motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,mode:'street'},best=0;
try{const p=JSON.parse(localStorage.getItem('grammar-slam-settings')||'null');if(p&&typeof p==='object'){preferences.sound=p.sound!==false;preferences.motion=p.motion!==false;preferences.mode=p.mode==='arcade'?'arcade':'street';}const b=Number(localStorage.getItem('grammar-slam-best')||0);best=Number.isFinite(b)?Math.max(0,b):0;}catch(e){}
const opponents=[{"name":"TYPO TONY","tag":"THE BACKSTREET BIG MOUTH","type":0,"stage":0,"rounds":3},{"name":"REDLINE ROXY","tag":"SHE NEVER MINCES WORDS","type":1,"stage":0,"rounds":3},{"name":"BRUCE LEE","tag":"BE WATER. HIT HARD.","type":5,"stage":0,"sprite":"brucelee","attack":"kick","rounds":3},{"name":"BOND","tag":"LICENSE TO CORRECT","type":8,"stage":0,"sprite":"bond","attack":"punch","rounds":3},{"name":"CYRUS","tag":"CAN'T STOP. WON'T STOP.","type":9,"stage":0,"sprite":"cyrus","attack":"punch","rounds":3},{"name":"CAPS LOCK","tag":"LOUD WORDS. HEAVY HANDS.","type":2,"stage":1,"rounds":3},{"name":"THE RUN-ON","tag":"NO BRAKES. NO COMMAS.","type":3,"stage":1,"rounds":3},{"name":"VAN DAMME","tag":"A SPLIT DECISION","type":6,"stage":1,"sprite":"vandam","attack":"kick","rounds":3},{"name":"NORRIS","tag":"THE RULES FOLLOW HIM","type":13,"stage":1,"sprite":"noris","attack":"punch","rounds":3},{"name":"SEAGAL","tag":"ABOVE THE CLAUSE","type":14,"stage":1,"sprite":"seagull","attack":"punch","rounds":3},{"name":"MISS SPELL","tag":"A SPELL YOU CAN BREAK","type":1,"stage":2,"rounds":3},{"name":"PAST TENSE","tag":"YOUR FUTURE LOOKS TENSE","type":0,"stage":2,"rounds":3},{"name":"KIM","tag":"THE FINAL COMEBACK","type":10,"stage":2,"sprite":"kim","attack":"punch","rounds":3},{"name":"MAMBA","tag":"SYNTAX WITH A STING","type":12,"stage":2,"sprite":"mamba","attack":"punch","rounds":3},{"name":"TRUMP","tag":"BIG WORDS. BIGGER SWINGS.","type":15,"stage":2,"sprite":"trump","attack":"punch","rounds":3},{"name":"VERGARA","tag":"NO SMALL TALK","type":16,"stage":2,"sprite":"vergara","attack":"punch","rounds":3},{"name":"THE CLAUSE","tag":"READ THE FINE PRINT","type":2,"stage":3,"rounds":3},{"name":"ROCKY REWRITE","tag":"BACK FOR ANOTHER DRAFT","type":4,"stage":3,"rounds":3},{"name":"TERMINATOR","tag":"I'LL BE GRAMMATICALLY BACK","type":7,"stage":3,"sprite":"arnold","attack":"punch","rounds":3},{"name":"MACHETE","tag":"CUT TO THE POINT","type":11,"stage":3,"sprite":"machete","attack":"punch","rounds":3},{"name":"WILLIS","tag":"OLD HABITS. HARD HITS.","type":17,"stage":3,"sprite":"wills","attack":"punch","rounds":3},{"name":"WOLF","tag":"NO MERCY FOR MISTAKES","type":18,"stage":3,"sprite":"wolf","attack":"punch","rounds":3},{"name":"THE EDITOR","tag":"THE FINAL WORD","type":3,"stage":3,"rounds":3}];
const stages=['INKSIDE ALLEY','LAST STOP STATION','MIDNIGHT ROOFTOPS','THE RED PEN WAREHOUSE'];
const g={phase:'home',modal:'home',paused:false,clock:0,phaseStart:0,round:0,lineIndex:0,lines:[],hp:6,score:0,combo:0,bestCombo:0,hits:0,fixes:0,misses:0,done:0,total:1,action:null,buffer:null,freeze:0,shake:0,flash:0,headX:0,headV:0,bodyX:0,bodyV:0,hitSide:1,particles:[],impactAge:10,impactX:800,impactY:350,feedbackUntil:0,call:null,pressureStart:0,seed:0,returnModal:'home',completed:false,deck:[],checkpoint:null,boutSeed:1,firstLesson:true};
let displayNow=0,last=0,raf=0,worldCache={},canvas=$('effects'),ctx=canvas.getContext('2d'),lastHud='',announcement='',bouts=[],size={w:1600,h:900,dpr:1},exportBusy=false;
const camera=createFightCamera(COMBAT.camera);
const sprites=createSpriteRenderer({root,g,preferences,camera});
g.queue=[];g.arms={};g.roundsCompleted=0;g.bellEvents=[];g.guardUntil=0;g.blocks=0;g.damageTaken=0;g.enemyAttack=null;g.enemyContact=null;
const enemy=createEnemyDirector(COMBAT,()=>g.enemyRandom?g.enemyRandom():.5);
const controls=createBoxingControls({onInput:input,onCancel:cancelGesture,onGuard:on=>{g.guarding=on;root.classList.toggle('gs-guarding',on);}});
const format=n=>Math.max(0,Math.floor(n)).toLocaleString('en-US').padStart(6,'0');
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const ease=n=>1-Math.pow(1-clamp(n,0,1),3);
const mix=(a,b,t)=>a+(b-a)*t;
const visualRandom=GrammarCore.rng(0x51a7cafe);
function setAttr(el,k,v){if(el)el.setAttribute(k,v);}
function saveSettings(){try{localStorage.setItem('grammar-slam-settings',JSON.stringify(preferences));}catch(e){}syncPreferences();}
function recordBest(){if(g.score>best){best=g.score;try{localStorage.setItem('grammar-slam-best',String(best));}catch(e){}}$('best').textContent=format(best);}
function say(s){if(s!==announcement){announcement=s;$('announcer').textContent=s;}}
function syncPreferences(){root.classList.toggle('gs-reduced',!preferences.motion);$('home-sound').textContent=$('sound').textContent=preferences.sound?'SOUND ON':'SOUND OFF';$('home-sound').setAttribute('aria-pressed',String(preferences.sound));$('sound').setAttribute('aria-pressed',String(preferences.sound));$('motion').textContent=preferences.motion?'MOTION FULL':'MOTION REDUCED';$('motion').setAttribute('aria-pressed',String(preferences.motion));$('mode').textContent='MODE: '+preferences.mode.toUpperCase();$('mode-description').textContent=preferences.mode==='street'?'Street: no word timer. Watch the opponent and block incoming attacks.':'Arcade: 8 seconds per decision, plus opponent attacks. Block the counter if time runs out.';$('pressure').style.opacity=preferences.mode==='arcade'&&g.phase==='playing'&&!g.modal?'1':'0';if(AudioEngine.master)AudioEngine.master.gain.setTargetAtTime(preferences.sound&&!g.paused?0.58:0,AudioEngine.context.currentTime,.08);}
const AudioEngine={
 context:null,master:null,noiseBuffer:null,nextBeat:0,beat:0,
 unlock(){if(!preferences.sound)return;try{if(!this.context){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;this.context=new AC();this.master=this.context.createGain();this.master.gain.value=.58;const compressor=this.context.createDynamicsCompressor();compressor.threshold.value=-14;compressor.ratio.value=5;this.master.connect(compressor);compressor.connect(this.context.destination);const b=this.context.createBuffer(1,this.context.sampleRate*.35,this.context.sampleRate);const d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;this.noiseBuffer=b;this.nextBeat=this.context.currentTime+.1;}if(this.context.state==='suspended')this.context.resume().catch(()=>{});}catch(e){}},
 tone(freq,end,duration,gain=.2,type='triangle',delay=0){const ac=this.context;if(!ac||!preferences.sound||g.paused)return;try{let t=ac.currentTime+delay,o=ac.createOscillator(),v=ac.createGain();o.type=type;o.frequency.setValueAtTime(Math.max(20,freq),t);o.frequency.exponentialRampToValueAtTime(Math.max(20,end),t+duration);v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(Math.max(.0002,gain),t+.004);v.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(v);v.connect(this.master);o.start(t);o.stop(t+duration+.02);}catch(e){}},
 noise(duration=.08,gain=.13,freq=1800,delay=0){const ac=this.context;if(!ac||!this.noiseBuffer||!preferences.sound||g.paused)return;try{const t=ac.currentTime+delay,s=ac.createBufferSource(),f=ac.createBiquadFilter(),v=ac.createGain();s.buffer=this.noiseBuffer;f.type='bandpass';f.frequency.setValueAtTime(freq,t);f.frequency.exponentialRampToValueAtTime(Math.max(100,freq/3),t+duration);f.Q.value=.7;v.gain.setValueAtTime(gain,t);v.gain.exponentialRampToValueAtTime(.0001,t+duration);s.connect(f);f.connect(v);v.connect(this.master);s.start(t);s.stop(t+duration+.01);}catch(e){}},
 swoosh(side){this.noise(.1,.1,side==='left'?1100:1600);},
 impact(kind,finisher=false){this.tone(finisher?145:kind==='counter'?100:175,finisher?26:48,finisher?.33:.17,finisher?.5:.31,'triangle');this.noise(finisher?.18:.09,finisher?.33:.24,kind==='fix'?2400:1500);if(kind==='fix'||kind==='block'){this.noise(.08,.20,850);this.tone(230,120,.10,.11,'triangle');this.tone(440,660,.06,.06,'square',.035);this.tone(660,880,.08,.04,'triangle',.09);}if(kind==='counter')this.tone(92,60,.19,.1,'sawtooth',.02);if(finisher){this.tone(660,330,.23,.08,'square',.1);this.tone(220,41,.5,.14,'sine',.1);}},
 tick(){if(!this.context||!preferences.sound||g.paused||g.phase!=='playing')return;const now=this.context.currentTime;if(this.nextBeat<now-.5)this.nextBeat=now+.04;if(now<this.nextBeat)return;const delay=Math.max(0,this.nextBeat-now);const notes=[55,55,65.4,55,82.4,73.4,65.4,49];this.tone(notes[this.beat%8],notes[this.beat%8],.15,.028,'triangle',delay);if(this.beat%2===0)this.tone(76,35,.12,.055,'sine',delay);else this.noise(.035,.026,4300,delay);this.beat++;this.nextBeat+=.31;},
 bell(strikes=1,reason='round-start'){
  g.bellEvents.push({bout:g.round+1,round:g.lineIndex+1,strikes,reason,time:g.clock});
  // Inharmonic partials and a short clapper make a metallic boxing-ring bell.
  const partials=[[617,1,1.6],[1007,.66,1.3],[1393,.38,1.15],[1909,.24,.95],[2563,.14,.72],[3419,.08,.50]];
  for(let strike=0;strike<strikes;strike++){
   const delay=strike*.235,force=strike===0?1:.9;
   for(const [frequency,gain,decay] of partials)this.tone(frequency,frequency*.998,decay,.13*gain*force,'sine',delay);
   this.noise(.018,.065*force,5400,delay);
  }
 }

};
function world(stage=0,type=0){
 const background=stage===0?BACKGROUND:SpriteAssets.backgrounds?.[stage-1]?.data||BACKGROUND;
 $('world').innerHTML=InkArt.defs()+'<g id="gs-scenery">'+InkArt.backdrop(stage,background)+'</g><g id="gs-atmosphere"></g><g id="gs-enemy"></g><g id="gs-speedlines"></g><g id="gs-impact" opacity="0"></g>';
 sprites.bindWorld();
 ['enemy','scenery','atmosphere','impact','speedlines'].forEach(k=>worldCache[k]=$(k));
 g.headX=g.headV=g.bodyX=g.bodyV=0;
 let atmospheric='';
 for(let i=0;i<14;i++)atmospheric+='<circle cx="'+(80+i*109)+'" cy="'+(150+(i*103)%580)+'" r="'+(1+i%3)+'" fill="'+(stage===0?'#ffd288':'#a2d6d0')+'" opacity=".3"/>';
 worldCache.atmosphere.innerHTML=atmospheric;
}
function showUI(on){$('hud').hidden=$('hitzones').hidden=$('sentence-panel').hidden=!on;if(!on){$('feedback').textContent='';$('combo').style.opacity='0';$('pressure-label').textContent='';}}
function showModal(name){controls.clear();g.guardUntil=0;g.queue=[];g.modal=name;g.paused=!!name&&name!=='home';['home','pause','help','source','results'].forEach(k=>$(k).hidden=name!==k);$('version').hidden=name!=='home';$('hitzones').hidden=!!name||!['playing','intro','rounddown','getup','ko'].includes(g.phase);if(name){g.buffer=null;g.call=null;$('call').style.opacity='0';requestAnimationFrame(()=>{const btn=$(name).querySelector('button');if(btn)btn.focus({preventScroll:true});});}else if(document.activeElement&&document.activeElement.closest&&document.activeElement.closest('.gs-overlay'))document.activeElement.blur();syncPreferences();}
function home(){enemy.stop();g.enemyAttack=null;g.enemyContact=null;camera.calibrate();sprites.prepare({type:0});g.phase='home';g.action=null;g.arms={};g.queue=[];g.buffer=null;g.particles=[];g.call=null;g.shake=0;g.flash=0;g.impactAge=10;world(0,0);showUI(false);showModal('home');$('pack-count').textContent=templates.length;recordBest();}
function pause(){if(['playing','intro','rounddown','getup','ko'].includes(g.phase)&&!g.modal)showModal('pause');}
function resume(){if(g.modal==='pause'){camera.calibrate();showModal(null);AudioEngine.unlock();AudioEngine.nextBeat=0;}}
function openHelp(){g.returnModal=g.modal||'pause';showModal('help');}
function openSource(){g.returnModal=g.modal||'pause';showModal('source');$('pack-status').textContent=templates.length+' one-liners loaded. Downloads include every asset; no external dependencies.';}
function closeSubmenu(){showModal(g.returnModal||'home');}
function feedback(text,ttl=2.2){$('feedback').textContent=text;g.feedbackUntil=g.clock+ttl;}
function call(text,duration=.7){g.call={text,start:g.clock,duration};$('call').textContent=text;}
function startRun(){
 if(!sprites.ready){feedback('Loading the fighters…',2);return;}
 AudioEngine.unlock();
 let seed=Date.now()>>>0;try{const a=new Uint32Array(1);crypto.getRandomValues(a);seed=a[0];}catch(e){}
 g.seed=seed;g.random=GrammarCore.rng(seed);
 const deck=GrammarCore.shuffle(templates,g.random);let cursor=0;
 bouts=opponents.map((op,i)=>{let list=[];for(let j=0;j<op.rounds;j++){if(i===0&&j===0)list.push(templates[0]);else{let t=deck[cursor++%deck.length];if(templates.length>1&&t===templates[0]&&i===0)t=deck[cursor++%deck.length];list.push(t);}}return {op,templates:list,seed:Math.floor(g.random()*0xffffffff)};});
 Object.assign(g,{score:0,combo:0,bestCombo:0,hits:0,fixes:0,misses:0,hp:6,round:0,completed:false,roundsCompleted:0,bellEvents:[],blocks:0,damageTaken:0,firstLesson:packText===DEFAULT_PACK,particles:[]});beginBout(0);
}
function beginBout(round,retry=false){
 enemy.stop();g.enemyAttack=null;g.enemyContact=null;g.guardUntil=0;camera.calibrate();
 g.round=round;g.op=bouts[round].op;g.boutSeed=bouts[round].seed;
 if(!retry)g.checkpoint={score:g.score,hits:g.hits,fixes:g.fixes,misses:g.misses,bestCombo:g.bestCombo,combo:g.combo,roundsCompleted:g.roundsCompleted,blocks:g.blocks,damageTaken:g.damageTaken};
 const random=GrammarCore.rng(g.boutSeed);
 g.lines=bouts[round].templates.map((t,j)=>GrammarCore.makeLine(t,random,round===0&&j===0&&g.firstLesson));
 g.lineIndex=0;g.line=g.lines[0];g.done=0;g.total=g.line.actions;g.action=null;g.buffer=null;g.arms={};g.queue=[];g.freeze=0;g.shake=0;g.flash=0;g.phase='intro';g.phaseStart=g.clock;g.introFight=false;g.endBellFired=false;g.roundStartBellFired=false;g.boutMisses=g.misses;g.pressureStart=g.clock;g.impactAge=10;
 sprites.prepare(g.op);world(g.op.stage,g.op.type);showUI(true);showModal(null);$('location').textContent=stages[g.op.stage];$('bout').textContent='BOUT '+String(round+1).padStart(2,'0')+' / '+String(opponents.length).padStart(2,'0');$('name').textContent=g.op.name;renderWords();updateHUD(true);call('ROUND 1 / 3',.85);feedback(g.op.tag,1.1);say(g.op.name+'. Round one of three.');
}
function renderWords(){
 const row=$('words');row.replaceChildren();
 g.line.words.forEach((w,i)=>{const span=document.createElement('span');span.className='gs-word'+(i===g.line.index?' active':'')+(w.passed?' passed':'')+(w.fixed?' fixed':'');span.dataset.index=i;Array.from(w.text).forEach(letter=>{const l=document.createElement('span');l.className='gs-letter';l.textContent=letter;span.appendChild(l);});row.appendChild(span);});
 $('line-label').textContent='ROUND '+(g.lineIndex+1)+' / '+g.lines.length+' · READ IT. MEAN IT.';$('word-count').textContent='WORD '+String(Math.min(g.line.index+1,g.line.words.length)).padStart(2,'0')+' / '+String(g.line.words.length).padStart(2,'0');
 row.setAttribute('aria-label',g.line.words.map(w=>w.text).join(' ')+'. Selected word: '+(g.line.words[g.line.index]?.text||'line complete'));
}
function ripple(kind,index){
 if(!preferences.motion)return;
 const words=Array.from($('words').children);
 words.forEach((w,i)=>Array.from(w.children).forEach((l,j)=>{if(!l.animate)return;const power=i===index?1:.35;const s=(i+j)%2?1:-1;let y=kind==='counter'?12:-17;try{l.animate([{transform:'translate(0,0) rotate(0)'},{transform:'translate('+(s*5*power)+'px,'+(y*power)+'px) rotate('+(s*8*power)+'deg)',offset:.24},{transform:'translate(0,3px) rotate('+(-s*3*power)+'deg)',offset:.67},{transform:'translate(0,0) rotate(0)'}],{duration:360+Math.abs(i-index)*25,delay:Math.min(95,Math.abs(i-index)*18+j*7),easing:'cubic-bezier(.2,.8,.3,1)'});}catch(e){}}));
}
function updateHUD(force=false){
 const key=[g.hp,g.score,g.combo,g.done,g.total,g.phase,g.modal,g.lineIndex].join('|');if(!force&&key===lastHud)return;lastHud=key;
 $('lives').replaceChildren();for(let i=0;i<6;i++){const life=document.createElement('span');life.className='gs-life'+(i>=g.hp?' off':'');$('lives').appendChild(life);}$('lives').setAttribute('aria-label',g.hp+' of 6 health remaining');
 $('score').textContent=format(g.score);$('mult').textContent='×'+(1+Math.floor(g.combo/8));const stamina=Math.max(0,Math.round(100*(1-g.done/g.total)));$('enemy-fill').style.width=stamina+'%';$('stamina').setAttribute('aria-valuenow',String(stamina));
 $('rounds').replaceChildren();for(let i=0;i<3;i++){const pip=document.createElement('span');pip.className=i<g.lineIndex?'won':i===g.lineIndex?'active':'';$('rounds').appendChild(pip);}$('rounds').setAttribute('aria-label','Round '+(g.lineIndex+1)+' of 3');$('damage').textContent=['FRESH','BRUISED','BATTERED'][g.lineIndex]||'FRESH';
 $('combo-n').textContent=g.combo;$('combo-name').textContent=g.combo>=24?'FLAWLESS FURY':g.combo>=16?'WORD ASSASSIN':g.combo>=8?'SYNTAX SAVAGE':'CLEAN WORK';$('combo').style.opacity=g.combo>=3&&!g.modal?'1':'0';
}
function animateButton(side){for(const name of side==='block'?['left','right']:[side]){const b=$(name);b.classList.add('is-hit');setTimeout(()=>b.classList.remove('is-hit'),130);}}
function cancelGesture(side,id){
 g.queue=g.queue.filter(item=>item.id!==id);
 if(g.action?.gestureId===id&&!g.action.hit){g.action=null;delete g.arms[side];}
}
function beginAction(side,gesture={}){
 const decision=GrammarCore.decide(g.line,side);if(['complete','defend'].includes(decision.kind))return;
 g.action={kind:decision.kind,side,decision,start:g.clock,duration:.225,impactAt:.060,hit:false,gestureId:gesture.id};
 g.pressureStart=g.clock;g.freeze=0;
 g.arms[side]={start:g.clock,duration:.225,from:sprites.captureHand(side)};
 AudioEngine.swoosh(side);
}
function input(side,gesture={}){
 if(g.modal){if(g.modal==='home'&&side!=='block'){startRun();return;}if(g.modal==='results'){if(side!=='block')nextFight();return;}return;}
 if(g.phase!=='playing')return;
 AudioEngine.unlock();animateButton(side);g.freeze=0;
 if(side==='block'){
  // A chord is defense only. Cancel provisional single input before contact.
  if(g.action&&!g.action.hit)g.action=null;
  g.arms={};g.queue=[];g.guardUntil=Math.max(g.guardUntil,g.clock+.27);
  return;
 }
 if(g.guarding)return;
 const current=g.action;
 if(current){
  if(current.hit){g.action=null;beginAction(side,gesture);return;}
  if(g.queue.length<8)g.queue.push({side,...gesture});return;
 }
 beginAction(side,gesture);
}
function armEnemy(){
 g.enemyRandom=GrammarCore.rng((g.boutSeed^Math.imul(g.lineIndex+1,0x9e3779b9))>>>0);
 enemy.reset(g.clock,g.op.name,g.lineIndex);g.enemyAttack=null;g.enemyContact=null;g.guardUntil=0;camera.calibrate();
}
function requestCounter(reason){
 enemy.counter(g.clock,reason);g.enemyAttack=enemy.active;
}
function counterTimeout(){
 if(!g.line.words[g.line.index])return;
 g.misses++;g.combo=0;g.queue=[];g.pressureStart=g.clock;
 feedback('Too slow. Guard the counter, then choose LEFT or RIGHT.',2.6);requestCounter('timeout');
}
function enemyContact(attack){
 if(g.phase!=='playing')return;
 const blocked=g.guarding||g.clock<=g.guardUntil;
 g.enemyContact={start:g.clock,blocked,side:attack.side};g.hitSide=attack.side==='left'?1:-1;
 g.shake=preferences.motion?(blocked?7:18):0;g.flash=preferences.motion?(blocked?.12:.30):.04;
 g.flashKind=blocked?'block':'counter';
 if(blocked){
  g.blocks++;spawnImpact('block',800,520,'',false);AudioEngine.impact('block');
  feedback('BLOCKED! WORD UNCHANGED. KEEP READING.',1.1);say('Attack blocked. '+g.hp+' health.');
 }else{
  g.hp=Math.max(0,g.hp-1);g.damageTaken++;g.combo=0;
  spawnImpact('counter',800,540,'!',false);ripple('counter',g.line.index);AudioEngine.impact('counter');
  const text=attack.reason==='needs-fix'?'Mistake! RIGHT punch fixes, then LEFT advances.':attack.reason==='already-correct'?'That word is correct. Use LEFT to advance.':attack.reason==='timeout'?'Time ran out. Keep your guard up.':'Incoming '+(g.op.attack==='kick'?'kick':'punch')+' landed. BOTH or SPACE to block.';
  feedback(text,2.8);say((g.op.attack==='kick'?'Kick. ':'Punch. ')+g.hp+' health. '+text);
  if(preferences.motion&&navigator.vibrate)try{navigator.vibrate([35,25,20]);}catch(e){}
  if(!g.hp){enemy.stop();g.enemyAttack=null;g.action=null;g.queue=[];controls.clear();g.guardUntil=0;g.phase='defeated';g.phaseStart=g.clock;call('KNOCKED OUT.',1.05);}
 }
 updateHUD();
}
function spawnImpact(kind,x,y,word,finisher=false){
 const left=g.hitSide;const count=preferences.motion?(finisher?42:25):7;
 for(let i=0;i<count;i++){const a=visualRandom()*Math.PI*2,speed=(150+visualRandom()*490)*(finisher?1.3:1),type=i<Math.min(8,word.length)?'letter':i%3?'dash':'chip';
 g.particles.push({x:x+(visualRandom()-.5)*45,y:y+(visualRandom()-.5)*38,vx:Math.cos(a)*speed+left*90,vy:Math.sin(a)*speed-160,life:.28+visualRandom()*.65,max:1,rot:visualRandom()*6.2,spin:(visualRandom()-.5)*15,size:7+visualRandom()*14,type,char:word[i%word.length]||'!',color:kind==='counter'?'#ef6d61':['fix','block'].includes(kind)?'#8fe9d0':'#ffe6a4'});}
 g.particles.push({x:x+left*55,y:y-42,vx:left*110,vy:-85,life:.53,max:.53,rot:left*-.09,spin:0,size:finisher?100:kind==='fix'?52:66,type:'label',char:finisher?'K.O.!':kind==='counter'?'Oof!':kind==='block'?'BLOCK!':kind==='fix'?'FIXED!':['KRAK!','THWACK!','BAM!','POW!'][Math.floor(visualRandom()*4)],color:kind==='counter'?'#f3786c':['fix','block'].includes(kind)?'#8fe9d0':'#ffd077'});
 g.impactAge=0;g.impactX=x;g.impactY=y;
 let pts=[];for(let i=0;i<24;i++){let a=i*Math.PI/12,r=(i%2?37:93)*(finisher?1.3:1)*(0.85+visualRandom()*.3);pts.push((Math.cos(a)*r).toFixed(1)+','+(Math.sin(a)*r).toFixed(1));}
 worldCache.impact.innerHTML='<polygon points="'+pts.join(' ')+'" fill="'+(['fix','block'].includes(kind)?'#aff7d9':'#ffe2a1')+'" stroke="#111522" stroke-width="6"/><polygon points="0,-39 12,-11 43,0 12,9 0,40 -12,10 -39,0 -12,-10" fill="#fff4cf"/>';
 if(preferences.motion){let lines='';for(let i=0;i<14;i++){const a=i*Math.PI/7+.1,rx=710,ry=360,xx=800+Math.cos(a)*rx,yy=470+Math.sin(a)*ry;lines+='<path d="M'+xx+' '+yy+'L'+(800+Math.cos(a)*rx*.68)+' '+(470+Math.sin(a)*ry*.68)+'" stroke="#ffe4b6" stroke-width="'+(2+i%3)+'" opacity=".45"/>';}worldCache.speedlines.innerHTML=lines;}
}
function impact(action){
 const d=action.decision;action.hit=true;
 if(action.kind==='counter'){
  g.misses++;g.combo=0;g.queue=[];g.pressureStart=g.clock;
  feedback(d.reason==='needs-fix'?'WRONG HAND. RIGHT fixes a mistake. BLOCK THE COUNTER!':'CORRECT WORD. LEFT advances. BLOCK THE COUNTER!',2.6);
  ripple('counter',g.line.index);requestCounter(d.reason);updateHUD();return;
 }
 const finisher=action.kind==='strike'&&g.line.index===g.line.words.length-1;
 g.hitSide=action.side==='left'?1:-1;g.shake=preferences.motion?(finisher?22:10):0;g.flash=preferences.motion?(finisher?.56:.22):.06;g.flashKind=action.kind;
 g.freeze=preferences.motion?(finisher?.075:.012):0;
 const currentText=d.word.text;
 if(!GrammarCore.apply(g.line,d))return;
 g.combo++;g.bestCombo=Math.max(g.bestCombo,g.combo);g.done++;
 const mult=1+Math.floor((g.combo-1)/8);g.score+=(action.kind==='fix'?75:100)*mult;
 g.headV+=g.hitSide*1240;g.bodyV+=g.hitSide*420;
 spawnImpact(action.kind,800+g.hitSide*45,430,currentText,finisher);AudioEngine.impact(action.kind,finisher);
 if(action.kind==='fix'){
  g.fixes++;renderWords();feedback('FIXED! '+currentText+' → '+d.word.correct+' · '+d.word.rule+' LEFT to advance.',2.7);ripple('fix',d.index);
  say('Fixed to '+d.word.correct+'. '+d.word.rule+' Left to advance.');
 }else{
  g.hits++;renderWords();ripple('strike',d.index);
  if(g.line.index>=g.line.words.length)finishRound();
  else{if(g.feedbackUntil<g.clock+.7)$('feedback').textContent='';say('Selected word: '+g.line.words[g.line.index].text);}
 }
 if(preferences.motion&&navigator.vibrate)try{navigator.vibrate(finisher?50:15);}catch(e){}
 updateHUD();
}
function finishRound(){
 enemy.stop();g.enemyAttack=null;g.guardUntil=0;
 g.roundsCompleted++;g.phase=g.lineIndex===g.lines.length-1?'ko':'rounddown';
 g.phaseStart=g.clock;g.endBellFired=false;g.queue=[];g.buffer=null;controls.clear();
 call(g.phase==='ko'?'FULL STOP.':'DOWN!',1.05);
 feedback(g.phase==='ko'?'THREE ROUNDS. OPPONENT SILENCED.':'ROUND '+(g.lineIndex+1)+' CLEARED. THE BELL IS COMING.',2);
 say(g.op.name+' is down. Round '+(g.lineIndex+1)+' complete.');
}
function beginNextRound(){
 g.lineIndex++;g.line=g.lines[g.lineIndex];g.done=0;g.total=g.line.actions;
 enemy.stop();g.enemyAttack=null;g.enemyContact=null;g.guardUntil=0;camera.calibrate();
 g.phase='getup';g.phaseStart=g.clock;g.action=null;g.arms={};g.queue=[];g.buffer=null;
 g.headX=g.headV=g.bodyX=g.bodyV=0;g.freeze=0;g.shake=0;g.flash=0;g.impactAge=10;
 g.roundStartBellFired=false;controls.clear();renderWords();updateHUD(true);
 call('ROUND '+(g.lineIndex+1)+' / 3',.80);
 feedback(g.lineIndex===1?'BACK UP. NOW BRUISED.':'BACK UP. BATTERED. FINAL ROUND.',1.4);
 say(g.op.name+' gets back up. '+(g.lineIndex===1?'Bruised.':'Heavily bruised.')+' Round '+(g.lineIndex+1)+' of three.');
}
function finishBout(won){
 enemy.stop();g.enemyAttack=null;g.guardUntil=0;
 if(won&&g.round+1<bouts.length)sprites.prefetch(bouts[g.round+1].op);
 recordBest();const total=g.hits+g.fixes+g.misses,acc=total?Math.round((g.hits+g.fixes)/total*100):100;
 if(won){g.hp=Math.min(6,g.hp+1);const clean=g.misses===g.boutMisses;g.score+=clean?800:300;g.completed=g.round===opponents.length-1;g.phase=g.completed?'won':'between';$('result-kicker').textContent=g.completed?'ALL '+opponents.length+' BOUTS CLEARED':'BOUT '+String(g.round+1).padStart(2,'0')+' CLEAR · +1 HEALTH';$('result-title').textContent=g.completed?'YOU OWN THE STREET.':'FULL STOP.';$('result-message').textContent=g.completed?'Every sentence settled. Every challenger silenced.':g.op.name+' is down. '+(clean?'A clean fight. +800 points.':'You kept your nerve. +300 points.');$('next').textContent=g.completed?'RUN IT BACK':'NEXT FIGHT · RIGHT';$('grade').textContent=acc>=98?'S':acc>=90?'A':acc>=78?'B':'C';}
 else{g.phase='lost';$('result-kicker').textContent='BOUT '+String(g.round+1).padStart(2,'0')+' · DOWN, NOT DONE';$('result-title').textContent='GET BACK UP.';$('result-message').textContent='Rematch the same opponent and sentences with full health. Your score returns to the start of this bout.';$('next').textContent='REMATCH · RIGHT';$('grade').textContent='KO';}
 recordBest();$('result-score').textContent=format(g.score);$('result-accuracy').textContent=acc+'%';$('result-combo').textContent=g.bestCombo;g.action=null;g.buffer=null;showModal('results');say(won?'Bout won. '+(g.completed?'Campaign complete.':'Right for next fight.'):'Knocked out. Right for a rematch.');
}
function nextFight(){if(g.modal!=='results')return;AudioEngine.unlock();if(g.phase==='lost'){Object.assign(g,g.checkpoint);g.hp=6;beginBout(g.round,true);}else if(g.completed)startRun();else beginBout(g.round+1);}
function update(dt){
 controls.tick(dt);
 if(g.modal||g.phase==='home')return;
 if(g.phase==='intro'&&!sprites.isReadyFor(g.op))return;
 g.freeze=Math.max(0,g.freeze-dt);
 g.clock+=dt;
 g.shake*=Math.exp(-17*dt);g.flash*=Math.exp(-19*dt);g.impactAge+=dt;
 g.headV+=(-170*g.headX-15*g.headV)*dt;g.headX+=g.headV*dt;
 g.bodyV+=(-120*g.bodyX-17*g.bodyV)*dt;g.bodyX+=g.bodyV*dt;
 if(g.action){
  const action=g.action,age=g.clock-action.start;
  if(!action.hit&&age>=action.impactAt)impact(action);
  if(g.action===action&&action.hit&&g.queue.length&&g.phase==='playing'){
   const next=g.queue.shift();g.action=null;beginAction(next.side,next);
  }else if(g.action===action&&age>=action.duration){g.action=null;g.pressureStart=g.clock;}
 }
 if(g.phase==='intro'){const age=g.clock-g.phaseStart;if(age>.86&&!g.introFight){g.introFight=true;call('FIGHT!',.48);AudioEngine.bell(1,'round-start');}if(age>1.38){g.phase='playing';g.pressureStart=g.clock;armEnemy();if(g.firstLesson&&g.round===0&&g.lineIndex===0)feedback('“Your” should be “You’re”. RIGHT fixes. LEFT advances. BOTH / SPACE blocks.',7);else feedback('LEFT ADVANCES. RIGHT FIXES. BOTH / SPACE DEFENDS.',2.4);}}
 if(['rounddown','ko'].includes(g.phase)){
  const age=g.clock-g.phaseStart;
  if(age>=.42&&!g.endBellFired){g.endBellFired=true;AudioEngine.bell(3,'round-end');feedback(g.phase==='ko'?'DING. DING. DING. BOUT OVER.':'DING. DING. DING. ROUND '+(g.lineIndex+1)+' CLEAR.',1.6);}
  if(g.phase==='rounddown'&&age>=2.05)beginNextRound();
  else if(g.phase==='ko'&&age>=2.05)finishBout(true);
 }
 if(g.phase==='getup'){
  const age=g.clock-g.phaseStart;
  if(age>=.88&&!g.roundStartBellFired){g.roundStartBellFired=true;AudioEngine.bell(1,'round-start');call('FIGHT!',.38);}
  if(age>=1.22){controls.clear();g.phase='playing';g.pressureStart=g.clock;armEnemy();feedback('ROUND '+(g.lineIndex+1)+' / 3. KEEP YOUR GUARD UP.',1.6);}
 }
 if(g.phase==='defeated'&&g.clock-g.phaseStart>1.2)finishBout(false);
 if(g.phase==='playing'){g.enemyAttack=enemy.tick(g.clock,enemyContact);if(!g.action&&preferences.mode==='arcade'&&g.clock-g.pressureStart>8)counterTimeout();}
 if(g.feedbackUntil<g.clock&&g.phase==='playing')$('feedback').textContent='';
 AudioEngine.tick();
}

function drawParticles(dt){
 ctx.clearRect(0,0,1600,900);
 const active=!g.modal;const step=active&&g.freeze<=0?dt:0;
 for(let i=g.particles.length-1;i>=0;i--){let p=g.particles[i];p.life-=step;if(p.life<=0){g.particles.splice(i,1);continue;}p.x+=p.vx*step;p.y+=p.vy*step;p.vy+=700*step;p.rot+=p.spin*step;
 ctx.save();ctx.globalAlpha=Math.min(1,p.life*3);ctx.translate(p.x,p.y);ctx.rotate(p.rot);ctx.fillStyle=p.color;ctx.strokeStyle='#111522';
 if(p.type==='letter'||p.type==='label'){ctx.font='italic 900 '+p.size+'px Impact,Arial,sans-serif';ctx.textAlign='center';ctx.lineJoin='round';ctx.lineWidth=p.type==='label'?8:4;ctx.strokeText(p.char,0,0);ctx.fillText(p.char,0,0);}
 else if(p.type==='dash'){ctx.fillRect(-p.size/2,-2,p.size,4);}
 else{ctx.beginPath();ctx.moveTo(0,-p.size);ctx.lineTo(p.size*.55,0);ctx.lineTo(0,p.size*.6);ctx.lineTo(-p.size*.55,0);ctx.closePath();ctx.fill();ctx.lineWidth=2;ctx.stroke();}
 ctx.restore();
 }
}
function render(dt){
 let shakeX=0,shakeY=0;
 if(preferences.motion&&!g.modal&&g.shake>.1){shakeX=(visualRandom()-.5)*g.shake;shakeY=(visualRandom()-.5)*g.shake*.8;}
 const view=camera.step(dt,g.phase==='playing'||g.phase==='defeated',preferences.motion,shakeX,shakeY);
 $('world').style.transform='none';setAttr(worldCache.scenery,'transform',view.far.svg);setAttr(worldCache.atmosphere,'transform',view.far.svg);
 canvas.style.transform=view.near.css;
 root.dataset.camera=String(view.near.scale.toFixed(4));root.dataset.backgroundCamera=String(view.far.scale.toFixed(4));
 const incoming=g.phase==='playing'&&!g.modal&&g.enemyAttack&&!g.enemyAttack.hit;
 const warning=$('attack-cue');warning.hidden=!incoming;
 if(incoming){const attack=g.enemyAttack,remaining=Math.max(0,attack.impactAt-(g.clock-attack.start));warning.textContent=(g.op.attack==='kick'?'KICK':'PUNCH')+' INCOMING · BOTH / SPACE';warning.style.setProperty('--gs-windup',String(1-remaining/attack.impactAt));}
 root.dataset.enemyAttack=incoming?g.enemyAttack.pattern:'idle';
 $('flash').style.opacity=String(g.flash);
 $('flash').style.background=g.flashKind==='counter'?'#ea645c':g.flashKind==='block'?'#8fe9d0':'#fff3cd';
 sprites.draw(dt);root.dataset.queueDepth=String(g.queue.length);root.dataset.phase=g.phase;root.dataset.round=String(g.lineIndex+1);
 const fade=clamp(1-g.impactAge/.22,0,1);
 setAttr(worldCache.impact,'opacity',fade);
 setAttr(worldCache.impact,'transform','translate('+g.impactX+' '+g.impactY+') rotate('+(g.impactAge*70*g.hitSide)+') scale('+(1+g.impactAge*1.6)+')');
 setAttr(worldCache.speedlines,'opacity',fade);
 if(g.call&&!g.modal){
  const age=g.clock-g.call.start,t=age/g.call.duration;
  if(t>=1){g.call=null;$('call').style.opacity='0';}
  else{$('call').style.opacity=String(Math.min(1,t*12,(1-t)*6));$('call').style.transform='rotate(-7deg) scale('+(preferences.motion?(t<.15?mix(1.25,1,ease(t/.15)):1):1)+')';}
 }else $('call').style.opacity='0';
 const arc=preferences.mode==='arcade'&&g.phase==='playing'&&!g.modal;
 $('pressure').style.opacity=arc?'1':'0';
 if(arc){const remaining=clamp(1-(g.clock-g.pressureStart)/8,0,1);$('pressure-fill').style.transform='scaleX('+remaining+')';$('pressure-fill').style.background=remaining<.25?'#f16c60':'#ffcc68';$('pressure-label').textContent='KEEP TALKING · '+Math.ceil(remaining*8)+'s';}
 else $('pressure-label').textContent='';
 drawParticles(dt);updateHUD();
}

function frame(ts){const dt=Math.min(.04,Math.max(0,(ts-last)/1000||0));last=ts;if(!document.hidden){displayNow+=dt;update(dt);render(dt);}raf=requestAnimationFrame(frame);}
function resize(){const r=root.getBoundingClientRect();if(!r.width||!r.height)return;const maxDpr=Math.sqrt(5000000/(r.width*r.height));const dpr=Math.max(1,Math.min(window.devicePixelRatio||1,3,maxDpr));canvas.width=Math.max(1,Math.round(r.width*dpr));canvas.height=Math.max(1,Math.round(r.height*dpr));ctx.setTransform(canvas.width/1600,0,0,canvas.height/900,0,0);size={w:r.width,h:r.height,dpr};sprites.resize();}
function download(name,data,type='application/octet-stream'){
 const blob=data instanceof Blob?data:new Blob([data],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.style.display='none';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function withExportArt(run){
 if(SpriteAssets.profile!=='web')return run(SpriteAssets,BACKGROUND);
 if(exportBusy)return;exportBusy=true;
 const button=$('export-project'),label=button.textContent;button.textContent='PREPARING YOUR DOWNLOAD…';
 const dataURL=async url=>{
  if(url.startsWith('data:'))return url;
  const response=await fetch(new URL(url,document.baseURI));if(!response.ok)throw new Error('Artwork could not load. Please try again.');
  const bytes=new Uint8Array(await response.arrayBuffer());let binary='';
  for(let i=0;i<bytes.length;i+=32768)binary+=String.fromCharCode(...bytes.subarray(i,i+32768));
  return 'data:'+(/\.webp(?:$|\?)/.test(url)?'image/webp':'image/png')+';base64,'+btoa(binary);
 };
 const embedded={...SpriteAssets,profile:'hq',atlases:{},backgrounds:[]},entries=Object.entries(SpriteAssets.atlases);let cursor=0;
 const worker=async()=>{while(cursor<entries.length){const [name,atlas]=entries[cursor++];embedded.atlases[name]={...atlas,data:await dataURL(atlas.data)};}};
 return Promise.all(Array.from({length:4},worker)).then(async()=>{
  for(const bg of SpriteAssets.backgrounds||[])embedded.backgrounds.push({...bg,data:await dataURL(bg.data)});
  const background=await dataURL(BACKGROUND);exportBusy=false;return run(embedded,background);
 }).catch(e=>{$('pack-status').textContent='Download could not start: '+e.message;}).finally(()=>{exportBusy=false;button.textContent=label;});
}
function requestProjectExport(){return withExportArt((art,background)=>exportProject(art,background));}
function exportHTML(){return withExportArt((art,background)=>download('Grammar-Slam.html',standaloneHTML(art,background),'text/html;charset=utf-8'));}
function standaloneHTML(art=SpriteAssets,background=BACKGROUND){
 const extra='html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#0b101d;display:grid;place-items:center}#gs{max-width:calc(100dvh * 16 / 9);max-height:100dvh}';
 const json=v=>JSON.stringify(v).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
 let source=originalJS.replace('const DEFAULT_PACK='+json(DEFAULT_PACK)+';',()=> 'const DEFAULT_PACK='+json(packText)+';');
 if(art!==SpriteAssets){
  source=source.replace(createSpriteAssets.toString(),()=> 'function createSpriteAssets(){return '+json(art)+';}');
  source=source.replace('const BACKGROUND='+json(BACKGROUND)+';',()=> 'const BACKGROUND='+json(background)+';');
 }
 return '<!doctype html>\n<html lang="en" data-grammar-slam="standalone"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#101522"><title>Grammar Slam</title><style id="gs-style">'+originalCSS+'</style><style>'+extra+'</style><'+'/head><body>'+originalRoot+'<script id="gs-code">'+source+'<'+'/script><'+'/body><'+'/html>';
}
function crc32(a){let c=0xffffffff;for(const b of a){c^=b;for(let i=0;i<8;i++)c=c&1?0xedb88320^(c>>>1):c>>>1;}return (c^0xffffffff)>>>0;}
function zipStore(files){
 const encoder=new TextEncoder(),parts=[],centrals=[];let offset=0;
 const put16=(view,i,n)=>view.setUint16(i,n,true),put32=(view,i,n)=>view.setUint32(i,n>>>0,true);
 for(const item of files){const name=encoder.encode(item.name),bytes=typeof item.data==='string'?encoder.encode(item.data):item.data,crc=crc32(bytes),header=new Uint8Array(30+name.length),h=new DataView(header.buffer);
 put32(h,0,0x04034b50);put16(h,4,20);put16(h,6,0x800);put16(h,8,0);put16(h,10,0);put16(h,12,0x5d81);put32(h,14,crc);put32(h,18,bytes.length);put32(h,22,bytes.length);put16(h,26,name.length);put16(h,28,0);header.set(name,30);parts.push(header,bytes);
 const central=new Uint8Array(46+name.length),c=new DataView(central.buffer);put32(c,0,0x02014b50);put16(c,4,20);put16(c,6,20);put16(c,8,0x800);put16(c,10,0);put16(c,12,0);put16(c,14,0x5d81);put32(c,16,crc);put32(c,20,bytes.length);put32(c,24,bytes.length);put16(c,28,name.length);put32(c,42,offset);central.set(name,46);centrals.push(central);offset+=header.length+bytes.length;
 }
 const centralSize=centrals.reduce((n,a)=>n+a.length,0),end=new Uint8Array(22),e=new DataView(end.buffer);put32(e,0,0x06054b50);put16(e,8,files.length);put16(e,10,files.length);put32(e,12,centralSize);put32(e,16,offset);return new Blob([...parts,...centrals,end],{type:'application/zip'});
}
function svgFile(content,width,height){return '<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'" viewBox="0 0 '+width+' '+height+'">'+InkArt.defs()+content+'</svg>';}
function exportProject(art=SpriteAssets,background=BACKGROUND){
 if(exportBusy)return;exportBusy=true;
 const btn=$('export-project'),label=btn.textContent;btn.textContent='PACKING THE PUNCHES…';
 try{
  const decode=data=>{const binary=atob(data.split(',')[1]),bytes=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);return bytes;};
  const json=v=>JSON.stringify(v).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
  let appSource='('+GrammarSlamApp.toString()+')();\n';
  for(const [name,value,token] of [['COMBAT',COMBAT,'__COMBAT_JSON__'],['DEFAULT_PACK',DEFAULT_PACK,'__PACK_JSON__'],['BACKGROUND',BACKGROUND,'__BG_JSON__'],['README',README,'__README_JSON__']]){
   appSource=appSource.replace('const '+name+'='+json(value)+';',()=> 'const '+name+'='+token+';');
  }
  let exportReadme=README;
  if(art.profile==='hq'){
   exportReadme=exportReadme.replace(/ART QUALITY[\s\S]*?EDIT THE SENTENCES/,'ART QUALITY\nThis runtime export includes the full-resolution lossless WebP artwork.\nGet the full project download for the original PNG masters as well.\nExact atlas dimensions and first-person frame crops are in\nsrc/sprite-metadata.json.\n\nEDIT THE SENTENCES');
   exportReadme=exportReadme.replace('assets/sprites/*.png','assets/sprites/*.webp');
  }
  const bgExt=background.startsWith('data:image/webp')?'webp':'png';
  const files=[
   {name:'Grammar-Slam/index.html',data:standaloneHTML(art,background)},
   {name:'Grammar-Slam/sentences.txt',data:packText},
   {name:'Grammar-Slam/combat.json',data:JSON.stringify(COMBAT,null,2)},
   {name:'Grammar-Slam/README.txt',data:exportReadme},
   {name:'Grammar-Slam/build.py',data:art.buildScript},
   {name:'Grammar-Slam/assets/inkside-alley.'+bgExt,data:decode(background)},
   {name:'Grammar-Slam/assets/sprites/generation-prompts.txt',data:art.prompts},
   {name:'Grammar-Slam/src/core.js',data:createGrammarCore.toString()+'\nconst GrammarCore=createGrammarCore();\n'},
   {name:'Grammar-Slam/src/boxing-controls.js',data:createBoxingControls.toString()+'\n'},
   {name:'Grammar-Slam/src/enemy-ai.js',data:createEnemyDirector.toString()+'\n'},
   {name:'Grammar-Slam/src/fight-camera.js',data:createFightCamera.toString()+'\n'},
   {name:'Grammar-Slam/src/background-art.js',data:createInkArt.toString()+'\nconst InkArt=createInkArt();\n'},
   {name:'Grammar-Slam/src/sprite-renderer.js',data:createSpriteRenderer.toString()+'\n'},
   {name:'Grammar-Slam/src/game.js',data:appSource},
   {name:'Grammar-Slam/src/style.css',data:originalCSS},
   {name:'Grammar-Slam/src/ui.html',data:originalRoot}
  ];
  const meta={version:art.version,frames:art.frameNames,atlases:{}},buildMeta={};
  for(const [name,a] of Object.entries(art.atlases)){
   const ext=a.data.startsWith('data:image/webp')?'webp':'png';
   files.push({name:'Grammar-Slam/assets/sprites/'+name+'.'+ext,data:decode(a.data)});
   meta.atlases[name]={width:a.width,height:a.height,columns:a.columns,rows:a.rows,frameCrop:a.frameCrop};
   buildMeta[name]={width:a.width,height:a.height,columns:a.columns,rows:a.rows,file:name+'.'+ext,frameCrop:a.frameCrop};
  }
  files.push({name:'Grammar-Slam/src/sprite-metadata.json',data:JSON.stringify(buildMeta,null,2)});
  files.push({name:'Grammar-Slam/assets/sprites/frames.json',data:JSON.stringify(meta,null,2)});
  for(const bg of art.backgrounds||[]){const ext=bg.data.startsWith('data:image/webp')?'webp':'png';files.push({name:'Grammar-Slam/assets/'+bg.name+'.'+ext,data:decode(bg.data)});}
  download('Grammar-Slam.zip',zipStore(files));
  $('pack-status').textContent='Project exported. Unzip, then open Grammar-Slam/index.html.';
 }catch(e){$('pack-status').textContent='Download could not start: '+e.message+'. Try the single HTML file.';}
 finally{exportBusy=false;btn.textContent=label;}
}

async function importPack(file){
 if(!file)return;if(file.size>200000){$('pack-status').textContent='Use a sentence pack smaller than 200 KB.';return;}
 try{const text=await file.text(),parsed=GrammarCore.parsePack(text);packText=text;templates=parsed;$('pack-count').textContent=templates.length;$('pack-status').textContent='Loaded '+templates.length+' sentences. Close this panel, then start a fresh run.';g.returnModal='home';g.phase='home';g.action=null;g.lines=[];g.particles=[];enemy.stop();g.enemyAttack=null;g.enemyContact=null;g.guardUntil=0;world(0,0);showUI(false);say('Loaded '+templates.length+' sentences. A fresh run is ready.');}catch(e){$('pack-status').textContent=e.message;}finally{$('import').value='';}
}
$('start').addEventListener('click',startRun);$('menu-btn').addEventListener('click',pause);$('resume').addEventListener('click',resume);$('home-help').addEventListener('click',openHelp);$('pause-help').addEventListener('click',openHelp);
['home-source','pause-source','results-source'].forEach(id=>$(id).addEventListener('click',openSource));
['help-close','help-ready','source-close'].forEach(id=>$(id).addEventListener('click',closeSubmenu));
['home-return','results-home'].forEach(id=>$(id).addEventListener('click',home));
$('next').addEventListener('click',nextFight);
['sound','home-sound'].forEach(id=>$(id).addEventListener('click',()=>{preferences.sound=!preferences.sound;if(preferences.sound)AudioEngine.unlock();saveSettings();}));
$('motion').addEventListener('click',()=>{preferences.motion=!preferences.motion;g.shake=0;saveSettings();});
let tiltEnabled=false,tiltListening=false;
const tiltButtons=[$('tilt'),$('home-tilt')];
function setTiltLabels(text){tiltButtons.forEach(b=>{b.textContent=text;b.setAttribute('aria-pressed',String(tiltEnabled));});}
async function toggleTilt(){
 if(tiltEnabled){tiltEnabled=false;camera.useMouse();setTiltLabels('ENABLE TILT');return;}
 const Orientation=window.DeviceOrientationEvent;
 if(!Orientation){setTiltLabels('TILT UNAVAILABLE');return;}
 try{
  if(typeof Orientation.requestPermission==='function'){
   const permission=await Orientation.requestPermission();
   if(permission!=='granted'){setTiltLabels('TILT NOT ALLOWED');return;}
  }
  tiltEnabled=true;camera.calibrate();setTiltLabels('TILT ON');
  if(!tiltListening){tiltListening=true;window.addEventListener('deviceorientation',e=>{
   if(tiltEnabled&&preferences.motion&&!g.paused)camera.orientation(e.beta,e.gamma,Number(screen.orientation?.angle??window.orientation??0));
  });}
 }catch(e){setTiltLabels('TILT NEEDS HTTPS');}
}
tiltButtons.forEach(b=>{b.hidden=!window.DeviceOrientationEvent;b.addEventListener('click',toggleTilt);});
root.addEventListener('pointermove',e=>{if(e.pointerType&&e.pointerType!=='mouse')return;const r=root.getBoundingClientRect();camera.pointer((e.clientX-r.left)/r.width*2-1,(e.clientY-r.top)/r.height*2-1);});
root.addEventListener('pointerleave',()=>camera.leave());
screen.orientation?.addEventListener?.('change',()=>camera.calibrate());
window.addEventListener('orientationchange',()=>camera.calibrate());
$('mode').addEventListener('click',()=>{preferences.mode=preferences.mode==='street'?'arcade':'street';g.pressureStart=g.clock;saveSettings();});
$('fullscreen').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else{await root.requestFullscreen();if(screen.orientation&&screen.orientation.lock)await screen.orientation.lock('landscape').catch(()=>{});}}catch(e){$('mode-description').textContent='Fullscreen is unavailable in this viewer. The downloaded HTML supports your browser’s fullscreen controls.';}});
$('export-project').addEventListener('click',requestProjectExport);$('export-pack').addEventListener('click',()=>download('sentences.txt',packText,'text/plain;charset=utf-8'));$('export-html').addEventListener('click',exportHTML);
$('import').addEventListener('change',e=>importPack(e.target.files[0]));
$('reset-pack').addEventListener('click',()=>{packText=DEFAULT_PACK;templates=GrammarCore.parsePack(packText);g.returnModal='home';g.phase='home';g.action=null;g.lines=[];g.particles=[];enemy.stop();g.enemyAttack=null;g.enemyContact=null;g.guardUntil=0;world(0,0);showUI(false);$('pack-count').textContent=templates.length;$('pack-status').textContent='Original pack restored. Close this panel and start a new run.';});
['left','right'].forEach(side=>{
 const button=$(side);
 button.addEventListener('pointerdown',e=>{
  if(e.button!==0&&e.pointerType==='mouse')return;e.preventDefault();
  try{button.setPointerCapture(e.pointerId);}catch(err){}
  controls.press(side,'pointer:'+e.pointerId);
 });
 button.addEventListener('pointerup',e=>{e.preventDefault();controls.release('pointer:'+e.pointerId);});
 button.addEventListener('pointercancel',e=>controls.release('pointer:'+e.pointerId,true));
 button.addEventListener('lostpointercapture',e=>controls.release('pointer:'+e.pointerId,true));
 // Keyboard/assistive activation is a single punch; physical pointer clicks were handled above.
 button.addEventListener('click',e=>{if(e.detail===0)input(side);});
});
document.addEventListener('keydown',e=>{
 const tag=e.target?.tagName?.toLowerCase();if(tag==='input'||tag==='textarea'||tag==='select')return;
 if(e.key==='Escape'){e.preventDefault();if(g.modal==='help'||g.modal==='source')closeSubmenu();else if(g.modal==='pause')resume();else pause();return;}
 if(e.key==='Tab'&&g.modal){const list=Array.from($(g.modal).querySelectorAll('button,input')).filter(x=>!x.disabled&&!x.hidden);if(list.length){let i=list.indexOf(document.activeElement),next=e.shiftKey?i-1:i+1;if(next<0)next=list.length-1;if(next>=list.length)next=0;e.preventDefault();list[next].focus();}return;}
 if(e.key===' '||e.code==='Space'){if(!g.modal){e.preventDefault();if(!e.repeat)controls.press('block','key:space');}return;}
 if(e.repeat)return;
 const left=e.key==='ArrowLeft'||e.key.toLowerCase()==='a',right=e.key==='ArrowRight'||e.key.toLowerCase()==='d';
 if(left||right){e.preventDefault();controls.press(left?'left':'right','key:'+e.key.toLowerCase());return;}
 if(e.key==='Enter'&&!(tag==='button')){if(g.modal==='home'){e.preventDefault();startRun();}else if(g.modal==='results'){e.preventDefault();nextFight();}}
});
document.addEventListener('keyup',e=>{if(e.key===' '||e.code==='Space'){controls.release('key:space');if(!g.modal)e.preventDefault();return;}const key=e.key.toLowerCase();if(['arrowleft','arrowright','a','d'].includes(key)){e.preventDefault();controls.release('key:'+key);}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){controls.clear();pause();}else last=performance.now();});window.addEventListener('blur',()=>{controls.clear();pause();});window.addEventListener('resize',resize);
if(typeof ResizeObserver!=='undefined')new ResizeObserver(resize).observe(root);
window.GrammarSlam={core:GrammarCore,snapshot:()=>({phase:g.phase,modal:g.modal,bout:g.round+1,round:g.lineIndex+1,rounds:3,opponents:opponents.length,attack:g.op?.attack||'punch',cachedSpriteSheets:sprites.cachedSheets,damageState:['fresh','bruised','battered'][g.lineIndex]||'fresh',completedRounds:g.roundsCompleted,word:g.line?.index,selected:g.line?.words[g.line.index]?.text,hp:g.hp,score:g.score,combo:g.combo,sentences:templates.length,mode:preferences.mode,spriteReady:sprites.ready,spriteError:sprites.error,spriteFrames:sprites.frames,queued:g.queue.length,guarding:!!g.guarding||g.clock<=g.guardUntil,blocks:g.blocks,damageTaken:g.damageTaken,enemy:enemy.snapshot(),camera:camera.frame,action:g.action?.kind||null,controls:controls.snapshot()}),exportProject:requestProjectExport,exportHTML,version:'1.9.0'};
syncPreferences();home();resize();raf=requestAnimationFrame(frame);
if(document.documentElement.dataset.grammarSlam==='standalone'&&/^https?:$/.test(location.protocol)){fetch('./sentences.txt',{cache:'no-store'}).then(r=>r.ok?r.text():Promise.reject()).then(text=>{if(g.phase!=='home')return;const parsed=GrammarCore.parsePack(text);packText=text;templates=parsed;$('pack-count').textContent=templates.length;}).catch(()=>{});}
})();
