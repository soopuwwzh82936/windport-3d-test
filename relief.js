'use strict';
// Windport • image-based rendering. Position in the capture frustum (u,v,d)
// unprojects to ((u-cx)/s,(v-cy)/s,d/s) where s = 1 + d / focal.
// Positive depth is towards camera. The light field is baked into the albedo.
const Harbor=(()=>{
const {sin,cos,atan2,min,max,abs,hypot,sqrt,PI,exp,floor,ceil}=Math;
const clamp=(n,a=0,b=1)=>min(b,max(a,n)),mix=(a,b,k)=>a+(b-a)*k;
const soft=(a,b,t)=>{let f=clamp((t-a)/(b-a));return f*f*(3-2*f)};
const W=1672,H=941,F=2120,ground=y=>1.73*(y-710);
const sOf=y=>1+ground(y)/F;
function inside(x,y,path){
 let ok=false;
 for(let j=path.length-2,i=0;i<path.length;j=i,i+=2){
  const xa=path[j],ya=path[j+1],xb=path[i],yb=path[i+1];
  if((ya>y)!=(yb>y)&&x<(xb-xa)*(y-ya)/(yb-ya)+xa)ok=!ok
 }return ok
}
function load(name){
 return new Promise((resolve,reject)=>{
  let img=new Image();img.onload=()=>{
   const el=document.createElement('canvas'),w=el.width=img.width,h=el.height=img.height,ctx=el.getContext('2d',{willReadFrequently:true});
   ctx.drawImage(img,0,0);const data=ctx.getImageData(0,0,w,h).data;
   resolve({w,h,img,data,word:new Uint32Array(data.buffer)})
  };img.onerror=()=>reject(Error(name));img.src=name+'.png'
 })
}
// Both harbours have their own shoreline, pier, steps, tide and contact points.
const maps={
 A:{home:[736,712],height:318,ink:0,bell:[644,74],lamp:[320,309],
  walk:[[295,891,456,715,499,665,487,563,609,471,717,417,823,482,983,420,1173,498,990,577,799,685,456,894],
        [379,624,403,545,541,517,580,630,467,727,411,804,344,833,300,792],
        [138,623,258,545,354,488,414,410,375,267,437,243,493,328,462,445,538,539,383,646,204,686]],
  spots:[[949,492,1100,206,1266,452,'向阿澄揮手'],[696,469,495,20,784,400,'輕拉鐘繩'],[332,542,151,245,346,477,'看看燈下的信'],[412,326,374,62,478,278,'聽石牆後的聲音']],
  coast:[0,0,603,0,507,104,492,156,522,236,554,323,582,413,751,375,862,424,957,400,1056,393,1298,483,1283,530,1208,570,1198,689,1150,710,1141,627,1053,691,1037,824,997,843,972,726,909,770,892,914,862,916,847,811,703,890,700,951,0,951],
  boat:[999,370,1163,296,1366,225,1501,179,1583,146,1630,69,1654,78,1620,219,1580,318,1519,396,1400,477,1295,523,1226,510],
  sail:[1360,208,1371,0,1472,0,1566,135,1383,221],
  girl:[1111,243,1135,245,1157,263,1169,229,1206,225,1245,356,1249,406,1126,445],
  piles:[[600,794,51,940],[883,679,20,784],[1017,553,32,665],[1181,492,27,565],[850,403,24,462],[985,341,21,409]],
  rocks:[[75,421,190,296,660],[256,268,145,210,498],[528,190,30,189,403],[739,177,32,181,384]],
  arch:[488,55,604,0,720,0,777,293,692,355,561,374,500,325],
  ribbon:[640,226,658,231,662,276,613,351,570,321,615,278]},
 C:{home:[707,716],height:337,ink:1,bell:[664,64],lamp:[312,324],
  walk:[[384,769,516,573,637,504,845,458,939,454,1113,510,996,577,774,731,563,847,420,873],
        [210,730,305,675,450,614,489,490,582,500,544,642,385,824,250,843],
        [457,557,458,492,425,427,390,287,444,272,506,390,542,471,573,536]],
  spots:[[938,500,1079,209,1273,487,'向阿澄揮手'],[634,555,522,3,799,425,'輕拉鐘繩'],[284,716,36,336,266,673,'看看燈下的信'],[438,355,327,68,480,316,'聽石牆後的聲音']],
  coast:[0,0,525,0,441,188,492,256,525,339,596,382,612,482,716,459,716,389,815,372,847,417,925,431,1226,503,1226,567,1187,603,1175,735,1120,750,1100,647,1011,698,1007,855,947,876,941,747,882,801,872,911,825,917,809,855,692,948,0,950],
  boat:[1008,438,1015,372,1105,319,1323,268,1518,237,1598,199,1622,128,1663,118,1625,322,1571,442,1472,520,1303,573,1201,585],
  girl:[1088,284,1115,289,1133,298,1149,249,1199,243,1235,279,1266,396,1232,470,1151,459,1107,353],
  sail:[1320,222,1350,0,1453,0,1533,173,1588,225,1464,269],
  piles:[[522,840,38,940],[975,634,41,742],[1167,503,37,576],[875,384,23,451]],
  rocks:[[33,315,185,345,689],[236,298,110,244,587],[537,198,31,190,394],[774,175,32,186,402]],
  arch:[480,0,830,0,800,358,532,396],
  ribbon:[657,239,682,240,699,279,800,324,796,353,705,327,661,281]}
};
function indexed(t,cols,rows,keep){
 const list=[];for(let j=0;j<rows-1;j++)for(let i=0;i<cols-1;i++){
  let q=j*cols+i;if(!keep||keep(q))list.push(q,q+cols,q+1,q+1,q+cols,q+cols+1)
 }
 return {t,idx:new Uint32Array(list),n:cols*rows,v:new Float32Array(cols*rows*6)}
}
function landscape(t,m,fast){
 const step=fast?5:10,N=ceil(W/step)+1,M=ceil(H/step)+1,o=indexed(t,N,M);
 const a=o.v,[cx,cy]=m.bell,C=m.ink;
 o.motion=[];o.sea=[];
 for(let j=0,k=0;j<M;j++)for(let i=0;i<N;i++,k+=6){
  let x=min(i*step,W),y=min(j*step,H),p=(min(H-1,y)*W+min(W-1,x))*4;
  let [r,g,b]=[t.data[p],t.data[p+1],t.data[p+2]];
  let d=ground(y),wet=0,rot=0;
  let hill=inside(x,y,m.coast),hull=inside(x,y,m.boat),sail=inside(x,y,m.sail),
      girl=inside(x,y,m.girl),arch=inside(x,y,m.arch),rope=inside(x,y,m.ribbon);
  let sea=!hill&&!hull&&!girl&&!sail;
  let mast=abs(x-(C?1358-y*.18:1400-y*.102))<21&&y<342;
  let shell=y>cy-16&&y<cy+185&&abs(x-cx)<(y<cy+22?22:y>218?16:45+(y-cy)*.177);
  if(sea){
   wet=soft(-6,19,g-r)*soft(-10,15,b-r);
   if(mast||shell||(arch&&wet<.35)||rope&&r>g)wet=0;
   d=ground(y)-237;
   // Underwater shelf. Stop the vanishing line before infinity.
   if(wet>.55)o.sea.push(k)
  }
  if(hill&&x<(C?390:425)&&y<(C?680:531)){
   const groundLine=(C?723:614)-x*.54;
   if(y<groundLine)d=ground(groundLine)+.36*(groundLine-y)
  }
  if(hull||mast||sail||girl){
   const foot=girl?(C?471:445):mast||sail?355:clamp(1065-x*.467,223,539);
   d=ground(foot)+(foot-y)*.44-44;
   if(girl){d+=40*max(0,1-((x-1184)/56)**2);rot=5}
   else if(hull||sail||mast)rot=4
  }
  if(arch&&(!wet||shell||rope)){
   d=ground(419)+(419-y)*.415;
   if(shell||rope&&r>g){rot=rope?2:1;d+=sqrt(max(0,65*65-(x-cx)**2))*.58}
  }
  for(const [X,Y,rx,ry,foot] of m.rocks){
   const R=((x-X)/rx)**2+((y-Y)/ry)**2;
   if(R<1&&wet<.3)d=ground(foot)+(foot-y)*.39+rx*.31*sqrt(1-R)
  }
  for(const [px,py,w,foot] of m.piles){
   if(abs(x-px)<w&&y>py-17&&y<foot)d=ground(foot)+.46*(foot-y)+sqrt(w*w-(x-px)**2)
  }
  // Local micro relief on dry materials. Reprojection at the capture camera is lossless.
  d+=wet?0:(r+g+b-320)*.017;
  a[k]=a[k+3]=x;a[k+1]=a[k+4]=y;a[k+2]=d;a[k+5]=wet;
  if(rot)o.motion.push([k,rot,d])
 }
 // Integrate the depths over the neighbourhood visible from both extreme
 // views. An abrupt depth step would expose a strip of unknown texels as
 // the camera leaves the projection centre. Smooth only the reconstruction,
 // keeping every colour/UV, with the walkable floor as a boundary condition.
 const z=new Float32Array(N*M),buf=new Float32Array(N*M);
 for(let k=0;k<z.length;k++)z[k]=a[6*k+2];
 const r=Math.ceil(30/step),div=1/(2*r+1);
 for(let pass=0;pass<3;pass++){
  for(let j=0;j<M;j++){
   let row=N*j,v=0;
   for(let i=-r;i<=r;i++)v+=z[row+max(0,i)];
   for(let i=0;i<N;i++){
    buf[row+i]=v*div;
    v+=z[row+min(N-1,i+r+1)]-z[row+max(0,i-r)]
   }
  }
  for(let i=0;i<N;i++){
   let v=0;
   for(let j=-r;j<=r;j++)v+=buf[i+N*max(0,j)];
   for(let j=0;j<M;j++){
    z[j*N+i]=v*div;
    v+=buf[i+N*min(M-1,j+r+1)]-buf[i+N*max(0,j-r)]
   }
  }
 }
 for(let k=0;k<z.length;k++){
  const y=a[k*6+1],bed=ground(y);
  a[k*6+2]=mix(z[k],bed,soft(385,590,y)*.84)
 }
 o.animate=(time,bell,answer)=>{
  let phase=time*1.6,heave=sin(phase)*1.46,roll=.0028*sin(phase*.82);
  for(let [k,tag,d] of o.motion){
   let x=a[k+3],y=a[k+4],dx=x-cx,dy=y-cy;
   if(tag<=2){
    const angle=bell*(tag===1?1:.68)+.003*sin(time*2.9),s=sin(angle);
    a[k]=cx+dx*cos(angle)-dy*s;a[k+1]=cy+dy*cos(angle)+dx*s;
    if(tag===2)a[k]+=soft(244,340,y)*2.2*sin(time*3.44-.031*y)
   }else{
    a[k]=x-roll*(y-418);a[k+1]=y+heave+(x-1310)*roll;
    if(tag===5){
     const fx=C?1139:1144,fy=C?340:300;
     let reach=soft(fx+14,fx-26,x)*soft(fy+6,fy-30,y);
     const ang=(answer*.165+.041)*sin(time*5.25)*reach;
     a[k]+=(x-fx)*(cos(ang)-1)-(y-fy)*sin(ang);a[k+1]+=(x-fx)*sin(ang)+(y-fy)*(cos(ang)-1);
    }
   }
  }
 };return o
}
// Build a continuous costume surface from each directional silhouette. A
// distance transform gives a rounded section where the fabric turns away.
// Art direction and joint landmarks are different for the two maquettes.
function body(t,m,index){
 const C=m.ink;
 const [L,R,center,top,sole,split]= (C?
 [[0,463,314,76,806,317],[463,865,710,73,806,707],[866,1301,1164,78,809,1150],[1315,1760,1599,77,812,1601]]:
 [[4,475,343,49,836,339],[476,909,764,38,837,765],[921,1314,1207,45,841,1191],[1320,1754,1610,41,842,1613]])[index];
 const step=7,cols=ceil((R-L)/step)+1,rows=ceil((sole-top+45)/step)+1,n=cols*rows;
 const data=new Float32Array(n),surf=new Uint8Array(n),weights=new Float32Array(n*9);
 for(let j=0,q=0;j<rows;j++)for(let i=0;i<cols;i++,q++){
  const x=min(R-1,L+i*step),y=top-18+j*step;
  let v=t.data[(y*t.w+x)*4+3];
  if(v>68)surf[q]=1;
  data[q]=v>150&&i>0&&i<cols-1&&j>0&&j<rows-1?1e4:0
 }
 for(let k=0;k<2;k++)for(let i=0;i<n;i++){
  const q=k?n-1-i:i,dir=k?1:-1;
  if(data[q])data[q]=min(data[q],data[q+dir]+1,data[q+cols*dir]+1,data[q+cols*dir+1]+1.41,data[q+cols*dir-1]+1.41)
 }
 const o=indexed(t,cols,rows,q=>{
  for(let dy=-1;dy<3;dy++)for(let dx=-1;dx<3;dx++)if(surf[q+cols*dy+dx])return true;
  return false
 });
 const side=index===2,rest=o.v;
 for(let j=0,q=0;j<rows;j++)for(let i=0;i<cols;i++,q++){
  let x=min(R-1,L+i*step),y=top-18+j*step,X=x-center,Y=sole-y;
  let len=sole-top,k=q*6,b=q*9;
  let loose=soft(-58,-250,X),collar=C?310:235;
  let scarf=loose*soft(collar-10,collar+42,y)*soft(collar+181,collar+90,y);
  let cape=loose*soft(collar+54,collar+195,y);
  let leg=soft(C?568:522,C?638:610,y)*(1-cape),right=soft(split-5,split+5,x);
  let shoulder=soft(55,100,abs(X))*soft(collar,collar+122,y)*soft(C?581:551,C?508:459,y)*(1-cape)*(1-scarf);
  let skull=soft(collar+11,collar-57,y);
  let rnd=min(1,data[q]*step/(skull>.5?92:85));
  let depth=(C?103:85)*sqrt(max(0,2*rnd-rnd*rnd))*(1-.72*max(scarf,cape))+.01;
  let satchel=soft(108,20,hypot(X-(index===1?89:0),y-(C?523:474)));
  depth+=satchel*31+skull*9;
  rest[k+3]=x;rest[k+4]=y;
  weights.set([X,Y,depth,scarf,cape,leg,right,shoulder,skull],b)
 }
 // Side view needs a far leg; the two shins overlap in the source photograph.
 const used=Array.from(new Set(o.idx)),near=Array.from(o.idx),far=[];
 if(side){
  for(let i=0;i<near.length;i+=3)if(weights[near[i]*9+5]>.04)far.push(near[i]+n,near[i+1]+n,near[i+2]+n);
  o.v=new Float32Array(2*rest.length);o.v.set(rest);o.v.set(rest,rest.length);o.idx=new Uint32Array(far.concat(near));o.n*=2
 }
 o.pose=(p,mirror,extra)=>{
  let a=o.v,h=m.height*sOf(p.y),sc=h/(sole-top),time=p.t,run=p.speed,phase=p.phase,shift=cos(phase)*run,dyaw=extra;
  const ax=sin(p.heading),az=-cos(p.heading),ca=cos(dyaw),sa=sin(dyaw),bounce=run*(6-5*cos(phase*2)),breath=sin(time*2.34)*2.5;
  const sx=sc*(C?1.079:1.027),shape=C?.965:.976;
  const sinHip=sin(phase),fall=sin(phase*2);
  const ankles=(C?[[264,379],[641,777],[1167,1167],[1555,1667]]:[[270,386],[706,810],[1210,1210],[1550,1673]])[index];
  const soles=(C?[[793,811],[801,802],[807,809],[814,800]]:[[827,836],[836,835],[836,838],[841,833]])[index];
  o.support=ankles.map((x,i)=>[
    6*(Math.round((soles[i]-top+18)/step)*cols+Math.round((x-L)/step)+(side&&i===0?n:0)),
    1-clamp((i===0?1:-1)*sinHip*run,0,.93)
  ]);
  // Stance foot is planted through mid-stride; the returning ankle lifts
  // while the shin trails the flexed knee. Arms counter-swing.
  for(let q of used){
   let l=q*9,k=q*6,X=weights[l],Y=weights[l+1],D=weights[l+2],scarf=weights[l+3],cape=weights[l+4],leg=weights[l+5],right=weights[l+6],arm=weights[l+7],head=weights[l+8];
   const sway=sin(time*3.86+X*.018+Y*.003)+.39*sin(time*6.7+X*.031);
   const wx=mirror*(X*(1+(shape-1)*head)+scarf*(sway*6-(C?39:105))+cape*(run*-17-(C?0:16)));
   let wy=Y+breath*soft(240,635,Y)+sway*(scarf*12+cape*8)-scarf*(C?4:10)+bounce*(1-leg);
   let wz=D+scarf*sway*13+cape*11*sin(time*3.81+X*.02);
   const armStretch=arm*shift*36*(X>0?-1:1)*mirror;
   const level=soft(C?251:292,46,Y),knee=soft(235,138,Y)*soft(10,139,Y);
   const tilt=sin(time*1.3)*.023+fall*.026*run;
   for(let rear=0;rear<=(side&&leg>.001?1:0);rear++){
    let k2=k+rear*n*6;
    const sgn=side?(rear?-1:1):(right*2-1)*mirror;
    let swing=sgn*shift,fold=run*max(0,-sgn*sinHip);
    let forward=armStretch+leg*(swing*level*(C?82:90)+fold*(knee*65-level*24));
    const rise=leg*(fold*level*(C?48:65)+(1-level)*swing*swing*9);
    let u=wx*ca+wz*sa+ax*forward+head*tilt*(Y-500)+4*run*sinHip*(1-leg);
    let v=wy+rise-.414*az*forward;
    let dep=wz*ca-wx*sa+.914*az*forward+Y*.43;
    if(rear){dep-=89;u-=13*mirror;v+=7}
    a[k2]=p.x+u*sx;a[k2+1]=p.y-sc*v;a[k2+2]=ground(p.y)+dep*sc+65;
    a[k2+5]=(rear?.74:1)+clamp(-wx*.00054*sa,-.075,.075);
   }
  }
 };
 return o
}
function select(p){
 let theta=atan2(sin(p.heading),cos(p.heading)),r=abs(theta),id=r<.386?1:r<1.19?0:r<1.98?2:3;
 return [id,theta<0?-1:1,clamp((r-[.78,0,1.57,2.64][id])*(theta<0?-1:1),-.36,.36)]
}
async function build(which,fast){
 const m=maps[which], [coast,amu]=await Promise.all([load('coast'+which),load('amu'+which)]);
 if(amu.w!==1774||coast.w!==W||coast.h!==H)throw Error('texture size');
 return {world:landscape(coast,m,fast),actors:[0,1,2,3].map(i=>body(amu,m,i)),m,which}
}
function project(x,y,d,b){
 // Orbit about the jetty. Reverse projection uses the same camera as display.
 const vx=x-836,vy=y-470.5,xx=b.c*vx+b.s*d,d1=b.c*d-b.s*vx,yy=b.ct*vy-b.st*d1,zz=b.ct*d1+b.st*vy;
 const f=F/(F+d-zz);
 return [836+xx*f,470.5+yy*f,zz*f]
}
// Small orthographic shadow map. Project the animated vertices towards
// the quay along the key light. Contact follows the two independent soles.
const sw=224,sh=144,occlusion=new Uint8Array(sw*sh),penumbra=new Uint8Array(sw*sh);
function cast(model,m,p){
 const pts=model.v,orig=model.t.word,s=sOf(p.y),scale=.321/s;
 const ray=m.ink?.61:1.012,mask=occlusion;
 mask.fill(0);
 for(let k=0;k<pts.length;k+=6){
  const tint=pts[k+5];
  if(!tint||(orig[(pts[k+3]|0)+(pts[k+4]|0)*model.t.w]>>>24)<80)continue;
  const h=max(0,p.y-pts[k+1]),x=pts[k]-p.x;
  const xx=(168.5+scale*(x*.86-h*ray))|0,yy=(40.5+scale*(h*ray*.425+x*.116))|0;
  if(xx<2||xx>=sw-2||yy<2||yy>=sh-2)continue;
  const j=yy*sw+xx;
  for(let i=-sw;i<=sw;i+=sw)mask[j+i-1]=mask[j+i]=mask[j+i+1]=255
 }
 for(let pass=0;pass<2;pass++){
  penumbra.fill(0);
  for(let y=2;y<sh-2;y++)for(let i=sw*y+2;i<sw*y+sw-2;i++)
   penumbra[i]=(mask[i-2]+mask[i-1]+mask[i]+mask[i+1]+mask[i+2])*.2;
  for(let i=sw*2;i<sw*(sh-2);i++)mask[i]=(penumbra[i-2*sw]+penumbra[i-sw]+penumbra[i]+penumbra[i+sw]+penumbra[i+2*sw])*(pass?.106:.2)
 }
 for(const [idx,force] of model.support){
  const center=168+(pts[idx]-p.x)*scale,shoe=40+(pts[idx+1]-p.y)*scale-1;
  for(let i=-6;i<=6;i++)for(let j=-14;j<=14;j++){
   const q=(floor(shoe)+i)*sw+floor(center)+j;
   mask[q]=min(247,mask[q]+force*174*exp(-(i*i*.122+j*j*.016)))
  }
 }
 return mask
}
function prepare(mdl,p,b){
 const [i,mirror,extra]=select(p),model=mdl.actors[i];
 model.pose(p,mirror,extra);cast(model,mdl.m,p);
 mdl.world.animate(p.t,p.bell,p.wave);
 const f=project(p.x,p.y,ground(p.y),b);
 b.foot=f;
 return model
}
function gpu(c,g){
 function shader(t,s){
  const q=g.createShader(t);g.shaderSource(q,s);g.compileShader(q);
  if(!g.getShaderParameter(q,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(q));return q
 }
 const program=g.createProgram();
 g.attachShader(program,shader(g.VERTEX_SHADER,`#version 300 es
 precision highp float;
 layout(location=0) in vec3 pos;
 layout(location=1) in vec3 source;
 uniform vec4 view,orient;
 uniform vec2 size;
 out vec2 uv;
 out float detail;
 void main(){
   vec2 mid=vec2(836.,470.5);
   vec2 p=pos.xy-mid;
   float a=orient.x*p.x+orient.y*pos.z;
   float b=orient.x*pos.z-orient.y*p.x;
   float e=orient.z*p.y-orient.w*b;
   float d=orient.z*b+orient.w*p.y;
   float w=1.+(pos.z-d)/2120.;
   vec2 q=((mid-view.xy)*w+vec2(a,e))*view.zw;
   gl_Position=vec4(q.x,-q.y,-d/2800.,w);
   uv=source.xy/size;
   detail=source.z;
 }`));
 g.attachShader(program,shader(g.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 in vec2 uv;
 in float detail;
 uniform sampler2D tex,shadowTex;
 uniform vec4 foot;
 uniform vec4 sun;
 uniform float clock;
 uniform int pass;
 out vec4 color;
 float wave(vec2 st){
  return sin(st.y*.145+st.x*.043+clock*1.1+.74*sin(st.x*.052+clock))+
   .55*cos(st.x*.09-st.y*.227+clock*1.35)+.28*sin(st.y*.49+st.x*.17-clock*1.86);
 }
 void main(){
  if(pass==1){
    vec4 a=texture(tex,uv); if(a.a<.17)discard;
    color=vec4(a.rgb*detail,smoothstep(.17,.72,a.a));return;
  }
  vec2 p=uv*vec2(1672.,941.);
  float wet=smoothstep(.2,.96,detail);
  vec2 tc=uv;
  float crest=0.;
  if(wet>0.){
    float w=wave(p);
    float k=wave(p+vec2(17.2,-3.));
    tc+=wet*vec2(k*.00076,w*.0019);
    crest=wet*(.026*w+.33*pow(max(.0,w*.55),10.)*smoothstep(-.5,.4,k));
  }
  vec3 rgb=texture(tex,tc).rgb;
  rgb+=crest*vec3(1.0,.85,.55);
  float radius=length(p-sun.xy);
  rgb+=vec3(.134,.072,.023)*exp(-radius*.026)*(.75+.16*sin(clock*5.)+.08*cos(clock*8.3));
  float flash=sun.z*exp(-length(p-vec2(sun.w,174.))*.009);
  rgb+=flash*vec3(.44,.29,.112);
  vec2 q=(p-foot.xy)/foot.z;
  float shade=texture(shadowTex,(vec2(168.5,40.5)+q*.321)/vec2(224.,144.)).r;
  rgb*=1.-vec3(.84,.794,.632)*shade*(1.-wet);
  color=vec4(rgb,1.);
 }` .replace('smoothstep(35.,-24.,s.x)','(1.-smoothstep(-24.,35.,s.x))')));
 g.linkProgram(program);if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(program));
 g.useProgram(program);
 const u={};for(let n of ['view','orient','size','clock','foot','pass','sun'])u[n]=g.getUniformLocation(program,n);
 g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL);g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);
 const shadow=g.createTexture();
 g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,shadow);
 for(const a of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,a,g.CLAMP_TO_EDGE);
 for(const a of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,a,g.LINEAR);
 g.texStorage2D(g.TEXTURE_2D,1,g.R8,sw,sh);
 g.uniform1i(g.getUniformLocation(program,'shadowTex'),1);
 g.activeTexture(g.TEXTURE0);
 function draw(o,pass){
  const t=o.t;
  if(!t.gl){
   t.gl=g.createTexture();g.bindTexture(g.TEXTURE_2D,t.gl);
   g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);
   g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
   g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);
   g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
   g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,t.img);
   g.generateMipmap(g.TEXTURE_2D)
  }else g.bindTexture(g.TEXTURE_2D,t.gl);
  if(!o.vao){
   o.vao=g.createVertexArray();g.bindVertexArray(o.vao);
   o.buf=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,o.buf);
   g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,g.createBuffer());
   g.bufferData(g.ELEMENT_ARRAY_BUFFER,o.idx,g.STATIC_DRAW);
   for(let i=0;i<2;i++){g.vertexAttribPointer(i,3,g.FLOAT,false,24,i*12);g.enableVertexAttribArray(i)}
  }else {g.bindVertexArray(o.vao);g.bindBuffer(g.ARRAY_BUFFER,o.buf)}
  g.bufferData(g.ARRAY_BUFFER,o.v,g.DYNAMIC_DRAW);
  g.uniform1i(u.pass,pass);g.uniform2f(u.size,t.w,t.h);
  g.drawElements(g.TRIANGLES,o.idx.length,g.UNSIGNED_INT,0)
 }
 return function(mdl,p,b){
  const actor=prepare(mdl,p,b),m=mdl.m;
  g.activeTexture(g.TEXTURE1);
  g.texSubImage2D(g.TEXTURE_2D,0,0,0,sw,sh,g.RED,g.UNSIGNED_BYTE,occlusion);
  g.activeTexture(g.TEXTURE0);
  g.viewport(0,0,c.width,c.height);g.clearColor(.066,.206,.225,1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
  g.uniform4f(u.view,b.x,b.y,2/b.w,2/b.h);
  g.uniform4f(u.orient,b.c,b.s,b.ct,b.st);
  g.uniform4f(u.foot,p.x,p.y,sOf(p.y),1);
  g.uniform4f(u.sun,...m.lamp,p.flash,m.bell[0]);g.uniform1f(u.clock,p.t);
  draw(mdl.world,0);draw(actor,1)
 }
}
// Software depth-buffer for webviews without WebGL. Same character surfaces
// and pose code. Cache the ground when the camera is locked.
function cpu(c){
 const ctx=c.getContext('2d',{alpha:false});
 const tmp=document.createElement('canvas'),cx=tmp.getContext('2d');
 const shad=document.createElement('canvas');shad.width=sw;shad.height=sh;
 const sx=shad.getContext('2d'),shadow=sx.createImageData(sw,sh);
 for(let i=0;i<shadow.data.length;i+=4){shadow.data[i]=30;shadow.data[i+1]=17;shadow.data[i+2]=41}
 let image,buf,z,oldW=0,oldH=0;
 function raster(o,b,scale,scene,ox,oy){
  const A=o.v,I=o.idx,t=o.t,w=oldW,h=oldH,ns=t.w;
  const P=o.xy||(o.xy=new Float32Array(A.length));
  for(let k=0;k<A.length;k+=6){
   let x=A[k]-836,y=A[k+1]-470.5,d=A[k+2],dx=x*b.c+d*b.s,d1=d*b.c-x*b.s,dy=y*b.ct-d1*b.st,d2=d1*b.ct+y*b.st,f=F/(F+d-d2);
   P[k]=(836+dx*f-b.x)*scale-ox;P[k+1]=(470.5+dy*f-b.y)*scale-oy;P[k+2]=d2*f;
   P[k+3]=A[k+3];P[k+4]=A[k+4];P[k+5]=A[k+5]
  }
  for(let i=0;i<I.length;i+=3){
   const a=I[i]*6,j=I[i+1]*6,k=I[i+2]*6;
   let x=P[a],y=P[a+1],x2=P[j],y2=P[j+1],x3=P[k],y3=P[k+1];
   let l=max(0,ceil(min(x,x2,x3)-.5)),r=min(w-1,floor(max(x,x2,x3)-.5)),top=max(0,ceil(min(y,y2,y3)-.5)),bottom=min(h-1,floor(max(y,y2,y3)-.5));
   if(l>r||top>bottom)continue;
   let s=x2-x,e=y2-y,f=x3-x,g=y3-y,det=s*g-e*f;
   if(abs(det)<.0001)continue;
   let rx=g/det,ry=-f/det,tx=-e/det,ty=s/det;
   for(let row=top;row<=bottom;row++){
    let B=(l+.5-x)*rx+(row+.5-y)*ry,C=(l+.5-x)*tx+(row+.5-y)*ty;
    for(let col=l,q=row*w+l;col<=r;col++,q++,B+=rx,C+=tx){
     let D=1-B-C;if(B<-.001||C<-.001||D<-.001)continue;
     let dep=D*P[a+2]+B*P[j+2]+C*P[k+2];if(dep<z[q])continue;
     let u=D*P[a+3]+B*P[j+3]+C*P[k+3],v=D*P[a+4]+B*P[j+4]+C*P[k+4];
     let pix=t.word[min(ns-1,u|0)+min(t.h-1,v|0)*ns];if((pix>>>24)<36)continue;
     z[q]=dep;buf[q]=pix
    }
   }
  }
 }
 function reset(w,h){
  if(w!==oldW||h!==oldH){
   tmp.width=oldW=w;tmp.height=oldH=h;
   image=cx.createImageData(w,h);buf=new Uint32Array(image.data.buffer);z=new Float32Array(w*h)
  }else buf.fill(0);
  z.fill(-10000)
 }
 return function(mdl,p,b){
  const actor=prepare(mdl,p,b),m=mdl.m,scale=c.width/b.w;
  const tilted=abs(b.s)+abs(b.st)>.0002;
  ctx.setTransform(1,0,0,1,0,0);
  ctx.drawImage(mdl.world.t.img,b.x-b.w/2,b.y-b.h/2,b.w,b.h,0,0,c.width,c.height);
  if(tilted){
   let w=min(1096,c.width),h=ceil(w*b.h/b.w);
   reset(w,h);raster(mdl.world,b,w/b.w,true,-w*.5,-h*.5);cx.putImageData(image,0,0);ctx.drawImage(tmp,0,0,c.width,c.height)
  }
  ctx.setTransform(scale,0,0,scale,c.width*.5-scale*b.x,c.height*.5-scale*b.y);
  // Specular crests drift across the water between the hull and the quay.
  ctx.fillStyle='#ffeac0';let v=mdl.world.v,sea=mdl.world.sea;
  for(let j=0;j<sea.length;j+=2){
   const k=sea[j],x=v[k],y=v[k+1],pulse=sin(x*.074+y*.31+p.t*1.34)+cos(x*.101-y*.66-p.t*.9);
   if(pulse<1.63)continue;
   const [u,q]=project(x,y,v[k+2],b);ctx.globalAlpha=(pulse-1.63)*.76;ctx.fillRect(u+sin(y+p.t)*3,q,m.ink?6:11,1.25)
  }ctx.globalAlpha=1;
  function glow(x,y,r,t){
   let l=ctx.createRadialGradient(x,y,.1,x,y,r);l.addColorStop(0,'rgba(255,196,82,'+t+')');l.addColorStop(1,'rgba(255,183,65,0)');ctx.fillStyle=l;ctx.fillRect(x-r,y-r,2*r,2*r)
  }
  glow(...m.lamp,53,.13+.052*sin(p.t*5));if(p.flash>.01)glow(m.bell[0],176,148,p.flash*.66);
  if(!tilted){
   // Update only the two small articulated regions.
   const boxes=[[m.bell[0]-116,m.bell[1]-18,269,318],[1070,207,192,208]];
   for(let [x,y,w,h] of boxes){
    const f=min(1.15,scale);
    if(abs(p.bell)<.001&&x<950)continue;
    reset(ceil(w*f),ceil(h*f));raster(mdl.world,b,f,true,(x-b.x)*f,(y-b.y)*f);
    cx.putImageData(image,0,0);ctx.drawImage(tmp,x,y,w,h)
   }
  }
  let [x,y]=b.foot,s=sOf(p.y);
  for(let i=0;i<occlusion.length;i++)shadow.data[4*i+3]=occlusion[i]*.86;
  sx.putImageData(shadow,0,0);
  const unit=s/.321;
  ctx.drawImage(shad,x-168.5*unit,y-40.5*unit,sw*unit,sh*unit);
  // Supersample a small moving crop, so boot edges remain crisp on retina screens.
  const f=clamp(scale*1.35,1,2.24),lo=floor((x-b.x-252*s)*f),hi=floor((y-b.y-394*s)*f);
  reset(ceil(504*s*f),ceil(449*s*f));
  raster(actor,b,f,false,lo,hi);cx.putImageData(image,0,0);ctx.drawImage(tmp,b.x+lo/f,b.y+hi/f,tmp.width/f,tmp.height/f)
 }
}
return {maps,inside,build,project,ground,sOf,cpu,gpu,select}
})();

