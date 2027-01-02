'use strict';
function HarbourLight(canvas){
 const c=canvas.getContext('2d'),{sin,cos,abs,PI,max,min,exp}=Math;
 const clamp=v=>min(1,max(0,v));
 let seed=1828,last=null,sea=[],dust=[],trail=[],landing=-9,home=false;
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
 for(let j=0;j<25;j++)dust.push([random()*1120,110+random()*580,random()*7,random()*2]);
 function resize(){
  const r=min(1.55,devicePixelRatio||1,Math.sqrt(2120000/(innerWidth*innerHeight)));
  canvas.width=Math.round(innerWidth*r);canvas.height=Math.round(innerHeight*r)
 }
 function glow(x,y,r,a,col='255,198,99'){
  let l=c.createRadialGradient(x,y,0,x,y,r);
  l.addColorStop(0,'rgba('+col+','+a+')');l.addColorStop(.34,'rgba('+col+','+a*.43+')');
  l.addColorStop(1,'rgba('+col+',0)');c.fillStyle=l;c.fillRect(x-r,y-r,2*r,2*r)
 }
 function ripple(x,y,age,reach,full){
  if(age<0||age>1.56)return;
  const k=age/1.56,q=(1-k)**2,r=12+reach*(1-q);
  c.strokeStyle=full?'#ffdb83':'#ffecbb';
  for(let j=0;j<2;j++){
   if(r-j*13<0)continue;
   c.globalAlpha=q*(j?.55:.97);
   c.lineWidth=(full?2.4:1.63)+q*1.8;
   c.beginPath();c.ellipse(x,y,r-13*j,(r-13*j)*.41,0,0,PI*2);c.stroke()
  }c.globalAlpha=1;
  glow(x,y,82,q*.51)
 }
 function step(x,y,t){landing=t;trail=[x,y]}
 function frame(mdl,p,b,info){
  let {time:t,dawn,echo,ring,aim,reduce,portrait}=info;
  let m=mdl.m,scale=canvas.width/b.w,w=canvas.width,h=canvas.height;
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h);
  if(last!==mdl){
   last=mdl;const all=mdl.world.sea,A=mdl.world.v;
   sea=[];for(let i=0;i<min(490,all.length);i++){
    let k=all[(random()*all.length)|0];
    sea.push([A[k],A[k+1],A[k+2],random()*6.28,random()*7.7,random()])
   }
  }
  if(dawn>0){
   const l=c.createLinearGradient(0,0,w,h);
   l.addColorStop(0,'#4916402c');l.addColorStop(.68,'#ffc2722b');l.addColorStop(1,'#ffc47150');
   c.globalAlpha=dawn;c.fillStyle=l;c.fillRect(0,0,w,h);c.globalAlpha=1
  }
  if(p.detail>.02){
   // Separate the textile fibres from the busy woodgrain in close-up.
   const shade=c.createRadialGradient(.5*w,.4*h,.11*min(w,h),.5*w,.45*h,.64*max(w,h));
   shade.addColorStop(0,'#1a141300');shade.addColorStop(.58,'#23151242');shade.addColorStop(1,'#100f1996');
   c.globalAlpha=p.detail;c.fillStyle=shade;c.fillRect(0,0,w,h);c.globalAlpha=1;
   if(p.detail>.99)return
  }
  c.setTransform(scale,0,0,scale,w*.5-scale*b.x,h*.5-scale*b.y);
  c.lineCap='round';
  function pos(x,y,d){return Harbor.project(x,y,d??Harbor.ground(y),b)}
  if(!reduce){
   const S=Harbor.sOf(p.y);
   for(const [x,y,d,f,q,k] of sea){
    let phase=f+t*(.98+k*.9)+sin(y*.102+t*.65);
    let pulse=sin(phase)*.51+cos(x*.045+.96*t)*.49;
    if(pulse<.66||x<b.x-b.w/2-50||x>b.x+b.w/2+50||y<b.y-b.h/2-50||y>b.y+b.h/2+50)continue;
    if(abs(p.x-x)<197*S&&y>p.y-384*S&&y<p.y+39)continue;
    let [u,v]=pos(x,y,d);
    const alpha=(pulse-.66)*2.3,span=3+q;
    u+=sin(f+1.13*t)*6;v+=cos(f+t*1.57)*2;
    c.globalAlpha=alpha;
    c.beginPath();c.moveTo(u-span,v+1);c.quadraticCurveTo(u,v+2.4*cos(f),u+span,v-1.2);
    c.strokeStyle=k>.3?'#fff3ca':'#a9efdf';c.lineWidth=k*1.75+.8;c.stroke();
    if(alpha>.45&&q>4.4){
     glow(u,v,14,alpha*.61,'255,232,166');
     c.fillStyle='#fff8da';c.beginPath();c.ellipse(u,v,2.9,1.4,-.2,0,2*PI);c.fill()
    }
   }
   c.globalAlpha=1;
   for(let [x,y,f,r] of dust){
    c.globalAlpha=clamp(.26+.38*sin(f*3+t*.79));
    c.fillStyle='#ffe29e';c.beginPath();
    c.arc((x+t*9)%1250,y+16*sin(t+f),r+.42,0,2*PI);c.fill()
   }c.globalAlpha=1
  }
  if(aim&&t-landing<.93){
   const [x,y]=pos(...trail);ripple(x,y,(t-landing)*1.62,28,false)
  }
  if(ring>=0&&ring<1.4){
   const [x,y]=pos(m.bell[0],190,-430);
   glow(x,y,114,.32*exp(-ring*1.95));
   ripple(x,y,ring,99,true)
  }
  if(echo>=0&&echo<5){
   for(const [j,d] of [0,.38,.76,1.28,3.16].entries()){
    const far=j===4;
    const [x,y]=pos(far?1001:1223,far?119:460,far?-1020:-392);
    ripple(x,y,echo-d,far?249:131,far);
    if(far&&echo>d)glow(x,y,205,.39*clamp(1-(echo-d)*.47))
   }
  }
  if(dawn>0){
   const f=dawn*(.94+.06*sin(1.72*t));
   for(let [x,y] of [m.lamp,m.ink?[192,223]:[74,428],m.ink?[258,427]:[232,360]]){
    [x,y]=pos(x,y,-163);glow(x,y,112,.42*f);glow(x,y,36,.64*f,'255,222,130')
   }
   glow(1332,36,438,clamp(.37*dawn),'255,197,114');
  }
 }
 return {frame,step,resize}
}
