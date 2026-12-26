// Pure movement rules, shared by the game and tools/check-levels.js
const T=16, PW=10, PH=14, PERIOD=240;
const FUEL=240, RUN=1.9, GRAV=.28, JUMP=-5.5, BOUNCE=-7.6;
function buildLevel(d){
  const g=new Uint8Array(d.w*d.h), up=new Uint8Array(d.w*d.h);
  const put=(a,v,x,y,w=1,h=1)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)if(i>=0&&j>=0&&i<d.w&&j<d.h)a[j*d.w+i]=v};
  for(const s of d.solids||[])put(g,1,...s);
  for(const s of d.air||[])put(g,0,...s);
  for(const s of d.fake||[])put(g,5,...s);
  for(const s of d.plats||[])put(g,2,...s);
  for(const s of d.thorns||[])put(g,3,...s);
  for(const s of d.springs||[])put(g,4,...s);
  for(const s of d.updrafts||[])put(up,1,...s);
  return {d,w:d.w,h:d.h,g,up,movers:d.movers||[]};
}
function tileAt(L,x,y){ if(x<0||x>=L.w)return 1; if(y<0||y>=L.h)return 0; return L.g[y*L.w+x]; }
function moverAt(m,t){ const k=(1-Math.cos(t/PERIOD*2*Math.PI))/2; return {x:(m[0]+m[3]*k)*T,y:(m[1]+m[4]*k)*T,w:m[2]*T}; }
function newPlayer(c){ return {x:c[0]*T+3,y:c[1]*T+2,vx:0,vy:0,ground:false,on:-1,coyote:0,buf:0,held:false,cut:false,glide:false,fuel:0,flying:false}; }
function hitsSolid(L,x,y){
  for(let j=Math.floor(y/T);j<=Math.floor((y+PH-.01)/T);j++)
    for(let i=Math.floor(x/T);i<=Math.floor((x+PW-.01)/T);i++) if(tileAt(L,i,j)===1)return true;
  return false;
}
// Returns '', 'jump', 'drop', 'bounce' or 'dead'
function stepPlayer(L,p,inp,t){
  let ev='';
  if(p.on>=0){const a=moverAt(L.movers[p.on],t-1),b=moverAt(L.movers[p.on],t);
    if(!hitsSolid(L,p.x+b.x-a.x,p.y))p.x+=b.x-a.x; p.y=b.y-PH;}
  const want=((inp.right?1:0)-(inp.left?1:0))*RUN, acc=p.ground?.32:.22;
  p.vx+=Math.max(-acc,Math.min(acc,want-p.vx));
  if(inp.jump&&!p.held&&!p.ground&&!p.coyote&&p.fuel>0)p.flying=true;
  if(!inp.jump||p.fuel<=0||p.ground)p.flying=false;
  p.buf=inp.jump&&!p.held?7:Math.max(0,p.buf-1); p.held=!!inp.jump;
  p.coyote=p.ground?6:Math.max(0,p.coyote-1);
  if(p.buf&&p.coyote){p.vy=JUMP;p.buf=p.coyote=0;p.cut=true;ev='jump';}
  if(p.cut&&!inp.jump&&p.vy<-2){p.vy*=.5;p.cut=false;}
  // Down drops through a thin ledge, but only if no solid rock is underfoot
  if(inp.down&&p.ground&&p.on<0){const ty=Math.floor((p.y+PH+1)/T),a=tileAt(L,Math.floor(p.x/T),ty),b=tileAt(L,Math.floor((p.x+PW-.01)/T),ty);
    if(a!==1&&b!==1&&(a===2||b===2)){p.y+=1;p.coyote=p.buf=0;ev='drop';}}
  p.vy=Math.min(6,p.vy+GRAV);
  p.glide=!!inp.jump&&p.vy>0&&!p.ground;
  const cx=Math.floor((p.x+PW/2)/T), cy=Math.floor((p.y+PH/2)/T);
  if(inp.jump&&cx>=0&&cx<L.w&&cy>=0&&cy<L.h&&L.up[cy*L.w+cx]){p.glide=true;p.vy=Math.max(p.vy-.65,Math.min(p.vy,-1.7));}
  else if(p.flying){p.fuel--;p.vy=Math.max(p.vy-.75,Math.min(p.vy,-1.8));}
  else if(p.glide)p.vy=Math.min(p.vy,.9);
  // horizontal
  let nx=p.x+p.vx;
  if(hitsSolid(L,nx,p.y)){ nx=p.vx>0?Math.floor((nx+PW)/T)*T-PW:Math.floor(nx/T+1)*T; p.vx=0; if(hitsSolid(L,nx,p.y))nx=p.x; }
  p.x=nx;
  // vertical
  const bot=p.y+PH; let ny=p.y+p.vy; p.ground=false; p.on=-1;
  if(p.vy>=0){
    const ty=Math.floor((ny+PH)/T), top=ty*T;
    if(bot<=top+.01)for(let i=Math.floor(p.x/T);i<=Math.floor((p.x+PW-.01)/T);i++){
      const k=tileAt(L,i,ty); if(k===1||k===2){ny=top-PH;p.ground=true;p.vy=0;break;}}
    if(!p.ground&&hitsSolid(L,p.x,ny)){ny=Math.floor((ny+PH)/T)*T-PH;p.vy=0;p.ground=true;}
    if(!p.ground)for(let m=0;m<L.movers.length;m++){
      const a=moverAt(L.movers[m],t-1),b=moverAt(L.movers[m],t);
      if(p.x+PW>b.x&&p.x<b.x+b.w&&bot<=a.y+2&&ny+PH>=b.y-.5){ny=b.y-PH;p.ground=true;p.on=m;p.vy=0;break;}}
  }else if(hitsSolid(L,p.x,ny)){ny=Math.floor(ny/T+1)*T;p.vy=0;}
  if(ny<0){ny=0;p.vy=Math.max(0,p.vy);}
  p.y=ny;
  if(p.y>L.h*T+8)return 'dead';
  for(let j=Math.floor(p.y/T);j<=Math.floor((p.y+PH-.01)/T);j++)for(let i=Math.floor((p.x+2)/T);i<=Math.floor((p.x+PW-2)/T);i++){
    const k=tileAt(L,i,j);
    if(k===3&&p.y+PH>j*T+7)return 'dead';
    if(k===4&&p.vy>=0&&p.y+PH>j*T+7){p.vy=BOUNCE;p.cut=false;p.ground=false;p.on=-1;ev='bounce';}
  }
  return ev;
}
if(typeof module!=='undefined')module.exports={T,FUEL,PW,PH,PERIOD,buildLevel,newPlayer,stepPlayer,tileAt,moverAt};
