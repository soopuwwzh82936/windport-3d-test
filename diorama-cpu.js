'use strict';
// Orthographic renderer for WebGL-free browsers. Static geometry and the
// underwater light field are retained in a scrollable full-depth buffer.
window.miniCPU=function({T,canvas,scene,mats,live,solid,hero}){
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
 function vertices(o,proj,out,depthOnly){
  const g=o.geometry,A=g.attributes,N=A.position.count,mat=o.material;
  const m=objMat.multiplyMatrices(proj,o.matrixWorld).elements;
  if(!g.boundingSphere)g.computeBoundingSphere();
  volume.copy(g.boundingSphere).applyMatrix4(objMat);
  const p=volume.center,r=volume.radius;
  if(p.x+r<0||p.y+r<0||p.x-r>=out.w||p.y-r>=out.h)return false;
  if(vert.length<stride*N)vert=new Float32Array(stride*N);
  const pos=A.position.array,nrm=A.normal.array,co=A.color.array,uv=A.uv.array;
  const S=normal.getNormalMatrix(o.matrixWorld).elements;
  const shiny=mat===mats.patina||mat===mats.metal||mat===mats.eye,clay=mat===mats.clay;
  for(let i=0,j=0,k=0;i<N;i++,j+=3,k+=stride){
   const x=pos[j],y=pos[j+1],z=pos[j+2];
   vert[k]=m[0]*x+m[4]*y+m[8]*z+m[12];
   vert[k+1]=m[1]*x+m[5]*y+m[9]*z+m[13];
   vert[k+2]=m[2]*x+m[6]*y+m[10]*z+m[14];
   if(depthOnly)continue;
   vert[k+6]=uv[i*2];vert[k+7]=uv[i*2+1];
   const a=nrm[j],b=nrm[j+1],c=nrm[j+2];
   let nx=S[0]*a+S[3]*b+S[6]*c,ny=S[1]*a+S[4]*b+S[7]*c,nz=S[2]*a+S[5]*b+S[8]*c;
   const l=1/(sqrt(nx*nx+ny*ny+nz*nz)||1);nx*=l;ny*=l;nz*=l;
   let f=nx*eye.x+ny*eye.y+nz*eye.z;
   if(f<0){nx=-nx;ny=-ny;nz=-nz;f=-f}
   const nl=nx*sunDir.x+ny*sunDir.y+nz*sunDir.z;
   const spec=shiny?max(0,.87*nx+.48*ny+.13*nz)**21*.71:0;
   const key=mat.isMeshBasicMaterial?0:max(0,nl);
   const rim=mat.isMeshBasicMaterial?0:(1-f)**3*max(0,ny+.43)*.176;
   const ambient=mat.isMeshBasicMaterial?1:.486+.137*ny+(clay?.185:0);
   vert[k+3]=srgb(co[j]*(ambient+1.02*key)+rim+spec);
   vert[k+4]=srgb(co[j+1]*(ambient*.974+.805*key)+rim*.641+spec*.84);
   vert[k+5]=srgb(co[j+2]*(ambient*1.066+.59*key)+rim*.393+spec*.49)
  }
  return true
 }
 const lightCam=new T.OrthographicCamera(-8,8,8,-8,.1,95),shadowSize=1536;
 let shadowMap,lightSpace,fromScreen;
 function shade(x,y,z){
  const m=fromScreen;
  const u=(m[0]*x+m[4]*y+m[8]*z+m[12])|0,v=(m[1]*x+m[5]*y+m[9]*z+m[13])|0;
  if(u<0||v<0||u>=shadowSize-1||v>=shadowSize-1)return 0;
  const k=u+v*shadowSize,t=m[2]*x+m[6]*y+m[10]*z+m[14]-.032,D=shadowMap.z;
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
      const shadow=shade(x,y,z);r*=1-.43*shadow;g*=1-.385*shadow;b*=1-.247*shadow
     }
     depth[k]=z;p[k]=pack(r,g,b)
    }
   }
  }
 }


 let plate,anchor,view,mask='',lastW=0,lastH=0,cachedAngle='',dx=0,dy=0;
 const visible=m=>{while(m){if(!m.visible)return false;m=m.parent}return true};
 const still=[],front=[],active=[],contact=[];
 function collect(groups,solids,shades){for(let obj of groups)obj.traverse(o=>{if(o.isMesh)(o.material===mats.shade?shades:solids).push(o)})}
 collect(solid,still,front);collect(live,active,contact);
 function sunlight(){
  shadowMap={w:shadowSize,h:shadowSize,z:new Float32Array(shadowSize**2).fill(1e8)};
  lightCam.position.copy(sunDir).multiplyScalar(35);lightCam.lookAt(0,0,0);lightCam.updateMatrixWorld();
  lightSpace=project(lightCam,shadowSize,shadowSize,0);
  for(const o of still)if(o.castShadow)raster(o,shadowMap,lightSpace,true)
 }
 function tide(out,proj){
  const {w,h,p,z}=out,m=proj.clone().invert().elements;
  const wave=new Float32Array(8192),crests=[];
  for(let i=0;i<wave.length;i++)wave[i]=sin(i*.02454)+.41*cos(i*.04908)+.22*sin(i*.1227);
  for(let y=0,i=0;y<h;y++){
   let d=(-.564-m[13]-m[5]*y)/m[9];
   for(let x=0;x<w;x++,i++,d-=m[1]/m[9]){
    if(d>=z[i])continue;
    const X=m[0]*x+m[4]*y+m[8]*d+m[12],Z=m[2]*x+m[6]*y+m[10]*d+m[14];
    const curl=wave[(X*113-Z*71)&8191]+.32*wave[(X*151+Z*193)&8191];
    const ripple=wave[(X*653+Z*972+curl*187)&8191]*.57+wave[(X*512+Z*489-113*curl)&8191]*.69+wave[(X*1401+Z*1729+77*curl)&8191]*.44;
    const away=sat((X-2.2-Z*.27+curl*.55)*.21);
    const f=(1-.65*shade(x,y,d))*(1-.613*sat(1.57-abs(X-1.55))*sat(-Z+.047)*sat(Z+5.23));
    const light=(.94+curl*.048+ripple*.079)*f;
    let glint=max(0,ripple+.29*curl-1.24)**2*96*f;
    let shallow=z[i]<d+1.6?.34*f:0;
    p[i]=pack((9+6*curl+5*ripple)*light+glint+red(p[i])*shallow,
      ((113-54*away)*light+glint)+green(p[i])*shallow,((122-45*away)*light+glint*.9)+blue(p[i])*shallow);
    z[i]=d;
    if(ripple>.955&&f>.62)crests.push(x,y,curl*1.9+2*X+1.51*Z,(ripple-.948)*f)
   }
  }
  out.crests=new Float32Array(crests)
 }
 function bake(cam,m,pad){
  const W=view.w,H=view.h;
  const p=project(cam,W,H,pad);plate=pixels(W+pad*2,H+pad*2);
  anchor=m.clone();fromScreen=new T.Matrix4().multiplyMatrices(lightSpace,p.clone().invert()).elements;
  for(const o of still)if(visible(o))raster(o,plate,p);
  tide(plate,p);
  for(const o of front)if(visible(o))raster(o,plate,p)
 }
 function harbor(cam,m){
  const {w,h,p,z}=view,pad=ceil(min(244,max(104,h*.32))),e=m.elements;
  const covered=solid.map(g=>Number(g.visible)).join('');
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


 function draw(cam,time,dusk,portrait){
  const scale=min(1.75,sqrt(832000/max(1,innerWidth*innerHeight)),1690/max(innerWidth,innerHeight));
  const W=max(1,Math.round(innerWidth*scale)),H=max(1,Math.round(innerHeight*scale));
  if(W!==lastW||H!==lastH){
   surface.width=lastW=W;surface.height=lastH=H;
   view=pixels(W,H,true);plate=null
  }
  scene.updateMatrixWorld(true);
  sunDir=new T.Vector3(7,10,-3).normalize();
  if(!lightSpace)sunlight();
  eye=new T.Vector3().setFromMatrixColumn(cam.matrixWorld,2);
  let m=project(cam,W,H,0);
  const {p,w,h}=view;
  if(portrait){
   view.z.fill(1e8);sunDir.copy(eye).add(new T.Vector3(-.33,.93,.23)).normalize();
   for(let y=0;y<h;y++){let t=y/h;view.p.fill(pack(126-104*t,172-76*t,178-73*t),y*w,(y+1)*w)}
  }else{
   harbor(cam,m);
   const offset=(plate.w-w)/2,high=plate.crests;
   for(let i=0;i<high.length;i+=4){
    const x=high[i]-offset-dx,y=high[i+1]-offset-dy;
    if(x<0||x>=w||y<0||y>=h)continue;
    const k=y*w+x,old=p[k],l=max(0,sin(high[i+2]+2.23*time))**6*high[i+3]*181;
    if(l>1)p[k]=pack(red(old)+l,green(old)+l*.91,blue(old)+l*.71)
   }
   for(const o of contact)if(visible(o))raster(o,view,m)
  }
  for(const o of active)if(visible(o)&&(!portrait||o.userData.player))raster(o,view,m,false,portrait);
  if(dusk>.004)for(let k=0;k<p.length;k++){
    let q=p[k],r=red(q),g=green(q),b=blue(q);
    p[k]=pack(r+(max(0,r-114)*.43-r*.18)*dusk,g*(1-.36*dusk),b*(1-.252*dusk)+dusk*14)
  }
  ctx.putImageData(view.image,0,0)
 }
 return {draw}
}
