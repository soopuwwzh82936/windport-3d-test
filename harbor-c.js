// Windport · orthographic software rasterizer. Uses the live Three scene and
// Amu's skin, including the facial morphs that have already run this frame.
'use strict';
window.harborSoftware=function({T,canvas,scene,amu,hero,sun,softbox,sea,mats,occluders,residents,cap,dapple,moving}){
 const surface=document.createElement('canvas');
 surface.id='painted';surface.setAttribute('aria-hidden','true');
 const ctx=surface.getContext('2d',{alpha:false});
 if(!ctx)throw new Error('無法建立繪圖畫布');
 canvas.before(surface);
 const {floor,ceil,sqrt,min,max,abs,sin,cos,exp,pow}=Math;
 const sat=x=>max(0,min(1,x)), smooth=(a,b,x)=>{x=sat((x-a)/(b-a));return x*x*(3-2*x)};
 const pack=(r,g,b)=>0xff000000|min(255,max(0,r))|min(255,max(0,g))<<8|min(255,max(0,b))<<16;
 const red=p=>p&255,green=p=>p>>>8&255,blue=p=>p>>>16&255;
 const gamma=new Float32Array(4097);
 for(let i=0;i<=4096;i++)gamma[i]=255*(i<13?12.92*i/4096:1.055*pow(i/4096,1/2.4)-.055);
 const srgb=x=>gamma[max(0,min(4096,x*4096|0))];
 const cacheTex=new WeakMap();
 function tex(map){
  if(!map||!map.image?.getContext)return null;
  if(cacheTex.has(map))return cacheTex.get(map);
  let c=map.image,w=c.width,h=c.height,raw=c.getContext('2d').getImageData(0,0,w,h);
  const out={w,h,mirror:map.wrapS===T.MirroredRepeatWrapping,p:new Uint32Array(raw.data.buffer)};
  cacheTex.set(map,out);return out
 }
 function pixels(w,h,visible=false){
  const image=visible?ctx.createImageData(w,h):null;
  return {w,h,image,p:image?new Uint32Array(image.data.buffer):new Uint32Array(w*h),z:new Float32Array(w*h).fill(1e8)}
 }
 // Project into pixel centres. Camera-space depth stays linear for all passes.
 function project(cam,w,h,pad){
  const m=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse),e=m.elements;
  for(let i=0;i<16;i+=4){e[i]*=w/2;e[i+1]*=-h/2;e[i+2]*=60}
  e[12]+=(w-1)/2+pad;e[13]+=(h-1)/2+pad;
  return m
 }
 const volume=new T.Sphere(),objMat=new T.Matrix4(),normal=new T.Matrix3();
 let vert=new Float32Array(0),skin=new Float32Array(0),sunDir,eye,palette=0;
 const stride=8;
 function deform(o,count){
  // For attached skins boneMatrices already include the actor's root transform.
  const g=o.geometry.attributes,px=g.position.array,nx=g.normal.array,ix=g.skinIndex.array,w=g.skinWeight.array;
  if(skin.length<count*6)skin=new Float32Array(count*6);
  const sk=o.skeleton;sk.update();
  let m=sk.boneMatrices;
  if(!o.material.name.startsWith('Amu / ')){
   const a=new T.Matrix4();m=m.slice();
   for(let j=0;j<m.length;j+=16)a.fromArray(m,j).multiply(o.bindMatrix).toArray(m,j)
  }
  for(let i=0,j=0,k=0;i<count;i++,j+=3,k+=6){
   const x=px[j],y=px[j+1],z=px[j+2],u=nx[j],v=nx[j+1],s=nx[j+2];
   let X=0,Y=0,Z=0,U=0,V=0,S=0;
   for(let b=i*4;b<i*4+4;b++){
    const a=w[b];if(!a)continue;
    const p=ix[b]*16;
    X+=a*(m[p]*x+m[p+4]*y+m[p+8]*z+m[p+12]);
    Y+=a*(m[p+1]*x+m[p+5]*y+m[p+9]*z+m[p+13]);
    Z+=a*(m[p+2]*x+m[p+6]*y+m[p+10]*z+m[p+14]);
    U+=a*(m[p]*u+m[p+4]*v+m[p+8]*s);
    V+=a*(m[p+1]*u+m[p+5]*v+m[p+9]*s);
    S+=a*(m[p+2]*u+m[p+6]*v+m[p+10]*s)
   }
   skin[k]=X;skin[k+1]=Y;skin[k+2]=Z;skin[k+3]=U;skin[k+4]=V;skin[k+5]=S
  }
 }
 function lightAmu(name,k,x,y,z,u,v,ny,nl,facing,r,g,b){
  // Same local facial planes, warm cheeks, fringe, hair shine and metal response
  // as the authored shader, evaluated at mesh vertices.
  const a=.58*smooth(-.047,.083,nl)+.42*sat(nl*.694+.45);
  let R=r*(.386+.741*a),G=g*(.375+.68*a),B=b*(.506+.428*a);
  if(name==='Face'){
   const X=abs(x)*1000,Y=(y-1.781)*1000,D=x*1000*Math.sign(amu.sunLocal.value.x);
   const socket=exp(-(((X-35)/23)**2+((Y-2)/16)**2)),flush=exp(-(((X-48)/23)**2+((Y+32)/16)**2));
   const nose=exp(-((X/9)**2+((Y+31)/22)**2)),t=.49-.779*D/83+.22*socket-.201*flush-.233*nose;
   let lit=.72*smooth(t-.163,t+.169,amu.sunLocal.value.z+.188)+.28*a;
   lit*=1-.382*smooth(-13,34,Y-71*x+6*sin(121*x)+amu.expression.value.w);
   lit*=.726+.274*smooth(-123,-91,Y);
   lit=a*.66+(lit-a*.66)*smooth(-3,34,(z-.029)*1000);
   const shade=(1-.143*socket)*(.71+.29*smooth(-122,-111,Y))*(1-.11*exp(-(((Y+53)/3.4)**2+(X/10)**2)));
   const blush=flush*(.243+.55*amu.expression.value.x)*.25;
   R=(r+(.99-r)*blush)*(.551+.468*lit)*shade+.093*nose*max(0,nl);
   G=(g+(.247-g)*blush)*(.337+.588*lit)*shade+.046*nose*max(0,nl);
   B=(b+(.159-b)*blush)*(.353+.513*lit)*shade+.012*nose*max(0,nl)
  }else if(name==='Iris'){
   // Carry deformed height instead of a stretched iris texture through a blink.
   vert[k+3]=(y-1.781)*1000;return
  }else if(name==='Hair'){
   const w=u*6.2832,streak=cos(w*13+3.52*v+sin(w*3+v*9))*.65+sin(25*w+8*v)*.35;
   const band=exp(-(((v-.38-.062*sin(w*3.6+x*51)-.017*streak)*11)**2))*.91*smooth(-.26,.91,nl);
   const m=.845+.088*streak+.152*pow(max(0,cos(4.2*w+2.6*v)),5);
   R=r*m*(.58+.58*a)+.16*band;G=g*m*(.57+.49*a)+.097*band;B=b*m*(.732+.233*a)+.099*band
  }else if(name==='Skin'){
   const d=1-.37*smooth(1.602,1.679,y);
   R=r*(.635+.365*a)*d;G=g*(.417+.483*a)*d;B=b*(.456+.361*a)*d
  }else if(name==='Ink'){R=r*.873;G=g*.777;B=b*.824}
  else if(name==='Lips'){
   const t=smooth(.498,.631,v)*(1-smooth(.879,.965,v))*(1-smooth(.285,.462,abs(u-.5)))*smooth(.19,.74,amu.expression.value.y);
   R=.106+.684*t;G=.018+.602*t;B=.023+.482*t
  }else if(name==='Bronze'||name==='Gem'){
   const spec=pow(sat((nl+facing)/sqrt(2+2*sunDir.dot(eye))),31);
   R+=spec;G+=spec*.78;B+=spec*.47
  }
  if(cap.visible&&(name==='Hair'||name==='Face'||name==='Strand')){
    const strength=smooth(1.757,1.842,y+.103*x+.011*amu.sunLocal.value.z);
    R*=1-.466*strength;G*=1-.412*strength;B*=1-.218*strength
   }
  const rim=(1-facing)**3*sat(nl+.22)*(.221+.37*palette);
  vert[k+3]=srgb(R+rim);vert[k+4]=srgb(G+rim*.54);vert[k+5]=srgb(B+rim*.2)
 }
 function iris(u,v,y){
  const side=u>.5?1:-1,s=sat((u-(side===1?.54:0))/.46),look=amu.eyeTravel.value,ex=amu.expression.value;
  const x=((s-.443)*side*44-look.x+side*.47*ex.y)/10.89,h=(y+10.23-look.y)/12.12;
  const d=sqrt(x*x+h*h),lid=smooth(.49,.977,v),edge=.86*lid+.27*abs(2*s-1)**3;
  let R=245-74*edge,G=233-84*edge,B=224-72*edge;
  if(d<1.025){
   const a=smooth(-.29,.84,-h),p=smooth(.43+.09*ex.z,.50+.09*ex.z,sqrt(1.3*x*x+.91*h*h));
   const f=1-smooth(.794,.999,d),b=exp(-(((d-.71)/.171)**2))*max(0,-h);
   const glint=exp(-((x+.23+look.x*.014)**2+(h-.26+look.y*.014)**2)*65)*320+exp(-((x-.368)**2+(h+.49)**2)*290)*232;
   const t=1-smooth(.965,1.025,d),sky=exp(-(((h-.345+.1*x)/.19)**2));
   R+=(29+p*(23+f*(139*a+57*b))+30*sky+glint-R)*t;
   G+=(17+p*(16+f*(75*a+68*b))+50*sky+glint-G)*t;
   B+=(30+p*(6+14*a)+63*sky+glint-B)*t
  }
  const q=.84+.16*smooth(.0,.21,min(v,1-v));
  return pack(R*q,G*q,B*q)
 }
 const isDetailed=name=>name==='Iris'||name==='Face'||name==='Ink'||name==='Lips';
 function vertices(o,proj,out,depthOnly,portrait){
  const g=o.geometry,A=g.attributes,N=A.position.count,skinned=o.isSkinnedMesh;
  const mat=o.material,amuMat=mat.name.startsWith('Amu / '),name=amuMat?mat.name.slice(6):'';
  const m=skinned?proj.elements:objMat.multiplyMatrices(proj,o.matrixWorld).elements;
  if(!skinned){
   if(!g.boundingSphere)g.computeBoundingSphere();
   volume.copy(g.boundingSphere).applyMatrix4(objMat);
   const p=volume.center,r=volume.radius;
   if(p.x+r<0||p.y+r<0||p.x-r>=out.w||p.y-r>=out.h)return false
  }
  if(vert.length<stride*N)vert=new Float32Array(stride*N);
  if(skinned)deform(o,N);
  const pos=A.position.array,nrm=A.normal.array,co=A.color?.array,uv=A.uv?.array,base=A.restPoint?.array||pos;
  const S=normal.getNormalMatrix(o.matrixWorld).elements;
  for(let i=0,j=0,k=0;i<N;i++,j+=3,k+=stride){
   const l=i*6,x=skinned?skin[l]:pos[j],y=skinned?skin[l+1]:pos[j+1],z=skinned?skin[l+2]:pos[j+2];
   vert[k]=m[0]*x+m[4]*y+m[8]*z+m[12];
   vert[k+1]=m[1]*x+m[5]*y+m[9]*z+m[13];
   vert[k+2]=m[2]*x+m[6]*y+m[10]*z+m[14];
   if(depthOnly)continue;
   const u=uv?uv[i*2]:0,v=uv?uv[i*2+1]:0;
   vert[k+6]=u;vert[k+7]=v;
   const r=co?co[j]:mat.color.r,g=co?co[j+1]:mat.color.g,b=co?co[j+2]:mat.color.b;
   let nx,ny,nz;
   if(skinned){nx=skin[l+3];ny=skin[l+4];nz=skin[l+5]}
   else{
    const a=nrm[j],b=nrm[j+1],c=nrm[j+2];
    nx=S[0]*a+S[3]*b+S[6]*c;ny=S[1]*a+S[4]*b+S[7]*c;nz=S[2]*a+S[5]*b+S[8]*c
   }
   const len=1/(sqrt(nx*nx+ny*ny+nz*nz)||1);nx*=len;ny*=len;nz*=len;
   const nl=nx*sunDir.x+ny*sunDir.y+nz*sunDir.z;
   if(amuMat&&(portrait||isDetailed(name))){
    const face=abs(nx*eye.x+ny*eye.y+nz*eye.z);
    lightAmu(name,k,base[j],name==='Iris'?pos[j+1]:base[j+1],base[j+2],u,v,ny,nl,face,r,g,b)
   }else{
    const key=mat.isMeshBasicMaterial?0:max(0,nl),amb=mat.isMeshBasicMaterial?1:.56+.102*ny;
    vert[k+3]=srgb(r*(amb+key*.943));
    vert[k+4]=srgb(g*(amb+key*.727));
    vert[k+5]=srgb(b*(amb*1.15+key*.492))
   }
  }
  return true
 }
 const lightCam=new T.OrthographicCamera(-21,21,21,-21,.1,95),shadowSize=1280;
 let shadowMap,lightSpace,fromScreen;
 function shade(x,y,z){
  const m=fromScreen;
  const u=(m[0]*x+m[4]*y+m[8]*z+m[12])|0,v=(m[1]*x+m[5]*y+m[9]*z+m[13])|0;
  if(u<0||v<0||u>=shadowSize-1||v>=shadowSize-1)return 0;
  const k=u+v*shadowSize,t=m[2]*x+m[6]*y+m[10]*z+m[14]-.083,D=shadowMap.z;
  return (+(D[k]<t)+(D[k+1]<t)+(D[k+shadowSize]<t)+(D[k+shadowSize+1]<t))*.25
 }
 function raster(o,out,proj,depthOnly=false,portrait=false){
  const mat=o.material;
  if(!mat.visible||mat.opacity<.48&&mat!==mats.halo||!vertices(o,proj,out,depthOnly,portrait))return;
  const idx=o.geometry.index?.array,N=idx?idx.length:o.geometry.attributes.position.count;
  const {p,z:depth,w,h}=out,texmap=depthOnly?null:tex(mat.map);
  const a=vert,isEye=mat.name==='Amu / Iris',isHalo=mat===mats.halo,alphaMap=isHalo||mat===mats.shade;
  const cast=!depthOnly&&!portrait&&!o.isSkinnedMesh&&o.receiveShadow;
  for(let i=0;i<N;i+=3){
   const v0=(idx?idx[i]:i)*stride,v1=(idx?idx[i+1]:i+1)*stride,v2=(idx?idx[i+2]:i+2)*stride;
   const X=a[v0],Y=a[v0+1],x1=a[v1],x2=a[v2],y1=a[v1+1],y2=a[v2+1];
   const left=max(0,ceil(min(X,x1,x2))),right=min(w-1,floor(max(X,x1,x2)));
   if(left>right)continue;
   const top=max(0,ceil(min(Y,y1,y2))),bottom=min(h-1,floor(max(Y,y1,y2)));
   if(top>bottom)continue;
   const ax=x1-X,ay=y1-Y,bx=x2-X,by=y2-Y,d=ax*by-ay*bx;
   if(abs(d)<.00001)continue;
   const ux=by/d,uy=-bx/d,vx=-ay/d,vy=ax/d;
   const Z=a[v0+2],zu=a[v1+2]-Z,zv=a[v2+2]-Z;
   for(let y=top;y<=bottom;y++){
    let l=left,hx=right;
    // Intersect long, narrow triangles with this scan line before stepping
    // through pixels (especially important for the quay's fan triangulation).
    if(right-left>12){
     const uu=(y-Y)*uy,vv=(y-Y)*vy,fx=-ux-vx;
     if(ux>0)l=max(l,ceil(X-(uu+.000002)/ux));else if(ux<0)hx=min(hx,floor(X-(uu+.000002)/ux));
     if(vx>0)l=max(l,ceil(X-(vv+.000002)/vx));else if(vx<0)hx=min(hx,floor(X-(vv+.000002)/vx));
     if(fx>0)l=max(l,ceil(X-(1.000002-uu-vv)/fx));else if(fx<0)hx=min(hx,floor(X-(1.000002-uu-vv)/fx));
    }
    let u=(l-X)*ux+(y-Y)*uy,v=(l-X)*vx+(y-Y)*vy;
    for(let x=l,k=l+y*w;x<=hx;x++,k++,u+=ux,v+=vx){
     const f=1-u-v;
     if(u<-.000002||v<-.000002||f<-.000002)continue;
     const z=Z+zu*u+zv*v;
     if(z>=depth[k])continue;
     if(depthOnly){depth[k]=z;continue}
     let r=a[v0+3]*f+a[v1+3]*u+a[v2+3]*v;
     let g=a[v0+4]*f+a[v1+4]*u+a[v2+4]*v;
     let b=a[v0+5]*f+a[v1+5]*u+a[v2+5]*v;
     if(texmap||isEye){
      const s=a[v0+6]*f+a[v1+6]*u+a[v2+6]*v,t=a[v0+7]*f+a[v1+7]*u+a[v2+7]*v;
      if(isEye){p[k]=iris(s,t,r);depth[k]=z;continue}
      const I=floor(s),J=floor(t);
      const col=texmap.p[min(texmap.w-1,floor((texmap.mirror&&(I&1)?1-s+I:s-I)*texmap.w))+
                         min(texmap.h-1,floor((texmap.mirror&&(J&1)?t-J:1-t+J)*texmap.h))*texmap.w];
      if(alphaMap){
       const alpha=(col>>>24)*mat.opacity/255,old=p[k],remain=isHalo?1:1-alpha;
       p[k]=pack(red(old)*remain+red(col)*alpha,green(old)*remain+green(col)*alpha,blue(old)*remain+blue(col)*alpha);
       continue
      }
      r*=red(col)/255;g*=green(col)/255;b*=blue(col)/255
     }
     if(cast){
      const shadow=shade(x,y,z);r*=1-.36*shadow;g*=1-.321*shadow;b*=1-.164*shadow
     }
     depth[k]=z;p[k]=pack(r,g,b)
    }
   }
  }
 }
 const dynamic=new Set([...moving,cap]);
 let plate,anchor,view,backdrop,mask='',lastW=0,lastH=0,cachedAngle='',dx=0,dy=0;
 const still=[],front=[],live=[],movingFront=[];
 function list(node,isLive=false){
  if(node===sea||!node.visible&&!residents.includes(node)&&!dynamic.has(node))return;
  isLive=isLive||dynamic.has(node);
  if(node.isMesh){
   const flat=node.material===mats.halo||node.material===mats.shade;
   (isLive?(flat?movingFront:live):(flat?front:still)).push(node)
  }
  for(const child of node.children)list(child,isLive)
 }
 list(scene);
 function sunlight(){
  shadowMap={w:shadowSize,h:shadowSize,z:new Float32Array(shadowSize**2).fill(1e8)};
  const center=new T.Vector3(-3,0,-3);
  lightCam.position.copy(sunDir).multiplyScalar(48).add(center);lightCam.lookAt(center);lightCam.updateMatrixWorld();
  lightSpace=project(lightCam,shadowSize,shadowSize,0);
  for(const o of still)if(o.castShadow)raster(o,shadowMap,lightSpace,true)
 }
 // The sea is the intersection of each orthographic ray with the water plane.
 function tide(out,proj){
  const {w,h,p,z}=out,m=proj.clone().invert().elements;
  const wave=new Float32Array(8192),crests=[];
  for(let i=0;i<wave.length;i++)wave[i]=sin(i*.02454)+.44*cos(i*.04908)+.27*sin(i*.1227);
  for(let y=0,i=0;y<h;y++){
   let d=(sea.position.y-m[13]-m[5]*y)/m[9];
   for(let x=0;x<w;x++,i++,d-=m[1]/m[9]){
    if(d>=z[i])continue;
    const X=m[0]*x+m[4]*y+m[8]*d+m[12],Z=m[2]*x+m[6]*y+m[10]*d+m[14];
    const curl=wave[(X*59-Z*81)&8191]+.32*wave[(X*151+Z*193)&8191];
    const ripple=wave[(X*563+Z*924+curl*135)&8191]*.56+wave[(X*601+Z*538-39*curl)&8191]*.69+
     wave[(X*1211+Z*1229+31*curl)&8191]*.38;
    const depthCue=max(0,1-abs(X-2.1)*.57)*sat((-Z-4)*2.4)+max(0,1-abs(X-4.29)*.72)*sat(1-abs(Z+5.8)*.41);
    const depth=sat((X-3-Z*.22+curl)*.098),f=(.77+.23*sat(abs(X-2.13)+max(0,Z+4)))*(1-.38*shade(x,y,d));
    const glint=max(0,ripple+.32*curl-1.5)**2*48,shallow=z[i]<d+1.5?.118:0;
    const base=(.946+curl*.041+ripple*.064)*(1-.38*depthCue);
    p[i]=pack((21+7*curl+5*ripple+glint)*f+red(p[i])*shallow,
     ((147-58*depth)*base+glint)*f+green(p[i])*shallow,((151-37*depth)*base+glint)*f+blue(p[i])*shallow);
    z[i]=d;
    if(ripple>.879&&f>.68)crests.push(x,y,curl*1.6+.5*X+.51*Z,(ripple-.879)*f)
   }
  }
  out.crests=new Float32Array(crests)
 }
 function shimmer(t){
  const {p,w,h}=view,offset=(plate.w-w)/2,high=plate.crests;
  for(let i=0;i<high.length;i+=4){
   const x=high[i]-offset-dx,y=high[i+1]-offset-dy;
   if(x<0||x>=w||y<0||y>=h)continue;
   const k=y*w+x,old=p[k];
   const l=max(0,sin(high[i+2]+2.3*t))**5*high[i+3]*77;
   if(l>1)p[k]=pack(red(old)+l,green(old)+l*.91,blue(old)+l*.71)
  }
 }
 function bake(cam,m,pad){
  const W=view.w,H=view.h;
  const p=project(cam,W,H,pad);plate=pixels(W+pad*2,H+pad*2);
  anchor=m.clone();backdrop=null;
  fromScreen=new T.Matrix4().multiplyMatrices(lightSpace,p.clone().invert()).elements;
  for(const o of still)raster(o,plate,p);
  tide(plate,p);
  for(const o of front)raster(o,plate,p);
  const A=p.clone().invert().elements,shadowInk=tex(dapple),{w,h,p:pix,z:depth}=plate;
  for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k++){
   const q=pix[k],z=depth[k],Y=A[1]*x+A[5]*y+A[9]*z+A[13];
   let leaf=0;
   if(abs(Y)<.041){
    const X=A[0]*x+A[4]*y+A[8]*z+A[12],Z=A[2]*x+A[6]*y+A[10]*z+A[14];
    const u=(X*.096+16)%1,v=1-(Z*.096+16)%1;
    leaf=smooth(-.9,3.2,-X+.53*Z+2)*red(shadowInk.p[floor(u*768)+min(767,floor(v*768))*768])/255
   }
   let R=red(q),G=green(q),B=blue(q),s=1-smooth(38,179,G),lum=smooth(168,235,G);
   pix[k]=pack(R*(.923-.262*leaf)+11+6*s+11*lum,G*(.927-.22*leaf)+8+s*6+6*lum,B*(.906-.092*leaf)+9+s*17)
  }
 }
 function harbor(cam,m){
  const {w,h,p,z}=view,pad=ceil(min(244,max(104,h*.32))),e=m.elements;
  const covered=occluders.map(o=>o.amount>.45?'1':'0').join('');
  if(plate){
   dx=Math.round(anchor.elements[12]-e[12]);dy=Math.round(anchor.elements[13]-e[13])
  }
  const orient=[e[0],e[1],e[5],e[8],e[9]].map(x=>x.toFixed(2)).join(',');
  if(!plate||orient!==cachedAngle||covered!==mask||abs(dx)>=pad-2||abs(dy)>=pad-2){
   bake(cam,m,pad);dx=dy=0;mask=covered;cachedAngle=orient
  }
  const dz=e[14]-anchor.elements[14];
  for(let y=0,j=0;y<h;y++,j+=w){
   let start=(y+pad+dy)*plate.w+pad+dx;
   p.set(plate.p.subarray(start,start+w),j);
   for(let x=0;x<w;x++)z[j+x]=plate.z[start+x]+dz
  }
  fromScreen=new T.Matrix4().multiplyMatrices(lightSpace,m.clone().invert()).elements
 }
 function blur(view){
  // Sample unoccupied harbour colours for the shallow-focus portrait lens.
  const {w,h,p}=view,step=max(5,floor(h/85)),W=ceil(w/step),H=ceil(h/step);
  const small=new Float32Array((W+1)*(H+1)*3);
  for(let y=0;y<=H;y++)for(let x=0;x<=W;x++){
   let n=0,r=0,g=0,b=0;
   for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){
    const X=min(w-1,max(0,x*step+i*step)),Y=min(h-1,max(0,y*step+j*step)),q=p[X+Y*w];
    r+=red(q);g+=green(q);b+=blue(q);n++
   }
   const k=3*(x+y*(W+1));
   small[k]=r/n;small[k+1]=g/n;small[k+2]=b/n
  }
  const bg=new Uint32Array(w*h);
  for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k++){
   const i=3*(floor(x/step)+floor(y/step)*(W+1)),j=i+3*(W+1),u=(x%step)/step,v=(y%step)/step;
   let c=0xff000000;
   for(let f=0;f<3;f++){
    const val=(small[i+f]*(1-u)+small[i+3+f]*u)*(1-v)+(small[j+f]*(1-u)+small[j+3+f]*u)*v;
    c|=(val*.77+24+f*6)<<(8*f)
   }
   bg[k]=c
  }
  return bg
 }
 function isVisible(o){
  while(o){if(!o.visible)return false;o=o.parent}
  return true
 }
 // Project a soft silhouette from the moving skeleton. Coverage is blended
 // once even where the coat and legs overlap, and is depth-tested at the quay.
 const castPoint=new T.Vector3();
 const stampList=[['Head',.137],['Neck',.126],['Chest',.203],['Spine',.182],['Hips',.182],
  ...['.L','.R'].flatMap(side=>[['Arm'+side,.102],['Elbow'+side,.079],['Hand'+side,.077],['Shin'+side,.092],['Foot'+side,.071]])];
 function contact(m){
  const {w,h,z,p}=view,A=m.elements,B=m.clone().invert().elements;
  const scale=sqrt(A[0]**2+A[8]**2);
  let points=[];
  for(const [name,width] of stampList){
   const joint=amu.links[name];if(!joint)continue;
   castPoint.setFromMatrixPosition(joint.matrixWorld);
   const hh=castPoint.y-hero.position.y+(name==='Head'?.132:0);
   castPoint.x-=hh*.72;castPoint.z-=hh*.062;castPoint.y=hero.position.y;
   castPoint.applyMatrix4(m);
   points.push([castPoint.x,castPoint.y,scale*(name==='Head'&&cap.visible?.252:width)])
  }
  const cx=hero.position.clone().applyMatrix4(m);
  for(let y=max(0,floor(cx.y-.84*scale));y<min(h,cx.y+.38*scale);y++)
  for(let x=max(0,floor(cx.x-1.92*scale));x<min(w,cx.x+1.92*scale);x++){
   const k=x+y*w,Y=B[1]*x+B[5]*y+B[9]*z[k]+B[13];
   if(abs(Y-hero.position.y)>.17)continue;
   let s=0;
   for(let i=0;i<points.length;i++){
    const a=points[i],b=points[[1,2,3,4,3,6,7,6,9,8,11,12,11,14,13][i]]||a;
    const dx=b[0]-a[0],dy=b[1]-a[1],u=x-a[0],v=y-a[1];
    const t=sat((u*dx+v*dy*2.2)/(dx*dx+dy*dy*2.2+.01)),rr=a[2]+t*(b[2]-a[2]);
    s=max(s,1-smooth(.6,1.5,((u-dx*t)**2+2.2*(v-dy*t)**2)/(rr*rr)));
    if(s>=1)break
   }
   if(s>0){const q=p[k];p[k]=pack(red(q)*(1-.31*s),green(q)*(1-.327*s),blue(q)*(1-.191*s))}
  }
 }
 function draw(cam,portrait,time,dusk){
  const scale=min(1.55,Math.sqrt(630000/max(1,innerWidth*innerHeight)),1580/max(innerWidth,innerHeight));
  const W=max(1,round(innerWidth*scale)),H=max(1,round(innerHeight*scale));
  if(W!==lastW||H!==lastH){
   surface.width=lastW=W;surface.height=lastH=H;
   view=pixels(W,H,true);plate=null;backdrop=null
  }
  if(!portrait)backdrop=null;
  scene.updateMatrixWorld(true);
  palette=0;sunDir=new T.Vector3(12,13.2,2.44).normalize();
  if(!lightSpace)sunlight();
  eye=new T.Vector3().setFromMatrixColumn(cam.matrixWorld,2);
  let m=project(cam,W,H,0);
  if(!portrait||!backdrop)harbor(cam,m);if(!portrait){shimmer(time);contact(m)}
  if(portrait){
   if(!backdrop)backdrop=blur(view);
   view.p.set(backdrop);view.z.fill(1e8);
   m=project(portrait,W,H,0);sunDir=softbox.position.clone().normalize();
   eye.setFromMatrixColumn(portrait.matrixWorld,2)
  }
  palette=dusk;
  for(const o of live){
   if(!isVisible(o)||(portrait&&o.parent!==hero&&!o.userData.cap))continue;
   raster(o,view,m,false,portrait)
  }
  if(!portrait)for(const o of movingFront)if(isVisible(o))raster(o,view,m);
  if(dusk>.001){
   const d=view.p;
   for(let k=0;k<d.length;k++){
    const c=d[k],r=red(c),g=green(c),b=blue(c),glow=max(0,r-132)*.28;
    d[k]=pack(r+(glow-r*.11)*dusk,g*(1-.31*dusk),b*(1-.187*dusk)+dusk*11)
   }
  }
  ctx.putImageData(view.image,0,0)
 }
 const round=Math.round;
 return {draw}
};
