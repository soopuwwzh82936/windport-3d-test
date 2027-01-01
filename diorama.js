'use strict';
const $=id=>document.getElementById(id);
const report=e=>{
 const load=$('load');load.style.opacity='1';load.classList.add('failed');
 const gpu=/webgl|context|顯示|繪圖/i.test(String(e.message||e));
 const pane=document.createElement('section'),title=document.createElement('h1'),info=document.createElement('p');
 title.textContent=gpu?'相容模式無法啟動':'風港載入失敗';
 info.textContent=gpu?'這個視窗無法建立繪圖畫布。請在 Chrome、Edge 或 Safari 開啟測試網址。':'場景或角色檔案未載入完成。請確認網路連線後重試。';
 const copy=document.createElement('button'),refresh=document.createElement('button');copy.textContent='複製測試網址';refresh.textContent='重新載入';
 copy.onclick=async()=>{try{await navigator.clipboard.writeText(location.origin+location.pathname);copy.textContent='已複製'}catch{const f=document.createElement('input');f.readOnly=true;f.value=location.origin+location.pathname;f.setAttribute('aria-label','測試網址');copy.replaceWith(f);f.select()}};
 refresh.onclick=()=>location.reload();pane.append(title,info,copy,refresh);load.replaceChildren(pane);console.error(e)
};
async function boot(){
const T=THREE,PI=Math.PI,tau=PI*2,{sin,cos,abs,max,min,sqrt,pow,atan2,hypot}=Math;
let seed=84721;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),rand=(a,b)=>a+(b-a)*rnd(),pick=a=>a[Math.floor(rnd()*a.length)],clamp=(x,l,h)=>max(l,min(x,h)),mix=(a,b,k)=>a+(b-a)*k;
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),c=x=>new T.Color(x),canvas=$('world'),scene=new T.Scene(),cam=new T.OrthographicCamera(-9,9,5,-5,0.1,120);
const mobile=matchMedia('(pointer: coarse)').matches;
// A 2D drawing surface cannot be acquired on a canvas that has had a GL
// context. Keep the input canvas in place, including during context loss.
let renderer,software,needsCPU=new URLSearchParams(location.search).get('mode')==='compat';
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();needsCPU=true});
if(!needsCPU){
 for(const antialias of [true,false]){
  try{
   const opts={antialias,alpha:false,powerPreference:antialias?'high-performance':'default',preserveDrawingBuffer:false};
   const gl=canvas.getContext('webgl2',opts);
   if(!gl||gl.isContextLost())continue;
   renderer=new T.WebGLRenderer({canvas,context:gl,...opts});
   renderer.outputColorSpace=T.SRGBColorSpace;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
   break
  }catch(error){console.warn('風港 3D',error);renderer=null}
 }
 if(!renderer)needsCPU=true
}
function loadingCPU(){
 const label=$('load');label.style.opacity='1';label.textContent='風港　正在準備 3D 相容模式…';
 return new Promise((resolve,reject)=>{
  const script=document.createElement('script');script.src='diorama-cpu.js?v=1';
  script.onload=resolve;script.onerror=()=>reject(new Error('相容模式下載失敗'));document.head.append(script);
 })
}
if(needsCPU)await loadingCPU();


// C · Salt and brass. All coordinates are in metres. The lens begins at
// the jetty, looking from the afternoon sun towards the headland.
const sun=new T.DirectionalLight(0xffe0ba,3.22),sky=new T.HemisphereLight(0xe6edff,0xd9a893,1.69);
const kick=new T.DirectionalLight(0xffecda,1.05);
sun.position.set(7,10,-3);kick.position.set(-3,3,-6);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:.2,far:35});
sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.setScalar(mobile?1536:2048);
sun.shadow.bias=-.00012;sun.shadow.normalBias=.009;scene.add(sun,sky,kick);
const atlas=new Image();atlas.src='weave.png';await atlas.decode();
const mats={};
function tex(n,fn){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=n;
 fn(canvas.getContext('2d',{willReadFrequently:true}),n);
 const t=new T.CanvasTexture(canvas);t.wrapS=t.wrapT=T.MirroredRepeatWrapping;
 t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
function surface(key,index,rough,bump,gain,variation=1,metalness=0){
 let map;
 if(index>=0){
  map=tex(512,(p,n)=>{
   const a=atlas.width*.5,b=atlas.height*.5;
   p.drawImage(atlas,a*(index%2)+4,b*floor(index/2)+4,a-8,b-8,0,0,n,n);
   const im=p.getImageData(0,0,n,n),d=im.data;
   for(let i=0;i<d.length;i+=4){
    const y=.28*d[i]+.57*d[i+1]+.15*d[i+2];
    for(let j=0;j<3;j++)d[i+j]=gain[j]+(y-(index===0?101:index===1?151:index===2?190:114))*variation+(d[i+j]-y)*(index===3?.88:.19)
   }
   p.putImageData(im,0,0)
  })
 }
 let m=mats[key]=new T.MeshStandardMaterial({vertexColors:true,roughness:rough,metalness,side:T.DoubleSide});
 if(map){m.map=map;if(bump){m.bumpMap=map;m.bumpScale=bump}}
 m.name=key
}
const {floor}=Math;
surface('oak',0,.76,.23,[204,198,192],.99);
surface('bark',0,.84,.26,[184,169,161],1.23);
surface('stone',1,.88,.24,[210,208,207],.67);
surface('tile',1,.59,.11,[210,208,201],.56);
surface('linen',2,.85,.127,[227,225,221],.69);
surface('rope',2,.72,.19,[227,215,207],.92);
surface('patina',3,.44,.135,[167,173,167],1.01,.25);
surface('metal',-1,.28,0,null,1,.39);surface('paint',-1,.77,0);
surface('clay',-1,.54,0);surface('eye',-1,.16,0);
mats.glow=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
const aoMap=tex(80,(p,n)=>{let g=p.createRadialGradient(40,40,1,40,40,40);g.addColorStop(0,'#281118dc');g.addColorStop(.47,'#361a1c77');g.addColorStop(1,'#48211c00');p.fillStyle=g;p.fillRect(0,0,n,n)});
mats.shade=new T.MeshBasicMaterial({vertexColors:true,map:aoMap,transparent:true,opacity:.78,depthWrite:false,side:T.DoubleSide});
const geos={},solid=[],live=[];
const obstacles=[],hotspots=[],zones=[];
const group=(parent,x=0,y=0,z=0,ry=0)=>{let o=new T.Group();o.position.set(x,y,z);o.rotation.y=ry;parent.add(o);return o};
const land=group(scene);
const shape=(p,g,x,y,z,col,mat='paint',sx=1,sy=1,sz=1)=>{
 let o=new T.Mesh(g,mats[mat]);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.userData.tint=col;o.userData.mat=mat;p.add(o);return o
};
const boxG=new T.BoxGeometry(),blobG=new T.SphereGeometry(1,12,8),smallG=new T.IcosahedronGeometry(1,0),roundG=new T.IcosahedronGeometry(1,1);
// A curved, tapered blade with a raised midrib.
const blade=(()=>{
 let pts=[],uv=[],idx=[];
 for(let i=0;i<=5;i++)for(let j=0;j<3;j++){
  let t=i/5,s=j-1;
  pts.push(2*t-1,.78*t-.31+.35*sin(PI*t)+.23*(1-abs(s))-.22*sin(2*PI*t),s*Math.pow(max(0,sin(PI*t)),.72)*.862+.09*sin(PI*t*1.45));
  uv.push(t,j/2);let k=3*i+j;if(i&&j)idx.push(k-4,k-3,k-1,k-3,k,k-1)
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g
})();
const leafG=new T.BufferGeometry();
leafG.setAttribute('position',new T.Float32BufferAttribute([-1,-.38,0,-.44,.02,-.89,.5,.1,-.94,1.09,.56,0,.4,.22,.91,-.43,-.04,.88,0,.73,0],3));
leafG.setAttribute('uv',new T.Float32BufferAttribute([0,.5,.2,.1,.7,0,1,.5,.77,1,.24,.94,.5,.5],2));
leafG.setIndex([0,6,1,1,6,2,2,6,3,3,6,4,4,6,5,5,6,0]);leafG.computeVertexNormals();
const box=(p,x,y,z,w,h,d,col,mat)=>shape(p,boxG,x,y,z,col,mat,w,h,d);
const ball=(p,x,y,z,a,b,d,col,mat)=>shape(p,blobG,x,y,z,col,mat,a,b,d);
const petal=(p,x,y,z,a,b,d,col,detail=0)=>shape(p,detail?roundG:smallG,x,y,z,col,'paint',a,b,d);
const cone=(p,x,y,z,top,bot,h,col,mat,n=12)=>{
 let key=n+':'+top+':'+bot;return shape(p,geos[key]||(geos[key]=new T.CylinderGeometry(top,bot,1,n)),x,y,z,col,mat,1,h,1)
};
const tube=(p,pts,r,col,mat='paint',div=12,sides=6)=>shape(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>v(...a))),div,r,sides,false),0,0,0,col,mat);
function beam(p,a,b,w,d,col,mat='oak',round=false){
 let start=v(...a),end=v(...b),dir=end.clone().sub(start),q=start.lerp(end,.5);
 let o=round?cone(p,q.x,q.y,q.z,d,w,dir.length(),col,mat,8):box(p,q.x,q.y,q.z,w,dir.length(),d,col,mat);
 o.quaternion.setFromUnitVectors(v(0,1,0),dir.normalize());return o
}
const ring=(p,x,y,z,r,d,col,mat='metal',n=20)=>{const key='r'+r+'-'+d+'-'+n;let m=shape(p,geos[key]||(geos[key]=new T.TorusGeometry(r,d,6,n)),x,y,z,col,mat);m.rotation.x=PI/2;return m};
function surf(p,rows,col,mat='paint',us=1,vs=1){
 const pos=[],uv=[],idx=[],n=rows[0].length;
 rows.forEach((row,i)=>row.forEach((pt,j)=>{pos.push(...pt);uv.push(us*j/(n-1),vs*(1-i/(rows.length-1)));let k=i*n+j;if(i&&j)idx.push(k-n-1,k-1,k-n,k-n,k-1,k)}));
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return shape(p,g,0,0,0,col,mat)
}
function lathe(p,x,y,z,coords,col,mat='paint',n=24){
 return shape(p,new T.LatheGeometry(coords.map(([r,h])=>new T.Vector2(r,h)),n),x,y,z,col,mat)
}
const span=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n,i));
// Batch by texture while retaining pivots for the moving parts.
function batch(root,cast=true){
 root.updateWorldMatrix(true,true);
 const inv=root.matrixWorld.clone().invert(), by={},temp=v(),mat4=new T.Matrix4(),normal=new T.Matrix3(),list=[];
 root.traverse(m=>{if(m.isMesh&&m.userData.mat)list.push(m)});
 for(const m of list){
  const k=m.userData.mat,b=by[k]||(by[k]={pos:[],nor:[],uv:[],rgb:[],idx:[]}),a=m.geometry.attributes,N=a.position.count,offset=b.pos.length/3,co=c(m.userData.tint);
  mat4.multiplyMatrices(inv,m.matrixWorld);normal.getNormalMatrix(mat4);const dim=m.scale,grain=rand(.12,.75);
  for(let i=0;i<N;i++){
   temp.fromBufferAttribute(a.position,i).applyMatrix4(mat4);b.pos.push(temp.x,temp.y,temp.z);
   let u=a.uv.getX(i),w=a.uv.getY(i);
   if(m.userData.long){[w,u]=[u,w]}
   if(k==='oak'||k==='stone'||k==='tile'||k==='linen'||k==='bark'||k==='rope'){
    const {uvscale:[U,V]=[.65,.68]}=m.userData;u=u*U+grain;w=w*V+grain
   }
   b.uv.push(u,w);
   temp.fromBufferAttribute(a.normal,i).applyNormalMatrix(normal);b.nor.push(temp.x,temp.y,temp.z);
   const dye=(m.userData.weave?.(i,u,w)??1)*(a.ao?a.ao.getX(i):1);b.rgb.push(co.r*dye,co.g*dye,co.b*dye)
  }
  const indices=m.geometry.index?.array;
  if(indices){for(let i=0;i<indices.length;i++)b.idx.push(indices[i]+offset)}else for(let i=0;i<N;i++) b.idx.push(i+offset);
  m.removeFromParent()
 }
 for(let k in by){
  const b=by[k],g=new T.BufferGeometry();
  for(const [name,key,d] of [['position','pos',3],['normal','nor',3],['uv','uv',2],['color','rgb',3]])g.setAttribute(name,new T.Float32BufferAttribute(b[key],d));
  g.setIndex(b.idx);g.computeBoundingSphere();const o=new T.Mesh(g,mats[k]);o.castShadow=cast&&k!=='halo'&&k!=='glow'&&k!=='shade';o.receiveShadow=k!=='glow'&&k!=='shade';o.userData.kind=k;root.add(o)
 }
 return root
}


const stop=(x,z,w,d)=>obstacles.push({x,z,w,d});
function ao(p,x,y,z,w,d,angle=0){
 const o=shape(p,new T.PlaneGeometry(w,d),x,y+.008,z,0xffffff,'shade');o.rotation.order='YXZ';o.rotation.set(-PI/2,angle,0);return o
}
const wood=0xb18168,lightWood=0xd5a789,deep=0x694038,twine=0xf4cb91,darkOak=0x704439,gold=0xfbc269;
function bevel(p,x,y,z,w,h,d,r,tint,kind='oak'){
 r=min(w*.45,h*.45,d*.45,r);
 const g=new T.BoxGeometry(w,h,d,3,3,3),{position:a,normal:N,uv}=g.attributes,dims=[w,h,d],shade=[];
 for(let i=0;i<a.count;i++){
  const point=[],edge=[],norm=[N.getX(i),N.getY(i),N.getZ(i)];
  for(let j=0;j<3;j++){
   const u=a.array[i*3+j],D=dims[j]*.5,out=abs(u)>D*.75,sign=u<0?-1:1;
   point[j]=sign*(D-r);edge[j]=out?sign:0
  }
  const L=hypot(...edge);
  for(let j=0;j<3;j++)point[j]+=r*edge[j]/L;
  a.setXYZ(i,...point);N.setXYZ(i,...edge.map(e=>e/L));
  let [A,B]=norm[0]?[2,1]:norm[1]?[0,2]:[0,1];
  if(dims[B]>dims[A])[A,B]=[B,A];
  const s=kind==='oak'||kind==='bark'?1.79:1.23;
  uv.setXY(i,point[A]/s,point[B]/(s*.71));
  shade.push((point[1]<0?.82:1)*(L>1?1.13:1))
 }
 g.setAttribute('ao',new T.Float32BufferAttribute(shade,1));
 const o=shape(p,g,x,y,z,tint,kind);o.userData.uvscale=[1,1];return o
}
function stick(p,a,b,r,color=lightWood,material='oak',q=r,sides=12){
 let A=v(...a),B=v(...b),M=A.clone().lerp(B,.5),h=A.distanceTo(B);
 const o=cone(p,M.x,M.y,M.z,q,r,h,color,material,sides);
 o.quaternion.setFromUnitVectors(v(0,1,0),B.sub(A).normalize());o.userData.long=true;o.userData.uvscale=[h/1.44,r*6];return o
}
function rope(p,pts,r=.022,color=twine,s=17){
 const o=tube(p,pts,r,color,'rope',s,7);o.userData.uvscale=[1.8,.225];return o
}
function roundels(p,x,y,z,R,r,n=3){
 for(let i=0;i<n;i++){
  const t=ring(p,x,y+i*r*1.68,z,R,r,i%2?0xedb87c:twine,'rope',26);t.rotation.z=sin(i*1.5+z)*.087
 }
}
const branch=(p,pts,r,c=wood,n=19)=>{let s=tube(p,pts,r,c,'bark',n,10);s.userData.uvscale=[1.35,.7];return s};
function knotPost(p,x,z,y=.39,wide=.132,foot=-1.21){
 let a=stick(p,[x,foot,z],[x,y,z],wide,0xbc9074,'bark',wide*.91,15);
 stick(p,[x,y-.013,z],[x,y+.003,z],wide*.932,lightWood,'oak',wide*.88,15);
 ring(p,x,y+.005,z,wide*.61,.003,wood,'bark');ring(p,x,y+.004,z,wide*.347,.003,wood,'bark');
 roundels(p,x,y-.21,z,wide,.022,3);
 for(let j=0;j<6;j++){
  const u=rand(0,tau);stick(p,[x+wide*.927*sin(u),y-.24,z+wide*.927*cos(u)],[x+wide*.906*sin(u),y-.014,z+wide*.906*cos(u)],.0034,deep,'paint',.0015,4)
 }
 if(foot<-.8)for(let j=0;j<13;j++){
  const a=rnd()*tau;petal(p,x+wide*sin(a),-.48+rand(-.12,.12),z+wide*cos(a),.025,.023,.032,pick([0xc7b492,0x897661,0xddcca7]))
 }
 ao(p,x,.015,z,wide*4.9,wide*4.2)
}
const plank=group(scene);
for(let i=0;i<31;i++){
 const z=-.586+.262*i;
 const len=2.42+.038*sin(i*175);
 let o=bevel(plank,1.033+rand(-.024,.024),-.093+rand(-.003,.004),z,len,.179,.255,.019,pick([0xd5a288,0xbc8c73,0xc28f72,0xb2836a,0xca9378,0xcb9480]));
 o.rotation.y=rand(-.0018,.0018);
 for(let x of [-.035,2.12]){
  stick(plank,[x,-.006,z],[x,.003,z],.017,0x4a3633,'metal',.015,7);
  if(i%3!==0)tube(plank,[[x-.06,.002,z+.042],[x+.026,.003,z+.053],[x+.126,.002,z+.045]],.002,0x5a3630,'paint',4,4)
 }
 if(i%4===0)bevel(plank,1.03,-.205,z,2.52,.163,.154,.012,wood)
}
for(let x of [-.047,2.104])bevel(plank,x,-.218,2.61,.194,.147,6.76,.021,wood);
let posts=[-.554,1.29,3.39,5.59];
for(let i=0;i<posts.length;i++){
 const z=posts[i];knotPost(plank,2.173,z,.363+.051*sin(i));
 stop(2.17,z,.25,.24);
 if(i){const a=posts[i-1];rope(plank,[[2.17,.207,a],[2.217,.085,(z+a)/2],[2.17,.19,z]],.029)}
}
knotPost(plank,-.099,-.525,.305,.115);
bevel(plank,1.14,-.093,-.848,1.38,.179,.555,.03,lightWood);
batch(plank);solid.push(plank);

// The shore climbs away behind the little net-mender's house.
const stoneColours=[0xa99481,0xc6b19e,0xbaa797,0x988881,0xa29893,0xbbafa8];
function block(p,x,h,z,w,d,high=.26,shade=pick(stoneColours)){
 const o=bevel(p,x,h-high/2,z,w,high,d,.059,shade,'stone');
 o.rotation.y=rand(-.036,.036);o.rotation.x=rand(-.014,.014);return o
}
const roadH=z=>clamp((.73-z)*.63,0,.88);
const flat=(x,z,w,d,h=0)=>zones.push({x,z,w,d,h});
flat(-4.1,3.53,8.08,5.6);flat(-1.11,.066,2.11,1.38);flat(-4.94,.035,5.72,1.406,(x,z)=>roadH(z));flat(-5.76,-4.66,4.4,8.041,.88);
flat(1.046,2.754,2.43,6.846);flat(1.265,-.806,1.33,.53);
const town=group(scene);
for(const [x,z,w,d,h] of [[-4.031,3.515,7.9,5.653,0],[-1.114,.071,2.062,1.398,0],[-5.635,-4.586,4.208,7.992,.88]]){
 box(town,x,h-.744,z,w,1.381,d,0x78655b,'stone');
 const nz=Math.ceil(d/.41);
 for(let i=0;i<nz;i++){
  const Z=z+d*((i+.5)/nz-.5);let end=x+w*.5;
  while(end>x-w/2+.09){
   let width=min(rand(.34,.7),end-x+w/2);if(end-x+w/2-width<.16)width=end-x+w/2;
   if(end> -5.8||Z<1.9)block(town,end-width/2,h+rand(-.015,.007),Z,width+.005,d/nz+.009,.2);
   end-=width
  }
 }
}
for(let j=0;j<8;j++){
 let z=.735-.175*(j+.5),y=(j+1)*.11;
 block(town,-3.09,y,z,1.9,.189,1+y,0xb4a490);
 block(town,-6,y,z,3.9,.189,1+y);
 block(town,-2.157,y+.159,z,.214,.213,y+1)
}
for(let i=0;i<17;i++){
 const z=-.88-i*.44,x=-3.62-.06*cos(2*z);
 block(town,x,.981+rand(-.012,.018),z,.296,.451,2.2);
 if(i%5===0){block(town,x,1.18,z,.34,.4,.31);stick(town,[x,1.16,z],[x,1.49,z],.061,wood)}
}
function blossoms(p,x,y,z,q=1,col=0xfff8d8){
 for(let i=0;i<11;i++){
  let a=i*2.4,R=.17*q*sin(i+.2);
  let X=x+cos(a)*R,Z=z+sin(a)*R,H=y+rand(.116,.364)*q;
  let l=shape(p,blade,X,(y+H)/2,Z,pick([0x596126,0x899334,0x627642,0x35513a]),'paint',q*.089,q*.151,.05*q);
  l.rotation.y=a;l.rotation.z=.62;
  if(i>5)continue;
  stick(p,[x,y,z],[X,H,Z],.005*q,0x6d7129,'paint',.003,4);
  const b=group(p,X,H,Z,a);b.rotation.x=rand(-.9,-.27);
  for(let j=0;j<6;j++){
   let f=j*PI/3;let v=petal(b,.032*q*sin(f),.032*q*cos(f),0,.021*q,.038*q,.014*q,col);v.rotation.z=-f
  }
  petal(b,0,0,.014*q,.021*q,.02*q,.016*q,0xefab42,1)
 }
 ao(p,x,y+.008,z,.53*q,.36*q)
}
for(let [x,z,s] of [[-1.823,2.07,1.45],[-1.986,2.34,1.22],[-1.77,4.992,1.2],[-1.69,5.56,.92],[-1.754,5.955,1.6],[-2,.51,.74],[-.48,-.28,.69],[-1.849,1.09,.69],[-1.03,6,1.44],[-.55,6.03,1.1]])blossoms(town,x,0,z,s,z>5.6?0xe67145:0xfff6dc);
for(let i=0;i<17;i++)blossoms(town,rand(-4.05,-3.78),.889,rand(-6,-.86),rand(.67,1.4));
for(let i=0;i<105;i++){
 const x=i%3===0?-.286+rand(-.09,.056):rand(-2.063,-1.676),z=rand(.75,6.206);
 petal(town,x,.004,z,rand(.03,.092),rand(.02,.056),rand(.036,.11),pick([0x676124,0x505724,0x937c38,0x6e732c]),1)
}
function keg(p,x,z,H=.55){
 const b=group(p,x,0,z);b.scale.setScalar(H/.55);
 for(let i=0;i<18;i++){
  const ang=i*tau/18;
  surf(b,[[.002,.194],[.12,.212],[.281,.224],[.46,.208],[.55,.193]].map(([y,r])=>span(2,s=>[r*sin(ang+s*.336),y,r*cos(ang+s*.336)])),pick([wood,lightWood,0xa67051]),'oak').userData.long=true
 }
 stick(b,[0,0,0],[0,.507,0],.188,deep,'oak',.188,18);
 for(let [y,r] of [[.057,.207],[.445,.216],[.528,.204]])stick(b,[0,y-.018,0],[0,y+.018,0],r,0x6f543d,'patina');
 for(let i=-2;i<=2;i++)box(b,i*.071,.511,0,.068,.011,2*sqrt(.185**2-(i*.073)**2),wood,'oak');
 ao(p,x,.011,z,.88,.75);stop(x,z,.43,.43)
}
keg(town,-1.626,2.554,.474);keg(town,-1.646,5.486,.623);
function house(x,y,z,L,paint){
 const b=group(scene,x,y,z,PI/2);
 bevel(b,0,.924,-1.26,L,1.84,2.48,.04,0xf5d7b6,'stone');
 for(let j of [-1,1])bevel(b,j*(L/2-.04),.945,.016,.155,1.89,.113,.018,darkOak);
 surf(b,[[[-L/2,1.78,0],[L/2,1.78,0]],[[0,2.958,0],[.01,2.958,0]]],0xe7c8a1,'stone');
 for(let i=0;i<3;i++)bevel(b,0,1.712+i*.132,.055,L,.125,.182,.013,[wood,darkOak,deep][i]);
 for(let side of [-1,1]){
  const A=group(b,0,3.055,0);A.rotation.z=-side*.623;
  let W=.615*L+.27;
  bevel(A,side*W*.5,0,-1.101,W,.132,3.05,.025,wood);
  branch(A,[[0,-.041,.418],[side*W*.46,-.05,.43],[side*W*.83,-.021,.45],[side*W,.058,.42]],.096,0x9e7050);
  const n=Math.ceil(W/.317);
  for(let i=0;i<n;i++)for(let k=0;k<10;k++){
   let o=bevel(A,side*(i+.5)*W/n,.109+.081*(i/(n-1))**5,-2.45+k*.308,W/n+.068,.089,.309,.033,pick([0x58847f,0x557574,0x628783,0x688783,0x809287]),'tile');
   o.rotation.z=side*rand(.08,.18);o.rotation.x=rand(-.04,.04)
  }
 }
 stick(b,[0,3.205,-2.512],[0,3.205,.511],.118,0x9c9d85,'tile');
 for(let X of [-1.03,.994,0]){
  let Y=X===0?2.246:.972,U=X===0?.485:.445;
  bevel(b,X,Y,.055,U+.101,.499,.11,.015,deep);
  box(b,X,Y,.117,U,.413,.035,0xffc766,'glow');
  for(let i of [-1,0,1]){box(b,X+U*i*.5,Y,.149,.033,.458,.026,wood,'oak');box(b,X,Y+.206*i,.15,U+.032,.032,.027,wood,'oak')}
 }
 bevel(b,-.169,.709,.073,.886,1.43,.156,.046,deep);
 for(let j=-2;j<=2;j++)bevel(b,-.169+j*.145,.68,.166,.14,1.326,.049,.012,j%2?wood:0x9a684b);
 const latch=ring(b,.065,.786,.231,.062,.011,gold,'patina');latch.rotation.x=0;
 for(let j=0;j<6;j++){const t=bevel(b,-.759+.232*j,1.594,.352,.229,.069,.722,.029,0x79968a,'tile');t.rotation.x=.37}
 stick(b,[-.79,1.52,.532],[.617,1.52,.532],.038,darkOak);
 let banner=bevel(b,-.177,1.202,.55,.577,.614,.026,.014,paint,'linen');banner.rotation.z=-.056;
 for(let j=0;j<6;j++){
  let f=j*PI/3;const p=group(b,-.171,1.192,.571);p.rotation.z=f;
  tube(p,[[0,0,0],[.042,.096,0],[0,.175,0],[-.042,.096,0],[0,0,0]],.009,0xffd8a1,'linen')
 }
 const lamp=group(b,1.388,1.353,.366);
 stick(b,[1.388,1.66,0],[1.388,1.66,.398],.032,darkOak);
 stick(lamp,[0,-.167,0],[0,.137,0],.115,0xffd06b,'glow',.108,6);
 for(let i=0;i<6;i++)stick(lamp,[.113*cos(i*PI/3),-.17,.113*sin(i*PI/3)],[.113*cos(i*PI/3),.158,.113*sin(i*PI/3)],.012,deep);
 cone(lamp,0,.178,0,.035,.201,.12,0x473326,'patina');cone(lamp,0,-.18,0,.125,.085,.067,deep,'metal');
 stick(lamp,[0,.225,0],[0,.31,0],.011,deep);
 ao(b,0,.008,.08,3.63,.961);
 batch(b);solid.push(b);stop(x-1.103,z,2.742,L+.084);
 const l=new T.PointLight(0xff8c26,1.44,1.49);l.position.set(x+.638,y+1.285,z-1.392);scene.add(l);
 return b
}
const shed=house(-2.063,0,3.934,3.418,0xb74736);
house(-5.662,.881,-2.677,3.2,0x395a7c);
for(let x of [-1.617,-1.423])stick(town,[x,.016,x===-1.617?3.487:2.74],[x-.136,1.034,x===-1.617?3.487:2.74],.043,wood);
function net(u,w){return [-1.73+w*.234+.118*sin(u*PI)*sin(w*PI),.986-.79*w-.203*sin(PI*u)*(1-w),3.495-.749*u]}
for(let i=0;i<=9;i++){
 rope(town,span(13,t=>net(i/9,t)),.0068,twine,14);
 rope(town,span(13,t=>net(t,i/9)),i?.006:.014,twine,14)
}
for(let i=0;i<4;i++){let z=2.788+i*.165;ball(town,-1.448,.115,z,.103,.11,.105,i%2?0xad5c44:0xe3bb83,'tile');ring(town,-1.448,.127,z,.103,.011,twine,'rope',14)}
stop(-1.609,3.154,.358,.9);
batch(town);solid.push(town);

// Two naturally forked posts with lashings and a hanging patinated bell.
const arch=group(scene,-1.293,0,-.027,.52);
for(let j of [-1,1]){
 const x=.781*j;
 block(arch,x,.234,0,.48,.445,.254);
 const log=[[x,.148,0],[x+.04*j,1.298,-.047],[x-.047*j,2.153,.023],[x+.081*j,2.52,.017]];
 branch(arch,log,.119,0x956245);
 branch(arch,[log[2],[x-.134*j,2.3,0],[x-.229*j,2.467,.033]],.061,0xb78759);
 stick(arch,[x+.082*j,2.495,.017],[x+.087*j,2.528,.015],.116,lightWood,'oak',.108);
 roundels(arch,x+.008*j,1.823,-.012,.128,.024,3);
 stop(-1.293+x*cos(.52),-.027-x*sin(.52),.417,.399);
 ao(arch,x,.02,0,.804,.79);
}
branch(arch,[[-.81,2.285,0],[0,2.338,0],[.815,2.304,0]],.078,0xb68768);
for(let j=-2;j<=2;j++)ring(arch,j*.023,2.338,0,.093,.017,twine,'rope').rotation.z=PI/2;
rope(arch,[[0,2.35,.093],[0,2.142,.068],[0,2.126,-.032],[0,2.38,-.087]],.027);
batch(arch);solid.push(arch);stop(-1.29,-.028,.661,.566);
const bell=group(arch,0,2.149,0);
ring(bell,0,-.014,0,.086,.027,gold,'patina').rotation.x=0;
lathe(bell,0,0,0,[[0,-.645],[.378,-.694],[.432,-.695],[.429,-.652],[.383,-.589],[.332,-.46],[.304,-.215],[.284,-.142],[.229,-.091],[.118,-.054],[0,-.047]],0xf4be79,'patina',64);
for(let [r,h] of [[.422,-.685],[.378,-.588],[.317,-.235],[.286,-.139]])ring(bell,0,h,0,r,.014,gold,'metal',48);
for(let i of [0,1]){
 const wave=span(140,t=>{const a=t*tau,h=-.492+sin(5*a+.6*sin(5*a))*.054+i*.029,r=.359-(h+.492)*.394;return [r*sin(a),h,r*cos(a)]});
 tube(bell,wave,.013,i?0xffd18a:0x6b9a7c,'patina',120,6)
}
ball(bell,0,-.792,0,.097,.099,.096,0xd99442,'metal');
stick(bell,[0,-.688,0],[0,-.915,0],.026,deep);
const streamer=group(bell,0,-.86,0);
for(let j of [-1,1])surf(streamer,span(21,t=>span(4,u=>[.782*t+.051*sin(t*6),-.49*t-.102*sin(t*4.71)+j*.052*t+(u-.5)*.087,.134*sin(t*6+j*.43)+.026*sin(u*3)])),j<0?0xc63522:0xef562a,'linen');
batch(streamer);batch(bell);live.push(bell);
const boat=group(scene,1.507,0,-2.849,-.055);
const hull=(t,h,j)=>{
 let u=2*t-1,r=(.998-.146*(1-h))*(1-.522*u*u-.36*u**8);
 return [j*r,-.852+1.06*h+(.153+.33*h)*u**6-.23*u**3-.204*max(0,u)**4,-2.162+4.273*t]
};
for(const j of [-1,1]){
 for(let i=0;i<7;i++){
  let plank=surf(boat,span(30,t=>span(4,s=>{const a=hull(t,(i+.978*s)/7,j);a[0]+=.009*sin(s*PI)*j;return a})),pick([0x95644d,0x8c5943,0x7b4938,0xb1795e,0x9a4630]),'oak',1,1);
  plank.userData.long=true;plank.userData.uvscale=[2.28,.137]
 }
 for(let h of [.493,.9,1])branch(boat,span(32,t=>hull(t,h,j)),h===1?.052:.023,h===1?0xecaf80:0xb77a55,34);
 tube(boat,span(72,t=>{let p=hull(t,.765+.054*sin(t*20),j);p[0]+=.018*j;return p}),.017,0xf5cb8c,'linen',80,5);
 for(let i=1;i<=8;i++){
  let a=hull(i/9,.608,j),b=hull(i/9,1,j);
  a[0]-=j*.051;b[0]-=j*.054;
  stick(boat,a,b,.039,0xba895d,'oak',.046,7)
 }
}
for(let z of [-2.161,2.112]){
 let h=z<0?.923:.065;stick(boat,[0,-.576,z],[0,h+.059,z+Math.sign(z)*.09],.112,0xc58560,'bark',.087)
}
for(let i=-5;i<6;i++){
 const x=i*.156,L=4.15-abs(x)**3*3.69;
 bevel(boat,x,-.07,.052,.154,.149,L,.01,0xc3926e)
}
for(let i of [-1.31,.657])bevel(boat,0,.119,i,i<0?1.574:1.85,.079,.254,.017,lightWood);
stick(boat,[0,-.231,-.192],[.052,3.503,-.32],.102,0xbb8862,'bark',.054);
for(let y of [.1,1.21,2.74,3.31])roundels(boat,.015,y,-.237,.083,.018,4);
stick(boat,[.022,1.132,-.187],[.138,1.028,-1.94],.041,lightWood);
surf(boat,span(24,t=>span(21,s=>[.078+.294*sin(PI*s)*sin(PI*(.206+t*.782))*(1-t)+.034*sin(s*34+t*4)*s*(1-t),1.11+2.269*t-.191*sin(PI*s)*(1-t)-.078*s*(1-t),-.238-.113*t-s*1.541*(1-t)])),0xc44931,'linen',1.47,1.55);
for(let s of [.035,.431,.965])rope(boat,span(19,t=>[.09+.294*sin(PI*s)*sin(PI*(.206+t*.782))*(1-t)+.034*sin(s*34+t*4)*s*(1-t),1.11+2.269*t-.191*sin(PI*s)*(1-t)-.078*s*(1-t),-.238-.113*t-s*1.541*(1-t)]),.008,0xec966a);
for(let [x,y,z] of [[0,.779,-2.16],[-.607,.26,1.553],[.847,.208,.441]])rope(boat,[[x,y,z],[x*.51,1.651,z*.5-.125],[.044,3.387,-.318]],.015);
for(let x of [-.51,.53]){
 bevel(boat,x,.042,-1.245,.526,.464,.518,.019,wood);
 for(let j=-1;j<=1;j++)bevel(boat,x+.162*j,.287,-1.245,.153,.052,.534,.011,lightWood)
}
let pot=group(boat,.522,.064,-.622);
for(let j=0;j<=6;j++)ring(pot,0,j*.061,0,.26-.106*(j/6)**3,.0125,twine,'rope');
for(let j=0;j<12;j++)rope(pot,span(7,s=>[(.26-.1*s**3)*cos(j*PI/6+s*.27),s*.369,(.26-.1*s**3)*sin(j*PI/6+s*.27)]),.009,twine,7);
ball(boat,1.099,-.133,-.09,.161,.17,.164,0x7cb4b4,'tile');
for(let i=0;i<5;i++){let o=ring(boat,1.099,-.133,-.09,.17,.007,twine,'rope');o.rotation.order='YXZ';o.rotation.set(0,i*PI/5,0)}
for(let x of [-.48,.48])rope(boat,[[x,.277,1.547],[x*.944,.189,1.867],[x*1.28,.106,2.164]],.016);
batch(boat);live.push(boat);
flat(1.48,-1.56,1.042,1.391,.009);stop(1.54,-2.23,.902,.128);

// A pair of articulated, textile-clad miniatures. Parent transforms hold the
// seams together, while the head, scarf, braid, cuffs and boots move freely.
function form(p,profiles,color,m='linen',rip=.011,n=28){
 const o=surf(p,profiles.map(([y,w,d,x=0,z=0])=>span(n,s=>{
  let a=tau*s,k=1+rip*(sin(8*a+1.8*y)+.58*sin(15*a));
  return [x+sin(a)*w*k,y,z+cos(a)*d*k]
 })),color,m);o.userData.uvscale=[1.21,.96];return o
}
function lock(p,points,r,shade=0x32201f){
 const spline=new T.CatmullRomCurve3(points.map(a=>v(...a)));
 let outline=span(11,t=>{
  let o=spline.getPoint(t),d=spline.getTangent(t);
  let z=v(o.x,o.y*.49,o.z).normalize(),x=d.clone().cross(z).normalize();z=x.clone().cross(d).normalize();
  return span(9,k=>{let a=k*tau,w=r*(.04+sin((.07+t*.93)*PI)**.66);return o.clone().addScaledVector(x,w*sin(a)).addScaledVector(z,w*.613*cos(a)).toArray()})
 });
 surf(p,outline,shade,'clay');
 tube(p,outline.map(row=>row[0]),.00245,0x593e33,'paint',10,4)
}
function stitch(p,x,y,z,w,d,col=0xffd493,n=41){
 for(let i=0;i<n;i++){
  let a=i*tau/n,l=span(2,t=>[x+w*sin(a+.65*t*tau/n),y,z+d*cos(a+.65*t*tau/n)]);
  stick(p,l[0],l[2],.0041,col,'paint',.004,4)
 }
}
function doll(p,girl){
 const base=group(p),hips=group(base),head=group(hips,0,1.475,.026);
 const navy=0x252852,wool=girl?0xf7deb1:navy,skin=0xffbf84,leather=0x754732,red=0xc53e25,scarf=0xf8a91d;
 const hair=girl?0x20191f:0x281c1e,arms=[],legs=[],eyes=[];
 // Sculpt the cheeks, chin, sockets and blush in a single unbroken surface.
 const rows=[[.211,.004,.005],[.197,.107,.109],[.146,.17,.186],[.101,.202,.204],[.055,.217,.216],[.01,.22,.215],[-.031,.219,.213],[-.068,.215,.217],[-.101,.207,.213],[-.128,.188,.199],[-.163,.156,.182],[-.198,.109,.134],[-.214,.06,.086],[-.217,.009,.018]];
 const face=surf(head,rows.map(([y,x,z])=>span(52,t=>{
  const a=t*tau,X=x*sin(a),Z=z*cos(a);
  return [X,y,Z+max(0,cos(a))*(.017*Math.exp(-((X/.033)**2+((y+.066)/.032)**2))+.021*clamp(-y*7,0,1))]
 })),skin,'clay');
 face.geometry.computeVertexNormals();
 const F=face.geometry.attributes.position,AO=[];
 for(let i=0;i<F.count;i++)AO.push(1-.138*max(0,(F.getY(i)+.06)*4));
 face.geometry.setAttribute('ao',new T.Float32BufferAttribute(AO,1));
 const hairCap=ball(head,0,.052,-.056,.231,.217,.21,hair,'clay');
 for(let j of [-1,1]){
  ball(head,j*.213,-.057,.035,.044,.062,.038,skin,'clay');
  ball(head,j*.228,-.057,.059,.019,.032,.015,0xee8756,'clay');
  const eye=group(head,j*.085,-.032,.209,j*.389);
  ball(eye,0,0,0,.0175,.029,.012,0x27171a,'eye');
  ball(eye,.005,.014,.012,.0057,.006,.0034,0xfff7d4,'glow');
  eyes.push(eye);
  tube(head,[[j*.044,.048,.214],[j*.088,.062,.198],[j*.134,.042,.163]],.005,hair,'paint',12,5);
  for(let f=0;f<4;f++){const x=j*(.111+.009*f);ball(head,x,-.081+.005*(f%2),.202-.0069*f,.003,.0028,.003,0xca7653,'paint')}
  if(girl)ball(head,j*.228,-.115,.064,.018,.022,.017,gold,'metal')
 }
 tube(head,[[-.046,-.105,.225],[-.013,-.121,.232],[.018,-.119,.232],[.047,-.104,.223]],.0056,0x9a4030,'paint',16,6);
 for(let i=0;i<14;i++){
  const a=1.243+i*(tau-2.486)/13;
  let q=group(head,0,0,0,a);
  lock(q,[[0,.225,.06],[.033,.152,.198],[-.016,.026,.219],[.023,-.057,.221],[.079,-.124+rand(-.052,.051),.269]],.065,i%3?hair:0x382422)
 }
 for(let j of [-1,1])for(let i=0;i<4;i++){
  let q=group(head,0,0,0,j*i*.266);
  lock(q,[[j*-.051,.209,-.083],[j*-.061,.221,.089],[j*(i*.013),.16,.181],[j*.099,.109,.197],[j*(.18-i*.011),.045+i*.012,.154+i*.013]],.065,i%2?hair:0x382424)
 }
 if(girl)lock(head,[[-.104,.199,.113],[-.061,.156,.203],[.088,.094,.208],[.197,.038,.109],[.245,.021,.09]],.062,hair);
 const braid=group(head,.148,-.059,-.198);
 if(girl){
  for(let i=0;i<9;i++){
   let t=i/8;
   const segment=ball(braid,.202*t+.023*(i%2?1:-1),-.584*t,-.149*t,.079-.032*t,.113-.04*t,.074-.024*t,hair,'clay');segment.rotation.z=i%2?-.97:.51
  }
  ball(braid,.218,-.647,-.16,.055,.06,.054,red,'linen');
  lock(braid,[[.204,-.639,-.165],[.234,-.694,-.158],[.311,-.785,-.136]],.067,hair)
 }
 const hat=group(head,0,.161,-.006,.56),tip=group(hat,.483,.032,-.084);
 if(!girl){
  const rimPt=(t,q,d)=>{const a=t*tau,r=.20+.193*q;return [r*sin(a),.052*cos(a)-.014*sin(a)+q*(.024*sin(a*3.0-1)+.019*cos(a*2)-.015)+d,r*cos(a)]};
  surf(hat,span(6,q=>span(60,t=>rimPt(t,q,0))),0x33335e,'linen',1.57,.36);
  surf(hat,span(6,q=>span(60,t=>rimPt(t,1-q,-.013))),0x242346,'linen',1.45,.34);
  tube(hat,span(60,t=>rimPt(t,.99,-.004)),.0087,0x3c3152,'linen',70,6);
  const spine=new T.CatmullRomCurve3([[0,0,0],[-.018,.145,-.013],[.004,.239,-.066],[.163,.274,-.096],[.372,.234,-.092],[.466,.148,-.089],[.483,.038,-.084]].map(a=>v(...a)));
  const circ=(t,delta=0)=>{
   const Q=spine.getPoint(t),Y=spine.getTangent(t),X=Y.clone().cross(v(0,0,1)).normalize(),Z=X.clone().cross(Y);
   return span(44,s=>{let a=s*tau,r=(.282*(1-t)**1.53+.012+delta)*(1+.043*sin(4*a+13*t)+.031*sin(8*a-5*t)+.023*sin(45*t+6*sin(a)));
    let b=Q.clone().addScaledVector(X,r*sin(a)).addScaledVector(Z,r*cos(a));if(t<.227)b.y=mix(.051*cos(a)-.014*sin(a)+Q.y,b.y,t/.227);return b.toArray()})
  };
  surf(hat,span(37,s=>circ(1-s)),0x323467,'linen',1.361,.798);
  surf(hat,span(4,s=>circ(.142-s*.087,.008)),0x4f3c44,'linen');
  for(let a of [.061,.145])tube(hat,circ(a,.009),.0046,0xe6af5c,'linen',50,5);
  for(let i=0;i<20;i++){
   const s=i*2;let pt=circ(.106,.011)[s];let end=circ(.135,.013)[s+1];stick(hat,pt,end,.0056,0xf8cd71,'linen',.003,5)
  }
  stick(tip,[0,.017,0],[0,-.039,0],.008,deep);
  ball(tip,0,-.047,0,.016,.023,.016,gold,'metal');
  lathe(tip,0,-.128,0,[[0,0],[.076,0],[.073,.015],[.059,.021],[.05,.058],[.026,.074],[0,.078]],gold,'metal');
  ball(tip,0,-.142,0,.017,.016,.017,deep,'metal')
 }
 stick(hips,[0,1.089,0],[0,1.342,.035],.098,skin,'clay');
 form(hips,[[1.254,.113,.084],[1.199,.209,.149],[1.118,.231,.158],[.945,.181,.156],[.865,.188,.16],[.752,.209,.183],[.632,.259,.205]],wool);
 if(girl){
  form(hips,[[.872,.186,.159],[.794,.216,.192],[.439,.292,.239],[.234,.375,.29],[.206,.363,.282]],wool,'linen',.031);
  for(let side of [-1,1]){
   tube(hips,[[side*.116,1.25,.053],[side*.08,1.179,.146],[side*.01,1.04,.167],[-side*.087,.943,.156]],.019,0xab7651,'linen');
   tube(hips,[[side*.116,1.25,.075],[side*.08,1.179,.166],[side*.01,1.04,.18],[-side*.087,.943,.172]],.0093,gold,'linen')
  }
  form(hips,[[.957,.198,.181],[.931,.204,.184],[.859,.212,.192],[.832,.209,.188]],red);
  ball(hips,.136,.899,.155,.091,.061,.067,0x962921,'linen');
  for(let j of [-1,1])surf(hips,span(14,t=>span(4,s=>[.142+j*.103*t+.089*sin(4*t)+.079*(s-.5),.913-.513*t,.16+.122*t+.039*sin(t*9)+.028*sin(s*3)])),red,'linen');
  stitch(hips,0,.263,0,.377,.292,0x88442b);ring(hips,0,1.046,.19,.025,.008,gold).rotation.x=0
 }
 for(let j of [-1,1]){
  const leg=group(hips,j*.117,.753,0),shin=group(leg,0,-.362,0);legs.push([leg,shin]);
  form(leg,[[.012,.112,.127],[-.231,.113,.124],[-.341,.098,.11],[-.396,.08,.083]],0x383345);
  ball(shin,0,0,0,.081,.089,.087,0x493b37,'linen');
  form(shin,[[-.025,.074,.07],[-.261,.067,.072]],0x976452);
  form(shin,[[-.091,.093,.105],[-.122,.097,.102],[-.16,.092,.096],[-.263,.079,.08],[-.335,.089,.095]],leather,'oak');
  for(let y of [-.134,-.232]){ring(shin,0,y,0,.093,.013,0x583428,'oak');bevel(shin,j*.083,y,.056,.022,.049,.043,.006,gold,'metal')}
  ball(shin,0,-.306,.052,.105,.086,.168,0x774230,'clay');
  bevel(shin,0,-.369,.049,.206,.058,.321,.026,0x402622);
  const upper=group(hips,j*.212,1.134,0),fore=group(upper,0,-.268,0);arms.push([upper,fore]);
  ball(upper,0,-.012,0,.086,.081,.09,wool,'linen');
  form(upper,[[-.039,.079,.075],[-.117,.094,.098],[-.229,.1,.108],[-.277,.091,.093],[-.335,.074,.076]],0xffedcb,'linen',.043);
  form(fore,[[.013,.101,.105],[-.048,.094,.096],[-.066,.082,.079]],0xe9c99e);
  form(fore,[[-.051,.062,.067],[-.146,.053,.054],[-.214,.04,.044]],girl?wool:skin,girl?'linen':'clay');
  if(girl)ring(fore,0,-.194,0,.057,.019,0x966842,'linen');
  ball(fore,0,-.264,.006,.056,.071,.047,skin,'clay');
  for(let k=0;k<4;k++)stick(fore,[(k-1.5)*.023,-.285,.006],[(k-1.5)*.033,-.358+.011*abs(k-1.4),.012],.014,skin,'clay',.011,7);
  ball(fore,-j*.047,-.254,.047,.023,.046,.019,skin,'clay').rotation.z=-.39*j
 }
 const cloth=group(hips,0,1.232,-.059),tails=group(hips,.074,1.217,-.124);
 if(!girl){
  for(let j=0;j<2;j++){
   const roll=ring(hips,0,1.217+j*.047,.005,.164,.057-j*.007,scarf,'linen',38);roll.rotation.z=-.14+.189*j
  }
  function cloak(t,u){
   let ang=PI+u*(1.77-.22*t),r=.208+.112*t;
   return [sin(ang)*r+ .147*t*t,-.758*t+.064*u*u+.043*sin(u*5)*t,cos(ang)*r*(.53+.41*t)-.244*t*t+.029*sin(u*12+2*t)]
  }
  surf(cloth,span(23,t=>span(38,s=>cloak(t,s*2-1))),0x252753,'linen',1.64,1.24);
  for(let s of [.943,.98])tube(cloth,span(50,t=>cloak(s,t*2-1)),.0053,0xf9be68,'linen',56,4);
  for(let i=0;i<13;i++){
   const q=i/6-1;
   let A=cloak(.954,q),B=cloak(.84,q+.026);
   stick(cloth,[A[0],A[1],A[2]-.01],[B[0],B[1],B[2]-.017],.0048,gold,'linen',.003,4);
   for(let k of [-1,1]){
    let b=cloak(.852,q+.054*k);stick(cloth,[A[0],A[1]+.035,A[2]-.03],[b[0],b[1],b[2]-.047],.008,gold,'linen',.001,4)
   }
  }
  const sat=group(hips,-.222,.769,-.288,.46);
  bevel(sat,0,0,0,.334,.292,.148,.038,0x8e5134);
  bevel(sat,0,.049,-.062,.325,.161,.075,.031,0xa56342);
  bevel(sat,0,-.012,-.109,.076,.145,.026,.009,0x693823);
  for(let j of [-1,1]){
   box(sat,j*.043,.004,-.122,.013,.076,.012,gold,'metal');box(sat,0,.004+j*.038,-.122,.088,.013,.011,gold,'metal')
  }
  tube(hips,[[.157,1.217,-.027],[.086,1.11,-.215],[-.092,.94,-.286],[-.169,.799,-.313]],.022,0x825338,'oak');
  const trail=(s,u,j)=>[.239*s+.069*sin(4.9*s)+.157*j*s, .058*sin(7.1*s+j*.9)-.135*s+.183*u*s-.028*sin(u*5),-.977*s-.063];
  for(let j=0;j<2;j++){
   surf(tails,span(24,s=>span(7,t=>trail(s,t-.5,j))),j?0xe49018:0xffb329,'linen',.407,1.477);
   for(let i=0;i<11;i++){let a=trail(1,i/10-.5,j);rope(tails,[a,[a[0]+.012,a[1]-.029,a[2]-.05],[a[0]+.033,a[1]-.041,a[2]-rand(.074,.116)]],.006,scarf,4)}
  }
 }
 function packParts(o){for(let child of [...o.children])if(child.isGroup)packParts(child);batch(o)}
 packParts(base);
 return {base,hat,head,doPose(t,run=0,cycle=0,wave=0,look=0){
  hips.position.y=.004*sin(t*2.6)+run*(.053*abs(sin(cycle))+.026);
  hips.rotation.z=.012*sin(t*1.97)+.043*run*sin(cycle);
  head.rotation.set((girl?.071:-.055)+.037*cos(t*2.41)+.056*wave,look+.081*sin(1.5*t)+.082*run*cos(cycle),.042*sin(t*1.92)-.08*wave);
  for(let o of eyes)o.scale.y=1-.966*max(0,cos(1.528*t+(girl?1.3:0)))**152;
  for(let i=0;i<2;i++){
   let j=i?1:-1,step=j*sin(cycle)*run,knee=max(0,-j*cos(cycle))*run;
   let [leg,shin]=legs[i];leg.rotation.x=-.65*step-.49*knee+.045*j;shin.rotation.x=1.08*knee;
   leg.rotation.z=.058*j;
   let [arm,fore]=arms[i];arm.rotation.z=.171*j+.035*sin(t*2+j);
   arm.rotation.x=-.112+.576*step;fore.rotation.x=-.185-.31*run;
   if(!i){arm.rotation.z-=wave*(1.72+.087*cos(t*4.2));fore.rotation.z=-wave*(.981+.344*sin(t*5.41));fore.rotation.x-=.396*wave}
  }
  tip.rotation.z=.287*sin(t*3.52)+run*.47*sin(cycle);
  tails.rotation.set(.096*cos(t*2.67)+run*.094,.125*sin(t*2.05)-.849,.092*sin(t*2.51));
  cloth.rotation.x=-.061+.063*sin(t*2.74)-.165*run;
  braid.rotation.x=.057*sin(t*2.167)
 }}
}
const kid=doll(scene,false),sister=doll(scene,true),hero=kid.base,cap=kid.hat;
hero.position.set(1.298,0,2.921);hero.rotation.y=2.592;
sister.base.position.set(1.56,.029,-1.035);sister.base.rotation.y=.21;sister.base.scale.setScalar(.842);live.push(hero,sister.base);
stop(1.56,-1.035,.216,.13);
const shadeRig=group(scene);
ao(shadeRig,0,.009,0,.893,.496);ao(shadeRig,-.369,.003,.202,1.612,.53,.47);ao(shadeRig,-.92,.003,.436,.77,.489,.47);
batch(shadeRig,false);live.push(shadeRig);

// The tidal pool is built on the seabed. The translucent surface shades the
// rocks from above with warped, specular crests drifting across the inlet.
const bed=group(scene);
for(let i=0;i<352;i++){
 const x=rand(-3.1,7.6),z=rand(-6.1,6.7);if(z>-.41&&x<2.17)continue;
 const r=rand(.104,.472);
 const o=shape(bed,roundG,x,-1.32-.166*sin(z*.97+x),z,pick([0x597b76,0x8b8f75,0x849a77,0x697264,0x769383]),'stone',r,r*.87,r*1.37);
 o.rotation.y=rnd()*PI
}
batch(bed,false);solid.push(bed);
const seaTime={value:0},evening={value:0},seaMat=new T.ShaderMaterial({
 transparent:true,depthWrite:false,uniforms:{tm:seaTime,dusk:evening},
 vertexShader:'varying vec3 pos;void main(){pos=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}',
 fragmentShader:`
 varying vec3 pos;uniform float tm,dusk;
 float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float n(vec2 p){vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(a),hash(a+vec2(1.,0.)),f.x),mix(hash(a+vec2(0.,1.)),hash(a+1.),f.x),f.y);}
 void main(){
  vec2 p=pos.xz,q=vec2(.81*p.x-.596*p.y,.596*p.x+.81*p.y);
  float t=.73*tm;
  float big=n(q*1.52+vec2(.313*t,.18*t));
  float swell=n(q*vec2(1.27,4.767)+vec2(.26*t,.363*t)+big*1.66);
  vec2 st=q*vec2(2.5,12.75)+1.7*swell+.84*big+vec2(.18*t,.982*t);
  float rip=n(st),grain=n(st*2.57+vec2(-t*.443,.18*t));
  float dist=abs(p.x-1.012);
  float foreshore=mix(1.-smoothstep(.92,2.97,abs(p.x-1.49)),1.-smoothstep(1.07,2.52,dist),smoothstep(-1.,.06,p.y));
  float low=(1.-smoothstep(-3.7,3.1,-p.y+big))*smoothstep(1.9,4.68,p.x);
  vec3 col=mix(vec3(.013,.223,.256),vec3(.067,.558,.551),.42*big+.22*rip+.32*low);
  col*=.44+.52*swell+.31*rip+.134*grain;
  float slope=.5*rip+.22*grain+.23*swell+.134*big;
  float caustic=smoothstep(.65,.814,slope);
  float ray=smoothstep(.07,.19,.33-.2*sin(3.7*q.x+6.*big+.44*t));
  float spec=smoothstep(.708,.811,slope)*ray;
  col+=vec3(.058,.082,.095)*caustic;
  col*=1.-.59*foreshore;
  col=mix(col,col*vec3(.49,.51,.787),dusk);
  col+=vec3(1.,.864,.658)*(spec*1.64+.069*pow(rip,4.))*(1.-foreshore);
  gl_FragColor=vec4(col,clamp(.736+.19*big-.17*low+spec,.53,1.));
 }`
});
let sea=new T.Mesh(new T.PlaneGeometry(120,120),seaMat);sea.position.y=-.564;sea.rotation.x=-PI/2;scene.add(sea);
scene.background=c(0x124956);
const timer=new T.Clock();
let portrait=false,turnHead=.44,tiltHead=.172,framing=1.145,greetAt=-10,toll=-20,hello=-12,waiting=-20,stepStory=0,gazeX=0,gazeY=0;
const amu={glance(x,y){gazeX=x*.285;gazeY=y*.13},remember(t){greetAt=t;hello=t}};

const P=hero.position,rad=.174;
function floorAt(x,z){
 for(let i=zones.length-1;i>=0;i--){
  const q=zones[i];if(abs(x-q.x)<=q.w*.5+.00001&&abs(z-q.z)<=q.d*.5+.00001)return typeof q.h==='function'?q.h(x,z):q.h
 }return -10
}
function valid(x,z,h){
 const y=floorAt(x,z);if(y< -1||abs(y-h)>.26)return false;
 for(const a of obstacles)if(abs(x-a.x)<a.w*.5+rad&&abs(z-a.z)<a.d*.5+rad)return false;
 for(const j of [-.19,.19])if(abs(floorAt(x+j,z)-y)>.215||abs(floorAt(x,z+j)-y)>.215)return false;
 return true
}
function move(x,z){
 const pieces=Math.ceil(hypot(x,z)/.065);if(!pieces)return;
 for(let j=0;j<pieces;j++){
  let h=floorAt(P.x,P.z),xx=P.x+x/pieces,zz=P.z+z/pieces;
  if(valid(xx,zz,h)){P.x=xx;P.z=zz}
  else if(valid(xx,P.z,h))P.x=xx;
  else if(valid(P.x,zz,h))P.z=zz
 }
}
const goalRing=group(scene);ring(goalRing,0,0,0,.229,.022,0xffefa8,'glow');batch(goalRing,false);goalRing.visible=false;live.push(goalRing);
let route=[],clock=0,phase=0,vel=0,idle=0,zoom=1,yaw=.65,tilt=.49,angle=yaw,pitch=tilt,lens=zoom;
let dark=false,sunset=0,interact=null,spoken=0,tipTime=7,activity=false,hasShell=false,seen=false,ringCount=0,stepping=0,voice=null,saidAt=null;
const keys=new Set(),pointers=new Map(),touch=$('stick'),touchVec=new T.Vector2(),destination=new T.Vector2();
const dist=(a,x,z)=>hypot(a.x-x,a.z-z);
function canCross(from,to){
 const n=Math.max(1,Math.ceil(dist(from,to.x,to.z)/.055));
 let h=floorAt(from.x,from.z);
 for(let i=1;i<=n;i++){
  const x=mix(from.x,to.x,i/n),z=mix(from.z,to.z,i/n);
  if(!valid(x,z,h))return false;
  h=floorAt(x,z)
 }
 return true
}
function travel(dx,dz){
 const segments=4,units=1/segments,x0=P.x,z0=P.z;
 let start={x:x0,z:z0,h:floorAt(x0,z0),parent:null},best=start,bestD=dist(start,dx,dz);
 const queue=[start],visited=new Set();
 for(let i=0;i<queue.length&&i<13700;i++){
  let p=queue[i],d=dist(p,dx,dz);
  if(d<bestD){best=p;bestD=d;if(d<.17)break}
  for(let [vx,vz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
   const x=p.x+vx*units,z=p.z+vz*units,key=Math.round(x*segments)*1024+Math.round(z*segments);
   if(visited.has(key))continue;
   if(!valid(x,z,p.h)||!valid((x+p.x)/2,(z+p.z)/2,p.h))continue;
   visited.add(key);queue.push({x,z,h:floorAt(x,z),parent:p})
  }
 }
 if(bestD>1.3){route=[];goalRing.visible=false;return}
 const chain=[];for(let p=best;p?.parent;p=p.parent)chain.push(p);
 // Skip line-of-sight waypoints so walks across the plaza have no diagonal grid turns.
 route=[];let anchor=start;
 for(let i=chain.length-1;i>=0;){
  let j=i;
  while(j>0&&canCross(anchor,chain[j-1]))j--;
  route.unshift(chain[j]);anchor=chain[j];i=j-1
 }
 goalRing.position.set(best.x,best.h+.054,best.z);goalRing.visible=!!route.length&&!document.body.classList.contains('hidden');
}
const ray=new T.Raycaster();
function activeSpot(){return true}
function tap(x,y){
 if(x===undefined)return;
 const q=new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2);
 let flat=v(),a=v();
 for(let point of hotspots){
  const h=floorAt(point.x,point.z);
  if(!activeSpot(point)||abs(h-P.y)>.63)continue;
  a.set(point.x,h+.68,point.z).project(cam);
  if(dist(P,point.x,point.z)<point.r+.4&&hypot((a.x-q.x)*innerWidth,(a.y-q.y)*innerHeight)<innerHeight*.255){point.fn();return}
 }
 ray.setFromCamera(q,cam);
 let nearest=Infinity,target;
 for(const zone of zones){
  let h=typeof zone.h==='function'?1:zone.h;
  for(let i=0;i<4;i++){
   ray.ray.intersectPlane(new T.Plane(v(0,1,0),-h),flat);if(zone.tag==='quay'){h=0;continue}if(typeof zone.h==='function')h=zone.h(flat.x,flat.z);else break
  }
  if(zone.tag==='quay'&&flat.x>coastX(flat.z))continue;
  if(abs(flat.x-zone.x)<zone.w/2+.03&&abs(flat.z-zone.z)<zone.d/2+.03){
   const d=ray.ray.origin.distanceTo(flat);if(d<nearest){nearest=d;target=flat.clone()}
  }
 }
 if(target)travel(target.x,target.z)
}

const sound=(answer=0)=>{
 try{
  voice=voice||new (window.AudioContext||window.webkitAudioContext)();voice.resume();
  for(let [mult,gain] of [[1,.17],[2.006,.071],[2.726,.039],[4.08,.022],[.5,.084]]){
   let osc=voice.createOscillator(),a=voice.createGain(),t=voice.currentTime;osc.frequency.value=(answer?776:392)*mult;
   a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(gain*(answer ? .45 : 1),t+.012);a.gain.exponentialRampToValueAtTime(.0001,t+(answer||3.2));
   osc.connect(a).connect(voice.destination);osc.start();osc.stop(t+3.4)
  }
 }catch{}
};

function say(line,t=4.1){
 saidAt=P.clone();$('msg').textContent=line;spoken=clock+t;$('msg').hidden=false;
 $('act').hidden=true;tipTime=-1;route=[];goalRing.visible=false
}
let replies=[];
const use=(x,z,r,name,fn)=>hotspots.push({x,z,r,name,fn});
use(1.561,-1.063,1.517,'向阿澄揮手',()=>{
 hello=greetAt=clock;
 if(stepStory===0){stepStory=1;say('阿澄朝岸上比了三根手指，又把手拉長。三短一長，是我們約好回家的暗號。',5.83)}
 else if(stepStory===1)say('「試試看。只要風還記得，岸上的鐘就能叫我回來。」',4.7);
 else {stepStory=3;say('阿澄笑著拍了拍身旁的木板。「這次，換你掌舵。」',5)}
});
use(-1.291,.015,1.55,'拉動鐘繩',()=>{
 toll=clock;ringCount++;sound();
 if(stepStory===1){stepStory=2;replies=[clock+.63,clock+.92,clock+1.21,clock+1.59];say('三短一長。阿澄手裡那顆小鈴，隔著海風，答了同樣的四聲。',5.1);hello=clock}
 else if(!stepStory){hello=clock;say('船頭的女孩聽見了。她舉起手，像小時候一樣。')}
 else{hello=clock;say('下一次起霧，我也會認得這個聲音。')}
});
use(-1.945,4.035,1.12,'看門上的布旗',()=>say('一針金線，一針紅線。每有一艘船平安靠岸，阿婆就多繡一瓣花。'));
use(-1.438,2.989,.735,'查看浮球',()=>say('浮球的軟木上刻著兩個歪歪的字。阿沐。'));
use(-3.959,-1.684,1.116,'望向外海',()=>say('風從無人的燈塔吹來，帶著一聲短促的鈴響。'));
function toggleHat(){
 cap.visible=!cap.visible;$('hat').title=cap.visible?'摘帽（B）':'戴帽（B）';
 $('hat').setAttribute('aria-pressed',String(cap.visible));$('hat').setAttribute('aria-label',$('hat').title)
}
function help(){
 $('tips').innerHTML=portrait?'拖曳旋轉　點一下揮手　<em>B</em> 帽子　<em>V</em> 返回':(mobile?'點地面或拖曳走動　雙指轉向、縮放':'<em>WASD</em> 或點地面走動　右鍵轉向　滾輪縮放　<em>V</em> 近看　<em>E</em> 互動　<em>H</em> 隱藏介面');
 tipTime=clock+6
}
function lookCloser(on){
 clearMovement();portrait=on;gazeX=gazeY=0;turnHead=.439;tiltHead=.136;framing=1.311;
 $('portrait').setAttribute('aria-pressed',String(on));$('portrait').title=on?'回到風港（V）':'近看阿沐（V）';
 $('portrait').setAttribute('aria-label',$('portrait').title);document.body.classList.toggle('portrait',on);help()
}
function resetCamera(){if(portrait)lookCloser(true);else{yaw=.65;tilt=.49;zoom=1}}
function changeTime(){dark=!dark;$('light').setAttribute('aria-pressed',String(dark))}
$('hat').onclick=toggleHat;$('portrait').onclick=()=>lookCloser(!portrait);$('light').onclick=changeTime;
$('cam').onclick=resetCamera;$('info').onclick=help;$('act').onclick=()=>interact?.fn();
help();
function clearMovement(){pointers.clear();keys.clear();touch.hidden=true;touchVec.set(0,0);route=[];goalRing.visible=false}
window.addEventListener('blur',clearMovement);
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearMovement();else last=performance.now()});
addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey)return;
 if(e.code==='Space'&&document.activeElement.tagName==='BUTTON')return;
 if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();
 keys.add(e.code);
 if(e.repeat)return;
 if(portrait&&e.code==='KeyM'&&!e.repeat)amu.remember(clock);
 if(e.code==='KeyB')toggleHat();
 if(e.code==='KeyV')lookCloser(!portrait);
 if(e.code==='KeyE'||e.code==='Space'){if(portrait)greetAt=clock;else interact?.fn()}
 if(e.code==='KeyT')changeTime();if(e.code==='KeyC')resetCamera();if(e.code==='KeyH'){document.body.classList.toggle('hidden');goalRing.visible=!!route.length&&!document.body.classList.contains('hidden')}
 if(portrait&&['Equal','Minus'].includes(e.code)){framing=clamp(framing*(e.code==='Equal'?.88:1.12),.334,2.78);return}
 if(e.code==='Minus')zoom=max(.67,zoom*.88);if(e.code==='Equal')zoom=min(1.82,zoom*1.12);
 if(e.code==='Escape'){if(portrait)lookCloser(false);clearMovement();resetCamera();document.body.classList.remove('hidden')}
});
addEventListener('keyup',e=>keys.delete(e.code));
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onwheel=e=>{e.preventDefault();if(portrait){framing=clamp(framing*Math.exp(.0012*e.deltaY),.334,2.78);return}zoom=clamp(zoom*Math.exp(-e.deltaY*.0011),.67,1.82)};
canvas.onpointerdown=e=>{
 canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);activity=true;
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,orbit:portrait||e.button===2||e.button===1,moved:false});
 if(pointers.size>=2){touchVec.set(0,0);touch.hidden=true;pointers.forEach(p=>p.multi=true)}
};
canvas.onpointermove=e=>{
 if(portrait&&!e.buttons&&e.pointerType==='mouse')amu.glance(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight,clock);
 let p=pointers.get(e.pointerId);if(!p)return;
 const x=e.clientX,y=e.clientY,dx=x-p.x0,dy=y-p.y0;
 if(hypot(dx,dy)>7)p.moved=true;
 if(p.multi&&pointers.size===2){
  let o=[...pointers.values()].find(i=>i!==p);let d=hypot(o.x-p.x,o.y-p.y);
  if(d>18&&portrait)framing=clamp(framing*d/max(8,hypot(o.x-x,o.y-y)),.334,2.78);else if(d>18){
   zoom=clamp(zoom*hypot(o.x-x,o.y-y)/d,.67,1.82);
   const turn=atan2(y-o.y,x-o.x)-atan2(p.y-o.y,p.x-o.x);yaw+=atan2(sin(turn),cos(turn));
   tilt=clamp(tilt+(y-p.y)*.002,.48,1.24)
  }
 }else if(portrait&&!p.multi){turnHead-=(x-p.x)*.008;tiltHead=clamp(tiltHead+(y-p.y)*.004,-.39,.67)}else if(!p.multi&&p.orbit){yaw-=(x-p.x)*.0064;tilt=clamp(tilt+(y-p.y)*.004,.35,1.24)}
 else if(!p.multi&&p.moved){touch.hidden=false;touch.style.left=p.x0+'px';touch.style.top=p.y0+'px';touchVec.set(dx/41,dy/41).clampLength(0,1);touch.firstElementChild.style.transform='translate('+touchVec.x*32+'px,'+touchVec.y*32+'px)'}
 p.x=x;p.y=y
};
canvas.onpointerup=e=>{let p=pointers.get(e.pointerId);pointers.delete(e.pointerId);touchVec.set(0,0);touch.hidden=true;if(p&&!p.moved&&!p.multi){if(portrait)greetAt=clock;else if(!p.orbit)tap(e.clientX,e.clientY)}};
canvas.onpointercancel=clearMovement;
const key=(...codes)=>codes.some(code=>keys.has(code))?1:0;

function walk(dt){
 let dx=key('KeyD','ArrowRight')-key('KeyA','ArrowLeft')+touchVec.x,dz=key('KeyS','ArrowDown')-key('KeyW','ArrowUp')+touchVec.y;
 if(portrait){dx=dz=0;turnHead+=(key("KeyQ","ArrowLeft","KeyA")-key("KeyR","ArrowRight","KeyD"))*dt*1.64}
 let x=dx*cos(angle)+dz*sin(angle),z=dz*cos(angle)-dx*sin(angle),magnitude=hypot(x,z);
 if(magnitude>.05){route=[];goalRing.visible=false}else if(route.length){
  while(route.length&&dist(P,route.at(-1).x,route.at(-1).z)<.003)route.pop();
  if(route.length){let p=route.at(-1);x=p.x-P.x;z=p.z-P.z;magnitude=hypot(x,z);x/=magnitude;z/=magnitude;magnitude=1}
  else goalRing.visible=false
 }
 let beforeX=P.x,beforeZ=P.z;
 if(magnitude>.05){
  let speed=key('ShiftLeft','ShiftRight')?3.58:1.983;
  if(magnitude>1){x/=magnitude;z/=magnitude}
  let stride=route.length?min(dt*speed,dist(P,route.at(-1).x,route.at(-1).z)):dt*speed;
  move(x*stride,z*stride);
  let diff=atan2(x,z)-hero.rotation.y;hero.rotation.y+=atan2(sin(diff),cos(diff))*(1-Math.exp(-dt*19));
  tipTime=min(tipTime,clock+1.4)
 }
 let progress=hypot(P.x-beforeX,P.z-beforeZ);
 if(route.length&&progress<.0001){stepping+=dt;if(stepping>.31){route=[];goalRing.visible=false}}else stepping=0;
 vel=mix(vel,min(1,progress/(dt*2.18+.00001)),1-Math.exp(-dt*18));phase+=progress*4.684;
 let surfaceY=floorAt(P.x,P.z);P.y=mix(P.y,surfaceY,1-Math.exp(-dt*30));if(surfaceY>P.y)P.y=surfaceY;


 interact=null;
 if(!portrait)for(let point of hotspots){
  const d=dist(P,point.x,point.z);
  if(d<point.r&&(!interact||dist(P,interact.x,interact.z)>d))interact=point
 }
 if(saidAt&&dist(P,saidAt.x,saidAt.z)>1.73){spoken=0;saidAt=null}
 const active=interact&&clock>=spoken;
 $('act').hidden=!active;if(active){let label=(mobile?'':'E　')+interact.name;if($('act').textContent!==label)$('act').textContent=label}
 $('msg').hidden=portrait||clock>=spoken;
 $('tips').style.opacity=clock<tipTime&&(portrait||!interact&&clock>=spoken)?'1':'0'
}
hero.traverse(o=>{o.userData.player=true;o.layers.enable(1)});
for(const l of [sky,sun,kick])l.layers.enable(1);
const glow=new T.PointLight(0xffd3a6,2.16,3.5);glow.layers.set(1);scene.add(glow);
const focus=P.clone(),origin=P.clone();
let aspect=1,spanY=5.445;
function resize(){
 aspect=innerWidth/max(1,innerHeight);spanY=clamp(9.667/aspect,5.39,9.35);
 if(!needsCPU){renderer.setPixelRatio(min(devicePixelRatio,1.85,sqrt(2620000/max(1,innerWidth*innerHeight))));renderer.setSize(innerWidth,innerHeight,false)}
}
addEventListener('resize',resize);resize();
let pending=0;
function lensStep(dt){
 const k=1-Math.exp(-12*dt);
 if(!portrait)yaw+=(key('KeyQ')-key('KeyR'))*dt*1.475;
 if(software){if(!pointers.size){angle=yaw;pitch=tilt;lens=zoom}}
 else {angle=mix(angle,yaw,k);pitch=mix(pitch,tilt,k);lens=mix(lens,zoom,k)}
 focus.lerp(P,k);
 let a=portrait?turnHead+hero.rotation.y:angle,h=portrait?tiltHead:pitch;
 let viewH=portrait?framing*max(1,1/aspect):spanY/lens;
 cam.left=-viewH*aspect/2;cam.right=-cam.left;cam.top=viewH/2;cam.bottom=-cam.top;cam.updateProjectionMatrix();
 const f=focus.clone(),forward=sin(a),side=cos(a),right=clamp((aspect-.5)/1.16,0,1);
 const pull=min(1,zoom**(-1.42));
 if(!portrait){
  f.x+=(-3.111*forward+.727*right*side)*pull;
  f.y+=.039+.844*(1-pull);f.z+=(-3.111*side-.727*right*forward)*pull;
 }else{
  f.copy(P);f.y+=1.481-.456*max(0,framing-1.352)+(cap.visible?.032:-.082);
  glow.position.copy(f).add(v(sin(a-.71),.594,cos(a-.71)))
 }
 cam.position.copy(f).add(v(forward*cos(h),sin(h),side*cos(h)).multiplyScalar(25));
 cam.lookAt(f);cam.updateMatrixWorld();cam.layers.set(portrait?1:0);
 scene.background.set(portrait?0x557277:0x144453);
 const blocks=(x,z,w,d,height)=>{
  for(let i=.11;i<6.66;i+=.123){
   if(P.y+.847+i*Math.tan(pitch)>height)return false;
   if(abs(P.x+forward*i-x)<w&&abs(P.z+side*i-z)<d)return true
  }return false
 };
 shed.visible=!blocks(-3.34,3.934,1.39,1.745,3.1);
 arch.visible=dist(P,-1.293,-.027)<1.55||!blocks(-1.293,-.027,.895,.425,2.49);
 sunset=mix(sunset,dark?1:0,1-Math.exp(-3.76*dt));evening.value=sunset;
 sun.color.set(0xffe0ba).lerp(c(0xff9765),sunset);sun.intensity=3.119-1.051*sunset;
 sky.color.set(0xe6edff).lerp(c(0x9098db),sunset);sky.intensity=1.71-.521*sunset;
 kick.color.set(0xffecda).lerp(c(0xffb070),sunset);
}
function play(t){
 const since=t-toll;
 bell.rotation.z=.015*sin(t*2.4)-.415*sin(since*6.4)*Math.exp(-1.27*since);
 streamer.rotation.y=.32*sin(2.41*t)+.179*cos(t*1.81);streamer.rotation.z=.13*sin(t*2.47);
 const heave=.018*sin(2.17*t),roll=.015*sin(1.67*t);
 boat.position.y=heave;boat.rotation.z=roll;boat.rotation.x=.008*sin(1.32*t);
 sister.base.position.y=.029+heave-1.817*boat.rotation.x;
 sister.base.rotation.z=roll;
 const wave=clamp(1.6-(t-hello)*.52,0,1);
 sister.doPose(t+.55,0,0,max(wave,.57+.43*cos(.906*t)),.113*sin(.55*t));
 kid.doPose(t,vel,phase,clamp(1.284-(t-greetAt)*.6,0,1),portrait?gazeX:-.056);
 shadeRig.position.copy(P);shadeRig.visible=!portrait;
 if(replies.length&&replies[0]<t){sound(replies.length===1?1.248:.148);replies.shift()}
 seaTime.value=t
}
let first=true,last=performance.now();
async function switchRenderer(){
 needsCPU=true;if(!window.miniCPU)await loadingCPU();
 software=window.miniCPU({T,canvas,scene,mats,live,solid,hero});
 document.body.dataset.renderer='compat';first=true;last=performance.now();requestAnimationFrame(render)
}
function render(now){
 if(!software&&(needsCPU||renderer.getContext().isContextLost())){switchRenderer().catch(report);return}
 if(document.hidden||!first&&now-last<(software?31:12)){requestAnimationFrame(render);return}
 const dt=clamp((now-last)/1000,.001,first?.033:.231);last=now;
 const slices=Math.ceil(dt/.048);
 for(let i=0;i<slices;i++){clock+=dt/slices;walk(dt/slices)}
 lensStep(dt);play(clock);
 try{
  if(software)software.draw(cam,clock,sunset,portrait);
  else{renderer.render(scene,cam);document.body.dataset.renderer='3d'}
 }catch(e){if(software){report(e);return}switchRenderer().catch(report);return}
 if(first){first=false;$('load').style.opacity='0';canvas.focus();document.body.dataset.ready='1'}
 requestAnimationFrame(render)
}
requestAnimationFrame(render)
}
boot().catch(report);
