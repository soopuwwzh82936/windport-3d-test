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
  // Keep bilinear footprints inside the silhouette at the ankle, the
  // little chime and the edge of the waistcoat, even with mipmapping.
  if(pixels[4*((v|0)*t.w+(u|0))+3]<249){
   findEdge:for(let radius=1;radius<=29;radius++){
    for(let k=0;k<12;k++){
     const a=k*PI/6,ux=u+radius*cos(a),vy=v+radius*sin(a);
     if(pixels[4*((vy|0)*t.w+(ux|0))+3]>252){u=ux;v=vy;break findEdge}
    }
   }
  }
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
  zones.push([name,base,points.length/3,n,h])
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
 // A small swatch of braided crimson dyed fibre for the homecoming knot.
 for(let y=965;y<1076;y++)for(let x=950;x<982;x++){
  const i=4*(x+y*t.w),u=sin(x*2.34+y*.71)+sin(y*.46-x*.59);
  pixels[i]=204+u*15;pixels[i+1]=54+u*8;pixels[i+2]=32+u*6;pixels[i+3]=255
 }
 // Reweave the cape in its own flat chart. A strip of indigo from
 // the centre is repeated on the bias. Sample the leaf and stem detail
 // from the embroidered corner at the original stitch spacing.
 const wool=[0,0,0],silk=[0,0,0];
 function repeat(q){const m=(q%2+2)%2;return m>1?2-m:m}
 for(let y=-3;y<=246;y++)for(let x=-4;x<=586;x++){
  const s=x/582,h=(243-y)*1.127;
  const warp=x*(1-.0021*h)+18*sin(s*4.02+h*.008);
  pick(663+repeat((warp+h*.25)/53)*43,443+repeat((h-warp*.37)/74)*57,wool);
  let u=743+min(40,.247*max(0,h-18))-(s-.343)*(531-.57*h);
  let v=625-h-.32*max(0,741-u)+.6*max(0,632-u);
  const lo=575+max(0,562-v)*.52,hi=min(784,747+max(0,603-v)*.244);
  pick(clamp(u,lo,hi),clamp(v,401,607),silk);
  let amount=smooth(406,447,v)*smooth(lo,lo+12,u)*smooth(hi,hi-5,u)*smooth(7,14,h);
  amount*=smooth(-9,13,silk[0]-silk[2])*smooth(42,104,silk[0]);
  const seam=smooth(2.4,.42,abs(h-7.2))*smooth(-.18,.5,cos(.399*x));
  const grain=clamp(57/(wool[0]*.4+wool[1]*.4+wool[2]*.2+1),.804,1.27)*(.996+.043*sin(x*.15+h*.055)+.037*sin(s*35+.17*sin(h*.04)))*(.90+.1*smooth(0,5,h));
  const i=4*((y+898)*t.w+x+1016);
  for(let k=0;k<3;k++){
   let col=mix(wool[k]*grain,silk[k]*1.04,amount);
   pixels[i+k]=mix(col,193-k*32,seam*.85)
  }
  pixels[i+3]=255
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
  // The nape is revealed when the head turns away from the camera.
  // Wrap overlapping felt locks around the underside of the cap.
  for(let k=0;k<8;k++){
   surface('nape',16,13,(s,f)=>{
    let a=1.44+k*.224+.17*f-.16*sin(PI*f+.65*k),r=sin(PI*(.042+.956*f))**.76;
    const base=188+7*cos(k*1.7),h=base+f*(66+27*smooth(0,3,k)+6*cos(k*3.6));
    const radial=83-27*smooth(207,294,h)+r*11*cos(s*tau);
    const tangent=17*r*sin(s*tau);
    const u=1126+5*sin(.91*k)+13*sin(s*tau-.23)*r,v=222+30*f+3*sin(k);
    vertex(side*(sin(a)*radial+cos(a)*tangent),h,cos(a)*radial-6-sin(a)*tangent,u,v,head,.884+.106*cos(s*tau)-.1*smooth(.7,1,f))
   })
  }
  surface('hairline',32,18,(s,f)=>{
   const a=1.14+2.01*s,y=199+75*f,r=76-39*smooth(220,282,y);
   vertex(side*sin(a)*r,y,cos(a)*r,1139+13*cos(3*a),232+19*f,head,.703)
  });
  // Ear in the third photograph, including its shaded inner fold.
  surface('ear',32,14,(s,f)=>{
   let a=tau*s,r=sin(PI*f),x=sin(a)*r,y=cos(PI*f),z=cos(a)*r;
   vertex(side*(73+14*x),235+16*y,16+14*z,1190+9.9*(z*.93+x*.26),236+9.7*y,head,.97)
  })
 }
 // Tilted brim and curved, drooping hat. Turn each seam with the crown,
 // including the gold leaf band and the original stitched edge.
 const rim=[[0,0,-4],[1,104,-4],[2,112,-3],[3,116,1],[4,115,6],[5,111,8],[6,0,8]];
 function feltUV(a,y){
  // Mirrored repeat stays in the blue wool above the laurel band.
  return [250+32*reel(a,.92),121+24*reel(y,.94)-4*reel(a,.92)]
 }
 function brim(a,r,h){
  let x=r*sin(a),z=r*cos(a),y=170+h-.469*z+.139*x+4.5*sin(a*3+.38)+.018*(116-r)*sin(5*a);
  return [x,y,z]
 }
 surface('felt brim',108,24,(s,f)=>{
  let a=tau*s, [k,r,h]=profile(rim,f*6),c=cos(a),w=sin(a);
  vertex(...brim(a,r,h),...feltUV(r*w*.049,r*c*.056),head,(.892+.064*cos(a-.43))*(1-.202*smooth(101,83,r)))
 });
 for(let i=0;i<54;i++){
  surface('brim binding',6,5,(s,f)=>{
   let a=tau*(i+f*.54)/54,r=1.6*sin(f*PI)**.5;
   vertex(...brim(a,116.22+r*cos(s*tau),3+r*sin(s*tau)),142+.78*sin(a),215+1.2*cos(s*tau),head,.713+.116*cos(s*tau))
  })
 }
 const hat=[[0,0,188,0,89],[1,0,169,-1,98],[2,0,154,-3,95],[3,-1,139,-9,91],[4,-2,129,-15,91],[5,-4,113,-27,80],[6,-13,100,-52,61],[7,-20,91,-75,45],[8,-31,95,-99,41],[9,-40,103,-121,39],[10,-48,106,-141,32],[11,-59,117,-162,28],[12,-65,133,-180,20],[13,-69,155,-186,14],[14,-69,184,-187,6]];

 const curve=[-.43,-.425,-.42,-.42,-.46,-.61,-1.02,-1.47,-1.59,-1.78,-1.97,-2.33,-2.77,-3.04,-3.13];
 function crown(s,f,trim){
  let i=14*f,a=s*tau,w=sin(a),c=cos(a),[,x,y,z,r]=profile(hat,i);
  let n=min(i|0,13),turn=mix(curve[n],curve[n+1],i-n);
  let wrinkle=1+.029*cos(5*a+i*.53)+.013*sin(13*a-i*1.2);
  let k=(r+trim)*c*wrinkle,l=(r+trim)*w*wrinkle;
  let [u,v]=feltUV(5*a+.17*i,i*1.046+.21*sin(3*a));
  if(trim){
   const j=reel(2*a-.3,.98)*1.185;
   const offset=(i-2.6)*11;
   u=701+67*sin(j)+offset*sin(j);
   v=140+(71+offset)*cos(j)-6*sin(j)
  }
  vertex(x+l,y+k*sin(turn)+.118*l*(1-smooth(5,10,i)),z+k*cos(turn),u,v,head,(trim?.949:.913)+.108*c+.051*w-.123*exp(-((i-4.11)**2)*7))
 }
 surface('bent crown',72,70,(s,f)=>crown(s,f,0));
 surface('laurel',104,14,(s,f)=>crown(s,(1.37+f*2.72)/14,1.7));
 tube('hat bell',[[179,-69,-187,3,3,137,197,2],[192,-69,-187,4,4,137,201,3],[199,-69,-187,12,12,137,199,11],[216,-69,-187,24,24,136,215,23],[221,-69,-187,26,26,136,220,24],[237,-69,-187,18,18,136,236,17],[244,-69,-187,2,2,136,244,2]],bell);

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
  // The welt, leather upper and cuff share the same last. The outward
  // side is taken from the profile view. Both buckles now face outward.
  const binding=y=>segment([knee,boot],smooth(717,773,y));
  const last=[[679,27,27,-1,1155,682,19],[684,34,34,-1,1156,691,29],
   [703,36,36,-1,1156,713,32],[711,35,34,-1,1156,721,31],
   [715,31,31,-1,1155,724,30],[724,32,34,-2,1156,731,32],
   [739,35,38,-2,1157,746,35],[748,35,40,0,1159,753,37],
   [759,36,49,9,1167,760,45],[772,38,66,24,1181,771,60],
   [779,39,70,28,1182,780,60],[789,39,70,29,1182,789,61],
   [792,39,70,29,1183,791,60]];
  surface('turned boot',56,48,(s,f)=>{
   const [y,w,d,o,u,v,du]=profile(last,679+113*f),a=tau*s,r=softPow(cos(a),.85),l=softPow(sin(a),.78);
   const flat=smooth(0,-.75,l*sign),tip=smooth(747,794,y);
   const q=mix(r,.82*r-.07,flat)+.067*l*smooth(.4,.98,r);
   vertex(mix(c,b,smooth(680,720,y))+w*l,y,o+d*r,u+q*du,v+.8*l,binding(y),
    (.91+.092*sign*l-.045*r)*(1-.21*flat-.1*smooth(704,712,y)*(1-smooth(715,720,y))))
  });
  const shoe=[[789,38,68,28,1182,789,54],[792,41,72,29,1181,794,60],[796,41,72,29,1181,797,60],
   [800,40,71,29,1181,800,60],[805,39,71,29,1181,803,60],[808,37,68,28,1182,806,52],[810,33,64,27,1181,806,47],[810.1,1,.1,17,1181,806,1]];
  surface('stitched sole',48,18,(s,f)=>{
   let [y,w,d,o,u,v,du]=profile(shoe,mix(789,810.1,f));
   const a=s*tau,l=softPow(sin(a),.77),r=softPow(cos(a),.86),z=o+d*r;
   vertex(b+l*w,y-3.2*smooth(55,98,z),z,u+du*r,v,boot,(.82+.08*l+.06*r)*(1+.39*smooth(789,793,y)*(1-smooth(795,799,y))))
  });
  surface('cuff lining',32,6,(s,f)=>{
   const a=tau*s;
   vertex(c+(22+f*10)*sin(a),678+5*f,-1+(22+f*10)*cos(a),247+13*cos(a),679+2*f,knee,.71+.31*f)
  });
  // Honey-coloured linen thread following the actual curved toe cap.
  for(let j=0;j<11;j++){
   surface('lockstitch',8,4,(s,f)=>{
    const a=(j+.32+.56*f)*PI/11-PI*.5,r=1.15*sin(PI*f),w=41.3+r*cos(tau*s);
    vertex(b+w*softPow(sin(a),.77),793+r*sin(tau*s)-2.7*cos(a)**3,29+(72.1+r*cos(tau*s))*softPow(cos(a),.86),301+1.4*sin(6*s),136+1.2*cos(5*f),boot,.954+.12*sin(tau*s))
   })
  }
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
   let x=w*(85+75*f)+f*f*57+gather*4*f;
   let z=-(72+f*155)*l+side*4-10+11*gather*f;
   const u=1016.5+582*s,v=898.5+243*f;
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
  vertex(mix(x,-122+(s-.5)*13,q**5),mix(y,455,q**5),mix(z,-133,q**6),371-11*q+13*(s-.5),337+120*q,segment(fabric,f*4),.942)
 });
 // Project the broad flap in the first view. The gussets unroll
 // separately to avoid stretching the rim or cloning the buckle.
 const satchel=[[460,3,2,477],[467,45,16,482],[479,56,25,488],[508,57,27,516],[530,56,24,532],[561,55,25,564],[575,48,23,581],[583,32,15,587],[585,2,1,588]];
 function casePoint(X,Z,y,u,v,key){
  vertex(-105-.824*X-.566*Z,y+7*X/56,-133+.566*X-.824*Z,u,v,bag,key)
 }
 surface('case',64,36,(s,f)=>{
  let [y,w,d,v]=profile(satchel,460+f*125),a=s*tau,X=softPow(sin(a),.46),Z=softPow(cos(a),.43);
  // The two side panels have a folded lip.
  const side=smooth(.74,.986,abs(X)),du=mix(X*.973,Math.sign(X)*(.665+.25*Z),side);
  const u=346+du*w*(.974-.073*smooth(492,464,y));
  casePoint(X*w,Z*d,y,u,v+5*X+4*smooth(492,471,y),.97-.21*side+.089*Z)
 });
 for(const side of [-1,1]){
  surface('gusset',16,32,(s,f)=>{
   const y=474+98*f,[,w,d,v]=profile(satchel,y),q=s*2-1;
   const x=w*(1.022-.111*q**4)-2.1*sin(PI*s)*sin(PI*f),u=side<0?1129+21*s:1129+21*(1-s);
   casePoint(x*side,q*d*.92,y,u,514+68*f-3*q,.95+.12*cos(6*s)-.1*sin(3.14*f))
  });
  for(let j of [-1,1])surface('piping',9,24,(s,f)=>{
   let y=476+96*f,[,w,d,v]=profile(satchel,y);
   casePoint(side*(w*.984+1.96*cos(s*tau)),j*(d*.717+1.96*sin(s*tau)),y,320+cos(s*tau),535+28*f,1.12+.15*cos(tau*s))
  })
 }
 // The shoulder strap wraps the cape down to a little fixed ring.
 surface('leather tab',14,20,(s,q)=>{
  const a=s*tau;
  casePoint(15+7*sin(a),9+3*cos(a),455+25*q,361+4*sin(a),443+25*q,1)
 });
 surface('ring',24,10,(s,f)=>{
  let a=tau*s,b=tau*f;
  casePoint(15+(8+2*cos(b))*sin(a),14+2*sin(b),462+(8+2*cos(b))*cos(a),134+4*sin(a),216+4*cos(a),.946+.192*sin(b))
 });
 // Twisted knitted scarf around the neck and a tapering loose end.
 tube('rib knit',[[258,0,0,42,46,1612,280,38],[267,1,0,67,66,1616,286,56],[283,-1,0,82,76,1609,295,68],[297,-3,0,84,78,1607,302,70],[310,-3,1,81,77,1609,310,69],[319,1,2,83,78,1610,319,66],[333,2,1,76,73,1611,330,57],[342,3,1,58,56,1608,336,48],[348,0,0,39,41,1609,338,31]],chest,56);
 const ribbon=[[0,309,-42,-32,23,260,344],[1,329,-12,-110,26,227,374],[2,343,27,-201,39,164,366],[3,316,72,-274,34,113,358],[4,344,125,-346,35,71,382]];
 surface('muffler',24,48,(s,f)=>{
  let [i,y,x,z,w,u,v]=profile(ribbon,4*f),a=tau*s,j=sin(a),q=cos(a);
  vertex(x+q*11+j*10*f,y+w*j,z-5*q-j*9,u+3*q,v+j*22,segment(tail,i),.982+.055*j)
 });
 for(let k=0;k<8;k++){
  surface('fringe',9,7,(s,f)=>{
   let j=k-3.5,l=32+10*sin(k*3.43),a=tau*s,r=3.1*(1-.7*f*f*f);
   vertex(125+j*2.55+f*l*.46+cos(a)*r,344+j*8.1+f*l*.65+sin(a)*r+f*j*1.37,-345-l*f*.91-j*2,95-f*19,361+j*4+f*9,tail[4],.95+.11*sin(a))
  })
 }

 // Keepsakes travel with this exact set of joints. The two ends of
 // the red thread share a knot, the little whale is pinned to the cape.
 const threadStart=points.length/3;
 for(let side of [-1,1]){
  surface('ribbon knot',14,9,(s,f)=>{
   let a=s*tau,r=4.6*sin(f*PI);
   vertex(-69+side*(2+5*sin(f*PI))+r*sin(a),188+10*f,-187+r*cos(a),966+3*sin(a),1016+4*f,bell,1.16+.15*sin(a))
  });
  surface('red thread',12,22,(s,f)=>{
   let a=s*tau,r=sin(a),n=side===1?1:.73;
   vertex(-69+side*(5+6*sin(PI*f*.83))+2.7*r+3*sin(6*f),192+63*n*f+3*r*f,-190-65*n*f**.65+cos(a)*2,964+6*r,986+62*f,bell,1+.123*r)
  })
 }
 const tokenStart=points.length/3;
 function chip(x,y,z,shade){
  const q=clamp(.64+x*.004,0,1);
  vertex(68+x,489+y,-166+.514*x-.43*y-z,141+3.8*q,212+6*shade,segment(fabric,2.29+y/68),shade*1.08)
 }
 surface('whalebone',24,22,(s,f)=>{
  const a=tau*s,r=sin(PI*f)**.68*(1.29-f*.42);
  chip(17-33*f,6.7*r*sin(a)-6.83*f*f,r*4*cos(a),.834+.17*cos(a))
 });
 for(let k of [-1,1])surface('fluke',12,8,(s,f)=>{
  let a=tau*s,w=sin(PI*f);
  chip(-13-6*f+4*w*cos(a),-6+k*f*8-2*w,w*sin(a)*2,.88+.12*cos(a))
 });
 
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
   if(name==='turned boot')ao-=.16*smooth(709,686,y);
   if(name==='linen')ao-=.234*smooth(425,392,y);
   if(name==='leg'||name==='palm')ao-=.172*smooth(29,7,y-(name==='leg'?644:508));
   if(name==='breeches')ao-=.15*smooth(570,499,y);
   if(name==='stitched sole')ao-=.18*smooth(779,811,y);
   const mottling=sin(i*247.23+P[3*i+2]*.161)*cos(i*1493.14);
   brightness[i]=V[6*i+5]*ao*(1+mottling*(name==="porcelain"?.006:.065))
  }
 }
 // Solve the legs in body space using the actual welt of each boot.
 // Only after both feet have a contact point is the pose turned into
 // world space. This keeps the heel planted, even with a swaying waist.
 const Vec=THREE.Vector3,quat=new THREE.Quaternion(),v1=new Vec(),v2=new Vec(),v3=new Vec();
 const feet=[{},{}],soles=zones.filter(z=>z[0]==='stitched sole');
 const supportLegs=legs.map(([a,b,c,d],i)=>{
  const point=j=>new Vec(bones[j].x,bones[j].y,bones[j].z);
  const H=point(a),K=point(b),A=point(c),L=H.distanceTo(K),R=K.distanceTo(A);
  const sole=soles[i],sample=[];
  for(let j=sole[1];j<sole[2];j++)if(P[3*j+1]<19)sample.push(j*3);
  return {H,K,A,L,R,thigh:bones[a].m,calf:bones[b].m,foot:bones[c].m,tips:bones[d].m,
   hip:new Vec(),knee:new Vec(),ankle:new Vec(),axis:new Vec(),sample}
 });
 function align(m,a,b,u,v){
  quat.setFromUnitVectors(v1.subVectors(b,a).normalize(),v2.subVectors(v,u).normalize());
  m.makeRotationFromQuaternion(quat);
  m.setPosition(v1.copy(u).sub(v2.copy(a).applyMatrix4(m)))
 }
 function solveLegs(){
  let drop=0;
  for(let i=0;i<2;i++){
   const leg=supportLegs[i],f=feet[i],a=leg.foot;
   const {A,ankle,sample}=leg;
   leg.hip.copy(leg.H).applyMatrix4(bones[hip].m);
   const r=f.pitch,ct=cos(r),st=sin(r),pivot=r>0?91:-36;
   a.makeRotationFromEuler(angles.set(r,f.splay,0,'YXZ'));
   // Roll over the edge of the sole, with a rigid last.
   let low=Infinity;
   for(const j of sample)low=min(low,P[j+1]*ct-P[j+2]*st);
   const lift=f.y-low,roll=pivot*(1-ct);
   const dz=f.z+roll*cos(f.splay),dx=f.x+roll*sin(f.splay);
   a.setPosition(dx-A.x*cos(f.splay),lift,dz+A.x*sin(f.splay));
   ankle.copy(A).applyMatrix4(a);leg.tips.copy(a);
   const span=leg.L+leg.R-1.6;
   const excess=leg.hip.y-ankle.y-sqrt(max(1,span*span-(leg.hip.x-ankle.x)**2-(leg.hip.z-ankle.z)**2));
   drop=.5*(drop+excess+hypot(drop-excess,3.1))
  }
  for(const b of bones)b.m.elements[13]-=drop;
  for(let i=0;i<2;i++){
   const {H,K,A,L,R,thigh,calf,foot,tips,hip:h,knee,ankle,axis}=supportLegs[i];
   h.y-=drop;foot.elements[13]+=drop;tips.copy(foot);
   axis.subVectors(ankle,h);
   const len=max(.1,axis.length()),along=(L*L-R*R+len*len)/(2*len);
   axis.multiplyScalar(1/len);v3.set((i?1:-1)*.12,0,1);
   v3.addScaledVector(axis,-v3.dot(axis)).normalize();
   knee.copy(h).addScaledVector(axis,along).addScaledVector(v3,sqrt(max(0,L*L-along*along)));
   align(thigh,H,K,h,knee);align(calf,K,A,knee,ankle)
  }
 }
  // Resample each panel independently. Keep every boundary row, the
 // embroidery and the face UV seams. The two index sets share one rig.
 function daylight(){
  const ids=[],indices=[];
  for(const [name,lo,hi,n,h] of zones){
   const n1=Math.ceil(n/({porcelain:2.5,locks:2.1,'felt brim':2,cloak:1.65,laurel:1.62,case:1.72}[name]||2.45));
   const h1=Math.ceil(h/({porcelain:2.6,locks:2,'felt brim':1.6,laurel:1.7,cloak:2,linen:1.5,'stitched sole':1.5}[name]||2.1));
   const depart=ids.length;
   for(let i=0;i<=h1;i++){
    for(let j=0;j<=n1;j++){
     const src=lo+Math.round(i*h/h1)*(n+1)+Math.round(j*n/n1);
     ids.push(src);
     if(j===n1||i===h1)continue;
     const l=depart+i*(n1+1)+j,r=l+n1+1;
     indices.push(l,r,l+1,l+1,r,r+1)
    }
   }
  }
  const v=new Float32Array(6*ids.length);
  for(let j=0;j<ids.length;j++){
   v[j*6+3]=V[6*ids[j]+3];v[j*6+4]=V[6*ids[j]+4];
  }
  return {ids:new Uint32Array(ids),idx:new Uint32Array(indices),v,t,support,shadow:new Float32Array(ids.length*3)}
 }
 const travel=daylight();
 const out={feet,v:V,t,idx:new Uint32Array(tri),support,shadow:S3,triangleCount:tri.length/3,travelTriangles:travel.idx.length/3,deform};
 const rot=new M(),offset=new M(),angles=new THREE.Euler();
 const kind=bones.map(b=>b.m.elements);
 function deform(J,p,height,cam){
  const t=p.t,detail=p.detail||0,w=p.speed;
  const el=.333-.216*detail,sy=sin(el),cy=cos(el),k=height/734,dep=1.73*(p.y-710);
  for(let i=0;i<bones.length;i++){
   const {m,name,x,y,z,parent}=bones[i];
   if(i===root){m.identity();continue}
   const r=J[name].rotation;
   angles.copy(r);
   if(name==='Hand.L')angles.x-=(p.greeting||0)*.29;
   if(i===head){angles.x-=.018;angles.z+=.032*sin(t*1.28)*(1-w);angles.y+=.025*sin(t*1.4)+.143*(p.watch||0)*(1-detail)}
   if(i===bell){angles.x+=.142*sin(p.phase+.6)*w;angles.z+=.173*w*sin(p.phase-.29)}
   if(i===hip){
    offset.makeTranslation(J.Hips.position.x*277,(J.Hips.position.y-.963)*322,-1.9);
    m.multiplyMatrices(bones[parent].m,offset)
   }else m.copy(bones[parent].m);
   if(i===head){m.multiply(offset.makeTranslation(x,y,z));m.scale({x:1.08,y:1.05,z:1.08});m.multiply(offset.makeTranslation(-x,-y,-z))}
   if(i===bag){angles.x*=.48;angles.z-=.039;angles.z+=.053*(p.turn||0)+.022*w*sin(p.phase-.61)}
   if(name.startsWith('Arm.'))angles.z+=(i===arms[0][1]?-.001:.001);
   if(name.startsWith('Elbow.'))angles.x+=.054;
   if(name.startsWith('Mantle')){angles.x*=.5;angles.y*=.53}
   if(name.startsWith('Wind')){angles.x*=.73;angles.y*=.66;angles.z*=.63;angles.y+=.032*sin(.83*t+.7)*(1-w);angles.x+=.022*sin(.86*t-.61)}
   rot.makeRotationFromEuler(angles);
   const a=rot.elements;
   rot.setPosition(x-x*a[0]-y*a[4]-z*a[8],y-x*a[1]-y*a[5]-z*a[9],z-x*a[2]-y*a[6]-z*a[10]);
   m.multiply(rot)
  }
  solveLegs();
  rot.makeRotationY(PI-p.heading);
  for(const b of bones)b.m.premultiply(rot);
  const target=detail<.06&&(cam.h>530||cam.w>960)?travel:out;
  const {ids,v:draw,shadow}=target,count=draw.length/6;
  for(let a0=0,u0=0,l=0;a0<count;a0++,u0+=3,l+=6){
   const i=ids?ids[a0]:a0,j=i*3;
   let a=kind[I[2*i]],b=kind[I[2*i+1]],blend=W[i],x=P[j],y=P[j+1],z=P[j+2];
   let X=a[0]*x+a[4]*y+a[8]*z+a[12],Y=a[1]*x+a[5]*y+a[9]*z+a[13],Z=a[2]*x+a[6]*y+a[10]*z+a[14];
   if(blend){
    X+=blend*(b[0]*x+b[4]*y+b[8]*z+b[12]-X);
    Y+=blend*(b[1]*x+b[5]*y+b[9]*z+b[13]-Y);
    Z+=blend*(b[2]*x+b[6]*y+b[10]*z+b[14]-Z)
   }
   if(i>=threadStart){
    if(i>=tokenStart?!p.whale:!p.dawn){draw[l]=p.x;draw[l+1]=p.y;draw[l+2]=dep;shadow[u0]=shadow[u0+1]=shadow[u0+2]=0;continue}
    if(i<tokenStart){const f=smooth(616,568,y);X+=5.2*f*sin(t*3.7+.089*y);Z+=4.5*f*cos(t*3.3+.077*y)}
   }
   const nx=normals[j],ny=normals[j+1],nz=normals[j+2];
   const dot=.64*(a[0]*nx+a[4]*ny+a[8]*nz)+.74*(a[1]*nx+a[5]*ny+a[9]*nz)+.19*(a[2]*nx+a[6]*ny+a[10]*nz);
   draw[l+5]=brightness[i]*(.956+.179*dot+.115*max(0,2.1*dot-1.18));
   X*=k;Y*=k;Z*=k;
   shadow[u0]=X;shadow[u0+1]=Y;shadow[u0+2]=Z*sy;
   draw[l]=p.x+X;draw[l+1]=p.y-Y*cy+Z*sy;draw[l+2]=dep+Y*sy+Z*cy+28
  }
  for(let i=0;i<2;i++){
   const a=kind[legs[i][2]],x=i?58:-58;
   support[i][0]=k*(a[0]*x+25*a[8]+a[12]);
   support[i][1]=k*sy*(a[2]*x+25*a[10]+a[14]);
   support[i][2]=1-smooth(0,25,feet[i].y)
  }
  return target
 }
 return out
}
