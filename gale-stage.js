'use strict';
function QuaySurface(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c
}
function GalaStage(canvas,images){
 const ctx=canvas.getContext('2d',{alpha:false}),{cos,sin,PI,max,min,round,abs,floor,hypot,sqrt,exp}=Math;
 const {clamp,unit}=JettySteps,W=1672,H=941;
 const tween=QuayMotion.Easing;
 let seed=13579;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
 const breeze=new QuayMotion.SimplexNoise({random});
 const small=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function plate(img){
  const c=QuaySurface(img.width,img.height),g=c.getContext('2d',{willReadFrequently:true});
  g.drawImage(img,0,0);return {w:img.width,h:img.height,data:g.getImageData(0,0,img.width,img.height).data}
 }
 function attach(w,h,pixels){
  let q=QuaySurface(w,h);q.getContext('2d').putImageData(new ImageData(pixels,w,h),0,0);return q
 }
 const pose=QuayCostume(QuayWardrobe(plate(images.amuA),plate(images.portside),attach));
 const actor=QuaySurface(786,1010),rig=actor.getContext('2d'),ax=543,ay=855;
 const sh=QuaySurface(262,337),shadow=sh.getContext('2d');
 const mask=QuaySurface(262,337),smear=mask.getContext('2d');
 function wardrobe(p,light){
  rig.setTransform(1,0,0,1,0,0);rig.clearRect(0,0,786,1010);
  const J=pose(p,(part,x,y,cx,cy,r,s,t)=>{
   const a=cos(r),b=sin(r);
   rig.setTransform(a*s,b*s,-b*t,a*t,ax+x,ay+y);
   rig.drawImage(part.c,-cx,-cy)
  });
  rig.setTransform(1,0,0,1,0,0);
  // Warm raking light, cool fill in the eaves, independent of shadow colour.
  rig.globalCompositeOperation='source-atop';
  const glaze=rig.createLinearGradient(653,210,425,652);
  glaze.addColorStop(0,'rgba(255,192,108,'+(.17*light)+')');
  glaze.addColorStop(.5,'rgba(118,92,105,.06)');glaze.addColorStop(1,'rgba(41,36,69,.14)');
  rig.fillStyle=glaze;rig.fillRect(0,0,786,1010);
  if(light<.99){rig.fillStyle='rgba(38,38,69,'+(.37*(1-light))+')';rig.fillRect(0,0,786,1010)}
  rig.globalCompositeOperation='source-over';
  shadow.clearRect(0,0,262,337);shadow.drawImage(actor,0,0,262,337);
  shadow.globalCompositeOperation='source-in';shadow.fillStyle='#302443';shadow.fillRect(0,0,262,337);shadow.globalCompositeOperation='source-over';
  smear.clearRect(0,0,262,337);smear.filter='blur(4px)';smear.drawImage(sh,0,0);smear.filter='none';
  return J
 }
 function shadowAndHero(p,id){
  const x=p.x,y=p.y,s=unit(y);
  const light=id?clamp((y-265)/115,.04)*clamp((x-231)/184,.12):clamp((x-240)/223+.18);
  const J=wardrobe(p,light);
  ctx.save();
  // Project the actor down the same azimuth as the bollards onto the ground.
  const cast=id?'M162 705L431 547 431 387 737 270 878 326 1219 300 1446 240 1126 555 1433 941H246Z':'M 0 661 L 307 470 L 370 384 L 399 224 L 510 232 L 503 456 L 694 392 L 780 442 L 849 452 L 1005 392 L 1240 483 L 900 681 L 464 941 H167 L 247 846 L 257 743 Z';
  ctx.clip(new Path2D(cast));
  ctx.translate(x,y);ctx.scale(s,s);
  ctx.save();ctx.transform(.91,0,1.03,-.395,0,0);ctx.globalAlpha=.16+.285*light;
  ctx.drawImage(mask,-ax,-ay,786,1010);ctx.restore();
  for(const leg of J.legs){
   ctx.save();ctx.translate(leg.sole.x,leg.sole.y+Math.max(0,-leg.sole.y)*.18);ctx.rotate(-.06);
   ctx.scale(1,.31);ctx.globalAlpha=.16+.53*leg.weight;
   const g=ctx.createRadialGradient(0,0,0,0,0,81);
   g.addColorStop(0,'#2f1d20');g.addColorStop(.64,'#47263780');g.addColorStop(1,'#3b284300');
   ctx.fillStyle=g;ctx.fillRect(-81,-81,162,162);ctx.restore()
  }
  ctx.restore();
  ctx.drawImage(actor,x-ax*s,y-ay*s,786*s,1010*s)
 }
 function crop(image,d,x,y,w,h){
  const pane=QuaySurface(w,h),q=pane.getContext('2d');
  q.translate(-x,-y);q.clip(new Path2D(d));q.drawImage(image,0,0);
  return (cx=0,cy=0)=>ctx.drawImage(pane,x+cx,y+cy)
 }
 // Distant sea, ship, market eaves, stone walls and mooring tackle are
 // registered to the same reference lens. Each has a separate depth.
 const dock=images.coastA,lane=images['salt-lane'];
 const arch=crop(lane,'M628 307 L596 69 L799 26 L862 64 L886 286 L829 275 L832 190 Q829 105 744 110 Q649 113 659 202 L653 277 Z',586,22,310,292);
 const redTiles=crop(lane,'M0 548 L29 558 L78 594 L118 659 L169 675 L217 690 L238 726 L282 703 L314 695 L361 745 L401 729 L421 768 L458 799 L487 829 L520 819 L564 862 L589 869 L620 870 L652 899 L680 922 L710 941 H0Z',0,548,716,393);
 const awning=crop(lane,'M0 0L217 0 228 67 242 134 326 198 370 284 367 323 342 335 311 333 210 389 82 414 0 445Z',0,0,374,452);
 const crate=crop(lane,'M1160 682 L1194 651 L1235 625 L1273 661 L1273 684 L1340 710 L1344 814 L1244 802 L1183 744Z',1154,620,204,206);
 const posts=crop(dock,'M530 941 L550 871 L565 847 L562 784 Q571 758 625 769 L641 778 L645 820 Q656 822 660 836 L687 889 L690 941 Z M863 881 L868 675 L896 662 L911 672 L911 736 L926 753 L914 878 Z M972 814 L976 638 L989 598 L988 550 Q1015 526 1050 552 L1051 591 L1059 600 L1051 663 L1038 774 Z M1141 666 L1158 498 L1155 483 Q1174 460 1206 483 L1206 528 L1180 676 Z M431 940 Q453 928 566 867 L569 883 L472 941Z M626 827 Q723 828 872 679 L880 692 Q725 845 629 841Z M900 664 L992 607 L994 616 L909 674Z M1045 582 Q1094 570 1167 506 L1170 520 Q1101 580 1040 595Z',420,448,800,493);
 const wall=crop(dock,'M0 714 L57 685 L135 695 L145 659 L184 646 L217 660 L268 634 L338 613 L356 627 L359 601 L389 587 L426 606 L429 709 L389 727 L383 680 L350 682 L287 720 L228 745 L225 772 L158 814 L0 911Z',0,581,441,355);
 const sign=crop(dock,'M0 0 H232 L274 46 L368 145 L412 203 L410 227 L376 229 L368 271 L402 277 L398 294 L388 296 L391 356 L367 376 L346 364 L339 337 L327 334 L321 377 L289 410 L178 461 L0 532 Z',0,0,416,535);
 const ship=crop(dock,'M810 0H1672V941H817L850 904L879 915L914 879L916 813L932 744L965 720L973 829L1016 846L1046 830L1050 728L1066 685L1112 657L1118 708L1163 715L1197 703L1217 586L1261 567L1292 536L1303 492L1261 492L1212 469L1180 464L1090 425L1014 377L957 353L951 368L911 389L869 406Z',808,0,864,941);
 const seaR=crop(lane,'M1451 0 H1672 V808 L1589 769 L1541 715 L1480 697 L1439 637 L1370 628 L1310 586 L1267 578 L1270 547 L1328 490 L1460 413 L1511 347 L1538 263 L1527 197 L1479 116Z',1258,0,414,831);
 const bellShape='M635 87 L655 87 L650 98 Q669 108 674 122 L690 135 L696 168 L710 199 L708 211 L663 224 L663 240 L656 253 L660 273 L650 303 L633 322 L619 351 L609 341 L605 348 L593 345 L593 330 L610 309 L606 299 L578 330 L573 313 L582 298 L610 283 L628 272 L641 249 L631 238 L630 225 L581 222 L575 212 L577 200 L590 158 L595 126 L613 115 L632 108Z';
 const bell=crop(dock,bellShape,567,85,150,273),seaPatch=new Path2D(bellShape);
 const patch=QuaySurface(171,282),patchCtx=patch.getContext('2d');
 // Ocean behind the moving bronze bell comes from an unoccluded part of the bay.
 patchCtx.drawImage(dock,807,92,171,282,0,0,171,282);
 const water=[[],[]],pix=plate(dock).data;
 for(let j=0;j<1550;j++){
  const x=random()*W,y=random()*H,o=4*(floor(y)*W+floor(x));
  if(pix[o+2]>pix[o]+24&&pix[o+1]>pix[o]+18&&x>760&&!(x>=1172&&x<1570&&y<467))
   water[0].push([x,y,random()*8,random()*9+1,random()*2]);
  if(x>1510&&y<328||x>1430&&y>607&&y<659||x>1575&&y>584&&y<738)
   water[1].push([x,y,random()*8,random()*9+1,random()*2])
 }
 const dust=Array.from({length:29},()=>[random(),random(),random()*8,random()]);
 function light(x,y,r,color,alpha){
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,'rgba('+color+','+alpha+')');g.addColorStop(1,'rgba('+color+',0)');
  ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r)
 }
 function waterlight(id,t){
  for(let [x,y,p,w,v] of water[id]){
   const a=sin(t*(v+1.8)+p);
   if(a<.44)continue;
   const q=x+4*sin(p+t*.9),h=y+1.2*sin(t*1.3+p);
   const glint=!id&&x<1144&&y<349;
   ctx.globalAlpha=(a-.44)*(glint?.95:.56);
   ctx.fillStyle=glint?'#ffe0a2':'#dcfff9';ctx.beginPath();
   ctx.ellipse(q,h,w*a,.48+v*.26,-.23+.15*sin(t+p),0,2*PI);ctx.fill();
  }
  ctx.globalAlpha=1;
  if(!id)for(let i=0;i<24;i++){
   const f=(t*.19+i*.49)%1,x=1063-94*f+27*sin(i*2.76),y=63+i*11+2*sin(i+t*3);
   ctx.globalAlpha=.63*sin(PI*f)**4;light(x,y,11,'255,200,103',.49);
   ctx.fillStyle='#fff3ce';ctx.fillRect(x-4,y,6+i%7,1.55)
  }
  ctx.globalAlpha=1
 }
 function atmosphere(id,t,pan){
  if(small)return;
  for(let [u,v,a,b] of dust){
   let x=1600*(1-(u+t*(.012+b*.008))%1)-pan*(.02+.12*b),y=v*824+64+sin(t*1.4+a)*13;
   const petal=id&&u<.37;
   ctx.fillStyle=petal?'#f57667':'#ffe5ae';ctx.globalAlpha=(.23+.34*b)*(.57+.42*sin(t*1.88+a));
   ctx.beginPath();ctx.ellipse(x,y,petal?6:1+b*.94,petal?2.4:.61+b*.46,t*2+a,0,PI*2);ctx.fill()
  }ctx.globalAlpha=1
 }
 let view={w:W,h:H,x:W/2,y:H/2},zoom=0,z=1,current=-1,glide=0;
 function resize(){
  const d=min(2,devicePixelRatio||1,Math.sqrt(3150000/(innerWidth*innerHeight)));
  canvas.width=round(innerWidth*d);canvas.height=round(innerHeight*d);
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high'
 }
 function frame(p,id,t,dt,event){
  const x=p.x,y=p.y,b=view,m=WindStreets[id],img=images[m.img];
  const ratio=canvas.width/canvas.height,first=current!==id;
  if(first){glide=0;current=id}
  if(p.speed>16)glide=min(1,glide+dt*.62);
  const close=[1+(small?0:.155*tween.Sinusoidal.InOut(glide)),1.68,1][zoom];
  z=first?close:z+(close-z)*(1-exp(-dt*4.4));
  b.h=min(W/ratio,H)/z;b.w=ratio*b.h;
  const X=clamp(x+min(114,b.w*.087)+clamp(p.dx*.07,-47,47),b.w*.5,W-b.w*.5);
  const Y=clamp(y-unit(y)*379,b.h*.5,H-b.h*.5);
  const k=first?1:1-exp(-dt*5.6);
  b.x+=(X-b.x)*k;b.y+=(Y-b.y)*k;
  const s=canvas.width/b.w,pan=small?0:b.x-W/2,ay=small?0:b.y-H/2;
  const drift=small?0:breeze.noise(.23*t,3.5);
  ctx.setTransform(s,0,0,s,canvas.width*.5-s*b.x,canvas.height*.5-s*b.y);
  ctx.drawImage(img,0,0);
  const tx=clamp(pan*.056,-13,14),ty=clamp(ay*.051,-9,10);
  if(!id){
   // The mast and hull bob together on one depth plane.
   ship(tx*.72+drift*1.43,ty+1.32*sin(t*1.57));
   const r=event.ring,ang=(r>=0&&r<4?sin(r*8.36)*.296*exp(-1.44*r):0)+drift*.011;
   if(abs(ang)>.0003){
    ctx.save();ctx.clip(seaPatch);ctx.drawImage(patch,563,84);ctx.restore();
    ctx.save();ctx.translate(644,91);ctx.rotate(ang);ctx.translate(-644,-91);
    bell();ctx.restore()
   }
   if(r>=0&&r<2.2){
    light(641,192,105,'255,204,102',.54*exp(-r*2));
    for(const [a,b] of [[841,365],[1100,298],[1411,624]]){
     const v=(r-(a-770)*.001)/1.37;if(v<0||v>1)continue;
     ctx.strokeStyle='rgba(255,231,167,'+(.75*(1-v))+')';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(a,b,111*v,30*v,0,0,PI*2);ctx.stroke()
    }
   }
  }else seaR(tx*.85+drift,ty*.65+sin(t*1.86)*1.46);
  waterlight(id,t);
  light(...m.lamp,62,'255,183,65',.17+.046*sin(t*4.75));
  if(id)light(1251,142,58,'255,190,88',.145+.058*sin(t*4.29));
  if(event.aim){
   const {a,b,age}=event.aim,v=clamp(age/.7);
   ctx.strokeStyle='rgba(255,245,206,'+(.95*(1-v))+')';ctx.lineWidth=2.6;
   ctx.beginPath();ctx.ellipse(a,b,10+v*29,4+v*11,0,0,2*PI);ctx.stroke()
  }
  shadowAndHero(p,id);
  if(!id){
   if(x<554&&y<464)sign();
   if(x<520&&y<674)wall();
   posts(-.29*tx,-.27*ty)
  }else{
   if(y<319&&x>608&&x<848)arch();
   if(x<547&&y<407)awning();
   crate(-tx*.22,-ty*.22);redTiles(-tx*.89,-ty*.69)
  }
  atmosphere(id,t,pan)
 }
 resize();
 return {frame,resize,view,zoom(){zoom=(zoom+1)%3;return zoom},at(cx,cy){return [view.x+view.w*(cx/innerWidth-.5),view.y+view.h*(cy/innerHeight-.5)]}}
}
