
'use strict';
function createGrammarCore() {
  function rng(seed) { let s=seed>>>0; return () => {s+=0x6D2B79F5;let t=Math.imul(s^(s>>>15),1|s);t^=t+Math.imul(t^(t>>>7),61|t);return ((t^(t>>>14))>>>0)/4294967296;}; }
  function parsePack(text) {
    if(typeof text!=='string'||text.length>200000) throw new Error('Use a UTF-8 sentence pack smaller than 200 KB.');
    const lines=text.replace(/\r/g,'').split('\n'),templates=[];
    lines.forEach((raw,lineNumber)=>{
      const line=raw.trim(); if(!line||line.startsWith('#')) return;
      if(templates.length>=300) throw new Error('Use at most 300 sentences.');
      if(line.length>350) throw new Error('Line '+(lineNumber+1)+' is too long.');
      const words=[];let match,last=0;
      const pattern=/\{([^{}]+)\}([.,!?;:]*)|([^\s{}]+)/g;
      while((match=pattern.exec(line))){
        if(line.slice(last,match.index).trim()) throw new Error('Check the braces on line '+(lineNumber+1)+'.');
        if(match[1]){
          const parts=match[1].split('|'),tail=match[2]||'';
          if(parts.length!==3||!parts[0]||!parts[1]||!parts[2]) throw new Error('Line '+(lineNumber+1)+' needs {correct|wrong|explanation}.');
          const good=parts[0].trim(),bad=parts[1].split('~').map(x=>x.trim());
          if(!/^\S+$/.test(good)||bad.some(x=>!/^\S+$/.test(x)||x===good)) throw new Error('Each form on line '+(lineNumber+1)+' must be one word, with different correct and wrong forms.');
          words.push({correct:good+tail,wrong:bad.map(x=>x+tail),rule:parts[2].trim()});
        } else words.push({correct:match[3],wrong:[],rule:''});
        last=pattern.lastIndex;
      }
      if(line.slice(last).trim()) throw new Error('Unclosed annotation on line '+(lineNumber+1)+'.');
      if(words.length<3||words.length>18) throw new Error('Line '+(lineNumber+1)+' needs 3 to 18 words.');
      if(!words.some(w=>w.wrong.length)) throw new Error('Line '+(lineNumber+1)+' needs at least one {correct|wrong|explanation} annotation.');
      templates.push({words,source:line,lineNumber:lineNumber+1});
    });
    if(templates.length<1) throw new Error('Add at least one annotated sentence.');
    return templates;
  }
  function makeLine(template,random,forceFirst=false,rate=0.65) {
    const words=template.words.map(w=>({correct:w.correct,text:w.correct,wrong:w.wrong.slice(),rule:w.rule,fixed:false,passed:false}));
    const candidates=words.map((w,i)=>w.wrong.length?i:-1).filter(i=>i>=0);
    let errors=0;
    for(const i of candidates) if(random()<rate){words[i].text=words[i].wrong[Math.floor(random()*words[i].wrong.length)];errors++;}
    if(!errors){const i=candidates[Math.floor(random()*candidates.length)];words[i].text=words[i].wrong[Math.floor(random()*words[i].wrong.length)];}
    if(forceFirst&&words[0].wrong.length)words[0].text=words[0].wrong[0];
    return {words,index:0,actions:words.length+words.filter(w=>w.text!==w.correct).length};
  }
  function decide(line,side) {
    if(!['left','right','block'].includes(side)) throw new Error('Choose left, right, or both to block.');
    if(side==='block') return {kind:'defend'};
    if(line.index>=line.words.length) return {kind:'complete'};
    const word=line.words[line.index],wrong=word.text!==word.correct;
    if(side==='right'&&wrong) return {kind:'fix',word,index:line.index};
    if(side==='left'&&!wrong) return {kind:'strike',word,index:line.index};
    return {kind:'counter',word,index:line.index,reason:wrong?'needs-fix':'already-correct'};
  }
  function apply(line,decision) {
    if(decision.index!==line.index||decision.word!==line.words[line.index]) return false;
    if(decision.kind==='fix'){decision.word.text=decision.word.correct;decision.word.fixed=true;return true;}
    if(decision.kind==='strike'){decision.word.passed=true;line.index++;return true;}
    return false;
  }
  function shuffle(array,random){const a=array.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
  return {rng,parsePack,makeLine,decide,apply,shuffle,version:'1.9.0'};

}
const GrammarCore = createGrammarCore();

