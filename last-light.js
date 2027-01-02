'use strict';
// 風港 · 第五聲. Serializable harbour state and open-water simulation.
// All audio cues have a second (visible) source of feedback.
const LastLight=(()=>{
 const {PI,sin,cos,atan2,sqrt,min,max,hypot,abs,exp}=Math,TAU=2*PI;
 const clamp=(n,l=0,h=1)=>min(h,max(l,n)),lerp=(a,b,t)=>a+(b-a)*t;
 const length=(s,c)=>hypot(c.x-s.x,c.y-s.y),direction=(s,c)=>atan2(c.y-s.y,c.x-s.x);
 function memory(rehearsal=false){
  const key='windport:last-light:1'+(rehearsal==='story'?':story':rehearsal===true?':rehearsal':'');
  let bag={};
  try{bag=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{}
  const flags=['talked','letter','wall','bell','sailed','whale','rescued','dawn','played','mute'];
  const data={};for(let k of flags)data[k]=bag[k]===true;
  if(data.dawn)data.bell=true;
  if(data.bell&&bag.route&&typeof bag.route==='object')data.route=bag.route;
  function save(patch={}){
   Object.assign(data,patch);
   try{localStorage.setItem(key,JSON.stringify(data));return true}catch{return false}
  }
  function replay(){save({talked:false,letter:false,wall:false,bell:false,dawn:false,sailed:false,route:null})}
  return {data,save,replay}
 }
 function code(){
  const notes=[],pattern=[0,0,0,1],gate=.425;
  let at=null,restart=false,ended=false,tries=0;
  function start(clock){
   if(at!==null||ended)return false;
   if(restart){notes.length=0;restart=false}
   at=clock;return true
  }
  function finish(clock){
   if(at===null)return;
   const long=Number(clock-at>=gate);at=null;notes.push(long);
   if(notes.length===4){
    ended=notes.every((v,i)=>v===pattern[i]);
    if(!ended){restart=true;tries++}
   }
   return {long,ended,restart,tries}
  }
  return {notes,pattern,start,finish,get progress(){return at},fraction:clock=>at==null?0:clamp((clock-at)/gate),
   cancel(){at=null},reset(){at=null;restart=false;ended=false;notes.length=0},get ended(){return ended}}
 }
 // Relief chart in chart units. Each outcrop has concentric depth lines.
 // Navigation and drawing use the same irregular coastline function.
 const W=1900,H=1160,light={x:1718,y:181},haven={x:143,y:969};
 const whale={x:861,y:161},wreck={x:1346,y:982};
 const banks=[
  [28,1000,126,150,1],[130,1144,175,90,4],[-22,769,108,145,7],
  [130,66,175,184,2], [89,231,115,85,6],[8,406,109,166,11],
  [440,363,136,239,7],[422,542,95,115,13],[498,154,93,77,5],
  [525,1021,161,209,14],[659,1081,114,170,1],[575,892,91,98,9],
  [884,618,139,179,2],[982,649,94,128,17],[842,443,80,72,9],
  [1118,0,185,147,8],[1188,112,108,140,16],[1233,217,63,68,6],
  [1438,582,93,146,21],[1491,659,77,74,14],[1390,475,67,78,5],
  [1852,1028,181,228,5],[1682,1084,170,100,4],
  [1718,180,84,71,2],[1822,106,174,100,10],[1898,239,70,157,5],
  [1860,595,71,126,4],[98,578,32,39,5],[635,371,26,42,4],
  [344,959,35,27,11],[1083,887,51,32,4],[1040,962,31,22,22],
  [895,847,26,29,21],[1502,790,30,29,7],[1222,494,32,37,12],
  [1328,361,22,21,16],[1542,190,24,38,20],[1600,121,20,21,18],
  [700,45,46,34,21],[721,117,21,27,6],[317,209,35,44,5]
 ].map(([x,y,w,h,k])=>({x,y,w,h,k}));
 // A quieter northern passage, two narrow tidal races and a longer
 // southern route. A signal makes the nearest current go slack.
 const races=[{x:521,y:731,r:132,k:-1},{x:1049,y:339,r:167,k:1},{x:1240,y:716,r:128,k:-1},{x:1567,y:390,r:127,k:1}];
 function edge(b,a){
  return .94+.084*sin(3*a+b.k)+.059*sin(5*a-b.k*4)+.035*cos(9*a+b.k*7)+.02*sin(15*a+1)+.012*cos(25*a+b.k)
 }
 function clearance(x,y,b){
  const u=(x-b.x)/b.w,v=(y-b.y)/b.h;
  return (hypot(u,v)-edge(b,atan2(v,u)))*min(b.w,b.h)
 }
 function open(x,y,r=15){
  return x>=37&&y>=40&&x<=W-37&&y<=H-40&&!banks.some(b=>abs(x-b.x)<1.3*b.w+r*2&&abs(y-b.y)<1.3*b.h+r*2&&clearance(x,y,b)<r)
 }
 const origin={x:241,y:909,a:-.74};
 function voyage(flags,callbacks={}){
  let prior=flags.route,place=prior&&Number.isFinite(prior.x)&&Number.isFinite(prior.y)&&open(prior.x,prior.y,14)?prior:origin;
  const ship={x:place.x,y:place.y,a:Number.isFinite(place.a)?place.a:origin.a,vx:0,vy:0,heel:0};
  const log=[],wakes=[],pings=[],flows=races.map(r=>({...r,until:-1}));
  let finished=false,paused=false,clock=0,ready=-1,hit=-9,warning=-8,drift=-6,nearby='',arrive=0;
  let helm=null,history=0,thrust=0,lampUntil=-3,flare=-4,reply=-5,lastHint=-8;
  let found=!!prior?.found,towed=!!prior?.towed,met=!!prior?.met;
  let title='',until=0,priority=0;
  // Independently steered escorts. Keep their poses in the voyage save,
  // so stopping or reopening the chart never places them on the red sail.
  function companion(state,home,angle){
   if(state&&[state.x,state.y,state.a].every(Number.isFinite)&&open(state.x,state.y,12))
    return {x:state.x,y:state.y,a:state.a,dive:Number.isFinite(state.dive)?clamp(state.dive):0};
   return {x:home.x,y:home.y,a:angle,dive:0}
  }
  const mail=companion(prior?.mail,wreck,-.41),fin=companion(prior?.fin,whale,.04);
  function clearBody(p,a,swim){
   const r=swim?20:17,dx=cos(a),dy=sin(a);
   return open(p.x,p.y,r)&&open(p.x+dx*(swim?30:21),p.y+dy*(swim?30:21),r-4)
      &&open(p.x-dx*(swim?44:20),p.y-dy*(swim?44:20),r-5)
  }
  function advance(p,leader,swim,dt){
   const range=length(p,leader),gap=swim?139:113,limit=swim?111:85;
   const aim=direction(p,leader),bend=atan2(sin(aim-p.a),cos(aim-p.a));
   const speed=clamp((range-gap)*6.9,-184,205);
   const step=speed*dt,heading=p.a+bend*(1-exp(-dt*5.4));
   const bank=swim?.13*sin(clock*1.5):0;
   // Slide the companion along the nearest open tangent on a bend.
   // Probe the prow and stern as well as the centre before committing.
   let moved=false;
   for(const turn of [0,.36,-.36,.76,-.76,1.19,-1.19,1.58,-1.58]){
    const vx=cos(aim+turn+bank),vy=sin(aim+turn+bank);
    const v={x:p.x+vx*step,y:p.y+vy*step};
    const a=heading+turn*min(1,dt*5);
    if((!swim&&length(v,ship)<limit)||!clearBody(v,a,swim))continue;
    p.x=v.x;p.y=v.y;p.a=a;moved=true;break
   }
   if(swim){
    // The whale dives behind the school, then takes the actual wake
    // through narrow reefs instead of cutting a corner over an island.
    const hidden=(!moved||range>197||range<94||length(p,ship)<101||!clearBody(p,p.a,true));
    p.dive=clamp(p.dive+dt*(hidden?4.5:-2));
    if(p.dive===1&&(!moved||range>197||range<94)){
     for(let j=log.length-1;j>=0;j--){
      const v=log[j],d=length(v,leader);
      if(d>112&&d<178&&length(v,ship)>111&&clearBody(v,v.a,true)){
       Object.assign(p,v);break
      }
     }
    }
   }
  }
  // A save from a previous build has no escort poses. Re-form the convoy
  // in nearby open water only in this migration case.
  function formUp(p,leader,swim){
   for(let i=0;i<32;i++){
    const a=leader.a+(i%2?-1:1)*Math.ceil(i/2)*PI/16,d=swim?138:114;
    const q={x:leader.x-cos(a)*d,y:leader.y-sin(a)*d,a};
    if(length(q,ship)>96&&clearBody(q,a,swim)){Object.assign(p,q);return}
   }
  }
  if(towed&&!prior?.mail)formUp(mail,ship,false);
  if(found&&!prior?.fin)formUp(fin,towed?mail:ship,true);
  function signal(id,arg){callbacks.effect?.(id,arg)}
  function say(message,sec=3.9,rank=0){
   if(rank<priority&&until>clock)return;
   title=message;until=clock+sec;priority=rank;callbacks.hint?.(message)
  }
  function chart(){return {x:ship.x,y:ship.y,a:ship.a,met,found,towed,mail:towed?{...mail}:null,fin:found?{...fin}:null}}
  function save(){callbacks.checkpoint?.(chart())}
  function ping(){
   if(finished||paused||clock<ready)return false;
   ready=clock+1.86;
   pings.push({t:clock,x:ship.x,y:ship.y,r:0});
   signal('chime');
   // Within the lighthouse cove, one reply brings her home.
   if(length(ship,light)<229){
    finished=true;arrive=clock;helm=null;signal('arrive',{found,towed});
    say('這一次，第五聲就在耳邊。',5,9);return true
   }
   for(const r of flows)if(length(r,ship)<r.r+206){
    r.until=clock+5.8;drift=clock;
   }
   if(!found&&length(ship,whale)<125){
    found=true;fin.dive=.7;fin.a=direction(fin,ship);flare=clock;signal('whale');say('白鯨翻了個身，替我們壓住了浪。',4.1,4)
   }else if(!towed&&length(ship,wreck)<142){
    towed=true;flare=clock;signal('rescue');say('霧裡還有一艘郵船。她看見紅帆，跟上來了。',4.3,4)
   }else if(clock-drift<.05){
    say('潮眼平了。趁水面安靜時穿過去。',3,2)
   }else if(clock-lastHint>5.8){
    say('遠處傳來回音。金色的波紋指向燈塔。',3.1);lastHint=clock
   }
   reply=clock+.52;lampUntil=clock+4.5;save();return true
  }
  function steer(x,y){
   if(finished||paused)return;
   helm=x==null?null:{x:clamp(x,33,W-33),y:clamp(y,34,H-34)}
  }
  function step(dt,dx,dy){
   if(paused)return;
   const old=clock;clock+=dt;
   for(const ping of pings)ping.r=(clock-ping.t)*341;
   while(pings.length&&pings[0].r>860)pings.shift();
   while(wakes.length&&clock-wakes[0].t>3.6)wakes.shift();
   if(old<reply&&clock>=reply)signal('echo',Math.cos(direction(ship,light)));
   if(finished){ship.heel*=exp(-dt*4);return}
   const input=hypot(dx,dy);
   if(input>.015)helm=null;
   let desired=ship.a,drive=clamp(input);
   if(helm){
    const d=length(ship,helm);
    if(d<=17){helm=null;drive=0}
    else{desired=direction(ship,helm);drive=clamp((d-11)/56,.22,1)}
   }else if(input>.015)desired=atan2(dy,dx);
   const err=atan2(sin(desired-ship.a),cos(desired-ship.a));
   ship.a+=clamp(err*(1-exp(-dt*7.6)),-4.68*dt,4.68*dt);
   ship.heel+=(clamp(err,-1,1)-ship.heel)*(1-exp(-dt*5));
   thrust=drive*max(.06,cos(err));
   let vx=cos(ship.a)*thrust*163,vy=sin(ship.a)*thrust*163,blocked=false;
   for(const b of flows){
    if(b.until>clock||found)continue;
    const dx=ship.x-b.x,dy=ship.y-b.y,d=hypot(dx,dy),u=clamp((b.r-d)/(.68*b.r));
    if(!u)continue;
    blocked=true;
    const spin=167*b.k*u/(d+11);
    vx=vx*(1-u*.89)-dy*spin-.54*dx*u;
    vy=vy*(1-u*.89)+dx*spin-.54*dy*u
   }
   const k=1-exp(-dt*(drive>0?6.4:9.6));
   ship.vx+=(vx-ship.vx)*k;ship.vy+=(vy-ship.vy)*k;
   let x=ship.x+ship.vx*dt,y=ship.y+ship.vy*dt;
   // Come alongside the postal boat. Preserve tangential velocity if
   // sailing past. A tap on the boat itself stops one hull length away.
   const mx=x-mail.x,my=y-mail.y,dist=hypot(mx,my);
   if(dist<84){
    const ux=dist>.01?mx/dist:cos(ship.a),uy=dist>.01?my/dist:sin(ship.a);
    x=mail.x+ux*84;y=mail.y+uy*84;
    const inward=min(0,ux*ship.vx+uy*ship.vy);
    ship.vx-=inward*ux;ship.vy-=inward*uy;
    if(helm&&length(helm,mail)<85)helm=null
   }
   if(!found&&helm&&length(helm,whale)<60&&length(ship,whale)<107){
    helm=null;ship.vx*=.15;ship.vy*=.15
   }
   if(open(x,y)){ship.x=x;ship.y=y}
   else{
    if(open(x,ship.y)){ship.x=x;ship.vy*=.3}else if(open(ship.x,y)){ship.y=y;ship.vx*=.3}
    else{ship.vx*=.02;ship.vy*=.02}
    helm=null;
    if(clock-hit>1.6){signal('hull');hit=clock}
    if(clock-warning>4.6){say('船底擦到淺灘了。沿著亮色的水線繞開。',2.7);warning=clock}
   }
   const speed=hypot(ship.vx,ship.vy);
   if(!wakes.length||length(ship,wakes[wakes.length-1])>4.5)wakes.push({x:ship.x,y:ship.y,t:clock,a:ship.a,speed});
   if(!log.length||length(ship,log[log.length-1])>8){
    log.push({x:ship.x,y:ship.y,a:ship.a});
    if(log.length>128)log.shift()
   }
   if(towed)advance(mail,ship,false,dt);
   if(found)advance(fin,towed?mail:ship,true,dt);
   if(clock-history>2.5&&speed>5){save();history=clock}
   const near=length(ship,light)<229?'light':!found&&length(ship,whale)<122?'whale':!towed&&length(ship,wreck)<140?'wreck':blocked?'whirl':'';
   if(near!==nearby){
    if(nearby&&priority>=3&&clock-flare>1.2){priority=0;until=clock}
    nearby=near;
    if(near==='light'){met=true;say('燈塔就在眼前。再敲一聲，讓她知道你來了。',5,6)}
    if(near==='whale')say('有東西在船底輕輕地唱。試著回牠一聲。',4.2,4);
    if(near==='wreck')say('一盞船燈在求救。用鐘聲帶它出霧。',4.3,4);
    if(near==='whirl')say('船被潮眼拉住了，敲鐘讓水流平靜。',4,3)
   }
  }
  function tick(dt,x=0,y=0){
   const n=Math.ceil(min(.4,dt)*80);
   for(let j=0;j<n;j++)step(min(.4,dt)/n,x,y)
  }
  function pause(value){paused=value;helm=null;if(value&&!finished)save()}
  say(prior?'航跡還在。向燈塔回一聲，就能讓她看見你。':'往東北尋找燈塔。敲鐘能平息急流，也能聽見回音。',5.3);
  return {ship,mail,fin,log,wakes,pings,flows,tick,ping,steer,chart,save,pause,get helm(){return helm},get finished(){return finished},
   get paused(){return paused},get t(){return clock},get message(){return until>clock?title:''},
   get towed(){return towed},get whale(){return found},get near(){return nearby},get hit(){return clock-hit},
   get cool(){return clamp((ready-clock)/1.86)},get lit(){return lampUntil-clock},get flash(){return clock-flare},
   get arrival(){return finished?clock-arrive:-1},get echo(){return clock-reply}}
 }
 return {W,H,light,haven,whale,wreck,memory,banks,edge,open,code,voyage}
})();
