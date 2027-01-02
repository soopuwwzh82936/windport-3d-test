'use strict';
// A night chart unfolded on the deck. The coastline, tidal vortices and
// echoes are drawn from the exact data used by the helm and soundings.
function LanternChart(canvas,game){
 const {W,H,light,whale,wreck,banks,edge}=LastLight;
 const {PI,sin,cos,atan2,hypot,min,max,sqrt,abs,exp}=Math,TAU=2*PI;
 const clamp=(n,l=0,h=1)=>min(h,max(l,n)),mix=(a,b,k)=>a+(b-a)*k;
 const paper=document.createElement('canvas'),g=canvas.getContext('2d',{alpha:false});
 let c=paper.getContext('2d'),seed=80525;
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 function stops(gr,...colors){
  for(let i=0;i<colors.length;i++)gr.addColorStop(i/(colors.length-1),colors[i]);return gr
 }
 function ink(fill,line,w=1){
  if(fill){c.fillStyle=fill;c.fill()}
  if(line){c.lineWidth=w;c.strokeStyle=line;c.stroke()}
 }
 function ellipse(x,y,w,h,fill,stroke,r=0,size=1){
  c.beginPath();c.ellipse(x,y,w,h,r,0,TAU);ink(fill,stroke,size)
 }
 function aura(x,y,r,...colors){ellipse(x,y,r,r,stops(c.createRadialGradient(x,y,0,x,y,r),...colors))}
 function brush(x,y,r,w,color){
  c.save();c.translate(x,y);c.scale(1,w/r);
  aura(0,0,r,color,'#d2f6e100');c.restore()
 }
 function line(path,color,width=1){
  c.beginPath();c.moveTo(path[0],path[1]);
  for(let j=2;j<path.length;j+=2)c.lineTo(path[j],path[j+1]);
  ink(null,color,width)
 }
 function form(path,color,outline,width=1){
  if(typeof path==='string'){const shape=new Path2D(path);if(color){c.fillStyle=color;c.fill(shape)}if(outline){c.strokeStyle=outline;c.lineWidth=width;c.stroke(shape)}return}
  c.beginPath();c.moveTo(path[0],path[1]);
  for(let j=2;j<path.length;j+=2)c.lineTo(path[j],path[j+1]);
  c.closePath();ink(color,outline,width)
 }
 function place(x,y,angle=0,s=1){c.save();c.translate(x,y);c.rotate(angle);c.scale(s,s)}
 function rose(x,y,r){
  place(x,y,0,r/108);
  const gold='#f1d59890';
  for(let k of [70,78,88])ellipse(0,0,k,k,null,gold,0,k===78?1.7:.7);
  for(let i=0;i<64;i++){
   c.rotate(TAU/64);line([0,78,0,i%4===0?88:82],gold,1);
   if(i%4)continue;
   let h=i%16===0?105:i%8===0?75:50;
   form([0,-h,8,-11,0,-3,-8,-11],'#153e4999',gold);
   form([0,-h,0,-3,-8,-11],gold)
  }
  ellipse(0,0,13,13,'#27585b',gold);
  ellipse(0,0,7,7,gold);
  c.textAlign='center';c.fillStyle=gold;c.font='italic 23px Georgia';c.fillText('N',0,-111);
  c.restore()
 }
 function evergreen(x,y,s,shade){
  place(x,y,0,s);
  ellipse(1,1,7,2,'#102e3099');
  line([0,-2,0,-14],'#795d44',2);
  for(let i=0;i<4;i++){
   const d=8-i*1.5,h=-3-i*4;
   form([-d,h,-4,h-3,-d+2,h-3,0,h-12,d-2,h-4,d-4,h-4,d,h,0,h+1],shade?'#133e3e':'#204c40');
   form([-.4,h-11,-d,h,-2,h-2,-3,h,1,h-1,-2,h-3],shade?'#446655':'#758451')
  }c.restore()
 }
 function house(x,y,s,roof){
  place(x,y,0,s);
  ellipse(3,1,19,5,'#19302d88');
  form([-13,0,0,-3,12,-1,12,-12,1,-20,-13,-14],'#bf9662');
  form([-13,0,0,-3,0,-13,-13,-12],'#7b543f');
  form([-16,-10,-6,-20,6,-22,-1,-12],roof,'#262d2e',1.3);
  form([-1,-12,6,-22,15,-11,10,-12,6,-17,1,-11],'#834030');
  line([-15,-11,-5,-20,6,-22],'#e0b874');
  c.fillStyle='#ffdfa0';c.fillRect(3,-11,4,5);c.fillRect(-10,-9,5,4);
  aura(2,-8,19,'#ffbc614d','#ffbc6100');c.restore()
 }
 function bake(){
  const hi=1.25;
  paper.width=W*hi;paper.height=H*hi;
  c.scale(hi,hi);c.lineJoin='round';c.lineCap='round';
  c.fillStyle=stops(c.createLinearGradient(0,0,W,H),'#173a43','#1b515b','#164553','#113945','#102e42');
  c.fillRect(0,0,W,H);
  for(let i=0;i<129;i++)brush(rand()*W,rand()*H,30+rand()*250,35+rand()*128,i%3?'#51a79923':'#05162c48');
  for(let j=0;j<W+300;j+=125){
   line([j,0,j-236,H],'#b5dcbe10',1);line([0,j,W,j+156],'#b5dcbe10',1)
  }
  for(let b of banks){
   let size=max(b.w,b.h);
   aura(b.x,b.y,size*2.14,'#60bcb3b8','#38948f6b','#49a39700')
  }
  rose(331,234,112);rose(1646,922,83);
  // Rhumb lines and scattered short strokes are stamped into the wash.
  for(let i=0;i<16;i++){
   const a=i*PI/8;
   line([331+123*cos(a),234+123*sin(a),331+1940*cos(a),234+1940*sin(a)],'#f9d88e1a',1)
  }
  for(let i=0;i<1700;i++){
   let x=rand()*W,y=rand()*H,w=5+rand()*17;
   c.beginPath();c.moveTo(x-w,y);
   c.quadraticCurveTo(x-w*.4,y+4,x,y);c.quadraticCurveTo(x+w*.5,y-4,x+w,y);
   ink(null,i%4?'#78c5b92b':'#e0dea736',.5+rand()*1.4)
  }
  function ring(b,r=0,dy=0){
   const xy=[],n=Math.ceil((b.w+b.h)*.46)+31;
   for(let i=0;i<n;i++){
    let a=i*TAU/n,l=edge(b,a);
    xy.push(b.x+cos(a)*(b.w*l+r),b.y+sin(a)*(b.h*l+r)+dy)
   }
   return xy
  }
  for(const b of banks){
   for(let i=0;i<5;i++){
    let r=11+i*8+i*i*.95;
    form(ring(b,r,3),i===3?'#66bbb118':i<2?'#65c0b623':null,i===0?'#93d2bb99':'#a1d6bf4f',i===0?2:1)
   }
   form(ring(b,3,7),'#8cd7bc66','#a5e3c69e',2)
  }
  for(const b of [...banks].sort((a,b)=>a.y+a.h-b.y-b.h)){
   const hr=min(b.h*.12,17);
   form(ring(b,0,4),'#5b665e','#173f41',2.1);
   form(ring(b,-1,1),'#a8885a','#ebd093',2.8);
   form(ring(b,-2,-3),'#b0ac78','#584e3d',1.5);
   const upper=ring(b,-5,-hr);
   for(let i=1;i<upper.length;i+=2){
    if(upper[i]<b.y-hr)continue;
    const x=upper[i-1],y=upper[i],k=rand();
    form([x,y,x+6,y+hr*.6,x+5,y+hr+2,x+1,y+hr],k<.45?'#76614b':'#c7aa72',null)
   }
   form(upper,stops(c.createLinearGradient(b.x,b.y-b.h,b.x,b.y+b.h),'#a9ae6f','#8d995e','#577556','#3e6553'),'#ebc27d',1.9);
   const small=min(b.w,b.h);
   if(small>41){
    form(ring(b,-small*.25,-hr),'#304e392e','#b7b16d99',1.2);
    form(ring(b,-small*.35,-hr-5),'#79925357','#3d6c5066',1.2)
   }
   const grove=[];
   for(let i=0;i<b.w*b.h/180;i++){
    const a=rand()*TAU,l=rand()**.6*.73;
    const x=b.x+b.w*cos(a)*l,y=b.y+b.h*sin(a)*l-hr;
    if(hypot(x-light.x,y-light.y)<67||hypot(x-128,y-991)<66)continue;
    const q=.4+rand()*.64;
    if(rand()<.48&&small>34)grove.push({x,y,s:q*(small>61?1.27:.89)});
    else{
     ellipse(x,y,6*q,3*q,'#2b4a3c57');ellipse(x-1,y-2,5*q,2*q,i%2?'#b4b56e66':'#355c444a')
    }
   }
   for(let p of grove.sort((a,b)=>a.y-b.y))evergreen(p.x,p.y,p.s,p.x>b.x)
  }
  // Fishers' cottages and the familiar jetty.
  place(91,995,-.36);
  form([0,-15,95,-15,95,15,0,15],'#925636','#302f2b',2);
  for(let i=0;i<94;i+=7)line([i,-13,i,14],'#c39565',2);
  for(let i=11;i<94;i+=26)for(const s of [-1,1])ellipse(i,14*s,4,3,'#bf9558','#48362b');
  c.restore();
  for(let i=0;i<5;i++)house(59+i*17,966+(i%3)*12,.96+rand()*.26,i%2?'#783e34':'#295c59');
  place(light.x,light.y,0,1.12);
  ellipse(4,3,43,12,'#122f3866');
  house(25,0,1.29,'#bd5c3b');house(-24,4,.98,'#794538');
  const stone=stops(c.createLinearGradient(-15,0,15,0),'#816d51','#ffe3a2','#d6bc89','#796955');
  form([-15,5,-8,-53,9,-53,16,5],stone,'#483931',1.6);
  form([-13,-8,12,-17,10,-31,-11,-23],'#ac4532');
  form([-15,-53,-15,-58,15,-58,15,-53],'#774434','#292927');
  form([-11,-58,-11,-74,11,-74,11,-58],'#36505a','#282d2c',2);
  form([-16,-73,0,-86,16,-73],'#ab5338','#2b3530',2);
  line([0,-84,0,-95],'#43372d',2);
  line([-10,-70,-10,-60,-7,-60],'#d7a960',2);
  form([-4,5,-4,-6,0,-9,4,-6,4,5],'#6a382c');
  c.restore();
  // Fine stable grain on the relief print. No screen-space flicker.
  try{
   const data=c.getImageData(0,0,paper.width,paper.height),a=data.data;
   for(let j=0;j<a.length;j+=4){
    let n=(rand()+rand()-1)*12;
    a[j]+=n;a[j+1]+=n;a[j+2]+=n*.8
   }
   c.putImageData(data,0,0)
  }catch{}
  c=g
 }
 function boat(x,y,a,s,other=false){
  place(x,y,a,s);
  ellipse(-4,5,47,16,'#091d28aa');
  const red=other?'#427a7b':'#b04128';
  const hull='M-40 0Q-39-23 9-16Q31-13 48 0Q28 16 8 17Q-37 22-40 0Z';
  form(hull,'#503525','#e8b66d',2);
  form('M-34 0Q-34-18 7-13Q32-10 43 0Q25 11 6 13Q-34 18-34 0Z','#af7441','#1e2926',1.6);
  for(let i=-2;i<3;i++)line([-31,i*4,34-abs(i)*4,i*4],'#674029',.9);
  for(let i=-26;i<32;i+=19)line([i,-11,i,11],'#f9ba69',3);
  form([44,0,3,-20,8,20],null,'#271c1e',1.4);
  line([-35,1,3,-21,7,21,-35,1],'#ecc275',1);
  form('M-21 0 Q-11-14 -3-11 L-6 9Z','#563124');
  const sway=sin(game.t*2.9)*.034-(other?0:game.ship.heel*.33);
  place(-5,0,sway);
  const silk=other?stops(c.createLinearGradient(-12,0,17,0),'#8a612e','#e9b764','#fff0be','#ac6525'):stops(c.createLinearGradient(-12,0,17,0),'#762f26',red,'#ee7040','#922921');
  form('M-8-25 Q16-23 28-2 Q23 22 -9 24 Q8 4 -8-25 Z',silk,'#602426',1.8);
  form('M-8-25 Q21-10 28-2 Q10-25 -8-25Z','#ffb269');
  form('M-6-23 Q2-10 1 20 Q11-9 -6-23Z','#ffca8066');
  for(let i=-1;i<=1;i++)line([i===0?1:-1,i*11,22,i*11-1],'#682820aa',1.2);
  line([-8,-27,-8,26],'#3d221a',3);line([-9,-28,-9,27],'#edc480',1.3);
  line([2,-9,1,9],'#fbd298',1.5);
  form([-8,-21,-32,-25,-22,-20,-38,-17,-8,-15],red,'#f1b56c',.7);
  if(other){form('M0-10 L15-10 L15 10 L0 10Z','#fff1c6','#654433',1.1);line([15,-10,6,0,15,10],'#654433',1.42)}
  c.restore();
  for(const xx of [-31,36]){
   ellipse(xx,0,4.2,4.2,'#ffe188','#723729',1.6);
   aura(xx,0,17,'#ffea93d4','#ffbf5200')
  }
  c.restore()
 }
 function cetacean(x,y,a,s){
  place(x,y,a,s);
  ellipse(4,2,63,21,'#082b3685');
  let tint=stops(c.createLinearGradient(0,-19,0,22),'#548c98','#b4dbc8','#f4e2b4','#8fab9c');
  form('M-42 0Q-9-10 0-17 Q40-28 55-5 Q64 9 42 17 Q16 24-15 9 L-42 4 Q-56 25-70 21 Q-60 9-60 0 Q-72-15-73-18 Q-57-23-42 0Z',tint,'#d4ebcb',1.6);
  form('M-21-9 Q-36-14-24-20 L2-15 Q-4-8-21-9 M-3 12Q-21 31-5 32 L17 17','#8bb9ae','#cde6c4',1.4);
  for(let i=0;i<7;i++)ellipse(19+i*3,-10+sin(i)*3,1.4,1,'#eaffdf');
  ellipse(38,9,2.5,2.5,'#203746');
  form('M11 3Q26-1 29 5 Q20 1 11 3','#fff2cd');
  c.restore()
 }
 function tide(flow,t){
  const {x,y,r,k,until}=flow;
  const calm=game.whale?1:clamp((until-t)*1.26);
  place(x,y);c.scale(k,1);
  c.globalAlpha=.93-.7*calm;
  aura(0,0,r,'#06192c8f','#09345197','#2c9eae00');
  for(let i=0;i<5;i++){
   const a=TAU*i/5+t*(.42+.42*(1-calm));
   for(let m=0;m<3;m++){
    c.beginPath();
    for(let j=0;j<=34;j++){
     const d=(j/34)**.82,h=d*4.28+a+.13*m,rr=r*(1-.84*d-.064*m);
     const x=rr*cos(h),y=rr*sin(h)*.77;
     if(j===0)c.moveTo(x,y);else c.lineTo(x,y)
    }
    ink(null,m===0?'#bdebd5a6':m===1?'#52acacb5':'#b9d8ba69',m===1?3.4:1.4)
   }
   ellipse(cos(a)*r*.62,sin(a)*r*.48,2.6,1.7,'#f5e8aeae',null,a)
  }
  c.globalAlpha=1;
  if(calm){
   c.beginPath();c.arc(0,0,29,-PI*.5,-PI*.5+TAU*(game.whale?1:clamp((until-t)/5.8)));
   ink(null,'#f9d8899f',2.3)
  }
  c.restore()
 }
 const glints=Array.from({length:720},()=>[rand()*W,rand()*H,rand()*6.28,rand()*14+6]).filter(([x,y])=>LastLight.open(x,y,0));
 const view={x:430,y:743,w:0,h:0,s:1};
 function resize(){
  let w=innerWidth,h=innerHeight,ratio=min(2,devicePixelRatio||1,sqrt(2450000/(w*h)));
  canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
  view.s=max(w/W,h/H,min(w/720,h/718,1.58));
  view.w=w/view.s;view.h=h/view.s;
  render(2)
 }
 function world(x,y){return [view.x+(x-innerWidth/2)/view.s,view.y+(y-innerHeight/2)/view.s]}
 function render(dt){
  const t=game.t,S=game.ship;
  let focus=clamp(game.arrival*.64),wi=view.w,he=view.h;
  let tx=clamp(mix(S.x+.129*wi+clamp(S.vx*.44,-41,41),light.x,focus),wi/2,W-wi/2);
  let ty=clamp(mix(S.y-.106*he+clamp(S.vy*.43,-40,40),light.y,focus),he/2,H-he/2);
  view.x=mix(view.x,tx,1-exp(-dt*6));view.y=mix(view.y,ty,1-exp(-dt*6));
  let left=view.x-wi/2,top=view.y-he/2,scale=canvas.width/wi;
  c.setTransform(scale,0,0,scale,-left*scale,-top*scale);
  c.lineCap='round';c.lineJoin='round';
  c.drawImage(paper,0,0,W,H);
  const inView=(x,y,s=200)=>x>left-s&&x<left+wi+s&&y>top-s&&y<top+he+s;
  for(const [x,y,q,w] of glints){
   if(!inView(x,y,12))continue;
   const fx=x+sin(q+t*.6)*6,fy=y+cos(q+.8*t)*3,shine=clamp(sin(t*1.9+q+sin(x))*.5+.26);
   c.globalAlpha=shine*.76;
   line([fx-w*.6,fy,fx,fy-1.62,fx+w*.4,fy],q>4?'#ffdf8c':'#7bccbe',1.4)
  }
  c.globalAlpha=1;
  for(let v of game.flows)if(inView(v.x,v.y))tide(v,t);
  if(!game.whale&&inView(whale.x,whale.y)){
   const visible=clamp(.5+.6*sin(1.32*t));
   c.globalAlpha=.34+.54*visible;
   cetacean(whale.x-19*cos(t*.71),whale.y+12*sin(t*.86),.18*sin(.81*t),.94);c.globalAlpha=1;
   for(let i=0;i<3;i++)ellipse(whale.x,whale.y,70+8*i+4*visible,34+6*i+4*visible,null,'#a4f6d34c',0,1.8)
  }
  if(!game.towed&&inView(wreck.x,wreck.y)){
   boat(wreck.x,wreck.y,-.41+sin(t)*.08,.76,true);
   aura(wreck.x,wreck.y,75+24*sin(2.8*t),'#ffcb6488','#ff975400');
   ellipse(wreck.x,wreck.y,55+sin(t*3)*12,30+sin(t*3)*8,null,'#ffd99e9c',-.27,2)
  }
  const wake=game.wakes;
  for(let s of [-1,1]){
   for(let j=0;j<wake.length-1;j++){
    const pt=wake[j],age=t-pt.t,k=age/3.6;
    if(pt.speed<5)continue;
    let w=(.3+age*.86)*12*s;
    const x=pt.x-sin(pt.a)*w,y=pt.y+cos(pt.a)*w;
    c.globalAlpha=clamp(.96-k)*clamp(pt.speed/82);
    line([x,y,x+cos(pt.a)*6,y+sin(pt.a)*6],'#98d4bc',3.5*(1-k)+.4)
   }
  }c.globalAlpha=1;
  if(game.towed){
   const a=game.mail;
   if(inView(a.x,a.y)){
    const m=hypot(S.x-a.x,S.y-a.y),q=clamp(1-abs(m-112)/81);
    if(q>.05){
     c.globalAlpha=.76*q;
     const u=(S.x-a.x)/m,v=(S.y-a.y)/m;
     line([a.x+u*26,a.y+v*26,(S.x+a.x)/2-v*7,(S.y+a.y)/2+u*7,S.x-u*35,S.y-v*35],'#f3d999a3',1.5);
     c.globalAlpha=1
    }
    boat(a.x,a.y,a.a,.683,true)
   }
  }
  if(game.whale){
   const a=game.fin;
   if(inView(a.x,a.y)&&a.dive<.998){
    c.globalAlpha=(.67+.08*sin(1.9*t))*(1-a.dive);
    cetacean(a.x,a.y,a.a+.057*sin(3*t),.73-.13*a.dive);c.globalAlpha=1
   }
  }
  if(game.helm){
   let {x,y}=game.helm;
   ellipse(x,y,10+3*sin(6*t),7+2*sin(6*t),null,'#ffeaa1c2',0,1.4);
   ellipse(x,y,2,2,'#fff1ad')
  }
  for(let p of game.pings){
   const a=clamp(1-p.r/830);
   for(let r of [p.r-17,p.r-4,p.r]){
    if(r<0)continue;
    c.globalAlpha=a*(r===p.r?.85:.24);
    ellipse(p.x,p.y,r,r,null,'#fce8a8',0,2.4)
   }
   c.globalAlpha=1
  }
  if(game.flash<3)aura(S.x,S.y,127,'#fcd67274','#f3ba6200');
  boat(S.x,S.y,S.a,1);
  // Thin strips of sea fog cross the light. Keep a clear pool around
  // the boat, including when a player relies solely on visual cues.
  for(let k=0;k<18;k++){
   let xx=(k*587+19*t)%(W+600)-300,yy=107+(311*k)%1020;
   if(!inView(xx,yy,346))continue;
   c.globalAlpha=.32*clamp((hypot(xx-S.x,yy-S.y)-32)/220);
   brush(xx,yy,346,44,'#b6d4ccaf');brush(xx+32,yy-14,249,33,'#cde6d574')
  }c.globalAlpha=1;
  const lit=game.finished?1:clamp(game.lit)*.68+.13;
  if(inView(light.x,light.y,350)){
   place(light.x,light.y-73,t*.78+.24);
   const beam=stops(c.createLinearGradient(0,0,495,0),'#ffe993ad','#fbe2a24a','#f6d98b00');
   c.globalAlpha=lit;form([0,0,493,80,495,-80],beam);
   c.restore();aura(light.x,light.y-73,92*lit+15,'#fff4ada9','#ffbd5260','#ffa83800');
   ellipse(light.x,light.y-73,8,7,'#fff9cb')
  }
  // A directional return wave is not a path or an auto-pilot.
  if(game.echo>=0&&game.echo<3.75&&!game.finished){
   const a=atan2(light.y-S.y,light.x-S.x);
   place(S.x,S.y,a);
   for(let j=0;j<3;j++){
    const d=(game.echo+j*.22)%1.36;
    c.globalAlpha=clamp(3.75-game.echo)*sin(PI*d/1.36)*.88;
    c.beginPath();c.arc(0,0,210-d*102,-.39,.39);
    ink(null,'#ffdb88',3.3)
   }c.restore()
  }
  const end=game.arrival;
  if(end>=0){
   for(let k=0;k<4;k++){
    let a=end-k*.46;
    if(a<0||a>3)continue;
    c.globalAlpha=.96*(1-a/3);ellipse(light.x,light.y-73,12+a*165,12+a*165,null,'#ffedac',0,2.9)
   }
   c.globalAlpha=1
  }
  c.setTransform(1,0,0,1,0,0);
  const dist=max(canvas.width,canvas.height);
  c.fillStyle=stops(c.createRadialGradient(canvas.width/2,canvas.height/2,0,canvas.width/2,canvas.height/2,dist*.59),'#07172800','#091b2604','#0616259c');
  c.fillRect(0,0,canvas.width,canvas.height);
  if(end>=0){
   c.globalAlpha=clamp(end*.46);c.fillStyle='#e49b3938';c.fillRect(0,0,canvas.width,canvas.height);c.globalAlpha=1
  }
 }
 bake();resize();
 return {render,resize,world}
}
