// Explores real game physics once per level, then walks that graph backwards from
// every goal: from anywhere Pim can stand, all fireflies, gems and the gate must be reachable.
// Usage: node tools/check-levels.js [level number, 0 = tutorial]
const LEVELS=require('../levels.js'),P=require('../physics.js');let bad=0;
const inputs=[];for(const d of [-1,0,1])for(const jump of [false,true])inputs.push({left:d<0,right:d>0,jump});
inputs.push({down:true});
function fly(L,from,to,fuel=P.FUEL){
  const dist=p=>Math.hypot(p.x+5-to[0]*16-8,p.y+7-to[1]*16-8),seen=new Set(),bins=[];
  const add=(p,t)=>{const k=[p.x/6|0,p.y/5|0,Math.round(p.vy/1.2),Math.round(p.vx/1.9),p.ground,p.held,p.flying,p.fuel/30|0].join();
    if(seen.has(k))return;seen.add(k);(bins[dist(p)/12|0]||=[]).push([p,t]);};
  add({...P.newPlayer(from),fuel},0);
  while(seen.size<1500000){const bin=bins.find(b=>b&&b.length);if(!bin)return false;const [p0,t0]=bin.pop();
    for(const inp of inputs){const p={...p0};let t=t0,dead=false;
      for(let f=0;f<6&&!dead;f++){dead=P.stepPlayer(L,p,inp,++t)==='dead';if(!dead&&dist(p)<9)return true;}
      if(!dead)add(p,t);}}
  return false;
}
function check(d){
  const L=P.buildLevel(d),mv=L.movers.length>0,out=[];
  const goals=[...d.flies.map((c,i)=>['fly'+i,c]),...d.gems.map((c,i)=>['gem'+i,c]),['exit',d.exit],...(d.pods||[]).map((c,i)=>['pod'+i,c]),
    ...(d.chest&&!d.vault?[['chest',d.chest]]:[]),...(d.warp?[['warp',d.warp]]:[])];
  const ids=new Map(),nodes=[],back=[],alive=[],touch=goals.map(()=>[]);
  const add=(p,t)=>{const k=[p.x/6|0,p.y/5|0,Math.round(p.vy/1.2),Math.round(p.vx/1.9),p.ground,p.held,mv?(t%P.PERIOD)/15|0:0].join();
    let i=ids.get(k);if(i===undefined){i=nodes.length;ids.set(k,i);nodes.push([p,t]);back.push([]);}return i;};
  for(const c of [d.start,...d.lamps])add(P.newPlayer(c),0);
  for(let i=0;i<nodes.length;i++)for(const inp of inputs){
    const p={...nodes[i][0]};let t=nodes[i][1],dead=false;const got=[];
    for(let f=0;f<6&&!dead;f++){t++;dead=P.stepPlayer(L,p,inp,t)==='dead';
      if(!dead)goals.forEach(([n,c],g)=>{if((n!=='exit'||p.ground)&&Math.abs(p.x+5-c[0]*16-8)<10&&Math.abs(p.y+7-c[1]*16-8)<13)got.push(g);});}
    for(const g of got)touch[g].push(i);
    if(!dead){back[add(p,t)].push(i);alive[i]=(alive[i]||0)+1;}
  }
  // States where every future dies within moments are fine: Pim respawns at a lamp.
  const doomed=new Uint8Array(nodes.length),dq=[];nodes.forEach((_,i)=>{if(!alive[i]){doomed[i]=1;dq.push(i);}});
  while(dq.length)for(const j of back[dq.pop()])if(!--alive[j]){doomed[j]=1;dq.push(j);}
  goals.forEach(([n,c],g)=>{
    if(!touch[g].length){out.push('unreachable '+n+' '+c);return;}
    const ok=new Uint8Array(nodes.length),q=[...touch[g]];for(const i of q)ok[i]=1;
    while(q.length)for(const j of back[q.pop()])if(!ok[j]){ok[j]=1;q.push(j);}
    const stuck=new Set();nodes.forEach(([p],i)=>{if(!ok[i]&&!doomed[i]&&p.ground)stuck.add((p.x/16|0)+','+(p.y/16|0));});
    if(stuck.size)out.push(n+' unreachable from '+[...stuck].slice(0,6).join(' '));
  });
  // Vault treasure: best-first search from the pod with a full tank.
  if(d.vault&&!d.pods.some(c=>fly(L,c,d.chest)))out.push('vault needs more fuel than a pod holds');
  const at=c=>P.tileAt(L,...c);
  for(const c of [...d.flies,...d.gems,...d.lamps,...d.pods||[],d.start,d.exit,d.chest,...(d.warp?[d.warp]:[])])if(at(c))out.push('blocked cell '+c);
  for(const c of [...d.lamps,d.start,d.exit,d.chest,...(d.warp?[d.warp]:[])]){const k=P.tileAt(L,c[0],c[1]+1);if(k<1||k>2)out.push('floating '+c);}
  for(const f of d.foes||[]){if(f[0]==='moth')continue;const r=f[0]==='vine'?0:f[3];
    for(let x=f[1]-r;x<=f[1]+r;x++)if(at([x,f[2]])||P.tileAt(L,x,f[2]+1)!==1)out.push('bad foe path '+f+' at x='+x);}
  return [out,nodes.length];
}
const only=process.argv[2]===undefined?-1:+process.argv[2];
if(only<=0){const d=LEVELS.TUTORIAL,L=P.buildLevel(d),pod=d.pods[0],far=d.lamps[3];
  const ok=fly(L,d.start,pod,0)&&fly(L,pod,far)&&fly(L,far,d.flies[0],0)&&fly(L,d.flies[0],d.exit,0);if(!ok)bad++;console.log(0,d.name,ok?'OK':'CANNOT FINISH');}
LEVELS.forEach((d,n)=>{if(only>=0&&only!==n+1)return;const [out,size]=check(d);if(out.length)bad++;console.log(n+1,d.name,size+' states',out.length?out:'OK');});
process.exit(bad?1:0);
