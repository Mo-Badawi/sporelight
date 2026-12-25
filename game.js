'use strict';
const $=id=>document.getElementById(id), cv=$('c'), g=cv.getContext('2d'), TAU=Math.PI*2;
let save={open:1,best:{},mute:false};
try{save=Object.assign(save,JSON.parse(localStorage.getItem('sporelight')||'{}'));}catch(e){}
const store=()=>{try{localStorage.setItem('sporelight',JSON.stringify(save));}catch(e){}};
const touch=matchMedia('(pointer:coarse)').matches; if(touch)document.body.classList.add('touch');

// ---------- sound: everything is synthesised ----------
let ac=null,master=null,beat=0,nextBeat=0;
function audio(){ if(!ac){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();master=ac.createGain();master.connect(ac.destination);master.gain.value=save.mute?0:.5;nextBeat=ac.currentTime+.1;}
  if(ac.state!=='running')ac.resume(); }
function tone(f,d,type='sine',v=.2,to=f,at=0){ if(!ac)return;const t=at||ac.currentTime,o=ac.createOscillator(),n=ac.createGain();
  o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+d);
  n.gain.setValueAtTime(v,t);n.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(n);n.connect(master);o.start(t);o.stop(t+d); }
const sfx={jump:()=>tone(230,.16,'triangle',.22,460),bounce:()=>tone(150,.32,'triangle',.3,720),fire:()=>tone(520,.1,'square',.06,240),
  fly:()=>{tone(784,.14,'sine',.2);if(ac)tone(1175,.25,'sine',.2,1175,ac.currentTime+.08);},gem:()=>tone(1320,.2,'triangle',.16,1760),
  pop:()=>tone(300,.2,'square',.1,70),dead:()=>tone(340,.5,'sawtooth',.14,60),lamp:()=>tone(440,.4,'sine',.2,660),
  gate:()=>{if(ac)[0,4,7,11].forEach((n,i)=>tone(330*2**(n/12),.6,'sine',.16,330*2**(n/12),ac.currentTime+i*.1));}};
const SCALE=[0,3,5,7,10,12,15,17], ROOTS=[0,-4,-7,-2];
function music(){ if(!ac||ac.state!=='running')return;
  if(nextBeat<ac.currentTime-.5)nextBeat=ac.currentTime+.05;
  while(nextBeat<ac.currentTime+.2){
    const root=146.8*2**(ROOTS[(beat>>4)%4]/12);
    if(beat%8===0)tone(root/2,1.5,'triangle',.13,root/2,nextBeat);
    if((beat*5)%8<4){const n=SCALE[(beat*3+(beat>>3))%8];tone(root*2*2**(n/12),.5,'sine',.045,root*2*2**(n/12),nextBeat);}
    nextBeat+=.21;beat++; } }

// ---------- input ----------
const inp={left:false,right:false,jump:false,fire:false}, kb={}, tp={};
const KEYS={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'jump',KeyW:'jump',Space:'jump',KeyX:'fire',KeyJ:'fire',KeyF:'fire'};
const sync=()=>{for(const k in inp)inp[k]=!!(kb[k]||tp[k]);};
const heldKeys=new Set();
const syncKeys=()=>{for(const k in inp)kb[k]=false;for(const c of heldKeys)kb[KEYS[c]]=true;sync();};
addEventListener('keydown',e=>{ if(e.ctrlKey||e.metaKey||e.altKey)return; audio();
  if(state==='play'&&KEYS[e.code]){e.preventDefault();heldKeys.add(e.code);syncKeys();}
  if(e.repeat)return;
  if(e.code==='Escape'||e.code==='KeyP')state==='play'?pause():state==='pause'&&resume();
  if(e.code==='KeyR'&&state==='play')start(cur);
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
const clearInput=()=>{heldKeys.clear();for(const k in inp)kb[k]=tp[k]=inp[k]=false;btns.forEach(b=>b.classList.remove('down'));};
addEventListener('blur',()=>state==='play'&&pause());
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(state==='play')pause();if(ac)ac.suspend();}else if(ac)ac.resume();});

// ---------- game state ----------
let state='menu',cur=0,L,p,t=0,clock=0,flies,gems,foes,shots,bits=[],lamps,respawn,dying=0,face=1,cool=0,deaths=0,gate=false,cam={x:0,y:0},hintT=0,shake=0,squash=0;
const mid=c=>({x:c[0]*T+8,y:c[1]*T+8});
function load(i){ cur=i;const d=LEVELS[i];L=buildLevel(d);p=newPlayer(d.start);respawn=d.start;t=clock=deaths=dying=cool=0;face=1;gate=false;shots=[];bits=[];
  flies=d.flies.map(mid);gems=(d.gems||[]).map(mid);lamps=(d.lamps||[]).map(c=>({c,on:false}));
  foes=(d.foes||[]).map(([kind,x,y,r],n)=>({kind,x:x*T+8,y:y*T+8,x0:x*T+8,y0:y*T+8,r:r*T,dir:-1,n}));
  moveCam(1); }
function start(i){ clearInput();load(i);state='play';$('menu').hidden=true;$('hud').hidden=false;$('hint').textContent=LEVELS[i].hint;$('hint').classList.add('on');hintT=330;hud(); }
function burst(x,y,col,n=12,s=2){for(let i=0;i<n;i++){const a=Math.random()*TAU,v=Math.random()*s;bits.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-.5,l:1,col});}}
function die(){ if(dying)return;dying=45;deaths++;shake=8;sfx.dead();burst(p.x+5,p.y+7,'#8ff5dc',26,3); }
const near=(o,rx,ry)=>Math.abs(p.x+5-o.x)<rx&&Math.abs(p.y+7-o.y)<ry;
const fmt=f=>{const s=f/60;return (s/60|0)+':'+(s%60).toFixed(1).padStart(4,'0');};
function hud(){const d=LEVELS[cur];$('flies').textContent='✦ '+(d.flies.length-flies.length)+'/'+d.flies.length;$('gems').textContent='◆ '+(d.gems.length-gems.length)+'/'+d.gems.length;}
function tick(){
  t++; for(const b of bits){b.x+=b.vx;b.y+=b.vy;b.vy+=.05;b.l-=.028;} bits=bits.filter(b=>b.l>0);
  if(shake)shake--; squash*=.85; if(hintT&&!--hintT)$('hint').classList.remove('on');
  clock++; if(clock%6===0)$('time').textContent=fmt(clock);
  if(dying){ if(!--dying){p=newPlayer(respawn);shots=[];clearVel();} }
  else{
    const was=p.ground,ev=stepPlayer(L,p,inp,t);
    if(inp.left!==inp.right)face=inp.right?1:-1;
    if(ev==='dead')return die();
    if(ev){sfx[ev]();squash=-.3;burst(p.x+5,p.y+14,'#cfe8d8',5,1);}
    if(!was&&p.ground)squash=.3;
    if(cool)cool--; if(inp.fire&&!cool){cool=20;shots.push({x:p.x+5+face*7,y:p.y+6,vx:face*3.6+p.vx*.3,vy:-.9,l:55,mine:true});sfx.fire();}
    flies=flies.filter(f=>{if(!near(f,13,15))return true;burst(f.x,f.y,'#ffe08a');sfx.fly();return false;});
    gems=gems.filter(f=>{if(!near(f,12,14))return true;burst(f.x,f.y,'#ff9fc6');sfx.gem();return false;});
    hud();
    if(!flies.length&&!gate){gate=true;sfx.gate();$('hint').textContent='The moon gate is awake!';$('hint').classList.add('on');hintT=150;}
    for(const l of lamps)if(!l.on&&near(mid(l.c),12,16)){l.on=true;respawn=l.c;sfx.lamp();burst(l.c[0]*T+8,l.c[1]*T,'#ffc56f');}
    if(gate&&p.ground&&near(mid(LEVELS[cur].exit),10,14))return win();
  }
  for(const f of foes){
    if(f.kind==='beetle'){f.x+=f.dir*.6;if(Math.abs(f.x-f.x0)>f.r)f.dir=f.x>f.x0?-1:1;}
    else if(f.kind==='moth'){f.x=f.x0+Math.sin(t/55+f.n)*f.r;f.y=f.y0+Math.sin(t/23+f.n)*8;}
    else if((t+f.n*37)%130===0&&Math.abs(f.x-p.x)<230){shots.push({x:f.x-9,y:f.y-1,vx:-1.7,vy:0,l:115,mine:false});}
    if(!dying&&near(f,10,11))die();
  }
  for(const s of shots){ s.x+=s.vx;s.y+=s.vy;s.l--;if(s.mine)s.vy+=.07;
    if(tileAt(L,Math.floor(s.x/T),Math.floor(s.y/T))===1){s.l=0;burst(s.x,s.y,s.mine?'#ffc56f':'#c6f06a',4,1);}
    if(s.mine)foes=foes.filter(f=>{if(s.l<=0||Math.abs(f.x-s.x)>11||Math.abs(f.y-s.y)>11)return true;s.l=0;sfx.pop();burst(f.x,f.y,'#ffc56f',18,2.5);return false;});
    else if(!dying&&s.l>0&&near(s,7,9)){s.l=0;die();}
  }
  shots=shots.filter(s=>s.l>0); moveCam(.12);
}
function clearVel(){cool=0;squash=0;}
function win(){ sfx.gate();state='won';const b=save.best[cur],rec=b===undefined||clock<b;if(rec)save.best[cur]=clock;
  save.open=Math.max(save.open,Math.min(LEVELS.length,cur+2));store();const last=cur===LEVELS.length-1,total=LEVELS[cur].gems.length;
  menu(last?'The cave glows!':'Gate crossed',(last?'Every light is home. You finished Sporelight! ':'')+`Time ${fmt(clock)}${rec?' (new best)':''}. Gems ${total-gems.length}/${total}. Falls ${deaths}.`,
   [last?['Back to title',title]:['Next cave',()=>start(cur+1)],['Play again',()=>start(cur)]],false); }

// ---------- menus ----------
function mute(){save.mute=!save.mute;store();if(master)master.gain.value=save.mute?0:.5;const b=$('muteBtn');if(b)b.textContent=save.mute?'Sound: off':'Sound: on';}
function menu(h,txt,buttons,levels){ clearInput();$('menu').hidden=false;$('hud').hidden=true;$('hint').classList.remove('on');$('mTitle').textContent=h;$('mText').textContent=txt;
  const box=$('mButtons');box.replaceChildren();
  buttons.forEach(([label,fn],i)=>{const b=document.createElement('button');b.textContent=label;b.onclick=()=>{audio();fn();};if(!i)b.className='main';if(label.startsWith('Sound'))b.id='muteBtn';box.append(b);if(!i)b.focus({preventScroll:true});});
  const lv=$('mLevels');lv.replaceChildren();
  if(levels)LEVELS.forEach((d,i)=>{const b=document.createElement('button'),s=document.createElement('small');b.textContent=i+1;s.textContent=save.best[i]!==undefined?fmt(save.best[i]):i<save.open?'open':'locked';b.setAttribute('aria-label',`Cave ${i+1}, ${d.name}, ${s.textContent}`);b.append(s);b.disabled=i>=save.open;b.onclick=()=>{audio();start(i);};lv.append(b);});
  $('keys').textContent=document.body.classList.contains('touch')?'Hold Jump in the air to glide. Best with the phone sideways.':'Move: arrows or A/D · Jump and glide: Space · Spore: X · Pause: Esc · Restart: R'; }
const soundBtn=()=>[save.mute?'Sound: off':'Sound: on',mute];
function title(){state='menu';load(Math.min(save.open,LEVELS.length)-1);menu('Sporelight','The cave has gone dark. Guide Pim the mushroom, gather the fireflies and wake the moon gates.',[[save.open>1?'Continue':'Play',()=>start(Math.min(save.open,LEVELS.length)-1)],soundBtn()],true);}
function pause(){state='pause';menu('Paused',`Cave ${cur+1}: ${LEVELS[cur].name}`,[['Resume',resume],['Restart cave',()=>start(cur)],['Title',title],soundBtn()],false);}
function resume(){clearInput();state='play';$('menu').hidden=true;$('hud').hidden=false;}
$('pauseBtn').onclick=()=>state==='play'&&pause();

// ---------- drawing ----------
let S=1,VW=320,VH=192;
function resize(){const r=$('stage').getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);cv.width=Math.max(1,r.width*dpr);cv.height=Math.max(1,r.height*dpr);
  S=Math.max(Math.min(cv.height/192,cv.width/240),cv.width/440);VW=cv.width/S;VH=cv.height/S;if(L)moveCam(1);}
new ResizeObserver(resize).observe($('stage'));
function moveCam(k){const W=L.w*T,H=L.h*T;let x=p.x+5+face*18-VW/2,y=p.y-VH*.55;
  x=VW>W?(W-VW)/2:Math.max(0,Math.min(W-VW,x));y=VH>H?(H-VH)*.6:Math.max(0,Math.min(H-VH,y));cam.x+=(x-cam.x)*k;cam.y+=(y-cam.y)*k;}
const glows={};
function glow(x,y,r,col,a=1){let s=glows[col];if(!s){s=glows[col]=document.createElement('canvas');s.width=s.height=64;const q=s.getContext('2d'),gr=q.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,col);gr.addColorStop(1,col+'00');q.fillStyle=gr;q.fillRect(0,0,64,64);}
  g.globalAlpha=a;g.globalCompositeOperation='lighter';g.drawImage(s,x-r,y-r,r*2,r*2);g.globalCompositeOperation='source-over';g.globalAlpha=1;}
const oval=(x,y,a,b,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,0,0,TAU);g.fill();};
const poly=(c,...q)=>{g.fillStyle=c;g.beginPath();for(let i=0;i<q.length;i+=2)g.lineTo(q[i],q[i+1]);g.fill();};
const rnd=n=>{const v=Math.sin(n*127.1)*43758.5;return v-Math.floor(v);};
function draw(now){
  const d=LEVELS[cur],h=d.hue,C=(s,l,a=1)=>`hsla(${h},${s}%,${l}%,${a})`;
  g.setTransform(1,0,0,1,0,0);const bg=g.createLinearGradient(0,0,0,cv.height);bg.addColorStop(0,C(45,8));bg.addColorStop(1,C(45,20));g.fillStyle=bg;g.fillRect(0,0,cv.width,cv.height);
  g.setTransform(S,0,0,S,0,0);
  for(const [par,l,step] of [[.2,14,74],[.45,18,58]]){const off=cam.x*par;
    for(let i=Math.floor(off/step)-1;i*step-off<VW+step;i++){const x=i*step-off,r=rnd(i+step),r2=rnd(i*3+step);
      poly(C(35,l),x,0,x+14+r*22,0,x+8+r*12,30+r2*60);
      const y=VH-30-r*60;g.fillStyle=C(35,l);g.fillRect(x+30,y,7+r2*5,VH-y);g.beginPath();g.ellipse(x+34+r2*2,y+4,20+r*14,13+r2*8,0,Math.PI,TAU);g.fill();}}
  const sx=shake?(Math.random()-.5)*shake*.7:0;
  g.translate(-cam.x+sx,-cam.y);
  for(const u of d.updrafts||[]){const X=u[0]*T,Y=u[1]*T,W=u[2]*T,H=u[3]*T;g.fillStyle='#bff7ff12';g.fillRect(X,Y,W,H);
    g.strokeStyle='#d5fbff77';g.lineWidth=1.2;for(let i=0;i<u[2]*3;i++){const yy=Y+H-((now*.05+rnd(i+X)*H)%H),xx=X+rnd(i*7+X)*W;g.beginPath();g.moveTo(xx,yy);g.lineTo(xx,Math.max(Y,yy-9));g.stroke();}}
  const x0=Math.floor(cam.x/T)-1,x1=x0+Math.ceil(VW/T)+2,y0=Math.floor(cam.y/T)-1,y1=y0+Math.ceil(VH/T)+2;
  // moon gate
  {const e=mid(d.exit),yy=e.y-6;if(gate)glow(e.x,yy,38+Math.sin(now/300)*4,'#a8c8ff',.9);g.lineWidth=4;g.strokeStyle=gate?'#dce8ff':'#5b6485';g.beginPath();g.arc(e.x,yy,13,0,TAU);g.stroke();
   oval(e.x,yy,11,11,gate?'#7fa2f0':'#161c30');if(gate){g.strokeStyle='#fff';g.lineWidth=1.3;for(let i=0;i<3;i++){g.beginPath();g.arc(e.x,yy,3+i*3,now/400+i*2,now/400+i*2+2.4);g.stroke();}}}
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    const k=tileAt(L,Math.max(-1,Math.min(L.w,x)),y>=L.h?L.h-1:y),X=x*T,Y=y*T,n=rnd(x*13+y*71);
    if(k===1){g.fillStyle=C(28,21+n*3);g.fillRect(X,Y,T+.4,T+.4);if(n>.6)oval(X+4+n*6,Y+9,2.4,1.6,C(25,28));
      if(tileAt(L,x,y-1)!==1&&y<L.h&&x>=0&&x<L.w){g.fillStyle=C(48,46);g.fillRect(X,Y,T+.4,3.5);g.fillStyle=C(48,38);for(let i=0;i<3;i++)g.fillRect(X+i*5.4+1,Y+3,3,1+rnd(x*3+i)*4);}
    }else if(y<L.h&&k===2){g.fillStyle=C(40,52);g.fillRect(X,Y,T+.4,3);g.fillStyle=C(30,32);g.fillRect(X,Y+3,T+.4,3);}
    else if(y<L.h&&k===3)for(let i=0;i<3;i++)poly(i%2?'#ff6b7d':'#d8405a',X+i*5,Y+16,X+i*5+3,Y+4+rnd(x+i)*3,X+i*5+6,Y+16);
    else if(y<L.h&&k===4){oval(X+8,Y+14,4,4,'#ffe9d0');oval(X+8,Y+10,8,4.5,'#ff8f5a');oval(X+5,Y+9,1.5,1,'#ffe9d0');oval(X+11,Y+9.5,1.5,1,'#ffe9d0');}
  }
  for(const m of L.movers){const q=moverAt(m,t);g.fillStyle='#8895b8';g.beginPath();g.roundRect(q.x,q.y,q.w,8,3);g.fill();g.fillStyle='#c5d0ee';g.fillRect(q.x+2,q.y,q.w-4,2.5);glow(q.x+q.w/2,q.y+10,14,'#a8c8ff',.5);}
  for(const l of lamps){const X=l.c[0]*T+8,Y=l.c[1]*T;g.fillStyle='#7c6650';g.fillRect(X-1,Y+2,2,14);if(l.on)glow(X,Y+1,30,'#ffc56f',.8);oval(X,Y+1,4,5,l.on?'#ffdf9e':'#4b4f63');}
  for(const f of gems){const y=f.y+Math.sin(now/350+f.x)*1.5;poly('#ff7fb2',f.x,y-6,f.x+5,y,f.x,y+6,f.x-5,y);poly('#ffd0e3',f.x,y-6,f.x+2,y,f.x,y+6,f.x-5,y);}
  for(const f of flies){const x=f.x+Math.sin(now/400+f.x)*3,y=f.y+Math.cos(now/310+f.x)*3;glow(x,y,20,'#ffd85e',.75);const w=Math.sin(now/30)*2;oval(x-3,y-3,3,1.6+w*.4,'#ffffffaa');oval(x+3,y-3,3,1.6+w*.4,'#ffffffaa');oval(x,y,2.6,3.6,'#ffe98f');}
  for(const f of foes){const {x,y}=f;
    if(f.kind==='beetle'){for(let i=-1;i<2;i++){g.fillStyle='#2a1420';g.fillRect(x+i*4-1+Math.sin(t/4+i*2),y+4,2,4);}oval(x+f.dir*6,y+2,4,4,'#40202f');g.fillStyle='#c2405f';g.beginPath();g.ellipse(x,y+4,8,9,0,Math.PI,TAU);g.fill();oval(x-2,y-1,1.6,1.6,'#ffb1a0');oval(x+f.dir*7.5,y+1,1.2,1.5,'#fff');}
    else if(f.kind==='moth'){const w=Math.sin(t/5)*4;poly('#9a7bd8',x,y,x-10,y-6-w,x-8,y+4);poly('#9a7bd8',x,y,x+10,y-6-w,x+8,y+4);oval(x,y,3,5.5,'#4a3478');oval(x-1.4,y-3,1,1,'#ffef8a');oval(x+1.4,y-3,1,1,'#ffef8a');}
    else{const c=(t+f.n*37)%130>105?2:0;g.strokeStyle='#5f9a3c';g.lineWidth=3;g.beginPath();g.moveTo(x+4,y+8);g.quadraticCurveTo(x+7,y,x,y-1);g.stroke();oval(x-1,y-2,6+c,6+c,'#a8d84e');oval(x-5-c,y-2,2.5+c*.5,3.4,'#2c4a18');oval(x-1,y-6,1.4,1.6,'#fff');}
  }
  for(const s of shots){glow(s.x,s.y,9,s.mine?'#ffc56f':'#c6f06a',.8);oval(s.x,s.y,2.8,2.8,s.mine?'#fff0cf':'#dcff8f');}
  if(!dying)hero(now);
  for(const b of bits){g.globalAlpha=b.l;g.fillStyle=b.col;g.fillRect(b.x-1.2,b.y-1.2,2.4,2.4);}g.globalAlpha=1;
}
function hero(now){ const x=p.x+5,y=p.y+PH;glow(x,y-10,46,'#46d8ba',.42);
  g.save();g.translate(x,y);g.scale(face*(1+squash*.6),1-squash*.6);
  const run=p.ground&&Math.abs(p.vx)>.3?Math.sin(t/3)*2.5:0;
  oval(-2.4+run,-1.2,2.1,1.4,'#d8b98e');oval(2.4-run,-1.2,2.1,1.4,'#d8b98e');
  oval(0,-5,4,4.6,'#fff0d6');
  const w=p.glide?11:8.4,hh=p.glide?5.5:7.5;g.fillStyle='#2fbfa3';g.beginPath();g.ellipse(0,-7.5,w,hh,0,Math.PI,TAU);g.fill();oval(0,-7.5,w,1.6,'#1c8c7a');
  oval(-3,-11,1.5,1.2,'#c9fff0');oval(2,-12.4,1.3,1,'#c9fff0');oval(5,-9.6,1.1,.9,'#c9fff0');
  const blink=now%2900<110?.3:1.5;oval(.6,-4.6,.9,blink,'#22303a');oval(3,-4.6,.9,blink,'#22303a');g.restore(); }

let last=0,acc=0;
function frame(now){requestAnimationFrame(frame);acc+=Math.min(100,now-last);last=now;music();
  while(acc>=1000/60){acc-=1000/60;if(state==='play')tick();else if(state==='menu')t++;}
  draw(now);}
title();resize();requestAnimationFrame(frame);
