'use strict';
(()=>{
const $=s=>document.getElementById(s),{abs,min,max,hypot,exp,sin,cos,atan2,PI}=Math;
const clamp=(n,a=0,b=1)=>min(b,max(a,n)),smooth=(x,y,d)=>x+(y-x)*(1-exp(-d));
const opt=new URLSearchParams(location.search),touch=matchMedia('(pointer:coarse)').matches;
let can=$('harbour'),gl,render,usingGL,models={},mdl,m,loadNo=0,keyset=new Set(),contacts=new Map(),pad=[0,0],ready=false;
let t=0,last=0,zoom=1,aim=1,yaw=0,tilt=0,inspect=false,heading=0,start=0,tip=0,deadline=0,near=-1,story=0,info=false,voice;
let trip=[],mission=-1,prevX,prevY,nextBell=-99,reply=-99,letter=false,heard=false,answer=-99,dbl=0;
const p={x:700,y:710,t:0,heading:.83,speed:0,phase:0,aim:.81,turn:0,watch:0,lookUp:0,run:0,stride:.57,detail:0,stop:1,motion:0,bell:0,wave:0,flash:0};
const b={x:836,y:470.5,w:1672,h:941,c:1,s:0,ct:1,st:0};
function fail(){
 $('wait').hidden=false;$('wait').innerHTML='<div>風港<span>素材載入未完成，請確認連線。</span><br><button>重新載入</button></div>';
 $('wait').querySelector('button').onclick=()=>location.reload()
}
function resize(){
 let ratio=min(devicePixelRatio||1,2,Math.sqrt((usingGL?3830000:1780000)/(innerWidth*innerHeight)));
 can.width=Math.round(innerWidth*ratio);can.height=Math.round(innerHeight*ratio);
 lens(1)
}
function software(){
 if(gl||!can.getContext('2d')){
  let node=can.cloneNode(false);can.replaceWith(node);can=node
 }
 gl=null;usingGL=false;render=Harbor.cpu(can);resize()
}
try{
 if(opt.get('mode')!=='compat')gl=can.getContext('webgl2',{alpha:false,antialias:true,preserveDrawingBuffer:true});
 if(gl){
  render=Harbor.gpu(can,gl);usingGL=true;
  can.addEventListener('webglcontextlost',ev=>{ev.preventDefault();software()},{once:true})
 }else software()
}catch(e){console.warn('使用相容顯示',e);software()}
function lens(dt){
 if(!m)return;
 // Frame the full silhouette (including the scarf) and reserve space for
 // the return button. The inspection pose is separate from the game state.
 const aspect=innerWidth/innerHeight,k=dt*10,viewH=min(941,1672/aspect);
 const avail=clamp(.872-78/innerHeight,.56,.773);
 const fit=min(viewH*aspect/482,viewH*avail/(1.108*m.height));
 const limit=clamp(710+1225*min(0,fit-1),440,787);
 const viewerY=clamp(p.y,420,limit),viewerScale=Harbor.sOf(viewerY);
 const viewerX=clamp(p.x,247*viewerScale,1672-247*viewerScale);
 const tx=inspect?max(1,fit/viewerScale):aim;
 zoom=smooth(zoom,tx,k);
 const a=p.detail*p.detail*(3-2*p.detail);
 const sx=p.x+(viewerX-p.x)*a,sy=p.y+(viewerY-p.y)*a;
 b.subject=a>0?{...p,x:sx,y:sy}:p;
 const pan=yaw*(1-a),elev=tilt*(1-a);
 b.c=cos(pan);b.s=sin(pan);b.ct=cos(elev);b.st=sin(elev);
 const margin=abs(pan)*1.87+abs(elev)*2.75;
 b.h=viewH/(zoom+margin);b.w=b.h*aspect;
 let shift=(1-a)*clamp(1-(zoom-1)*1.42),z=Harbor.sOf(sy);
 let fx=sx+shift*(836-m.home[0]),fy=sy-m.height*z*(.5+.019*a)+b.h*.039*a;
 fy+=shift*(470.5-m.home[1]+m.height*.5);
 if(aspect<1.18)fx=sx+shift*min(97,b.w*.095);
 let q=Harbor.project(fx,fy,Harbor.ground(sy)+75,b);
 let dw=max(0,(1672-b.w)*.5),dh=max(0,(941-b.h)*.5);
 const left=b.w*.5+min(dw,1200*abs(pan)),top=b.h*.5+min(dh,1450*abs(elev));
 b.x=clamp(q[0],left,1672-left);b.y=clamp(q[1],top,941-top);
}
function base(){
 [p.x,p.y]=m.home;Object.assign(p,{heading:1.05,aim:1.05,speed:0,phase:0,turn:0,gazeLead:0,greetStart:-99,greeting:0,watch:-.416,lookUp:-.048,run:0,stride:.57,detail:0,stop:1,motion:0});
 trip=[];mission=-1;aim=zoom=1;yaw=tilt=0;near=-1;
 deadline=0;tip=0;inspect=false;setLook();clearKeys();lens(1)
}
async function switchTo(id){
 if(ready&&mdl.which===id)return;
 let n=++loadNo;ready=false;clearKeys();$('wait').hidden=false;
 let prev=mdl,show=inspect,oldHeading=p.heading,locationId=near;
 try{
  let cur=await(models[id]||=Harbor.build(id,usingGL));
  if(n!==loadNo)return;
  mdl=cur;m=mdl.m;document.body.classList.toggle('doll',!!m.ink);
  document.title='風港 '+id+'｜'+(m.ink?'微縮紅帆':'手繪暮潮');
  for(const i of ['A','C'])$(i).setAttribute('aria-pressed',String(id===i));
  let url=new URL(location.href);url.searchParams.set('art',id);
  history.replaceState(null,'',url);
  base();
  if(prev&&locationId>=0){[p.x,p.y]=m.spots[locationId];face(locationId)}
  if(show){heading=1.05;p.aim=p.heading=oldHeading;inspect=true;setLook()}
  resize();ready=true;last=performance.now();tip=prev?0:t+3.6;
  $('tips').textContent=touch?'點碼頭走動　滑動移動　雙指縮放':'點地面或用 WASD 走動　 E 互動　 V 近看　 H 隱藏介面';
  $('wait').hidden=true;can.focus({preventScroll:true})
 }catch(e){console.error(e);fail()}
}
function clearKeys(){keyset.clear();contacts.clear();pad=[0,0];$('pad').hidden=true}
function allowed(x,y){return m.walk.some(r=>Harbor.inside(x,y,r))}
function direct(a,c){
 const n=Math.ceil(hypot(a[0]-c[0],a[1]-c[1])/.85);
 for(let i=1;i<=n;i++)if(!allowed(a[0]+(c[0]-a[0])*i/n,a[1]+(c[1]-a[1])*i/n))return false;
 return true
}
function path(x,y,who=-1){
 let root=[p.x,p.y],end=[x,y],q=[root],vis=new Set(),dest=root,best=Infinity;
 for(let i=0;i<q.length&&i<12000;i++){
  const here=q[i],d=hypot(here[0]-x,here[1]-y);
  if(d<best){best=d;dest=here;if(d<8)break}
  for(const [dx,dy] of [[-10,0],[10,0],[0,-10],[0,10],[10,10],[-10,-10],[-10,10],[10,-10]]){
   let u=here[0]+dx,v=here[1]+dy,h=Math.round(u)*1024+Math.round(v);
   if(vis.has(h))continue;
   if(!allowed(u,v)){vis.add(h);continue}
   if(direct(here,[u,v])){vis.add(h);q.push([u,v,here])}
  }
 }
 if(best>78)return;
 const a=[];if(allowed(x,y)&&direct(dest,end))a.push(end);
 for(let j=dest;j&&j!==root;j=j[2])a.push(j);
 let j=a.length-1,anchor=root;trip=[];mission=who;tip=0;
 while(j>=0){
  let k=0;while(k<j&&!direct(anchor,a[k]))k++;
  trip.push(a[k]);anchor=a[k];j=k-1
 }
}
function where(x,y){
 let a=b.x+(x/innerWidth-.5)*b.w,c=b.y+(y/innerHeight-.5)*b.h;
 let u=a,v=c;
 for(let i=0;i<4;i++){
  let [A,B]=Harbor.project(u,v,Harbor.ground(v),b);u+=a-A;v+=c-B
 }return [u,v]
}
function tap(x,y){
 if(inspect){p.aim+=PI*.25;return}
 let [u,v]=where(x,y);
 if(!$('help').hidden){$('help').hidden=true;return}
 let id=m.spots.findIndex(([x,y,l,top,r,bot])=>u>=l&&u<=r&&v>=top&&v<=bot);
 if(id>=0){
  if(id===near){action();return}
  path(m.spots[id][0],m.spots[id][1],id);return
 }
 if(!allowed(u,v)&&abs(u-p.x)<59&&v<p.y&&v>p.y-m.height*Harbor.sOf(p.y)){look();return}
 path(u,v)
}
function ring(t0,high,len){
 if(!voice)return;
 const tm=voice.currentTime+t0;
 for(let [multiple,amount] of [[1,.095],[2.004,.029],[2.681,.016],[4.067,.009],[5.405,.005]]){
  const g=voice.createGain(),o=voice.createOscillator();o.frequency.value=(high?784:392)*multiple;
  g.gain.setValueAtTime(.00001,tm);g.gain.linearRampToValueAtTime(amount,tm+.006);g.gain.exponentialRampToValueAtTime(.00001,tm+len);
  o.connect(g).connect(voice.destination);o.start(tm);o.stop(tm+len+.04)
 }
}
function unlock(){try{voice||=new(window.AudioContext||window.webkitAudioContext)();if(voice.state==='suspended')voice.resume()}catch{}}
function say(s,l,sec=5){
 const strong=document.createElement('strong');strong.textContent=s;$('note').replaceChildren(strong,document.createTextNode(l));
 deadline=t+sec;tip=0
}
function action(){
 if(near<0||inspect)return;unlock();trip=[];mission=-1;
 const id=near;face(id);
 if(id===0){
  p.greetStart=t;answer=t;
  if(story===0){story=1;say('阿澄','「還記得我們的暗號嗎？你在岸上敲三短一長，我就在海上回你四聲。」',6.5)}
  else if(story===1)say('阿澄','「上回起霧，整座港我只聽得見你的鐘。」');
  else if(story===2){story=3;say('阿澄',letter?'「你也讀到那封信了？那就一起去接她。」':'「剛才還有第五聲。有人在燈塔上等我們。」',6.4)}
  else say('阿澄','「這回你掌舵。我把回家的路，繫在你帽子上了。」')
 }else if(id===1){
  if(t-nextBell<1.65)return;
  nextBell=t;reply=-99;
  if(story===1||story===2){
   for(let h of [0,.31,.62,1.02]){ring(h,false,h>1?3:.77);ring(2.28+h,true,h>1?2.4:.65)}
   ring(4.71,true,3);reply=t+2.28;answer=reply;story=2;say('海面','海風捎回三短一長。過了一會兒，遠處又響了一聲。',6.53)
  }else{ring(0,false,4);answer=t;say('阿沐',story?'「等我們一起回來。」':'船上的阿澄回過頭，朝你招手。')}
 }else if(id===2){
  letter=true;say('未寄出的信','「阿沐，起霧的夜裡，記得數到第五聲。那是我從燈塔敲給你們聽的。」',6.8)
 }else{
  heard=true;ring(.16,true,2);say('風口',story>=2?'第五聲穿過石縫。這一次，你聽出了母親的節拍。':'海風鑽過石縫。帽子上的鈴，竟然朝著山上響了。')
 }
}
function face(id){p.aim=(m.ink?[1.26,.113,-.659,-.38]:[1.17,-.318,-.79,-.26])[id]}
function setLook(){
 $('inspect').setAttribute('aria-pressed',String(inspect));$('leave').hidden=!inspect;
 $('help').hidden=true;trip=[];mission=-1;deadline=0;tip=0
}
function look(){
 if(inspect){p.aim=heading;inspect=false}
 else {heading=p.heading;inspect=true;p.aim=p.heading+atan2(sin(2.74-p.heading),cos(2.74-p.heading))}
 setLook()
}
function move(dt){
 const press=(...keys)=>keys.some(c=>keyset.has(c))?1:0;
 const spin=press('KeyF')-press('KeyQ');
 let dx=press('KeyD','ArrowRight')-press('KeyA','ArrowLeft')+pad[0],dy=press('KeyS','ArrowDown')-press('KeyW','ArrowUp')+pad[1];
 let length=hypot(dx,dy),oldX=p.x,oldY=p.y;
 const sy=sin(.454),worldScale=Harbor.sOf(p.y);
 const meters=m.height/(m.ink?2.29:2.045)*(m.ink?1.18:1.04);
 const sprint=press('ShiftLeft','ShiftRight');
 let active=false;
 p.detail=smooth(p.detail,inspect?1:0,dt*10);
 if(inspect){
  p.aim-=dt*(spin+dx)*2.13;
 }else{
  yaw=clamp(yaw+dt*spin*.077,-.032,.032);
  if(length>.05){
   trip=[];mission=-1;dx/=length;dy=sy*dy/length
  }else if(trip.length){
   const [x,y]=trip[0];dx=x-p.x;dy=y-p.y;let d=max(.001,hypot(dx,dy/sy));
   dx/=d;dy/=d;length=d
  }
  if(length>.05||trip.length){
   let desired=atan2(dx,-dy/sy);
   let error=atan2(sin(desired-p.heading),cos(desired-p.heading));
   // Pivot before setting off on a sharp reversal. Only metres actually
   // covered on the quay advance the animation, including wall slides.
   const pivot=.105+.895*clamp((2.17-abs(error))/1.68);
   const strength=trip.length?1:clamp(length*1.4,.29,1);
   p.motion=smooth(p.motion,(sprint?2.77:1.205)*strength,dt*12.6);
   const stride=dt*p.motion*meters*worldScale*pivot;
   let jump=trip.length?min(length,stride):stride;
   const n=max(1,Math.ceil(jump/3));
   for(let u=0;u<n;u++){
    const x=p.x+dx*jump/n,y=p.y+dy*jump/n;
    if(allowed(x,y)){p.x=x;p.y=y}
    else if(allowed(x,p.y))p.x=x;
    else if(allowed(p.x,y))p.y=y
   }
   const rx=p.x-oldX,rz=(oldY-p.y)/sy,distance=hypot(rx,rz);
   if(distance>.002){
    active=true;tip=0;deadline=0;
    p.aim=atan2(rx,rz);
    p.run=smooth(p.run,sprint,dt*9);
    p.stride=.604+.237*p.run;
    const travel=distance/(meters*worldScale);
    p.phase=(p.phase+PI*travel/p.stride)%(2*PI);
    p.speed=smooth(p.speed,clamp(travel/(dt*.83)),dt*17);
    p.stop=0
   }else p.aim=desired;
   if(trip.length&&(length<=stride+.0001||distance<.00001)){
    trip.shift();if(!trip.length&&mission>=0){face(mission);mission=-1}
   }
  }
 }
 if(!active){
  if(p.stop===0){p.lastSpeed=p.speed;p.lastRun=p.run}
  p.stop=min(1,p.stop+dt/.36);
  const ease=1-p.stop*p.stop*(3-2*p.stop);
  p.speed=(p.lastSpeed||0)*ease;p.run=(p.lastRun||0)*ease;
  p.motion=0
 }
 const delta=atan2(sin(p.aim-p.heading),cos(p.aim-p.heading));
 // Smooth over the seam from -pi to pi. In the model viewer the camera can
 // orbit all the way around without forcing the gaze to chase the pointer.
 const turn=inspect?p.aim-p.heading:delta;
 const change=clamp(turn*(1-exp(-(inspect?17:10.8)*dt)),-dt*(inspect?20:8.15),dt*(inspect?20:8.15));
 p.gazeLead=smooth(p.gazeLead||0,inspect?0:clamp(delta,-.918,.918),dt*16);
 p.heading+=change;
 p.turn=smooth(p.turn,inspect?0:clamp(change/(dt*9.54),-1,1),dt*11);
 let best=1;near=-1;
 for(let i=0;i<m.spots.length;i++){
  let [x,y]=m.spots[i],d=hypot(p.x-x,(p.y-y)*1.17)/[144,133,115,91][i];
  if(d<best){near=i;best=d}
 }
 // Look at the actual point of interest rather than the foot of its hitbox.
 let homeLook=near<0&&!inspect&&hypot(p.x-m.home[0],p.y-m.home[1])<23&&cos(p.heading-1.05)>.96;
 let glance=homeLook?-.416:0,pitch=homeLook?-.048:0;
 if(!inspect&&near>=0&&p.speed<.5){
  const spot=m.spots[near],x=(spot[2]+spot[4])*.5,y=spot[1];
  const bearing=atan2(x-p.x,(p.y-y)/sy+94);
  const off=atan2(sin(p.heading-bearing),cos(p.heading-bearing));
  if(abs(off)<1.71){
   const weight=1-p.speed*2;
   glance=clamp(off,-.465,.465)*weight;
   pitch=[-.065,-.158,.118,.055][near]*weight
  }
 }
 p.watch=smooth(p.watch,glance,dt*6.5);p.lookUp=smooth(p.lookUp,pitch,dt*6.5);
 let show=!inspect&&near>=0&&deadline<=t&&!trip.length&&!info;
 $('act').hidden=!show;
 if(show&&$('act').dataset.spot!==String(near)){
  $('act').dataset.spot=near;let span=document.createElement('span');if(!touch){let k=document.createElement('kbd');k.textContent='E';span.append(k)}
  span.append(m.spots[near][6]);$('act').replaceChildren(span)
 }
 $('note').hidden=deadline<t||inspect;$('tips').style.opacity=tip>t&&near<0?'1':'0'
}
function frame(now){
 requestAnimationFrame(frame);
 if(!ready||document.hidden||now-last<(usingGL?13:29))return;
 const dt=min(.125,(now-last)*.001);last=now;
 // Keep the gait solver at small time steps on slower, software-rendered devices.
 const count=Math.ceil(dt*90),part=dt/count;
 for(let tick=0;tick<count;tick++){t+=part;p.t=t;move(part)}
 let hits=t-nextBell,echo=t-reply;
 p.bell=.074*sin(9*hits)*exp(-1.74*hits);
 p.flash=max(0,1-hits*1.25);
 if(echo>-3&&echo<4)for(let j of [.31,.62,1.02]){
  if(hits>=j){p.bell+=.057*sin(10*(hits-j))*exp(-1.65*(hits-j));p.flash=max(p.flash,1-2*(hits-j))}
 }
 p.wave=clamp(1.64-(t-answer)*.63)*Number(t>=answer);
 if(p.motion>.3||inspect)p.greetStart=-99;
 const elapsed=t-(p.greetStart??-99);
 const armLift=clamp(elapsed/.45)*clamp((1.95-elapsed)/.51);
 p.greeting=armLift*armLift*(3-2*armLift);
 lens(dt);
 try{render(mdl,b.subject||p,b)}catch(e){if(usingGL)software();else{ready=false;console.error(e);fail()}}
}
function hide(){document.body.classList.toggle('clear');$('help').hidden=true;tip=0}
function help(){$('help').hidden=!$('help').hidden;tip=0}
for(let id of ['A','C'])$(id).onclick=()=>switchTo(id);
$('how').onclick=help;$('act').onclick=action;$('inspect').onclick=look;$('leave').onclick=look;
$('restore').onclick=hide;$('hide').onclick=hide;$('home').onclick=()=>{if(ready)base()};
addEventListener('blur',clearKeys);addEventListener('resize',resize);
document.addEventListener('visibilitychange',()=>{clearKeys();last=performance.now()});
addEventListener('keydown',ev=>{
 if(!ready||ev.ctrlKey||ev.altKey||ev.metaKey)return;
 if(ev.target.tagName==='BUTTON'&&['Space','Enter'].includes(ev.code))return;
 if(['ArrowDown','ArrowUp','ArrowRight','ArrowLeft','Space','Slash'].includes(ev.code))ev.preventDefault();
 keyset.add(ev.code);if(ev.repeat)return;
 switch(ev.code){
  case 'KeyV':look();break;case 'KeyR':base();break;case 'KeyE':case 'Space':action();break;
  case 'KeyH':hide();break;case 'Slash':help();break;
  case 'Digit1':switchTo('A');break;case 'Digit2':switchTo('C');break;
  case 'Escape':if(!$('help').hidden)help();else if(inspect)look();else if(document.body.classList.contains('clear'))hide();else base();break
 }
});
addEventListener('keyup',ev=>keyset.delete(ev.code));
addEventListener('wheel',e=>{
 if(!ready||inspect||e.target!==can)return;
 e.preventDefault();aim=clamp(aim*exp(-e.deltaY*.00122),1,2.34)
},{passive:false});
addEventListener('contextmenu',e=>{if(e.target===can)e.preventDefault()});
addEventListener('pointerdown',e=>{
 if(e.target!==can||!ready)return;unlock();can.setPointerCapture(e.pointerId);can.focus({preventScroll:true});
 let x=e.clientX,y=e.clientY;
 contacts.set(e.pointerId,{x,y,x0:x,y0:y,turn:e.button===2||e.shiftKey,moved:false});
 if(contacts.size===2){
  let [a,b]=contacts.values();a.multi=b.multi=true;
  dbl=aim/max(1,hypot(a.x-b.x,a.y-b.y));pad=[0,0];$('pad').hidden=true
 }
});
addEventListener('pointermove',e=>{
 let a=contacts.get(e.pointerId);if(!a||!ready)return;
 const x=e.clientX,y=e.clientY,dx=x-a.x,dy=y-a.y,u=x-a.x0,v=y-a.y0;a.x=x;a.y=y;
 if(hypot(u,v)>6)a.moved=true;
 if(contacts.size===2){
  let [i,j]=contacts.values();if(!inspect)aim=clamp(dbl*hypot(i.x-j.x,i.y-j.y),1,2.34);return
 }
 if(a.multi||!a.moved)return;
 if(inspect){p.aim-=dx*.012;return}
 if(a.turn){yaw=clamp(yaw+dx*.000225,-.032,.032);tilt=clamp(tilt+dy*.00018,-.019,.019);return}
 let k=max(35,hypot(u,v));pad=[u/k,v/k];const d=$('pad');d.hidden=false;d.style.left=a.x0+'px';d.style.top=a.y0+'px';d.firstElementChild.style.transform='translate('+pad[0]*33+'px,'+pad[1]*33+'px)'
});
addEventListener('pointerup',e=>{
 let a=contacts.get(e.pointerId);contacts.delete(e.pointerId);pad=[0,0];$('pad').hidden=true;
 if(ready&&a&&!a.multi&&!a.moved&&!a.turn)tap(e.clientX,e.clientY)
});
addEventListener('pointercancel',clearKeys);
requestAnimationFrame(frame);switchTo(opt.get('art')==='A'?'A':'C')
})();
