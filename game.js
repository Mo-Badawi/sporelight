'use strict';
const $=id=>document.getElementById(id), cv=$('c'), g=cv.getContext('2d'), TAU=Math.PI*2;
let save={open:1,best:{},mute:false,hi:0,secrets:{}};
try{save=Object.assign(save,JSON.parse(localStorage.getItem('sporelight')||'{}'));}catch(e){}
const store=()=>{try{localStorage.setItem('sporelight',JSON.stringify(save));}catch(e){}};
const touch=matchMedia('(pointer:coarse)').matches; if(touch)document.body.classList.add('touch');

// ---------- sound: everything is synthesised ----------
let ac=null,master=null,beat=0,nextBeat=0;
function audio(){ if(!ac){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();master=ac.createGain();master.connect(ac.destination);master.gain.value=save.mute?0:.5;nextBeat=ac.currentTime+.1;}
  if(ac.state!=='running')ac.resume(); }
// PC-speaker style: one square wave stepping through a list of pitches
function beep(notes,step=.05,v=.07,at=0){ if(!ac)return;const t=at||ac.currentTime,o=ac.createOscillator(),n=ac.createGain();o.type='square';
  notes.forEach((f,i)=>o.frequency.setValueAtTime(f,t+i*step));const end=t+notes.length*step;
  n.gain.setValueAtTime(v,t);n.gain.setValueAtTime(v,end-.005);n.gain.linearRampToValueAtTime(0,end);o.connect(n);n.connect(master);o.start(t);o.stop(end+.01); }
const sfx={drop:()=>beep([300,220],.03),jump:()=>beep([180,240,310,390],.03),bounce:()=>beep([150,260,190,340,240,480],.035),fire:()=>beep([620,420,260],.025),fly:()=>beep([660,880,1320],.05),
  gem:()=>beep([990,1320],.06),pop:()=>beep([300,120,220,90],.035),dead:()=>beep([440,390,340,290,240,190,140,90],.06),lamp:()=>beep([440,550,660],.07),pod:()=>beep([330,440,390,520,460,620],.05),
  gate:()=>beep([330,415,494,622,494,659],.09),secret:()=>beep([523,784,622,932,784,1175],.08),life:()=>beep([660,990,660,990,1320],.07),over:()=>beep([330,311,262,247,196,185,147],.16),flap:()=>beep([95,120],.02,.035)};
// A little loop written for this game
const TUNE=[0,7,3,10, 7,12,10,3, 5,12,8,15, 10,7,5,2], ROOTS=[0,0,-4,-2];
function music(){ if(!ac||ac.state!=='running'||state!=='play')return;
  if(nextBeat<ac.currentTime-.5)nextBeat=ac.currentTime+.05;
  while(nextBeat<ac.currentTime+.15){const r=ROOTS[(beat>>5)%4],n=TUNE[beat%16];
    if(beat%4!==3)beep([(beat%8===0?73.4:146.8)*2**((n+r)/12)],.09,.022,nextBeat);
    nextBeat+=.15;beat++; } }

// ---------- input ----------
const inp={left:false,right:false,down:false,jump:false,fire:false}, kb={}, tp={}, gp={};
const KEYS={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowDown:'down',KeyS:'down',ArrowUp:'jump',KeyW:'jump',Space:'jump',KeyX:'fire',KeyJ:'fire',KeyF:'fire'};
const sync=()=>{for(const k in inp)inp[k]=!!(kb[k]||tp[k]||gp[k]);};
const heldKeys=new Set();
const syncKeys=()=>{for(const k in inp)kb[k]=false;for(const c of heldKeys)kb[KEYS[c]]=true;sync();};
addEventListener('keydown',e=>{ if(e.ctrlKey||e.metaKey||e.altKey)return; audio();
  if(state==='play'&&KEYS[e.code]){e.preventDefault();heldKeys.add(e.code);syncKeys();}
  if(e.repeat)return;
  if(e.code==='Escape'||e.code==='KeyP')state==='play'?pause():state==='pause'&&resume();
  if(e.code==='KeyR'&&state==='play')restart();
  if(e.code==='KeyM')mute(); });
addEventListener('keyup',e=>{heldKeys.delete(e.code);syncKeys();});
const btns=[...document.querySelectorAll('.k')];
function readTouches(e){ if(!e.target.closest||!e.target.closest('button,#menu'))e.preventDefault();
  for(const k in inp)tp[k]=false;
  if(state==='play')for(const t of e.touches)for(const b of btns){const r=b.getBoundingClientRect(),m=9;
    if(t.clientX>r.left-m&&t.clientX<r.right+m&&t.clientY>r.top-m&&t.clientY<r.bottom+m)tp[b.dataset.k]=true;}
  for(const b of btns)b.classList.toggle('down',!!tp[b.dataset.k]); sync(); }
for(const n of ['touchstart','touchmove','touchend','touchcancel'])document.addEventListener(n,e=>{
  if(n==='touchstart'&&!touch)document.body.classList.add('touch'); if(n==='touchend')audio(); readTouches(e);},{passive:false});
addEventListener('pointerup',audio); addEventListener('contextmenu',e=>e.preventDefault());
// Game controllers: stick or d-pad, A jump, X or B spore, Start pause
let padBtn={};
function readPad(){ const c=navigator.getGamepads&&[...navigator.getGamepads()].find(q=>q&&q.connected);if(!c)return;
  const b=i=>!!(c.buttons[i]&&c.buttons[i].pressed),ax=c.axes[0]||0,ay=c.axes[1]||0,was=padBtn;padBtn={a:b(0),start:b(9)};
  if(state==='play'){Object.assign(gp,{left:b(14)||ax<-.4,right:b(15)||ax>.4,down:b(13)||ay>.6,jump:b(0),fire:b(1)||b(2)});sync();if(padBtn.start&&!was.start)pause();}
  else if(padBtn.a&&!was.a){const m=document.querySelector('#mButtons .main');if(m)m.click();}
  else if(padBtn.start&&!was.start&&state==='pause')resume(); }
const clearInput=()=>{heldKeys.clear();for(const k in inp)kb[k]=tp[k]=gp[k]=inp[k]=false;btns.forEach(b=>b.classList.remove('down'));};
addEventListener('blur',()=>state==='play'&&pause());
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(state==='play')pause();if(ac)ac.suspend();}else if(ac)ac.resume();});

// ---------- game state ----------
const RW=320,RH=192,LIVES=5,EXTRA=5000;
let state='menu',cur=0,L,p,t=0,clock=0,flies,gems,foes,shots,bits=[],lamps,pods,chest,fakes,respawn,dying=0,face=1,cool=0,deaths=0,gate=false,cam={x:0,y:0},hintT=0,shake=0,freeze=0;
let run={score:0,lives:LIVES,next:EXTRA,base:0};
const lvl=i=>i<0?TUTORIAL:LEVELS[i];
const mid=c=>({x:c[0]*T+8,y:c[1]*T+8});
function load(i){ cur=i;const d=lvl(i);L=buildLevel(d);p=newPlayer(d.start);respawn=d.start;t=clock=deaths=dying=cool=freeze=shake=0;face=1;gate=false;shots=[];bits=[];
  flies=d.flies.map(mid);gems=(d.gems||[]).map(mid);lamps=(d.lamps||[]).map(c=>({c,on:false}));
  pods=(d.pods||[]).map(c=>({...mid(c),taken:false}));chest=d.chest?mid(d.chest):null;fakes=(d.fake||[]).map(f=>({f,open:false}));
  foes=(d.foes||[]).map(([kind,x,y,r],n)=>({kind,x:x*T+8,y:y*T+8,x0:x*T+8,y0:y*T+8,r:r*T,dir:-1,n}));
  setRoom(); }
function say(s,time=150){if(cur<0)return;$('hint').textContent=s;$('hint').classList.add('on');hintT=time;}
function start(i){ clearInput();load(i);run.base=run.score;state='play';$('menu').hidden=true;$('hud').hidden=false;$('time').textContent='0:00.0';$('hint').classList.remove('on');say(lvl(i).hint,330);hud();setStep(i<0?0:-1); }
function newRun(i){ run={score:0,lives:LIVES,next:EXTRA,base:0};start(i); }
// Restarting a cave costs a life and gives back the points earned in it
function restart(){ if(cur<0)return start(cur); run.score=run.base;if(--run.lives<=0)return gameOver();start(cur); }
function points(n){ if(cur<0)return; run.score+=n;while(run.score>=run.next){run.next+=EXTRA;run.lives++;sfx.life();say('Extra life!');} }
function record(){ const best=run.score>save.hi;if(best)save.hi=run.score;store();return best; }
function gameOver(){ const best=record();state='over';sfx.over();
  menu('GAME OVER',`Score ${run.score}${best&&run.score?', a new high score!':'. High score '+save.hi+'.'} Caves you unlocked stay open.`,[['Try again',()=>newRun(cur)],['Title',title]],false); }
// The view only changes when Pim walks off the screen, one whole room at a time
const lim=(v,m)=>Math.max(0,Math.min(m,v));
function setRoom(){ cam.x=lim(Math.floor((p.x+5)/288)*288,L.w*T-RW);cam.y=lim(Math.floor(p.y+PH+32-RH),L.h*T-RH); }
function flipRoom(){ const x=p.x+5-cam.x,y=p.y+7-cam.y,ox=cam.x,oy=cam.y;
  if(x>RW-4)cam.x+=288;else if(x<4)cam.x-=288; if(y>RH)cam.y+=144;else if(y<0)cam.y-=144;
  cam.x=lim(cam.x,L.w*T-RW);cam.y=lim(cam.y,L.h*T-RH);
  if(cam.x!==ox||cam.y!==oy){freeze=9;shots=[];bits=[];} }
const inRoom=o=>o.x>cam.x&&o.x<cam.x+RW&&o.y>cam.y&&o.y<cam.y+RH;
function burst(x,y,col,n=10,s=2){for(let i=0;i<n;i++){const a=Math.random()*TAU,v=Math.random()*s;bits.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-.5,l:14+Math.random()*18,col});}}
function die(){ if(dying)return;dying=55;deaths++;if(cur>=0)run.lives--;if(navigator.vibrate)navigator.vibrate(60);shake=8;sfx.dead();burst(p.x+5,p.y+7,12,22,3);hud(); }
const near=(o,rx,ry)=>Math.abs(p.x+5-o.x)<rx&&Math.abs(p.y+7-o.y)<ry;
const fmt=f=>{const s=f/60;return (s/60|0)+':'+(s%60).toFixed(1).padStart(4,'0');};
function hud(){const d=lvl(cur);$('score').textContent=String(run.score).padStart(6,'0');$('lives').textContent=cur<0?'Practice':'Pim x'+run.lives;$('flies').textContent='✦'+(d.flies.length-flies.length)+'/'+d.flies.length;$('gems').textContent='◆'+(d.gems.length-gems.length)+'/'+d.gems.length;
  $('fuel').style.visibility=p.fuel>0?'visible':'hidden';$('fuel').firstChild.style.width=p.fuel/FUEL*100+'%';}
function tick(){
  if(freeze){freeze--;return;}
  t++; for(const b of bits){b.x+=b.vx;b.y+=b.vy;b.vy+=.08;b.l--;} bits=bits.filter(b=>b.l>0);
  if(shake)shake--; if(hintT&&!--hintT)$('hint').classList.remove('on');
  clock++; if(clock%6===0)$('time').textContent=fmt(clock);
  if(dying){ if(!--dying){if(run.lives<=0)return gameOver();p=newPlayer(respawn);for(const o of pods)o.taken=false;shots=[];cool=0;setRoom();hud();} }
  else{
    const ev=stepPlayer(L,p,inp,t);
    if(inp.left!==inp.right)face=inp.right?1:-1;
    if(ev==='dead')return die();
    if(ev){sfx[ev]();burst(p.x+5,p.y+14,14,4,1);}
    if(p.flying&&t%5===0){bits.push({x:p.x+5,y:p.y+14,vx:(Math.random()-.5),vy:1,l:12,col:7});if(t%10===0)sfx.flap();}
    if(cool)cool--; if(inp.fire&&!cool){cool=20;shots.push({x:p.x+5+face*7,y:p.y+6,vx:face*3.6+p.vx*.3,vy:-.9,l:55,mine:true});sfx.fire();}
    flies=flies.filter(f=>{if(!near(f,13,15))return true;burst(f.x,f.y,6);sfx.fly();points(100);return false;});
    gems=gems.filter(f=>{if(!near(f,12,14))return true;burst(f.x,f.y,5);sfx.gem();points(250);return false;});
    for(const o of pods)if(!o.taken&&near(o,12,14)){o.taken=true;p.fuel=FUEL;sfx.pod();burst(o.x,o.y,7);say('Flight pod! Press jump again in mid-air and hold to fly.',240);}
    for(const k of fakes)if(!k.open&&p.x+PW>k.f[0]*T+2&&p.x<(k.f[0]+k.f[2])*T-2&&p.y+PH>k.f[1]*T&&p.y<(k.f[1]+k.f[3])*T){k.open=true;sfx.secret();say('You found a secret room!');}
    if(chest&&near(chest,11,14)){burst(chest.x,chest.y,6,24,3);chest=null;sfx.gem();points(1000);save.secrets[cur]=true;store();}
    hud();
    if(!flies.length&&!gate){gate=true;sfx.gate();say('The moon gate is awake!');}
    for(const l of lamps)if(!l.on&&near(mid(l.c),12,16)){l.on=true;respawn=l.c;sfx.lamp();burst(l.c[0]*T+8,l.c[1]*T,6);}
    const d=lvl(cur);
    if(d.warp&&p.ground&&near(mid(d.warp),8,14))return warp();
    if(gate&&p.ground&&near(mid(d.exit),10,14))return cur<0?graduate():win();
    flipRoom();
    if(cur<0){if(p.fuel<=0&&p.ground)for(const o of pods)o.taken=false; // never stuck without a pod
      if(step>=0&&step<STEPS.length&&STEPS[step].done()){sfx.lamp();setStep(step+1);}}
  }
  for(const f of foes){
    if(f.kind==='beetle'){f.x+=f.dir*.6;if(Math.abs(f.x-f.x0)>f.r)f.dir=f.x>f.x0?-1:1;}
    else if(f.kind==='moth'){f.x=f.x0+Math.sin(t/55+f.n)*f.r;f.y=f.y0+Math.sin(t/23+f.n)*8;}
    else if((t+f.n*37)%130===0&&inRoom(f)&&Math.abs(f.x-p.x)<230)shots.push({x:f.x-9,y:f.y-1,vx:-1.7,vy:0,l:115,mine:false});
    if(!dying&&near(f,10,11))die();
  }
  for(const s of shots){ s.x+=s.vx;s.y+=s.vy;s.l--;if(s.mine)s.vy+=.07;
    if(tileAt(L,Math.floor(s.x/T),Math.floor(s.y/T))===1){s.l=0;burst(s.x,s.y,s.mine?6:10,4,1);}
    if(s.mine)foes=foes.filter(f=>{if(s.l<=0||Math.abs(f.x-s.x)>11||Math.abs(f.y-s.y)>11)return true;s.l=0;sfx.pop();burst(f.x,f.y,5,16,2.5);points(150);return false;});
    else if(!dying&&s.l>0&&near(s,7,9)){s.l=0;die();}
  }
  shots=shots.filter(s=>s.l>0);
}
// ---------- practice cave ----------
const past=x=>p.x>x*T;
const STEPS=[
 {say:'Walk right',keys:['→','D'],pad:'right',done:()=>past(9)},
 {say:'Now walk left',keys:['←','A'],pad:'left',done:()=>p.x<4*T||past(15)},
 {say:'Jump onto the tall rock. Hold it longer to jump higher',keys:['Space','↑','W'],pad:'jump',done:()=>past(11.5)&&p.ground&&p.y<7*T||past(15)},
 {say:'Cross the pit: jump, then keep holding to glide',keys:['Space'],pad:'jump',done:()=>past(24)&&p.ground},
 {say:'Throw a spore at the beetle. Never touch it!',keys:['X','J','F'],pad:'fire',done:()=>!foes.length||past(36)},
 {say:'Climb onto the thin ledge, then press down to drop through',keys:['↓','S'],pad:'down',done:()=>past(36)&&p.y>7*T},
 {say:'Grab the flight pod. Jump, then press jump AGAIN in the air and hold to fly across',keys:['Space','Space'],then:true,pad:'jump',done:()=>past(59)},
 {say:'Catch the firefly. Catching them all wakes the moon gate',keys:[],done:()=>gate},
 {say:'The gate is awake! Walk into it to finish',keys:['→'],pad:'right',done:()=>false}];
const PADNAME={left:'◀',right:'▶',down:'▼',jump:'Jump',fire:'Spore'};
let step=-1;
function setStep(n){ step=n;const box=$('tut'),q=STEPS[n];box.hidden=!q;btns.forEach(b=>b.classList.toggle('show',!!q&&b.dataset.k===q.pad));if(!q)return;
  const onTouch=document.body.classList.contains('touch'),names=onTouch?(q.pad?(q.then?[PADNAME[q.pad],PADNAME[q.pad]]:[PADNAME[q.pad]]):[]):q.keys;
  box.replaceChildren();const count=document.createElement('small');count.textContent=`${n+1}/${STEPS.length}`;box.append(count);
  names.forEach((k,i)=>{if(i)box.append(q.then?' then ':' or ');const e=document.createElement('kbd');e.textContent=k;box.append(e);});
  const s=document.createElement('span');s.textContent=q.say;box.append(s); }
function tutorial(){run={score:0,lives:LIVES,next:EXTRA,base:0};start(-1);}
function graduate(){ sfx.gate();state='won';save.tut=true;store();setStep(-1);
  menu("YOU'RE READY!",'That is every move Pim knows. In the real caves you have 5 lives, and pits, thorns and enemies each cost one. Watch for odd dots on the walls...',[['Start cave 1',()=>newRun(0)],['Practise again',tutorial],['Title',title]],false); }
function help(back){ menu('CONTROLS','',[['Back',back],['Play tutorial',tutorial]],false);
  const rows=[['Move','← → or A D','◀ ▶'],['Jump','Space, ↑ or W','Jump'],['Glide','Hold jump while falling','Hold Jump'],['Drop through thin ledge','↓ or S','▼'],['Throw spore','X, J or F','Spore'],['Fly (needs a pod)','Jump again in the air, hold','Same'],['Pause','Esc or P','II'],['Restart / sound','R / M','Pause menu']];
  const tb=document.createElement('table');[['Action','PC','Phone'],...rows].forEach((r,i)=>{const tr=tb.insertRow();r.forEach(c=>{const e=document.createElement(i?'td':'th');e.textContent=c;tr.append(e);});});
  $('mHelp').append(tb);$('keys').textContent='Controller: stick or d-pad, A jump, X spore, Start pause.'; }
function warp(){ sfx.secret();const to=cur+2;save.open=Math.max(save.open,to+1);store();start(to);say('Shortcut! You tumble out in cave '+(to+1)+'.',240); }
function win(){ sfx.gate();state='won';const b=save.best[cur],rec=b===undefined||clock<b;if(rec)save.best[cur]=clock;
  const last=cur===LEVELS.length-1,total=lvl(cur).gems.length,bonus=Math.max(0,3000-Math.floor(clock/60)*25);points(bonus);
  save.open=Math.max(save.open,Math.min(LEVELS.length,cur+2));record();
  menu(last?'YOU LIT THE CAVE!':'GATE CROSSED',(last?'Every light is home. ':'')+`Score ${run.score}. Time bonus ${bonus}. Time ${fmt(clock)}${rec?' (new best)':''}. Gems ${total-gems.length}/${total}. Secret ${chest?'still hidden':'found'}.`,
   last?[['Back to title',title]]:[['Next cave',()=>start(cur+1)],['Title',title]],false); }

// ---------- menus ----------
function mute(){save.mute=!save.mute;store();if(master)master.gain.value=save.mute?0:.5;const b=$('muteBtn');if(b)b.textContent=save.mute?'Sound: off':'Sound: on';}
function menu(h,txt,buttons,levels){ clearInput();$('menu').hidden=false;$('hud').hidden=true;$('hint').classList.remove('on');$('tut').hidden=true;$('mHelp').replaceChildren();$('mTitle').textContent=h;$('mText').textContent=txt;
  const box=$('mButtons');box.replaceChildren();
  buttons.forEach(([label,fn],i)=>{const b=document.createElement('button');b.textContent=label;b.onclick=()=>{audio();fn();};if(!i)b.className='main';if(label.startsWith('Sound'))b.id='muteBtn';box.append(b);if(!i)b.focus({preventScroll:true});});
  const lv=$('mLevels');lv.replaceChildren();
  if(levels)LEVELS.forEach((d,i)=>{const b=document.createElement('button'),s=document.createElement('small');b.textContent=i+1;s.textContent=save.best[i]!==undefined?fmt(save.best[i])+(save.secrets[i]?'★':''):i<save.open?'open':'locked';b.setAttribute('aria-label',`Cave ${i+1}, ${d.name}, ${s.textContent}`);b.append(s);b.disabled=i>=save.open;b.onclick=()=>{audio();newRun(i);};lv.append(b);});
  $('keys').textContent=document.body.classList.contains('touch')?'Hold Jump in the air to glide. Best with the phone sideways.':'← → move · Space jump, hold to glide · ↓ drop · X spore · Esc pause'; }
const soundBtn=()=>[save.mute?'Sound: off':'Sound: on',mute];
const root=document.documentElement;
const fullBtn=()=>root.requestFullscreen?[['Full screen',()=>document.fullscreenElement?document.exitFullscreen():root.requestFullscreen().catch(()=>{})]]:[];
function title(){if(run.score)record();run.score=0;state='menu';load(Math.min(save.open,LEVELS.length)-1);setStep(-1);
  const go=()=>newRun(Math.min(save.open,LEVELS.length)-1),fresh=!save.tut&&save.open<2;
  menu('SPORELIGHT',`The cave has gone dark. Guide Pim the mushroom, gather the fireflies and wake the moon gates. High score ${save.hi}.`,
   [...(fresh?[['Learn to play',tutorial],['Skip to cave 1',go]]:[[save.open>1?'Continue':'Play',go],['Tutorial',tutorial]]),['Controls',()=>help(title)],soundBtn(),...fullBtn()],true);}
function pause(){state='pause';menu('PAUSED',cur<0?'Practice cave':`Cave ${cur+1}: ${lvl(cur).name}`,[['Resume',resume],[cur<0?'Restart tutorial':'Restart (costs a life)',restart],['Controls',()=>help(pause)],['Title',title],soundBtn()],false);}
function resume(){clearInput();state='play';$('menu').hidden=true;$('hud').hidden=false;if(cur<0)setStep(step);}
$('pauseBtn').onclick=()=>state==='play'&&pause();

// ---------- drawing: a 320x192 screen in 16 colours ----------
const rnd=n=>{const v=Math.sin(n*127.1)*43758.5;return v-Math.floor(v);};
const px=(c,x,y,w,h)=>{g.fillStyle=PAL[c];g.fillRect(Math.round(x),Math.round(y),w,h);};
const spr=(k,x,y,flip)=>{const s=SPR[k][flip?1:0];g.drawImage(s,Math.round(x-s.width/2),Math.round(y));};
function rock(x,y,th){ const X=x*T,Y=y*T,s=x*13+y*71;px(th[0],X,Y,T,T);
  // scattered pebbles and cracks, different in every tile
  for(let i=0;i<4;i++){const a=rnd(s+i*17)*13|0,b=rnd(s+i*29+5)*13|0,w=2+(rnd(s+i*41)*4|0);if(rnd(s+i*53)<.55){px(th[1],X+Math.min(a,T-w),Y+b,w,2);px(th[1],X+Math.min(a+1,T-w),Y+b-(b>0),w-1,1);}}
  if(covered(x,y))return;
  if(tileAt(L,x-1,y)===0&&x>0&&!covered(x-1,y))px(th[1],X,Y,2,T);if(tileAt(L,x+1,y)===0&&x<L.w-1&&!covered(x+1,y))px(th[1],X+T-2,Y,2,T); }
// Secret rooms look like plain rock until Pim walks into them
const boxed=(q,x,y)=>x>=q[0]&&x<q[0]+q[2]&&y>=q[1]&&y<q[1]+q[3];
const covered=(x,y)=>fakes.some(q=>!q.open)&&(lvl(cur).air||[]).some(q=>boxed(q,x,y));
function ring(x,y,r,c,w){ for(let a=0;a<64;a++){const q=a/64*TAU;px(c,x+Math.cos(q)*r-w/2,y+Math.sin(q)*r-w/2,w,w);} }
function draw(now){
  const d=lvl(cur),th=THEMES[Math.max(0,cur)];g.imageSmoothingEnabled=false;g.setTransform(1,0,0,1,0,0);px(0,0,0,RW,RH);
  const seed=cam.x/16+cam.y;
  for(let i=0;i<40;i++){const h=8+rnd(i+seed)*34;px(th[4],i*8,0,8,h);if(rnd(i*5+seed)>.5)px(th[4],i*8+2,h,4,6);}
  for(let i=0;i<26;i++)px(th[4],rnd(i*3+seed)*RW,60+rnd(i*7+seed)*120,2,2);
  g.translate(-cam.x+(shake?Math.round((Math.random()-.5)*shake):0),-cam.y);
  for(const u of d.updrafts||[])for(let i=0;i<u[2]*5;i++){const H=u[3]*T,y=u[1]*T+H-((now*.05+rnd(i+u[0])*H)%H);px(i%3?13:14,u[0]*T+rnd(i*7+u[0])*u[2]*T,y,1,6);}
  {const e=mid(d.exit),y=e.y-6;if(gate){px(11,e.x-9,y-9,18,18);px(11,e.x-6,y-11,12,22);for(let i=0;i<10;i++)px(i%2?12:7,e.x+Math.cos(now/300+i*.6)*i,y+Math.sin(now/300+i*.6)*i,2,2);}ring(e.x,y,12,gate?7:13,3);}
  if(d.warp&&fakes[0].open)spr('warp',d.warp[0]*T+8,d.warp[1]*T+2);
  for(const l of lamps)spr(l.on?'lampOn':'lampOff',l.c[0]*T+8,l.c[1]*T+4);
  const x0=Math.floor(cam.x/T),y0=Math.floor(cam.y/T);
  for(let y=y0;y<=y0+12;y++)for(let x=x0;x<=x0+20;x++){ if(y>=L.h||x>=L.w)continue;
    const k=tileAt(L,x,y),X=x*T,Y=y*T;
    const hid=covered(x,y);if(k===1||k===5||hid){ if(k===5&&fakes.some(q=>q.open&&boxed(q.f,x,y)))continue;
      rock(x,y,th);const up=tileAt(L,x,y-1);if(k===5)px(th[2],X+7,Y+5,2,2);
      if(y>0&&up!==1&&up!==5&&!covered(x,y-1)){px(th[3],X,Y,T,2);px(th[2],X,Y+2,T,2);for(let i=0;i<4;i++)px(th[2],X+i*4+1,Y+4,2,rnd(x*3+i)*4|0);} }
    else if(k===2){px(th[3],X,Y,T,2);px(th[2],X,Y+2,T,2);px(th[0],X+2,Y+4,4,2);px(th[0],X+10,Y+4,4,2);}
    else if(k===3)spr('thorn',X+8,Y);else if(k===4)spr('spring',X+8,Y);
  }
  for(const m of L.movers){const q=moverAt(m,t);px(13,q.x,q.y,q.w,8);px(14,q.x+1,q.y,q.w-2,2);px(1,q.x+5,q.y+4,6,2);px(1,q.x+q.w-14,q.y+5,8,1);}
  const bob=x=>Math.sin(now/300+x)*2;
  for(const f of gems)spr('gem',f.x,f.y-4+bob(f.x));
  for(const f of flies)spr((now/90+f.x|0)%2?'fly1':'fly2',f.x+Math.cos(now/400+f.x)*2,f.y-4+bob(f.x));
  for(const o of pods)if(!o.taken)spr('pod',o.x,o.y-5+bob(o.x));
  if(chest&&fakes[0].open)spr('chest',chest.x,chest.y);
  for(const f of foes){ if(f.kind==='beetle')spr(t%16<8?'beetle1':'beetle2',f.x,f.y,f.dir<0);else if(f.kind==='moth')spr(t%14<7?'moth1':'moth2',f.x,f.y-4);
    else{spr('vine',f.x,f.y-6);if((t+f.n*37)%130>105)px(6,f.x-6,f.y-3,3,3);} }
  for(const s of shots){px(s.mine?6:10,s.x-2,s.y-2,4,4);px(7,s.x-1,s.y-1,2,2);}
  if(!dying){const x=p.x+5,y=p.y+PH; if(p.flying){spr('pod',x-face*2,y-20);spr('glide',x,y-11,face<0);}
    else if(p.glide)spr('glide',x,y-11,face<0);else spr(p.ground&&Math.abs(p.vx)>.3?(t%12<6?'run1':'run2'):'idle',x,y-13,face<0);}
  for(const b of bits)px(b.col,b.x-1,b.y-1,2,2);
  // blinking arrow towards the gate, or the nearest firefly when none is on screen
  if(state==='play'&&now%900<600){const q=gate?mid(d.exit):flies.some(inRoom)?null:flies.reduce((a,f)=>!a||Math.hypot(f.x-p.x,f.y-p.y)<Math.hypot(a.x-p.x,a.y-p.y)?f:a,null);
    if(q&&!inRoom(q)){const c=gate?12:6,r=q.x>=cam.x+RW,l=q.x<=cam.x,up=q.y<=cam.y;
      for(let i=0;i<7;i++){if(r||l)px(c,cam.x+(r?RW-12+i:12-i),cam.y+96-7+i,1,14-i*2);else px(c,cam.x+160-7+i,cam.y+(up?28-i:RH-12+i),14-i*2,1);}}}
}

let last=0,acc=0;
function frame(now){requestAnimationFrame(frame);acc+=Math.min(100,now-last);last=now;music();readPad();
  while(acc>=1000/60){acc-=1000/60;if(state==='play')tick();else if(state==='menu')t++;}
  draw(now);}
title();requestAnimationFrame(frame);
