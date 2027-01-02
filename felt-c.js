'use strict';
// The miniature uses the four existing views of amuC at native resolution.
// All positions in the pattern are in mm-like sheet units, with y=810 at
// the floor. UVs stay fixed on the surfaces when the player rotates.
function FeltCast(t){
 if(t.w!==1774||t.h!==887)throw Error('阿沐 C 版的四視圖尺寸有誤');
 const M=THREE.Matrix4,{sin,cos,PI,min,max,sqrt,abs,hypot,exp}=Math,tau=PI*2;
 const mix=(a,b,k)=>a+(b-a)*k,clamp=(v,a=0,b=1)=>min(b,max(a,v));
 const smooth=(a,b,x)=>{let f=clamp((x-a)/(b-a));return f*f*(3-2*f)};
 const reel=(a,k=.65)=>mix(sin(a),2/PI*Math.asin(clamp(sin(a),-1,1)),k);
 const softPow=(x,k)=>Math.sign(x)*abs(x)**k;
 const points=[],tex=[],tri=[],bones=[],influence=[],strength=[],zones=[];
 // A joint is an offset about a point in the measured rest coordinates.
 // Blend the two transforms spanning each sleeve, leg and stretch of cloth.
 function bone(parent,name,x,y,z){
  let i=bones.length;
  bones.push({parent,name,x,y:810-y,z,m:new M()});return i
 }
 const root=bone(-1,'Root',0,810,0),hip=bone(root,'Hips',0,500,-2);
 const back=bone(hip,'Spine',0,454,0),chest=bone(back,'Chest',0,372,-2);
 const neck=bone(chest,'Neck',0,302,0),head=bone(neck,'Head',0,265,4);
 const bell=bone(head,'Chime',-69,181,-187);
 const bag=bone(chest,'Satchel',-56,348,-57);
 const legs=[],arms=[];
 for(let i=0;i<2;i++){
  const side=i?1:-1,s=i?'.L':'.R',x=side*48;
  let a=bone(hip,'Leg'+s,x,500,-2),b=bone(a,'Shin'+s,x+side*5.8,643.95,1.3),c=bone(b,'Foot'+s,x+side*10.3,781,-2);
  legs.push([a,b,c,bone(c,'Toe'+s,x+side*12,796,43)]);
  a=bone(chest,'Clavicle'+s,side*15,335,0);b=bone(a,'Arm'+s,side*87,354,0);c=bone(b,'Elbow'+s,side*109,442,-3);
  arms.push([a,b,c,bone(c,'Hand'+s,side*112,515,4)])
 }
 const fabric=[],tail=[];
 for(let j=0;j<5;j++){
  fabric.push(bone(j?fabric[j-1]:chest,'Mantle'+j,0,328+j*60,-52-j*24));
  tail.push(bone(j?tail[j-1]:chest,'Wind0_'+j,-55-j*31,317+j*14,-42-j*51))
 }
 function segment(seq,u){
  u=clamp(u,0,seq.length-1);let i=u|0;
  return [seq[i],seq[min(i+1,seq.length-1)],u-i]
 }
 function vertex(x,y,z,u,v,j,light=1){
  points.push(x,810-y,z);tex.push(u,v,light);
  if(typeof j==='number'){influence.push(j,j);strength.push(0)}
  else{influence.push(j[0],j[1]);strength.push(j[2])}
 }
 function surface(name,n,h,fn){
  let base=points.length/3;
  for(let i=0;i<=h;i++)for(let j=0;j<=n;j++){
   fn(j/n,i/h,i,j);
   if(i<h&&j<n){
    let p=base+i*(n+1)+j,r=p+n+1;
    tri.push(p,r,p+1,p+1,r,r+1)
   }
  }
  zones.push([name,base,points.length/3])
 }
 // The first column is a station in the section. Interpolate the observed
 // silhouettes with monotone cubics so that small cuffs keep their edges.
 function profile(rows,x){
  let k=0;while(k+2<rows.length&&x>rows[k+1][0])k++;
  let a=rows[k],b=rows[k+1],l=rows[max(k-1,0)],r=rows[min(k+2,rows.length-1)];
  let d=b[0]-a[0],f=clamp((x-a[0])/d);
  return a.map((v,i)=>{
   let g=b[i]-v,h=(b[i]-l[i])*d/(b[0]-l[0]),j=(r[i]-v)*d/(r[0]-a[0]);
   return mix(v,b[i],f*f*(3-2*f))+f*(1-f)*((1-f)*(g*h>0?h:0)-f*(g*j>0?j:0))
  })
 }
 function tube(name,rows,binding,n=32,density=3,exponent=1){
  // [row, X, Z, width radius, depth radius, U, V, U radius]
  let count=rows.length-1;
  const stations=Array.from({length:count*density+1},(_,i)=>{
   let u=i/density,k=min(count-1,u|0);
   return profile(rows,mix(rows[k][0],rows[k+1][0],u-k))
  });
  surface(name,n,count*density,(s,f,i)=>{
   let [y,x,z,w,r,u,v,du]=stations[i],a=s*tau-PI,X=softPow(sin(a),exponent),Z=softPow(cos(a),exponent);
   vertex(x+w*X,y,z+r*Z,u+du*reel(a,.54),v,typeof binding==='function'?binding(y,X,Z):binding,.953+.047*Z+.031*X)
  })
 }
 // Facial chart. Roll the fourth capture back to level using the line
 // between the two glass beads. Keep the bead, brow, smile, freckles,
 // nose and cheek colour together in one uninterrupted projection.
 const C=.978148,S=.207912;
 const portrait=[[-73,1,0],[-62,42,0],[-46,60,2],[-22,71,3],[0,72,4],[19,72,4],[36,68,4],[53,55,6],[63,38,9],[68,24,14],[70,1,16]];
 // Project the photographed front shot. Reuse the unobstructed eye and
 // temple on the opposite side of the three-quarter view. Unwrap this
 // transition once in model space, never while the player turns.
 const pixels=new Uint8ClampedArray(t.w*1152*4);pixels.set(t.data);
 function pick(x,y,out){
  x-=.5;y-=.5;
  let ix=x|0,iy=y|0,q=(iy*t.w+ix)*4,dy=y-iy,dx=x-ix,b=q+t.w*4;
  for(let k=0;k<3;k++)out[k]=mix(mix(pixels[q+k],pixels[q+4+k],dx),mix(pixels[b+k],pixels[b+4+k],dx),dy)
 }
 const near=[0,0,0],far=[0,0,0];
 for(let row=0;row<240;row++){
  let [h,r,q]=profile(portrait,mix(-73,70,row/239));
  const dy=min(60,h);
  for(let col=0;col<896;col++){
   const a=tau*(col/895-.5),dx=clamp(r*sin(.415+a)+q*.34,-66,61-22*smooth(21,59,h));
   const edge=clamp(r*sin(.415-a)+q*.34,-66,61-22*smooth(21,59,h));
   pick(1609+C*dx+S*dy,211+C*dy-S*dx,near);
   pick(1609+C*edge+S*dy,211+C*dy-S*edge,far);
   const cheek=smooth(20,34,h);
   const weight=smooth(.105+.25*cheek,.263+.22*cheek,a);
   const i=4*((row+898)*t.w+col+16);
   for(let k=0;k<3;k++)pixels[i+k]=mix(near[k],far[k],weight);
   pixels[i+3]=255
  }
 }
 let img;
 if(t.img){
  img=document.createElement('canvas');img.width=t.w;img.height=1152;
  img.getContext('2d').putImageData(new ImageData(pixels,t.w,1152),0,0)
 }
 t={w:t.w,h:1152,img,data:pixels,word:new Uint32Array(pixels.buffer)};
 surface('porcelain',108,60,(s,f)=>{
  const a=tau*(s-.5),[h,r,q]=profile(portrait,mix(-73,70,f)),c=cos(a),w=sin(a);
  const x=w*r,z=c*r*.989+q;
  vertex(x,211+h*.99-z*.105,4+z*.99+h*.105,16.5+s*895,898.5+f*239,head,1-.12*smooth(38,70,h))
 });
 // Back of the head, nape and flared locks. Coordinates in views 1 and 3.
 // At the temples the edge follows the actual boundary of the brown locks.
 for(let side of [-1,1]){
  surface('locks',57,35,(s,f)=>{
   const a=.73+s*(PI-.73),e=smooth(.74,1.21,a),n=smooth(1.03,2.63,a);
   let bottom=138+92*e+52*n+9*cos(a*10+.71)+4*sin(a*23);
   let y=mix(126,bottom,f),d=(y-204)/88;
   let radius=(81+6*n)*sqrt(max(.08,1-d*d))*mix(.764,1,smooth(.73,1.09,a));
   radius+=f*(2.5*cos(a*19+y*.027)+1.8*sin(a*37+y*.061));
   const x=side*sin(a)*radius,z=-5+cos(a)*radius;
   let u=1136-32*reel(9.3*s-.89,.43),v=220+9*s+f*43;
   u=clamp(u,1097,1174);
   vertex(x,y-z*.104,z,u,v,head,.91+.08*cos(a*22+y*.05))
  });
  // Ear in the third photograph, including its shaded inner fold.
  surface('ear',32,14,(s,f)=>{
   let a=tau*s,r=sin(PI*f),x=sin(a)*r,y=cos(PI*f),z=cos(a)*r;
   vertex(side*(71+15*x),236+15*y,12+14*z,1190+9.9*(z*.93+x*.26),236+9.7*y,head,.97)
  })
 }
 // Tilted brim and curved, drooping hat. Turn each seam with the crown,
 // including the gold leaf band and the original stitched edge.
 const rim=[[0,0,-4],[1,104,-4],[2,112,-3],[3,116,1],[4,115,6],[5,111,8],[6,0,8]];
 surface('felt brim',86,18,(s,f)=>{
  let a=tau*s, [k,r,h]=profile(rim,f*6),c=cos(a),w=sin(a);
  let x=r*w,z=r*c,y=174+h-.422*z+.158*x+4.5*sin(a*3+.38);
  const u=277+42*reel(2*a)*clamp(r/82),v=210-.88*(u-277)+h*.72+(r-103)*.4;
  vertex(x,y-4,z,u,clamp(v,143,241),head,.92+.09*cos(a-.43))
 });
 const hat=[[0,0,169,0,92],[1,0,164,-1,98],[2,0,154,-3,95],[3,-1,139,-9,91],[4,-2,129,-15,91],[5,-4,113,-27,80],[6,-13,100,-52,61],[7,-20,91,-75,45],[8,-31,95,-99,41],[9,-40,103,-121,39],[10,-48,106,-141,32],[11,-59,117,-162,28],[12,-65,133,-180,20],[13,-69,155,-186,14],[14,-69,184,-187,6]];
 const band=[[212,223,9],[207,239,14],[199,252,14],[190,271,16],[178,287,18],[162,303,18],[146,311,18],[128,321,17],[111,331,14]];
 const curve=[-.43,-.425,-.42,-.42,-.46,-.61,-1.02,-1.47,-1.59,-1.78,-1.97,-2.33,-2.77,-3.04,-3.13];
 function crown(s,f,trim){
  let i=14*f,a=s*tau,w=sin(a),c=cos(a),[,x,y,z,r]=profile(hat,i);
  let n=min(i|0,13),turn=mix(curve[n],curve[n+1],i-n);
  let wrinkle=1+.029*cos(5*a+i*.53)+.013*sin(13*a-i*1.2);
  let k=(r+trim)*c*wrinkle,l=(r+trim)*w*wrinkle;
  let u=243+reel(3*a)*39,v=117+20*reel(i*.908+1.6)-(u-248)*.181;
  if(trim){
   let j=(reel(2*a-.31,.29)+1)*3.99,m=j|0,g=band[m],h=band[m+1];
   let offset=(i-2.73)*11.8;
   u=mix(g[1],h[1],j-m)+offset*.722;
   v=mix(g[0],h[0],j-m)+offset*.656
  }
  vertex(x+l,y+k*sin(turn)+.118*l*(1-smooth(5,10,i)),z+k*cos(turn),u,v,head,.977+.101*c+.05*w)
 }
 surface('bent crown',72,70,(s,f)=>crown(s,f,0));
 surface('laurel',104,14,(s,f)=>crown(s,(1.37+f*2.72)/14,1.7));
 tube('hat bell',[[179,-69,-187,3,3,143,181,2],[192,-69,-187,4,4,139,193,3],[199,-69,-187,12,12,137,199,11],[216,-69,-187,24,24,136,215,23],[221,-69,-187,26,26,136,220,24],[237,-69,-187,18,18,136,236,17],[244,-69,-187,2,2,136,244,2]],bell);

 // Tailoring measurements from the doll. The shafts of the boots,
 // rolled cuffs, cropped trousers and shoulders have different profiles.
 const trunk=y=>segment([chest,back,hip],smooth(374,504,y)*2);
 tube('tunic',[[281,0,0,41,38,1617,304,29],[316,0,0,77,59,1626,335,50],[346,0,0,95,72,1636,359,54],[384,0,1,87,72,1631,386,55],[417,0,1,81,69,1638,415,51],[457,0,0,76,65,1642,456,53],[470,0,0,78,68,1642,465,53],[482,0,0,78,69,1642,487,53],[496,0,0,83,65,1642,494,53],[515,0,0,88,62,1634,515,48],[549,0,0,75,50,1622,550,48],[564,0,0,40,25,1622,556,23]],trunk,54);
 for(let i=0;i<2;i++){
  const sign=i?1:-1,x=sign*48,c=sign*52,b=sign*58.3;
  const [leg,knee,boot,toe]=legs[i], [collar,arm,elbow,hand]=arms[i];
  const legJoint=y=>segment([hip,leg,knee,boot],smooth(481,553,y)+smooth(600,685,y)+smooth(751,790,y));
  const armJoint=y=>segment([collar,arm,elbow,hand],smooth(318,372,y)+smooth(415,474,y)+smooth(503,533,y));
  tube('breeches',[[483,x*.67,0,35,37,1643,498,29],[511,x*.81,0,47,53,1643,514,35],[548,x,1,53,61,1642,548,38],[584,c,1,52,58,1640,584,39],[623,c,1,45,51,1642,620,36],[637,c,1,40,44,1642,637,36],[644,c,1,42,45,1642,644,37],[656,c,1,39,37,1642,655,31],[665,c,1,27,28,1640,664,17]],legJoint);
  tube('leg',[[642,c,0,23,24,1640,653,14],[665,c,0,22,22,1640,667,16],[690,c,-1,20,21,1640,675,15],[717,b,-1,18,20,1640,678,12]],legJoint);
  // Boot texture charts: both the broad front strap and side buckle.
  tube('turned boot',[[680,c,-1,21,22,1150,681,16],[684,c,-1,34,32,1147,687,30],[691,c,-1,35,32,1146,694,30],[707,c,-1,36,34,1147,707,28],[714,c,-1,31,31,1148,713,25],[729,b,-2,30,32,1148,728,26],[741,b,-2,34,35,1147,735,28],[751,b,1,34,37,1145,744,27],[766,b,5,32,36,1145,758,27],[777,b,5,32,35,1145,764,24]],legJoint);
  const shoe=[[744,26,27,0,1149,743,24],[755,32,39,3,1153,754,35],[766,35,55,16,1162,766,46],[773,38,68,27,1172,775,58],[781,40,71,30,1174,783,61],[793,40,72,30,1176,791,62],[799,41,73,30,1178,797,60],[806,39,71,30,1179,804,57],[810,35,66,29,1178,807,51],[810.1,0,0,14,1184,806,0]];
  surface('stitched sole',42,27,(s,f)=>{
   let [y,w,d,o,u,v,du]=profile(shoe,mix(744,810.1,f));
   const a=s*tau,l=softPow(sin(a),.77),r=softPow(cos(a),.86),z=o+d*r;
   vertex(b+l*w,y,z,u+du*reel(a+1.07,.48),v,segment([boot,toe],smooth(40,75,z)),.89+.08*l+.06*r)
  });
  const sleeveRows=[[313,61,0,10,12,1196,337,5],[345,75,0,40,40,1190,344,20],[371,90,0,44,43,1191,362,32],[384,95,0,47,45,1192,380,32],[390,96,0,48,47,1190,387,31],[398,98,0,47,46,1188,394,30],[402,98,0,36,38,1188,398,28]];
  surface('mantle seam',36,24,(s,f)=>{
   const a=s*tau,[y,x,z,d,r,u,v,du]=profile(sleeveRows,mix(314,402,f)),q=reel(a-.8*sign);
   vertex(sign*x+d*sin(a),y-10*sin(a)*sign,z+r*cos(a),u+du*q,v-du*q*.52+8*f,armJoint(y),.903+.095*cos(a))
  });
  tube('linen',[[366,92*sign,0,30,31,1199,432,18],[405,101*sign,0,35,36,1196,430,22],[440,109*sign,-3,33,33,1193,440,25],[454,110*sign,-2,34,34,1194,451,26],[460,111*sign,-2,42,41,1196,461,32],[473,111*sign,-1,41,41,1194,473,34],[479,111*sign,0,36,36,1197,480,30],[486,111*sign,0,25,26,1201,497,11],[504,112*sign,3,23,23,1201,504,14],[510,112*sign,3,28,25,1201,510,15],[516,112*sign,4,25,25,1201,515,14]],armJoint);
  tube('palm',[[508,112*sign,3,16,14,1204,521,12],[521,112*sign,5,18,19,1205,524,13],[542,113*sign,6,18,23,1207,542,16],[548,113*sign,7,16,20,1206,546,16],[553,113*sign,8,12,16,1203,550,14],[557,111*sign,9,2,2,1202,555,1]],armJoint);
  for(let n=0;n<4;n++){
   const finger=bone(hand,'Digit'+n+(i?'.L':'.R'),sign*113,545,6+(n-1.5)*10);
   const u=1194+n*7;
   surface('finger',16,12,(s,f)=>{
    const a=s*tau,r=6.2*sqrt(max(.01,1-smooth(.62,1,f))),h=538+f*(35-(n-1.8)**2*2.2);
    vertex(sign*(113-f*f*5)+r*1.65*sin(a),h,6+(n-1.5)*10+f*5+r*cos(a),u+3*cos(a),542+22*f,finger,.913+.103*cos(a-.45))
   })
  }
  tube('thumb',[[529,107*sign,15,7,6,1204,528,5],[544,106*sign,26,9,8,1204,544,7],[553,105*sign,31,7,6,1204,550,5],[556,105*sign,31,2,2,1204,552,1]],hand,16)
 }
 // Draped mantle, cut to the scalloped embroidered hem in the rear view.
 // Two layers with a turned edge and an intermediate lining.
 for(let side of [0,1]){
  surface('cloak',48,40,(s,f)=>{
   const a=(s-.5)*2.74,w=sin(a),l=cos(a),gather=sin(a*11+f*1.82);
   let y=314+f*(294-35*w*w+9*cos(a*6)*f);
   let x=w*(85+75*f)+f*f*48+gather*3*f;
   let z=-(72+f*155)*l+side*4-10+8*gather*f;
   let u=706-w*(41+59*f)-f*9,v=mix(440-17*w,581-63*w*w,f);
   vertex(x,y,z,u,v,segment(fabric,f*4),(.925+.082*gather)*(side?.76:1))
  })
 }
 // A narrow strap with the leather case resting on the right hip.
 surface('back strap',10,38,(s,q)=>{
  let a=.29-q*1.21+(s-.5)*.133, f=.613*q,w=sin(a);
  const gather=sin(a*11+f*1.82);
  let y=314+f*(294-35*w*w+9*cos(a*6)*f);
  let x=w*(85+78*f)+f*f*41+gather*3*f;
  let z=-(72+f*171)*cos(a)-15+8*gather*f;
  vertex(x,y,z,370-10*q+11*(s-.5),337+125*q,segment(fabric,f*4),.942)
 });
 // Bag chart is read from the first view, with its actual brass buckle.
 const satchel=[[460,0,0,478],[468,47,21,482],[479,57,26,487],[521,58,28,531],[561,56,28,564],[575,50,25,581],[583,35,19,587],[585,2,1,588]];
 surface('case',48,28,(s,f)=>{
  let [y,w,d,v]=profile(satchel,460+f*125),a=s*tau,X=softPow(sin(a),.43),Z=softPow(cos(a),.47);
  vertex(-111-.779*w*X-.627*d*Z,y+5*X,-141+.627*w*X-.779*d*Z,347+X*w*.907,v+3*X,bag,.92+.09*Z)
 });
 // Twisted knitted scarf around the neck and a tapering loose end.
 tube('rib knit',[[258,0,0,42,46,1612,280,38],[267,1,0,67,66,1616,286,56],[283,-1,0,82,76,1609,295,68],[297,-3,0,84,78,1607,302,70],[310,-3,1,81,77,1609,310,69],[319,1,2,83,78,1610,319,66],[333,2,1,76,73,1611,330,57],[342,3,1,58,56,1608,336,48],[348,0,0,39,41,1609,338,31]],chest,56);
 const ribbon=[[0,309,-42,-32,23,260,344],[1,316,-13,-108,22,211,374],[2,335,24,-192,25,164,372],[3,310,57,-264,24,111,362],[4,349,75,-345,23,71,388]];
 surface('muffler',22,44,(s,f)=>{
  let [i,y,x,z,w,u,v]=profile(ribbon,4*f),a=tau*s,j=sin(a),q=cos(a);
  vertex(x+q*9,y+w*j,z-4*q-j*10,u,v+j*17,segment(tail,i),.994+.035*j)
 });
 for(let k=0;k<8;k++){
  surface('fringe',9,7,(s,f)=>{
   let j=k-3.5,l=32+10*sin(k*3.43),a=tau*s,r=3.1*(1-.7*f*f*f);
   vertex(75+f*l*.46+cos(a)*r,349+j*5.9+f*l*.62+sin(a)*r+f*j*1.37,-345-l*f*.91-j*2,95-f*19,361+j*4+f*9,tail[4],.95+.11*sin(a))
  })
 }

 const N=points.length/3,P=new Float32Array(points),I=new Uint8Array(influence),W=new Float32Array(strength);
 const V=new Float32Array(N*6),S3=new Float32Array(N*3),support=[[0,0,0],[0,0,0]];
 for(let i=0;i<N;i++){
  V[i*6+3]=tex[3*i];V[i*6+4]=tex[3*i+1];V[i*6+5]=tex[3*i+2]
 }
 const geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.BufferAttribute(P,3));geo.setIndex(tri);geo.computeVertexNormals();
 const normals=geo.attributes.normal.array,brightness=new Float32Array(N);
 for(const [name,first,end] of zones){
  const rev=['bent crown','laurel','cloak','muffler','fringe','felt brim'].includes(name);
  for(let i=first;i<end;i++){
   if(rev)for(let k=3*i;k<3*i+3;k++)normals[k]*=-1;
   const y=810-P[3*i+1];
   let ao=1;
   if(name==='porcelain')ao-=.15*smooth(200,149,y)+.093*smooth(242,281,y);
   if(name==='linen')ao-=.234*smooth(425,392,y);
   if(name==='leg'||name==='palm')ao-=.172*smooth(29,7,y-(name==='leg'?644:508));
   if(name==='breeches')ao-=.15*smooth(570,499,y);
   if(name==='stitched sole')ao-=.18*smooth(779,811,y);
   const mottling=sin(i*247.23+P[3*i+2]*.161)*cos(i*1493.14);
   brightness[i]=V[6*i+5]*ao*(1+mottling*(name==="porcelain"?.006:.065))
  }
 }
 const out={v:V,t,idx:new Uint32Array(tri),support,shadow:S3,triangleCount:tri.length/3,travelTriangles:tri.length/3,deform};
 const rot=new M(),offset=new M(),angles=new THREE.Euler();
 const kind=bones.map(b=>b.m.elements);
 function deform(J,p,height,cam){
  const t=p.t,detail=p.detail||0,w=p.speed;
  const el=.333-.216*detail,sy=sin(el),cy=cos(el),k=height/734,dep=1.73*(p.y-710);
  for(let i=0;i<bones.length;i++){
   const {m,name,x,y,z,parent}=bones[i];
   if(i===root){m.makeRotationY(PI-p.heading);continue}
   const r=J[name].rotation;
   angles.copy(r);
   if(name==='Hand.L')angles.x-=(p.greeting||0)*.29;
   if(i===head){angles.x-=.023;angles.y+=.023*sin(t*1.4)-.09*(p.watch||0)*(1-detail)}
   if(i===bell){angles.x+=.142*sin(p.phase+.6)*w;angles.z+=.173*w*sin(p.phase-.29)}
   if(i===hip){
    offset.makeTranslation(J.Hips.position.x*277,(J.Hips.position.y-.963)*322,-1.9);
    m.multiplyMatrices(bones[parent].m,offset)
   }else m.copy(bones[parent].m);
   if(i===head){m.multiply(offset.makeTranslation(x,y,z));m.scale({x:1.08,y:1.05,z:1.08});m.multiply(offset.makeTranslation(-x,-y,-z))}
   if(i===bag){angles.x*=.65;angles.z-=.049}
   if(name.startsWith('Arm.'))angles.z+=(i===arms[0][1]?-.001:.001);
   if(name.startsWith('Elbow.'))angles.x+=.054;
   if(name.startsWith('Mantle')){angles.x*=.5;angles.y*=.53}
   if(name.startsWith('Wind')){angles.x*=.73;angles.y*=.71;angles.z*=.6}
   rot.makeRotationFromEuler(angles);
   const a=rot.elements;
   rot.setPosition(x-x*a[0]-y*a[4]-z*a[8],y-x*a[1]-y*a[5]-z*a[9],z-x*a[2]-y*a[6]-z*a[10]);
   m.multiply(rot)
  }
  let bottom=Infinity;
  for(let i=0,j=0,l=0;i<N;i++,j+=3,l+=6){
   let a=kind[I[2*i]],b=kind[I[2*i+1]],blend=W[i],x=P[j],y=P[j+1],z=P[j+2];
   let X=a[0]*x+a[4]*y+a[8]*z+a[12],Y=a[1]*x+a[5]*y+a[9]*z+a[13],Z=a[2]*x+a[6]*y+a[10]*z+a[14];
   if(blend){
    X+=blend*(b[0]*x+b[4]*y+b[8]*z+b[12]-X);
    Y+=blend*(b[1]*x+b[5]*y+b[9]*z+b[13]-Y);
    Z+=blend*(b[2]*x+b[6]*y+b[10]*z+b[14]-Z)
   }
   const nx=normals[j],ny=normals[j+1],nz=normals[j+2];
   const dot=.64*(a[0]*nx+a[4]*ny+a[8]*nz)+.74*(a[1]*nx+a[5]*ny+a[9]*nz)+.19*(a[2]*nx+a[6]*ny+a[10]*nz);
   V[l+5]=brightness[i]*(.956+.179*dot+.115*max(0,2.1*dot-1.18));
   X*=k;Y*=k;Z*=k;
   bottom=min(bottom,Y);
   S3[j]=X;S3[j+1]=Y;S3[j+2]=Z*sy;
   V[l]=p.x+X;V[l+1]=p.y-Y*cy+Z*sy;V[l+2]=dep+Y*sy+Z*cy+28
  }
  // One vertical translation preserves all relative joint positions.
  for(let j=1,l=1;j<S3.length;j+=3,l+=6){
   S3[j]-=bottom;V[l]+=bottom*cy;V[l+1]-=bottom*sy
  }
  for(let i=0;i<2;i++){
   const a=kind[legs[i][2]],x=i?58:-58;
   support[i][0]=k*(a[0]*x+25*a[8]+a[12]);
   support[i][1]=k*sy*(a[2]*x+25*a[10]+a[14]);
   support[i][2]=1-smooth(3,30,(a[1]*x+25*a[9]+a[13])-bottom/k)
  }
  return out
 }
 return out
}
