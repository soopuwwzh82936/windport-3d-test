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
  const script=document.createElement('script');script.src='harbor-c.js?v=c2';
  script.onload=resolve;script.onerror=()=>reject(new Error('相容模式下載失敗'));document.head.append(script);
 })
}
if(needsCPU)await loadingCPU();
scene.background=c(0x20847e);scene.fog=new T.FogExp2(0xafa0aa,.006);
const sun=new T.DirectionalLight(0xffdfac,2.15),hem=new T.HemisphereLight(0xfff6eb,0xcda0a5,1.7),sky=new T.DirectionalLight(0xc7dfff,.52);
sky.position.set(-6,5,-9);sun.position.set(10,17,7);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-15,right:15,top:15,bottom:-15,near:.1,far:62});sun.shadow.camera.updateProjectionMatrix();
sun.shadow.mapSize.setScalar(mobile?1536:2048);sun.shadow.bias=-.00024;sun.shadow.normalBias=.018;sun.shadow.radius=2;sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true;
scene.add(hem,sun,sky,sun.target);
const src=new Image();src.src='harbor.png';await src.decode();
function texture(w,h,fn,mirror=false){
 let a=document.createElement('canvas');a.width=w;a.height=h;fn(a.getContext('2d',{willReadFrequently:true}),w,h);
 let t=new T.CanvasTexture(a);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=mirror?T.MirroredRepeatWrapping:T.RepeatWrapping;t.anisotropy=4;return t
}
const map={};
for(const [i,name] of ['stone','plaster','oak','roof'].entries()){
 let n=src.width/2,b=src.height/2;map[name]=texture(640,640,g=>g.drawImage(src,(i%2)*n+4,(i>>1)*b+4,n-8,b-8,0,0,640,640),name!=='roof');
}
// Softly unify the value range of the path with a limewash glaze.
const paving=map.stone.image.getContext('2d');
paving.fillStyle='rgba(255,232,191,.355)';paving.fillRect(0,0,640,640);
const timber=map.oak.image.getContext('2d');
timber.fillStyle='rgba(176,157,153,.49)';timber.fillRect(0,0,640,640);
map.paint=texture(512,512,(g,w,h)=>{g.fillStyle='#f8f6f3';g.fillRect(0,0,w,h);for(let i=0;i<1300;i++){g.save();g.translate(rand(0,w),rand(0,h));g.rotate(rand(-.6,.12));g.fillStyle=pick(['#f4dfd922','#c1bdc720','#ffffffb0','#d4d8ed26','#f6dcca45']);g.fillRect(0,0,rand(9,60),rand(1,12));g.restore()}},true);
map.cape=texture(512,512,(g,w,h)=>{g.fillStyle='#363762';g.fillRect(0,0,512,512);for(let i=0;i<100;i++){g.fillStyle=pick(['#1728581f','#a2c6ed15']);g.fillRect(rand(0,512),rand(0,512),rand(7,40),rand(40,240))}
 g.strokeStyle='#eeb758';g.lineWidth=12;g.beginPath();g.moveTo(6,0);g.lineTo(6,500);g.lineTo(506,500);g.lineTo(506,0);g.stroke();
 g.lineWidth=10;for(let i=0;i<4;i++){g.beginPath();g.moveTo(i*128,462);g.bezierCurveTo(i*128+54,462,i*128+60,378,i*128+106,405);g.bezierCurveTo(i*128+67,403,i*128+65,462,i*128+128,462);g.stroke()}
});
map.shell=texture(512,320,(g,w,h)=>{g.fillStyle='#364b79';g.fillRect(0,0,w,h);g.translate(256,188);g.fillStyle='#ffedc3';for(let i=-4;i<=4;i++){g.save();g.rotate(i*.295);g.beginPath();g.moveTo(0,0);let l=113-i*i*2;g.quadraticCurveTo(-36,-l-12,0,-l-12);g.quadraticCurveTo(36,-l-12,0,0);g.fill();g.restore()}g.fillRect(-22,-6,44,14);g.fillRect(-256,96,512,5);g.strokeStyle="#364b79";g.lineWidth=3;for(let i=-3.5;i<=3.5;i++){g.save();g.rotate(i*.295);g.beginPath();g.moveTo(0,-10);g.lineTo(0,-107);g.stroke();g.restore()}});
const mats={},geos={},opaque=[];
for(let key of Object.keys(map)){
 const m=mats[key]=new T.MeshStandardMaterial({map:map[key],roughness:.92,side:T.DoubleSide,vertexColors:true});opaque.push(m)
}
mats.halo=new T.MeshBasicMaterial({map:texture(128,128,g=>{let r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'#ffe4a1ea');r.addColorStop(.17,'#ffc25b90');r.addColorStop(.48,'#ffaa3b47');r.addColorStop(1,'#ff792c00');g.fillStyle=r;g.fillRect(0,0,128,128)}),transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.46,side:T.DoubleSide,vertexColors:true});
mats.glow=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true});mats.metal=new T.MeshStandardMaterial({vertexColors:true,roughness:.34,metalness:.33,side:T.DoubleSide});
const meshList=[],dynamic=[],obstacles=[],occluders=[],hotspots=[],zones=[];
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
   if(m.geometry===boxG&&(k==='plaster'||k==='stone'||k==='oak')){
    let ax=abs(a.normal.getX(i))>.5,ay=abs(a.normal.getY(i))>.5;
    let W=ax?dim.z:dim.x,H=ay?dim.z:dim.y;
    if(k==='oak'){
     if(H>W){let t=u;u=w;w=t;[W,H]=[H,W]}u=u*W/4.7+grain;w=w*H/2.6+grain;
    }else{let sc=k==='plaster'?4.5:4.4;u=u*W/sc;w=w*H/sc}
   }
   b.uv.push(u,w);
   temp.fromBufferAttribute(a.normal,i).applyNormalMatrix(normal);b.nor.push(temp.x,temp.y,temp.z);
   const dye=m.userData.weave?.(i,u,w)??1;b.rgb.push(co.r*dye,co.g*dye,co.b*dye)
  }
  const indices=m.geometry.index?.array;
  if(indices){for(let i=0;i<indices.length;i++)b.idx.push(indices[i]+offset)}else for(let i=0;i<N;i++) b.idx.push(i+offset);
  m.removeFromParent()
 }
 for(let k in by){
  const b=by[k],g=new T.BufferGeometry();
  for(const [name,key,d] of [['position','pos',3],['normal','nor',3],['uv','uv',2],['color','rgb',3]])g.setAttribute(name,new T.Float32BufferAttribute(b[key],d));
  g.setIndex(b.idx);g.computeBoundingSphere();const o=new T.Mesh(g,mats[k]);o.castShadow=cast&&k!=='halo'&&k!=='glow'&&k!=='shade';o.receiveShadow=k!=='glow'&&k!=='shade';root.add(o)
 }
 return root
}
const oak=0xe4ccc3,aged=0xb2a19c,wood=0x886158,ivory=0xfff3d7,brass=0xe9aa54,bronze=0x956835,ink=0x35455c,trim=0x696065;
function halo(p,x,y,z,s,flat=false){
 let a=shape(p,shadeG,x,y,z,0xffe0a6,'halo',s,s,1);if(flat)a.rotation.x=-PI/2;else a.rotation.x=-.54;
}
const F=(x,z,w,d,h=0,tag='')=>zones.push({x,z,w,d,h,tag});
const stop=(x,z,w,d)=>obstacles.push({x,z,w,d});
const use=(x,z,r,name,fn)=>hotspots.push({x,z,r,name,fn});
const animate=f=>dynamic.push(f);
const castShade=texture(96,96,g=>{let a=g.createRadialGradient(48,48,1,48,48,47);a.addColorStop(0,'#391c38c7');a.addColorStop(.4,'#42243986');a.addColorStop(1,'#3b153300');g.fillStyle=a;g.fillRect(0,0,96,96)});
mats.shade=new T.MeshBasicMaterial({map:castShade,transparent:true,opacity:.65,depthWrite:false,vertexColors:true,side:T.DoubleSide});
const shadeG=new T.PlaneGeometry(1,1);
function shade(p,x,y,z,w,d){let a=shape(p,shadeG,x,y+.017,z,0xffffff,'shade',w,1,d);a.rotation.x=-PI/2;a.scale.set(w,d,1);return a}
// Cut the corners of exposed limestone blocks, leaving the paved terraces perfectly level.
function block(p,x,y,z,w,h,d,col=0xfffaf4){
 if(h>1.19||h<.13||w>1.52||d>1.52||min(w,h,d)<.19)return box(p,x,y,z,w,h,d,col,'plaster');
 const r=min(.066,w*.13,h*.146,d*.13),hw=w*.5,hd=d*.5,hh=h*.5;
 const band=(a,s)=>[[hw-s,a,hd-r],[hw-r,a,hd-s],[-hw+r,a,hd-s],[-hw+s,a,hd-r],[-hw+s,a,-hd+r],[-hw+r,a,-hd+s],[hw-r,a,-hd+s],[hw-s,a,-hd+r],[hw-s,a,hd-r]];
 const pts=[band(-hh,.55*r),band(-hh+.74*r,0),band(hh-r,0),band(hh,.61*r)];
 for(let i=0;i<4;i++)for(let j=0;j<9;j++){
  const m=pts[i][j];m[1]+=sin(x*325+z*158+j%8*4.71)*r*.178;
 }
 const o=surf(p,[[...pts[0].map(()=>[0,-hh,0])],...pts,[...pts[3].map(()=>[0,hh,0])]],col,'plaster',.69,.33);o.position.set(x,y,z);return o
}
function rail(p,x,y,z,w,h,d,col=oak){return box(p,x,y,z,w,h,d,col,'oak')}
function cover(g,x,z,w,d,y,top){occluders.push({g,x,z,w,d,y,top})}


// Harbor gardens and craftwork
function flowers(p,x,y,z,size=1,bright=true){
 const g=group(p,x,y,z);g.scale.setScalar(size);
 const tone=pick([[0xeb494e,0xff6865,0xff9d81],[0xffeab7,0xfff4dd,0xffcb4f],[0xef3862,0xff617c,0xf78898]]);
 for(let i=0;i<13;i++){
  let a=rand(0,tau),r=rand(0,.37),h=rand(-.11,.19),b=petal(g,cos(a)*r,h,sin(a)*r,.225,.14,.18,pick([0x346348,0x557340,0x67884a,0x81994d,0x98a553,0x47785b]));
  b.rotation.set(rnd(),a,rand(-.7,.7));
  if(bright&&i<10){let fx=cos(a)*r,fz=sin(a)*r;for(let j=0;j<4;j++)petal(g,fx+.061*cos(j*1.57),h+.13+rand(0,.04),fz+.061*sin(j*1.57),.088,.083,.076,pick(tone));petal(g,fx,h+.21,fz,.042,.04,.046,0xffce61)}
 }
}
function pot(p,x,y,z,s=1,tone=0x46959b,bloom=true){
 let g=group(p,x,y,z);g.scale.setScalar(s);shade(g,0,0,0,1.1,.92);
 loft(g,[[0,.211,.211],[.018,.246,.246],[.113,.288,.288],[.271,.338,.338],[.39,.348,.348],[.466,.339,.339],[.535,.304,.304],[.588,.226,.226],[.63,.213,.213],[.645,.259,.259],[.684,.264,.264],[.697,.241,.241],[.685,.197,.197],[.626,.186,.186],[.47,.202,.202]],tone,'paint',36);
 for(let r of [0,1])tube(g,span(83,t=>[.348*sin(t*tau),.389+.027*cos(t*tau*8)+r*.022,.348*cos(t*tau)]),.007,0xffdfac,'paint',85,5);
 ring(g,0,.47,0,.338,.014,0xffdb9a,'paint',36);cone(g,0,.62,0,.2,.2,.012,0x563a31);
 if(bloom)flowers(g,0,.83,0,.91)
}
function tree(p,x,y,z,s){
 let g=group(p,x,y,z);g.scale.setScalar(s);shade(g,0,0,0,3,2);
 tube(g,[[0,0,0],[-.2,1,0],[0,2,.04],[.13,3.3,-.08]],.19,0x805142,'paint',7,9);
 for(let i=0;i<6;i++){
  let a=i*2.4,r=rand(.55,1.28),xx=cos(a)*r,zz=sin(a)*r,h=rand(2.15,3.55);
  beam(g,[0,1.25,0],[xx,h,zz],.115,.061,0x865647,'paint',true);
  petal(g,xx,h,zz,1.1,.86,1.02,pick([0x507849,0x688645,0x40836a]),1);
  for(let j=0;j<24;j++){
   const t=rand(0,6.28),f=rand(.2,1.39);
   const ex=xx+cos(t)*f,ey=h+rand(.41,1.19)-.43*f,ez=zz+sin(t)*f;
   const leaf=petal(g,ex,ey,ez,.51,rand(.28,.41),.46,pick([0x47744f,0x699247,0x497557,0x619147,0x68874c,0x487d5b]),1);
   for(let q=0;q<15;q++){
    let l=q*2.4,o=rand(.03,.52),a=ex+o*cos(l),b=ey+rand(.18,.48)-o*.37,d=ez+o*sin(l);
    const length=rand(.146,.292);
    let lobe=shape(g,leafG,a,b,d,pick([0x588254,0x8aad51,0xc3c254,0x6e9a57,0x719248,0x92a845]),'paint',length,.123,.122);
    lobe.rotation.set(rand(-.44,.44),-l,rand(-.54,.42));
   }
  }
 }
}
function lamp(p,x,y,z,s=1){
 let g=group(p,x,y,z);g.scale.setScalar(s);halo(g,.04,.274,.147,2.4);
 cone(g,0,.24,0,.16,.16,.54,0xeba139,'metal');ball(g,0,.24,0,.21,.265,.21,0xffdb8a,'glow');
 for(let i=0;i<5;i++)ring(g,0,.06+.09*i,0,sqrt(1-pow((i-2)*.34,2))*.21,.009,0xf09441,'paint');
 for(let h of [-.016,.5])cone(g,0,h,0,.145,.15,.064,0x603f33);
 ring(g,0,.6,0,.08,.017,bronze).rotation.x=0
}
function basket(p,x,y,z,s=.7,filled=true){
 let g=group(p,x,y,z);g.scale.setScalar(s);shade(g,0,0,0,1.2,1);
 cone(g,0,.25,0,.43,.31,.49,0xfad584,'oak');
 for(let i=0;i<7;i++)ring(g,0,.05+.07*i,0,.32+.017*i,.024,0xd08b44,'paint',14);
 if(filled)for(let i=0;i<11;i++)ball(g,rand(-.27,.27),rand(.47,.6),rand(-.21,.21),.114,.12,.109,pick([0xe44928,0xffac33,0xff783b]));
}
function barrel(p,x,y,z,s=1){
 const g=group(p,x,y,z);g.scale.setScalar(s);shade(g,0,0,0,1.36,1.35);
 const radius=t=>.341+.073*sin(t*PI)**.84;
 const stave=(a,t,f=0)=>[(radius(t)+f)*sin(a),.94*t,(radius(t)+f)*cos(a)];
 for(let i=0;i<15;i++){
  let l=i*tau/15,r=(i+.994)*tau/15;
  surf(g,span(10,t=>[stave(l,t,-.012),stave(l+.028,t),stave((r+l)*.5,t,.002),stave(r-.026,t),stave(r,t,-.009)]),[0xf2c598,0xf8d6ac,0xe7c294,0xffdbac][i%4],'oak',.24,1.2)
 }
 cone(g,0,.912,0,.333,.331,.033,0xd8ac84,'oak',30);
 for(let i of [-2,-1,0,1,2]){
  let d=i*.119,w=sqrt(.323**2-d*d);
  beam(g,[-w,.928,d],[w,.928,d],.007,.007,0x633a24)
 }
 for(let y of [.064,.237,.742,.939]){
  let r=radius(y)+.009;
  loft(g,[[y*.94-.023,r,r],[y*.94-.018,r+.006,r+.006],[y*.94+.018,r+.006,r+.006],[y*.94+.023,r,r]],0x615352,'metal',32,1);
  for(let i=0;i<7;i++){let a=i*tau/7;ball(g,(r+.007)*sin(a),y*.94,(r+.007)*cos(a),.011,.011,.011,0xb88659,'metal')}
 }
}
function windowFrame(p,x,y,z,w,h,lit=false){
 let f=group(p,x,y,z);
 rail(f,0,0,0,w+.16,h+.17,.15,aged);box(f,0,0,.092,w,h,.06,lit?0xffd98f:0x48617a,lit?'glow':'paint');
 for(let i of [-1,1]){rail(f,i*w*.39,0,.139,.05,h,.05);let t=group(f,i*(w/2+.05),0,.09,-i*.28);for(let j=0;j<3;j++)box(t,i*(j+.5)*w*.115,0,.015,w*.11,h,.062,0x437578);for(let j of [-1,1])box(t,i*.17*w,h*.33*j,.07,w*.34,.065,.056,0x71a296)}
 rail(f,0,0,.13,.064,h,.07);rail(f,0,.06,.13,w,.066,.064);rail(f,0,-h/2-.101,.043,w+.38,.12,.36,oak)
}
function door(p,x,y,z,tone){
 let g=group(p,x,y,z);
 rail(g,0,1,.015,1.34,2.15,.135,aged);
 for(let i=0;i<6;i++)box(g,(i-2.5)*.188,.955,.105,.18,1.91,.091,tone);
 rail(g,0,2.11,.09,1.51,.15,.29);rail(g,0,.28,.18,1.13,.078,.08,aged);
 box(g,0,1.46,.163,.61,.48,.038,0x56362d);
 for(let i of [-1,1])for(let j of [-1,1])box(g,i*.138,1.46+.10*j,.186,.24,.181,.025,0xffd596,'glow');
 ball(g,.4,.87,.22,.071,.071,.075,brass,'metal');block(g,0,.06,.31,1.64,.13,.65);
}
function roof(p,x,y,z,w,d,rise,tint=0xffffff){
 let g=group(p,x,y,z);
 // Ridge along x; the turned-up eaves and tiles overlap the timber fascia.
 for(let side of [-1,1]){
  let half=d*.5,len=hypot(half,rise),angle=atan2(rise,half);
  let face=group(g,0,rise/2,side*half/2);face.rotation.x=angle*side;
  rail(face,0,-.094,0,w,.17,len,aged);
  let slope=group(face);if(side<0)slope.rotation.y=PI;
  let surface=surf(slope,[[[-w/2,0,-len/2],[w/2,0,-len/2]],[[-w/2,0,len/2],[w/2,0,len/2]]],tint,'roof',w/3.6,len/3.05);
  const n=Math.max(4,Math.round(w/.39));
  for(let j=0;j<n;j++){
   const tx=-w/2+(j+.5)*w/n;
   let o=cone(slope,tx,-.023,len/2-.049,.09,.103,.196,pick([0x39636b,0x4d7a82,0x548887,0x668d91,0x466179]),'paint',9);
   o.rotation.x=PI/2;o.scale.x=w/n*4.92;o.scale.z=.95
  }
  for(let j of [-1,1])rail(slope,j*(w/2-.024),.012,0,.104,.125,len+.12,oak)
 }
 beam(g,[-w/2-.04,rise+.04,0],[w/2+.04,rise+.04,0],.119,.12,0x417579,'paint',true);
}
function awning(p,x,y,z,w,type){
 const g=group(p,x,y,z);
 for(let i of [-1,1]){
  beam(g,[i*w*.45,-.82,0],[i*w*.45,-.28,1.04],.072,.075,oak);
  rail(g,i*w*.45,0,0,.16,.38,.22);
 }
 const rows=span(7,t=>[[-w/2,-t*.28-sin(t*PI)*.083,t*1.05],[w/2,-t*.28-sin(t*PI)*.083,t*1.05]]);
 if(type==='fish')surf(g,rows,0xffffff,'shell');else for(let j=0;j<7;j++)surf(g,rows.map(([a,b])=>[[(j/7-.5)*w,a[1],a[2]],[(j/7-.5+1/7)*w,a[1],a[2]]]),j%2?0xffdfa8:0xffedcc);
 rail(g,0,-.32,1.04,w+.08,.075,.075);
 for(let j=0;j<7;j++)ball(g,((j+.5)/7-.5)*w,-.374,1.04,w/13.4,.13,.038,type==='fish'?0x34496f:j%2?0xf4d6a3:0xffe2b9);
}
function bakery(p,x,z,w){
 const g=group(p,x,0,z);
 rail(g,0,1.56,0,w,1.8,.16,aged);box(g,0,1.56,.1,w-.16,1.6,.1,0x563422);
 rail(g,0,.48,.28,w+.07,.96,.65);rail(g,0,.96,.34,w+.23,.117,.89,0xffdeb2);
 for(let j=0;j<2;j++){
  let y=1.08+j*.495;if(j)rail(g,0,y-.104,.29,w,.103,.54);
  for(let i=0;i<4;i++){
   let h=group(g,(i-1.5)*w*.223,y+.066,.38,rand(-.2,.18));h.rotation.x=.27;h.scale.set(1.148,.831,.826);
   ball(h,0,0,0,.23,.162,.37,pick([0xe3954a,0xe2a049,0xf9b455]));
   for(let t of [-.12,.02,.16]){let a=ball(h,0,.156,t,.148,.015,.029,0xffd979);a.rotation.y=.36}
  }
 }
 awning(g,0,2.63,.04,w+.23,'bread')
}
function cottage(x,y,z,w,d,h,ry=0,type='plain',opts={}){
 const g=group(scene,x,y,z,ry),zz=d/2,pl=opts.color||pick([0xfff6f3,0xfffcf8,0xfff0dd,0xf5f7ff]),s=abs(sin(ry))>.6;
 const W=s?d:w,D=s?w:d;
 if(!opts.far)stop(x,z,W+.2,D+.2);
 block(g,0,h/2-.1,0,w,h+.2,d,pl);
 for(let i of [-1,1]){
  surf(g,[[[i*w/2,h,-zz],[i*w/2,h,zz]],[[i*w/2,h+1.13,0],[i*w/2,h+1.13,0]]],pl,'plaster');
  rail(g,i*(w/2-.046),h*.5,.01,.139,h+.08,d+.16,aged);
  let side=group(g,i*w/2,0,0,i*PI/2);
  block(side,0,h*.5+.042,.07,d-.19,h-.16,.14,pl);windowFrame(side,0,1.65,.17,1.01,1.06,true);
  if(h>4)windowFrame(side,0,h-.98,.17,.95,1,false);
  rail(g,0,h-.16,i*zz,w+.29,.21,.29,aged)
 }
 for(let i=0;i<Math.floor(w/.69);i++)block(g,-w/2+.33+i*.69,.173,zz,.66,.35,.28,0xd8c7b8);
 let front=group(g,0,0,zz+.02);
 if(type==='baker'){
  bakery(front,w*.14,0,w*.56);door(front,-w*.31,0,0,0x80583c);
 }else{
  door(front,w*.17,0,0,pick([0x587778,0x935541,0x346576,0x8a5040]));windowFrame(front,-w*.245,1.43,.008,w*.215,1.12,true);
  if(type==='fish')awning(front,-w*.082,2.83,0,w*.79,'fish');
 }
 if(h>4){
  rail(front,0,2.95,0,w+.12,.16,.22,aged);
  for(let i of [-1,1])windowFrame(front,w*.236,3.94,0,.98,1.18,i<0);
 }
 roof(g,0,h,0,w+.94,d+.98,1.28,opts.tone||0xffffff);
 if(w>3)block(g,-w*.29,h+1.1,-.48,.58,1.8,.7,pl);
 rail(g,-w*.29,h+2,-.48,.76,.14,.86,aged);
 if(!opts.far){
  let rear=group(g,0,0,-zz,PI);windowFrame(rear,-w*.19,1.61,.015,.88,1.14,true);windowFrame(rear,w*.19,1.61,.015,.88,1.14);
  for(let i=0;i<6;i++)rail(front,(i-2.5)*w*.175,h-.31,.19,.118,.38,.49);
  let lx=w*.41;rail(front,lx,2.75,.3,.08,.1,.78);lamp(front,lx,2.04,.55,1.05);
  for(let i=0;i<9;i++)flowers(front,-w*.491+max(0,i-4)*.31,h-.28-max(0,5-i)*.268+rand(-.17,.15),.23,rand(.57,.96),i!==2&&i!==6);
  if(type!=='baker')pot(front,-w*.382,0,.49,1.05,0xb36743);
  barrel(front,w*.411,0,.49,.81);pot(front,w*.298,0,.74,.71,0x3f8686,false);
  if(type==='fish'){pot(front,-w*.123,0,.51,.99,0x4c908e,false);basket(front,-w*.213,0,.93,.92,false)}
  shade(front,0,0,0,w*1.34,1.72);halo(front,lx,.031,.67,3.54,true);
  for(let i=0;i<4;i++)flowers(front,-w*.44+i*.25,h-.188+.14*sin(i),.47,.81);
  if(type==='fish'){
   const net=group(front,-w*.317,.96,.299);
   for(let i=0;i<9;i++){
    let yy=.74-i*.158;
    tube(net,span(8,(t,k)=>[t*1.1-.55,yy-.24*sin(PI*t),.14*sin(t*PI)+sin(k*2+i)*.053]),.014,0xf5cc87,'paint',8,4);
    let xx=i*.1375-.55;
    tube(net,span(9,(t,k)=>[xx+sin(t*PI)*.05,.75-1.3*t-.24*sin(i*PI/8),.14*sin(i*PI/8)+sin(k*2+i)*.053]),.014,0xeac887,'paint',9,4);
   }
   for(let i=0;i<5;i++)ball(net,i*.271-.55,.73-.24*sin(i*PI/4),.14*sin(i*PI/4),.063,.082,.06,0xc56b3c)
  }
  // keep the furniture solid
  for(let xx of [w*.37,-w*.38]){
   const pt=front.localToWorld(v(xx,0,.45));stop(pt.x,pt.z,.79,.73)
  }
  if(type==='baker')stop(x+.73,z+zz+.35,w*.58,.67);
 }
 batch(g);if(!opts.far)cover(g,x,z,W+.6,D+.68,y,h+y+1.6);return g
}


const seaFloor=-2.4;
function plaza(x1,x2,z1,z2,y=0){
 const w=x2-x1,d=z2-z1,x=(x1+x2)/2,z=(z1+z2)/2;
 F(x,z,w,d,y);
 block(land,x,(seaFloor+y)/2-.09,z,w,y-seaFloor-.18,d,0xb1a69f);
 const tile=surf(land,[[[x1,y,z1],[x2,y,z1]],[[x1,y,z2],[x2,y,z2]]],0xfff9f5,'stone',w/4.63,d/4.63);
 const u=tile.geometry.attributes.uv;
 for(let i=0;i<u.count;i++){const pt=tile.geometry.attributes.position;const sx=pt.getX(i),sz=pt.getZ(i);u.setXY(i,(sx*.91+sz*.41)/4.68,(sx*.41-sz*.91)/4.32)}
 for(let [a,b,k] of [[x1,z1,0],[x2,z2,1]]){
  for(let i=0;i<w;i++)block(land,x1+i+.5,y-.166,b,min(1,x2-x1-i),.314,.1,0xe5d3c2);
 }
}
function seawall(x,z,dx,dz,y=0){
 const n=Math.ceil(hypot(dx,dz)/1.09),g=group(land,x,y,z,-atan2(dz,dx)),w=hypot(dx,dz)/n;
 for(let i=0;i<n;i++){
  const a=(i+.5)*w;
  block(g,a,-.115,0,w-.015,.254,.37,pick([0xfff8f5,0xfef2e1,0xf4e6d5]));
  for(let j=0;j<4;j++)block(g,a+(j%2)*w*.24,-.462-j*.43,.001,w-.025,.425,.324+rand(-.054,.057),pick([0xbeb3ad,0xb5a59c,0xc7bab1,0xaca4a1,0xb5aca8]))
 }
}
function stairs(x,z,w,d,n,height,axis=false){
 let g=group(land,x,0,z,axis?PI/2:0);
 for(let i=0;i<n;i++){
  let h=height*(i+1)/n,t=d/n,zz=d/2-(i+.5)*t;
  block(g,0,h/2-.07,zz,w,h+.14,t+.013,0xe4d9ce);
  box(g,0,h-.046,zz+.013,w+.04,.096,t+.061,0xfffcfa,'stone');
  if(!axis)for(let j of [-1,1])block(g,j*(w/2+.128),h/2+.04,zz,.29,h+.36,t+.005,0xecd8c4)
 }
 let heightAt=(a,b)=>clamp(.5-(axis?a-x:b-z)/d,0,1)*height;
 F(x,z,axis?d:w,axis?w:d,heightAt,'steps')
}

// Continuous radial loft. Weld the shading normals at the UV cut behind the head.
function seam(o,n){
 const a=o.geometry.attributes.normal,V=v(),W=v();
 for(let i=0;i<a.count;i+=n+1){
  V.fromBufferAttribute(a,i).add(W.fromBufferAttribute(a,i+n)).normalize();
  a.setXYZ(i,V.x,V.y,V.z);a.setXYZ(i+n,V.x,V.y,V.z)
 }
 return o
}
const hermite=(a,b,c,d,t)=>b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
function tweenRows(rows,t){
 let u=clamp(t,0,1)*(rows.length-1),k=Math.min(rows.length-2,Math.floor(u));
 return rows[k].map((b,j)=>hermite(rows[max(0,k-1)][j],b,rows[k+1][j],rows[min(rows.length-1,k+2)][j],u-k))
}
function loft(g,rings,color,mat='paint',n=32,m=3,offset=null){
 let rows=span((rings.length-1)*m,t=>{
  let [y,w,d,x,z]=tweenRows(rings.map(([y,w,d,x=0,z=0])=>[y,w,d,x,z]),t);
  return span(n,u=>{let a=tau*(u-.5),p=[x+max(.0001,w)*sin(a),y,z+max(.0001,d)*cos(a)];return offset?offset(p,a,t):p})
 });return seam(surf(g,rows,color,mat),n)
}
const gaussian=(x,y,w,h)=>Math.exp(-(x*x/(w*w)+y*y/(h*h)));
const faces=new Map();
function facePaint(id,closed){
 return texture(768,340,(ctx,w,h)=>{
  ctx.setTransform(w/(tau*148),0,0,h/340,w/2,h*180/340);
  const heroFace=false,sailor=id==='net';
  const path=(s,fill)=>{ctx.fillStyle=fill;ctx.fill(new Path2D(s))};
  function wash(x,y,a,b,rgb){
   ctx.save();ctx.translate(x,y);ctx.scale(a,b);let fade=ctx.createRadialGradient(0,0,0,0,0,1);
   fade.addColorStop(0,rgb);fade.addColorStop(1,rgb.slice(0,7)+'00');ctx.fillStyle=fade;ctx.fillRect(-1,-1,2,2);ctx.restore()
  }
  ctx.fillStyle=sailor?'#bc7956':heroFace?'#f9bd8b':'#f5bc94';ctx.fillRect(-500,-180,1000,350);
  wash(0,-85,239,149,'#863927d9');wash(-9,53,142,128,'#ffd9a48a');
  wash(0,137,133,36,'#ffd696a1');
  for(let j of [-1,1]){
   ctx.save();ctx.scale(j,1);
   wash(123,31,69,122,'#b055395e');wash(68,53,58,35,'#ef745251');wash(77,44,52,16,'#f77d5e26');
   wash(57,1,55,37,'#a7462d4d');wash(56,21,47,21,'#ffca8cbd');
   wash(14,45,10,27,'#cc583256');
   path('M 19 -17 Q 27 -24 45 -29 Q 63 -36 94 -25 Q 72 -30 55 -25 Q 34 -17 25 -15 Z','#583024');
   path('M 23 -17 Q 50 -37 89 -26 Q 66 -29 52 -26 Q 30 -17 23 -17','#382125');
   path('M 27 8 Q 54 -19 85 1 Q 54 -14 27 8','#995140a0');
   const shape='M 25 22 Q 33 6 52 4 Q 72 2 83 14 Q 81 27 65 32 Q 41 35 25 22Z';
   if(!closed){
    let white=ctx.createLinearGradient(0,4,0,33);white.addColorStop(0,'#99796e');white.addColorStop(.38,'#f4dacc');white.addColorStop(1,'#fff0d8');
    path(shape,white);ctx.save();ctx.clip(new Path2D(shape));
    let iris=ctx.createLinearGradient(0,4,0,34);iris.addColorStop(0,'#150f19');iris.addColorStop(.45,'#44241d');iris.addColorStop(.82,sailor?'#66503c':'#a15623');iris.addColorStop(1,'#f0a74d');
    ctx.fillStyle=iris;ctx.beginPath();ctx.ellipse(51,16,sailor?12:14.8,18,0,0,tau);ctx.fill();ctx.strokeStyle='#3b201e';ctx.lineWidth=2.1;ctx.stroke();
    ctx.fillStyle='#20121a';ctx.beginPath();ctx.ellipse(51,14,7.6,12,0,0,tau);ctx.fill();
    path('M 40 22 Q 50 35 62 21 Q 56 38 40 22','#ffbd5985');
    for(let [x,y,r] of [[51-6*j,11,3.7],[51+8*j,24,1.54]]){ctx.fillStyle='#fff9e7';ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill()}
    ctx.restore();
    path('M 24 23 Q 31 2 52 0 Q 69 -2 80 7 Q 86 11 92 6 Q 89 13 82 15 Q 75 6 56 6 Q 38 5 24 23','#301a1b');
    path('M 35 28 Q 59 39 79 24 Q 64 41 35 28','#743629ac');
    if(!heroFace&&!sailor)path('M 68 5 Q 87 15 95 1 Q 91 15 79 15Z','#24121b')
   }else{
    path('M 23 22 Q 50 31 88 17 Q 54 38 23 22','#4a2420');wash(57,17,33,11,'#c062485f')
   }
   for(let k=0;k<8;k++){let x=42+((k*71+j*12+31)%46),y=46+6*sin(k*3.8+j);wash(x,y,1.7,1.35,'#b04a3078')}
   wash(9,67,5,2.3,'#833229ad');ctx.restore()
  }
  wash(0,61,17,11,'#e47d5690');wash(-2,55,6.9,6.4,'#ffe9b6ab');wash(0,68,11,4,'#b0493986');
  wash(0,98,41,14,'#e17a5c8e');wash(0,110,23,6,'#bc5d3988');
  path('M -32 91 Q -10 95 1 94 Q 19 94 32 88 Q 19 99 2 101 Q -14 99 -32 91','#b94e41a1');
  path('M -35 90 Q -18 95 0 94 Q 18 94 34 87 Q 20 97 1 97 Q -19 97 -35 90','#672921');
  wash(0,101,14,2.3,'#ffdcaccc');
  if(sailor){for(let i=0;i<67;i++)wash(sin(i*54)*114,113+27*sin(5.3*i),1.8,2.3,'#58373659')}
 })
}
function faceMaterial(role){
 if(faces.has(role))return faces.get(role);
 const albedo=facePaint(role,false),shut=facePaint(role,true);
 const mat=new T.MeshStandardMaterial({map:albedo,roughness:.91,side:T.DoubleSide}),blink={value:0};
 const beat=3.59+faces.size*.23,off=faces.size*.842;
 animate(t=>{let u=(t+off)%beat;blink.value=clamp(1.67-Math.abs(u-2.51)/.058,0,1)});
 mat.onBeforeCompile=s=>{
  s.uniforms.shut={value:shut};s.uniforms.blink=blink;
  s.fragmentShader='uniform sampler2D shut;uniform float blink;\n'+s.fragmentShader.replace('#include <map_fragment>','diffuseColor*=mix(texture2D(map,vMapUv),texture2D(shut,vMapUv),blink);').replace('#include <opaque_fragment>','outgoingLight+=diffuseColor.rgb*vec3(.152,.117,.106);\n#include <opaque_fragment>')
 };
 faces.set(role,mat);return mat
}
function carveFace(head,role,skin){
 const heroFace=false,sailor=role==='net';
 const profile=[[-160,1,106,104],[-157,24,119,68],[-150,45,128,31],[-134,67,136,-19],[-114,92,142.8,-68],[-95,109,146.5,-105],[-68,125,147.4,-131],[-44,133,148.2,-147],[-22,136,149.5,-157],[0,139,151,-164],[30,141,155,-167],[62,137,151,-162],[96,127,136,-147],[130,102,108,-122],[156,72,79,-94],[175,34,34,-48],[180,1,-4,-6]];
 const n=heroFace?144:72,m=heroFace?104:48;
 const face=surf(head,span(m,t=>{
  const h=-160+340*t;let i=0;
  while(i<profile.length-2&&profile[i+1][0]<h)i++;
  const A=profile[max(0,i-1)],B=profile[i],C=profile[i+1],D=profile[min(profile.length-1,i+2)];
  const dh=C[0]-B[0],q=(h-B[0])/dh;
  const [w,f,b]=[1,2,3].map(k=>hermite(C[k]-2*dh*(C[k]-A[k])/(C[0]-A[0]),B[k],C[k],B[k]+2*dh*(D[k]-B[k])/(D[0]-B[0]),q));
  return span(n,u=>{
   const a=(u-.5)*tau,s=148*a,x=w*sin(a),l=abs(s),cc=cos(a);
   let z=(b+f+(f-b)*cc)/2;
   if(cc>0){
    z+=.055*(f-b)*(1-cc*cc)*cc;
    z+=5*gaussian(l-54,h-9,46,15)-4.65*gaussian(l-54,h+19,34,20)+6.6*gaussian(l-74,h+50,47,33);
    z+=9.4*gaussian(s,h+29,12,37)+(sailor?23:17.7)*gaussian(s,h+56,13.1,12.3)+6*gaussian(l-12,h+61,7.7,7.3);
    z-=2*gaussian(s,h+71,11,6);
    const lip=h+95-5*(l/33)**2;z+=1.89*gaussian(s,lip-3,27,4.3)+2.52*gaussian(s,lip+5,26,4.8)-1.7*gaussian(s,lip,29,2.6);
    z+=1.5*gaussian(s,h+134,38,15)
   }
   return [x*(sailor?1.08:1)*.001,h*.001,z*.001]
  })
 }),0xffffff);
 seam(face,n);let uv=face.geometry.attributes.uv;for(let i=0;i<uv.count;i++)uv.setY(i,1-uv.getY(i));
 face.material=faceMaterial(role);face.userData.mat=null;face.castShadow=heroFace;face.receiveShadow=false;
 for(let side of [-1,1]){
  const ear=group(head,side*.136,-.046,.004,side*.64);ear.rotation.z=side*-.37;
  const bowl=(r,z)=>span(24,t=>[.028*r*cos(t*tau),.041*r*sin(t*tau),z]);
  surf(ear,[bowl(1,.002),bowl(.83,.014),bowl(.663,.015),bowl(.55,.009)],skin);
  surf(ear,[bowl(.55,.009),bowl(.26,.004),bowl(0,.003)],sailor?0x99513d:0xdc8461);
  surf(ear,[bowl(1,.002),bowl(.77,-.012),bowl(0,-.018)],skin);
  lock(ear,[[-.012*side,-.018,.006],[.008*side,.006,.009],[.003*side,.018,.009]],.0042,skin)
 }
}

// Tapered wavy clumps follow a combed guide curve. Fine lines share the same surface.
function comb(head,role,base){
 const heroFace=false,dark=role==='net',palette=dark?[0x2b2025,0x362429,0x281d20]:[0x402728,0x352124,0x4b2e29,0x51312a,0x392328];
 const guide=(pts,width,thick,key,detail=false)=>{
  const curve=new T.CatmullRomCurve3(pts.map(p=>v(...p).multiplyScalar(.001)));
  const steps=heroFace?18:10,sides=heroFace?14:8;
  let rows=span(steps,t=>{
   let B=curve.getPoint(t),D=curve.getTangent(t),out=v(B.x,B.y*.71,B.z+.023).normalize(),U=v().crossVectors(D,out).normalize(),N=v().crossVectors(U,D).normalize();
   let r=.001*pow(max(0,1-t),.73)*(.72+1.12*sin(t*PI))+.000006;
   return span(sides,u=>{
    const a=u*tau;return B.clone().addScaledVector(U,width*r*sin(a)).addScaledVector(N,thick*r*(cos(a)+.055*cos(4*a+t*3))).toArray()
   })
  });
  seam(surf(head,rows,palette[key%palette.length]),sides);
  if(heroFace&&detail){
   for(let i of [1,3,sides-2]){
    let points=rows.slice(2,steps-1).map(s=>s[i]);
    lock(head,points,i===1?.0017:.00087,i===1?0x704035:0x2a1b20,4)
   }
  }
 };
 const cap=surf(head,span(14,t=>span(48,u=>{
  let a=tau*u,k=t*(1.94-.681*cos(a)+.086*sin(3*a))+.004;
  return [sin(k)*sin(a)*.153,.028+.165*cos(k),sin(k)*cos(a)*.175-.02]
 })),base);seam(cap,48);
 for(let i=0;i<19;i++){
  const a=1.68+i*(tau-3.36)/18,j=sin(a),b=cos(a),depth=dark?55:114+24*sin(3.3*i)+20*b;
  guide([[91*j,144,79*b-24],[145*j,70,151*b-24],[152*j,-18,170*b-13],[156*j,-depth*.72,154*b-18],[164*j-22*sin(i*17),-depth,161*b-29]],28+.5*(i%4),15+i%4,i,!(i%3))
 }
 for(let j of [-1,1]){
  guide([[110*j,123,24],[145*j,69,32],[137*j,21,71],[124*j,-12,83],[135*j,-63,45]],21,14,1,true);
  guide([[79*j,143,41],[130*j,82,87],[126*j,35,91],[144*j,-9,38],[155*j,-20,22]],24,15,4,true);
  guide([[143*j,31,-33],[147*j,-39,-41],[159*j,-79,-22],[152*j,-112,7]],21,16,2);
  if(!dark)guide([[152*j,27,-73],[151*j,-36,-92],[161*j,-88,-83],[181*j,-92,-66]],18,12,4,true)
 }
 const fringe=[
  [[[-113,104,52],[-144,65,75],[-138,18,84],[-118,-10,110]],32,14,3],
  [[[55,145,77],[-20,111,130],[-78,60,129],[-109,20,110],[-136,6,65]],33,18,1],
  [[[75,126,102],[21,80,158],[-41,57,159],[-75,21,145],[-107,4,121]],27,15,0],
  [[[44,127,105],[31,85,152],[10,41,166],[-14,18,153],[-42,13,154]],20,12,2],
  [[[29,124,107],[60,86,144],[77,48,151],[105,22,122],[139,11,83]],30,18,4],
  [[[78,125,66],[116,76,119],[124,37,106],[115,-6,103]],25,15,1],
  [[[8,90,143],[-10,55,167],[-62,32,156],[-75,6,141]],7,6,3],
  [[[57,97,134],[53,65,164],[66,41,163],[86,29,145]],9,6,0],
  [[[-45,101,144],[-86,66,143],[-123,28,112],[-144,1,75]],10,8,2]
 ];
 for(let [p,w,d,k] of fringe)guide(dark?p.map(([x,y,z])=>[x,y+15,z-8]):p,w,d,k,true)
}

// Two-bone envelopes keep the material continuous over knees, elbows and ankles.
function bone(p,x,y,z){
 const joint=new T.Bone();joint.position.set(x,y,z);p.add(joint);return joint
}
function bindFold(mesh,joint,spanWidth){
 const parent=joint.parent,geo=mesh.geometry,positions=geo.attributes.position;
 const w=[],ix=[],rgb=[],tone=c(mesh.userData.tint);
 for(let i=0;i<positions.count;i++){
  let y=positions.getY(i),t=clamp(.5+(joint.position.y-y)/spanWidth,0,1);t=t*t*(3-2*t);
  ix.push(0,1,0,0);w.push(1-t,t,0,0);rgb.push(tone.r,tone.g,tone.b)
 }
 geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(ix,4));
 geo.setAttribute('skinWeight',new T.Float32BufferAttribute(w,4));
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 const o=new T.SkinnedMesh(geo,mesh.material);parent.remove(mesh);parent.add(o);
 parent.updateWorldMatrix(true,true);o.bind(new T.Skeleton([parent,joint]),o.matrixWorld);o.frustumCulled=false;
 o.castShadow=o.receiveShadow=true;return o
}
function breeches(leg,shin){
 const pant=loft(leg,[[-.511,.055,.059],[-.504,.071,.072],[-.482,.075,.084],[-.45,.076,.083],[-.428,.084,.095],[-.413,.087,.098],[-.391,.077,.081],[-.379,.08,.091],[-.328,.089,.099],[-.203,.098,.112],[-.134,.099,.115],[-.068,.094,.106],[.008,.077,.091],[.048,.052,.067]],0x454568,'paint',26,3,(p,a,t)=>{
  let f=(.012*sin(a*5+13*t)+.011*cos(a*3+9*t))*pow(sin(t*PI),2);
  p[0]+=sin(a)*f*.54;p[1]+=.011*sin(2*a+t*8)*sin(PI*t);p[2]+=f*cos(a);return p
 });
 bindFold(pant,shin,.197);
 loft(shin,[[-.063,.066,.074],[-.058,.078,.081],[-.036,.081,.085],[-.03,.078,.082],[-.029,.061,.065]],0x332d49);
 loft(shin,[[-.055,.078,.082],[-.05,.081,.083]],0x968077)
}
function ridingBoot(shin,foot,side){
 let skin=loft(shin,[[-.488,.064,.137,0,.056],[-.46,.072,.14,0,.056],[-.436,.071,.138,0,.055],[-.418,.068,.116,0,.042],[-.403,.064,.089,0,.021],[-.373,.061,.075,0,.007],[-.356,.068,.077],[-.339,.059,.068],[-.3,.062,.076],[-.25,.071,.079],[-.242,.079,.089],[-.214,.079,.089],[-.207,.069,.081],[-.22,.057,.069]],0x76432b,'paint',32,3,(p,a,t)=>{
  p[0]*=1+.065*cos(a);p[1]+=.008*sin(2*a+.7)*sin(t*PI)**2;return p
 });
 bindFold(skin,foot,.135);
 loft(foot,[[-.103,.001,.002,0,.056],[-.103,.063,.131,0,.056],[-.091,.072,.142,0,.056],[-.079,.074,.141,0,.054],[-.076,.067,.133,0,.052]],0x412829);
 loft(foot,[[-.083,.074,.142,0,.055],[-.078,.074,.142,0,.055]],0xb57f46);
 for(let h of [-.233,-.317])loft(shin,[[h-.014,.07,.085],[h-.011,.083,.091],[h+.009,.083,.091],[h+.016,.071,.084]],h<-.3?0x905332:0x9e5830);
 const buckle=group(shin,side*.085,-.23,.01,PI/2);
 tube(buckle,[[-.022,-.015,0],[.022,-.015,0],[.022,.015,0],[-.022,.015,0],[-.022,-.015,0]],.0048,brass,'metal',18,6)
}
function sleeve(arm,elbow,pale,j){
 const sleeve=loft(arm,[[-.385,.067,.072],[-.351,.076,.081],[-.323,.082,.089],[-.304,.079,.083],[-.286,.088,.094],[-.251,.079,.086],[-.207,.089,.092],[-.132,.088,.087],[-.065,.082,.085],[-.011,.068,.068],[.012,.052,.053],[.024,.028,.031],[.029,.001,.001]],pale,'paint',32,3,(p,a,t)=>{
  let wrinkle=(.007*sin(a*6+t*5)+.0024*cos(a*11-t*9))*(1-t*t);
  p[0]+=wrinkle*sin(a);p[2]+=wrinkle*cos(a);
  p[1]+=sin(t*PI)*(.02*sin(2*a+3*t)+.012*cos(a+5*t));return p
 });
 bindFold(sleeve,elbow,.154);
 loft(elbow,[[-.075,.057,.067],[-.066,.079,.083],[-.028,.085,.088],[-.011,.082,.086],[-.008,.067,.069]],0xf4d6ac,'paint',32,3,(p,a,t)=>[p[0],p[1]+.007*cos(3*a),p[2]]);
 loft(elbow,[[-.058,.083,.087],[-.053,.083,.087]],0xaa7957,'paint',30,2,(p,a)=>[p[0],p[1]+.007*cos(3*a),p[2]])
}
function palm(elbow,skin,j){
 loft(elbow,[[-.344,.012,.027,-.005*j,.006],[-.331,.027,.044,0,.005],[-.301,.031,.046,0,.004],[-.273,.029,.035],[-.254,.029,.031],[-.224,.032,.035],[-.174,.04,.046],[-.113,.053,.054],[-.06,.056,.057],[.025,.051,.057]],skin,'paint',24);
 for(let i=0;i<4;i++){
  let z=(i-1.5)*.0207,reach=[.049,.064,.071,.064][i],l=-.327-reach;
  loft(elbow,[[l,.001,.003,-.029*j,z+.011],[l+.006,.008,.009,-.028*j,z+.009],[l+.021,.009,.01,-.016*j,z+.008],[-.343,.01,.0108,.002*j,z+.005],[-.322,.011,.011,.005*j,z+.005]],skin,'paint',10,3)
 }
 loft(elbow,[[-.34,.002,.003,-.029*j,.046],[-.333,.012,.012,-.031*j,.049],[-.309,.016,.017,-.031*j,.046],[-.287,.019,.025,-.019*j,.03],[-.273,.012,.017,-.008*j,.015]],skin,'paint',14)
}
// Garment sections in metres. Each ring controls width, depth, lateral offset and back sweep.
function tailor(p,sections,tint,mat='paint',segments=18,ripple=0){
 return seam(surf(p,sections.map(([y,xr,zr,x=0,z=0],i)=>span(segments,u=>{
  const a=tau*u,dr=1+ripple*(.64*sin(a*7+.31*i)+.32*cos(a*13-.12*i));
  return [x+xr*dr*sin(a),y,z+zr*dr*cos(a)]
 })),tint,mat),segments);
}
function lock(p,pts,width,col,sides=7,mat='paint'){
 const path=new T.CatmullRomCurve3(pts.map(q=>v(...q))),n=pts.length*2;
 const frames=path.computeFrenetFrames(n,false);
 const shape=surf(p,span(n,(t,i)=>{const pt=path.getPointAt(t),r=width*(.055+pow(max(0,sin((.05+.95*t)*PI)),.71));
  return span(sides,u=>pt.clone().addScaledVector(frames.normals[i],sin(tau*u)*r).addScaledVector(frames.binormals[i],cos(tau*u)*r*.71).toArray())
 }),col,mat);return shape
}
const lapis=0x383967,schist=0x272643,umber=0x583832,daffodil=0xffb921;
function rig(x,y,z,role,turn=0){
 const seated=role==='net',woman=!seated;
 const skin=seated?0xbc7851:0xeaab7a,hair=seated?0x32282c:0x48272b;
 const pale=0xffe8c7,coat=seated?0x344363:0xf5e2c1,boot=0x71452e;
 const parent=group(scene,x,y,z,turn),body=group(parent),arms=[],legs=[],feet=[],fore=[],shins=[];
 for(let j of [-1,1]){
  let thigh=bone(body,j*.091,.95,0),shin=bone(thigh,0,-.448,.003),foot=bone(shin,0,-.398,0);
  breeches(thigh,shin);ridingBoot(shin,foot,j);
  loft(shin,[[-.24,.058,.065],[-.158,.059,.067],[-.095,.063,.071],[-.019,.058,.06]],0x41323b);
  let arm=bone(body,j*.188,1.477,-.009),elbow=bone(arm,0,-.34,0);
  arm.rotation.z=j*.154;thigh.rotation.z=j*.044;foot.rotation.y=j*.143;
  sleeve(arm,elbow,pale,j);palm(elbow,skin,j);
  for(let part of [foot,shin,thigh,elbow,arm])batch(part,false);
  legs.push(thigh);arms.push(arm);feet.push(foot);fore.push(elbow);shins.push(shin)
 }
 tailor(body,[[.826,.217,.144],[.897,.21,.139],[1.066,.171,.117],[1.174,.161,.117],[1.34,.193,.139],[1.45,.218,.135],[1.51,.193,.118],[1.553,.104,.096],[1.56,.07,.078]],coat,'paint',26,.028);
 tailor(body,[[1.488,.084,.077],[1.579,.076,.078],[1.694,.078,.074]],skin);
 tailor(body,[[1.008,.19,.134],[1.064,.181,.127],[1.079,.172,.121]],woman?0xaa4032:boot);
 box(body,0,1.045,.135,.065,.046,.013,brass,'metal');
 const head=group(body,0,1.753,.027);
 carveFace(head,role,skin);comb(head,role,hair);
 if(seated){
  loft(head,[[.017,.162,.174,0,-.01],[.124,.155,.169,0,-.022],[.183,.094,.114,0,-.038],[.186,.049,.052,0,-.066],[.247,.081,.08,0,-.085],[.298,.062,.054,0,-.079],[.317,.004,.002,0,-.06]],hair,'paint',27,2,(p,a,t)=>[p[0]+.005*sin(a*12)*sin(PI*t),p[1],p[2]]);
  loft(head,[[.053,.171,.189],[.095,.173,.19],[.105,.169,.182]],0xe3d6be,'paint',24,2,(p,a)=>[p[0],p[1]+.019*sin(a*2),p[2]]);
 }else{
  const shawl=role==='dry'?0xf2d5ad:x< -7?0xb3593e:0xffefcf;
  const dye=role==='dry'?0x993c36:x< -7?0x275259:0x8e4430;
  loft(body,[[.099,.325,.251],[.136,.319,.249],[.391,.304,.231],[.656,.277,.206],[.872,.214,.157],[1.034,.193,.145]],dye,'paint',35,3,(p,a,t)=>{
   const fold=(.014+.007*sin(3*a))*sin(9*a+t*2)*(1-t);
   return [p[0]+fold*sin(a),p[1]+.029*cos(a*4)*(1-t),p[2]+fold*cos(a)]
  });
  seam(surf(head,span(12,t=>span(28,u=>{
   const a=tau*u,h=.001+t*(1.72-.634*cos(a));
   return [.184*sin(a)*sin(h),.022+.185*cos(h)+.006*sin(9*a)*t,-.021+.214*cos(a)*sin(h)]
  })),shawl),28);
  for(let i of [-1,1])lock(head,[[0,.061,-.176],[.032*i,-.02,-.207],[.076*i,-.181,-.203]],.052,shawl);
  loft(body,[[.976,.204,.147],[1.007,.197,.147],[1.058,.192,.143]],0xb24d2c,'paint',22,2,(p,a)=>[p[0],p[1]+.014*sin(a*2),p[2]]);
 }
  batch(head,false);batch(body,false);
 const blob=group(parent);shade(blob,0,0,.008,.79,.52);batch(blob,false);
 return {parent,body,head,arms,legs,feet,shins,fore}
}

// Amu.glb is exported by Blender. This deliberately small reader handles the project's
// indexed, uncompressed glTF skin, relative morphs and vertex paint without a CDN.
const brimShade={value:1};
async function dressAmu(){
 const url='Amu.glb';
 let bytes;
 if(url.startsWith('data:')){
  const raw=atob(url.slice(url.indexOf(',')+1)),array=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)array[i]=raw.charCodeAt(i);
  bytes=array.buffer
 }else bytes=await (await fetch(url)).arrayBuffer();
 const bin=new DataView(bytes),size=bin.getUint32(12,true),start=28+size;
 if(bin.getUint32(0,true)!==0x46546c67||bin.getUint32(4,true)!==2)throw Error('阿沐的模型格式有誤');
 const file=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,size)));
 function attribute(i){
  const a=file.accessors[i],view=file.bufferViews[a.bufferView],step={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[a.type];
  const ArrayType={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType];
  if(!step||!ArrayType||view?.byteStride)throw Error('模型請使用風港的匯出設定');
  const offset=o=>start+(file.bufferViews[o.bufferView].byteOffset||0)+(o.byteOffset||0);
  const data=view?new ArrayType(bytes,offset(a),step*a.count):new ArrayType(step*a.count);
  if(a.sparse){
   const {count,indices,values}=a.sparse,Index={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array}[indices.componentType];
   const index=new Index(bytes,offset(indices),count),val=new ArrayType(bytes,offset(values),count*step);
   for(let j=0;j<count;j++)for(let k=0;k<step;k++)data[index[j]*step+k]=val[j*step+k]
  }
  return new T.BufferAttribute(data,step,!!a.normalized)
 }
 const parent=group(scene),blob=group(parent);
 shade(blob,0,0,.008,.79,.52);batch(blob,false);
 const links={},skeleton=file.skins[0],bind=attribute(skeleton.inverseBindMatrices).array;
 // Recover each joint's bind-space pivot and align the controller axes with the harbour axes.
 const joints=skeleton.joints.map((id,i)=>{
  const b=new T.Bone();b.name=file.nodes[id].name;links[b.name]=b;
  b.position.setFromMatrixPosition(new T.Matrix4().fromArray(bind,16*i).invert());return b
 });
 for(const i of skeleton.joints)for(const k of file.nodes[i].children||[]){
  const p=links[file.nodes[i].name],b=links[file.nodes[k].name];if(b)p.add(b)
 }
 links.Root.traverse(o=>{o.userData.center=o.position.clone()});
 for(const b of joints)if(b.parent)b.position.sub(b.parent.userData.center);else parent.add(b);
 parent.updateMatrixWorld(true);
 const bones=new T.Skeleton(joints);
 const eyeTravel={value:new T.Vector2()},movable=[],dyes=new Map(),sunLocal={value:v()},day={value:0},key={value:v()},paper={value:null};
 // Accumulate the small local shapes on the CPU. A normalised GPU direction is
 // used after skinning. This avoids per-vertex reads of 40 texture array layers.
 function facialMesh(g,src,mesh){
  const position=g.attributes.position,normal=g.attributes.normal;
  const rest=position.array.slice(),restN=normal.array.slice();
  g.setAttribute('restPoint',new T.BufferAttribute(rest,3));
  position.setUsage(T.DynamicDrawUsage);normal.setUsage(T.DynamicDrawUsage);
  const actions=src.targets.map((t,i)=>{
   const dp=attribute(t.POSITION).array,dn=t.NORMAL==null?null:attribute(t.NORMAL).array;
   const ix=[],xyz=[],uvn=[];
   for(let j=0;j<dp.length;j+=3){
    if(abs(dp[j])+abs(dp[j+1])+abs(dp[j+2])<1.e-8&&(!dn||abs(dn[j])+abs(dn[j+1])+abs(dn[j+2])<1.e-5))continue;
    ix.push(j);xyz.push(dp[j],dp[j+1],dp[j+2]);uvn.push(dn?.[j]||0,dn?.[j+1]||0,dn?.[j+2]||0);
   }
   return {name:mesh.extras.targetNames[i],ix:new Uint32Array(ix),p:new Float32Array(xyz),n:new Float32Array(uvn)}
  });
  return weights=>{
   const a=position.array,b=normal.array;a.set(rest);b.set(restN);
   for(const {name,ix,p,n} of actions){
    const w=weights[name];if(!(w>.00035))continue;
    for(let i=0,k=0;i<ix.length;i++,k+=3){
     const j=ix[i];a[j]+=w*p[k];a[j+1]+=w*p[k+1];a[j+2]+=w*p[k+2];
     b[j]+=w*n[k];b[j+1]+=w*n[k+1];b[j+2]+=w*n[k+2]
    }
   }
   position.needsUpdate=normal.needsUpdate=true
  }
 }
 const expression={value:new T.Vector4()};
 const acting=Object.create(null);
 function paint(name){
  if(dyes.has(name))return dyes.get(name);
  const metal=name==='Bronze',m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:metal?.29:.89,metalness:metal?.48:0});
  m.name='Amu / '+name;
  m.customProgramCacheKey=()=>'amu.3.'+name;
  m.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{eyeTravel,brimShade,expression,sunLocal,evening:day,beamDir:key,canvasGrain:paper});
   s.vertexShader=(['Face','Iris','Ink','Lips'].includes(name)?'attribute vec3 restPoint;\n':'#define restPoint position\n')+'varying vec3 basePoint,facePos;varying vec2 paintedUV;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbasePoint=restPoint;facePos=position;paintedUV=uv;');
   s.fragmentShader='#define AMU_'+name+'\nuniform vec2 eyeTravel;uniform vec4 expression;uniform vec3 sunLocal,beamDir;uniform float evening,brimShade;uniform sampler2D canvasGrain;varying vec3 basePoint,facePos;varying vec2 paintedUV;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 keyView=normalize(mat3(viewMatrix)*beamDir);
    float facing=clamp(abs(normal.z),.0,1.);
    float nl=dot(normal,keyView);
    float bounceLight=smoothstep(-.047,.083,nl)*.58+.42*clamp(nl*.694+.45,0.,1.);
    float edge=pow(1.-facing,2.86)*smoothstep(-.23,.84,normal.x+.47*normal.y);
    vec3 inkColor=diffuseColor.rgb;
    vec3 tonalRamp=mix(vec3(.363,.364,.556),vec3(1.139,1.064,.934),bounceLight);
    vec3 ochre=vec3(1.,.529,.196);
    vec2 st=vec2(basePoint.x-.65*basePoint.z,basePoint.y-.6*basePoint.x-.245*basePoint.z);
    float rough=(texture2D(canvasGrain,st*2.61).x-.5)*.66+(texture2D(canvasGrain,st*6.59).x-.5)*.389;
    vec3 coat=inkColor*tonalRamp*(1.+rough*.84);
    #if defined(AMU_Face)
      vec3 p=(basePoint-vec3(0.,1.781,.029))*1000.;
      float x=abs(p.x),side=p.x*sign(sunLocal.x);
      float socket=exp(-pow(abs((x-35.)/23.),2.)-pow(abs((p.y-2.)/16.),2.));
      float cheek=exp(-pow(abs((x-48.)/23.),2.)-pow(abs((p.y+32.)/16.),2.));
      float bridge=exp(-pow(abs(x/9.),2.)-pow(abs((p.y+31.)/22.),2.));
      // Painterly light map anchored to the facial planes and the moving head.
      float threshold=.49-.779*side/83.+.22*socket-.201*cheek-.233*bridge;
      float keyHeight=sunLocal.z+.188;
      float plane=smoothstep(threshold-.097,threshold+.113,keyHeight);
      float jaw=smoothstep(-123.,-91.,p.y);
      float fringe=.33+.67*smoothstep(-13.,34.,p.y-.071*p.x+6.*sin(.121*p.x)+expression.w);
      float faceLight=mix(plane,bounceLight,.28)*(1.-.571*(fringe-.33))*(.726+.274*jaw);
      faceLight=mix(bounceLight*.66,faceLight,smoothstep(-3.,34.,p.z));
      vec3 f=mix(vec3(.551,.337,.353),vec3(1.019,.925,.866),faceLight);
      float noseTip=exp(-pow(abs((p.y+43.)/3.29),2.)-pow(abs((side-2.)/3.97),2.));
      float blush=cheek*(.243+.55*expression.x+.13*evening);
      vec3 skin=mix(inkColor,vec3(.99,.247,.159),blush*.236);
      coat=skin*f*(1.+rough*.126)*(1.-socket*.143);
      coat+=vec3(.093,.046,.012)*bridge*max(.0,nl)+noseTip*vec3(.237,.16,.085)*(.32+.68*faceLight);
      coat*=1.-.119*exp(-pow(abs((p.y+53.)/3.4),2.)-pow(abs(p.x/10.),2.));
      float bounce=exp(-pow(abs((p.y+28.)/4.),2.)-pow(abs((x-41.)/14.),2.));
      coat+=vec3(.06,.044,.017)*bounce*(.66+.34*faceLight);
      float lip=exp(-pow(abs((p.y+77.)/2.),2.)-pow(abs((x-4.)/7.),2.));
      coat+=vec3(.14,.079,.054)*lip*max(.0,nl);
      coat*=mix(vec3(.732,.513,.552),vec3(1.),smoothstep(-122.,-111.,p.y));
      coat+=vec3(.138,.066,.036)*pow(1.-facing,2.65)+edge*ochre*.177;
      // Sun freckles and light catching the raised cheek.
      vec2 q=vec2(x,p.y);
      float dust=exp(-dot(q-vec2(44.,-34.),q-vec2(44.,-34.))/.41)+exp(-dot(q-vec2(51.,-30.),q-vec2(51.,-30.))/.6);
      dust+=exp(-dot(q-vec2(37.,-36.),q-vec2(37.,-36.))/.57)+exp(-dot(q-vec2(56.,-37.),q-vec2(56.,-37.))/.48);
      coat*=1.-dust*.144*(.72+.25*sign(p.x));
    #elif defined(AMU_Skin)
      float shadow=1.-.37*smoothstep(1.602,1.679,basePoint.y);
      coat=inkColor*mix(vec3(.635,.417,.456),vec3(1.,.9,.817),bounceLight)*shadow*(1.+.19*rough);
    #elif defined(AMU_Iris)
      // The cap slides behind the eyelids. Use deformed height, not stretched UVs.
      float side=paintedUV.x>.5?1.:-1.;
      float s=clamp((paintedUV.x-(side==1.?.54:0.))/.46,.0,1.);
      float t=paintedUV.y;
      float y=(facePos.y-1.781)*1000.;
      vec2 look=eyeTravel;
      look.x-=side*(.47*expression.y);
      vec2 pp=vec2((s-.443)*side*44.,y+10.23)-look;
      vec2 A=pp/vec2(10.89,12.12);
      float R=length(A),ang=atan(A.y,A.x),aa=clamp(fwidth(R)*.72,.01,.135);
      float lid=smoothstep(.49,.977,t),corners=pow(abs(2.*s-1.),3.);
      vec3 shell=mix(vec3(.936,.836,.761),vec3(.399,.301,.315),.92*lid+.27*corners);
      shell*=mix(vec3(.812,.795,.924),vec3(1.),smoothstep(-.97,.17,nl));
      vec3 honey=mix(vec3(.044,.016,.017),vec3(.575,.186,.031),smoothstep(-.29,.84,-A.y));
      float threads=.785+.14*cos(ang*19.+1.6*R)+.09*cos(ang*39.+R)+.072*cos(ang*71.-1.7*R);
      honey+=vec3(.45,.261,.055)*exp(-pow(abs((R-.71)/.171),2.))*max(0.,-A.y)*threads;
      honey=mix(honey,vec3(.046,.016,.019),smoothstep(.794,.999,R));
      float pupil=.511+expression.z*.082;
      honey=mix(vec3(.013,.005,.014),honey,smoothstep(pupil-.066-aa,pupil+.018+aa,length(A*vec2(1.14,.954))));
      honey+=vec3(.053,.081,.115)*exp(-pow(abs((A.y-.345+.1*A.x)/.19),2.));
      vec3 finalEye=mix(honey,shell,smoothstep(.97-aa,1.+aa,R));
      finalEye*=vec3(1.,.953,.956)*(.792+.208*smoothstep(.0,.21,min(1.-t,t)));
      vec2 gleam=vec2(-.193+.168*keyView.x,.225+.066*keyView.y)-look*.014;
      float g1=1.-smoothstep(.111-aa,.167+aa,length((A-gleam)*vec2(1.,.896)));
      float g2=1.-smoothstep(.039-aa,.064+aa,length(A-gleam-vec2(.222,.078)));
      float g3=1.-smoothstep(.043-aa,.064+aa,length(A-vec2(.368,-.49)));
      float waterline=exp(-pow(abs((t-.056)/.037),2.))*exp(-pow(abs((s-.387)/.174),2.));
      coat=finalEye+vec3(1.,.953,.825)*(1.15*g1+.84*g2+.66*g3)*(1.-.79*lid);
      coat+=vec3(.193,.156,.11)*waterline;
    #elif defined(AMU_Lips)
      float opening=expression.y;
      float tooth=smoothstep(.498,.631,paintedUV.y)*(1.-smoothstep(.879,.965,paintedUV.y));
      float ends=abs(paintedUV.x-.5);
      float inside=smoothstep(.0,.26,paintedUV.y)*(1.-smoothstep(.36,.61,paintedUV.y));
      vec3 mouth=vec3(.072,.011,.017)+vec3(.137,.031,.038)*inside;
      coat=mix(mouth,vec3(.79,.62,.505),tooth*(1.-smoothstep(.285,.462,ends))*smoothstep(.19,.74,opening));
    #elif defined(AMU_Ink)
      coat=inkColor*vec3(.873,.777,.824);
    #elif defined(AMU_Hair)
      float u=paintedUV.x*6.283185, v0=paintedUV.y;
      float longitudinal=cos(u*13.+3.52*v0+sin(u*3.+v0*9.))*.65+sin(25.*u+8.*v0)*.35;
      float streak=pow(max(0.,cos(4.2*u+2.6*v0)),5.);
      float band=exp(-pow(abs((v0-.38-.062*sin(u*3.6+basePoint.x*51.)-.017*longitudinal)*11.),2.));
      vec3 shine=mix(vec3(.158,.098,.089),vec3(.208,.096,.064),evening);
      coat=inkColor*(.845+rough*.39+.088*longitudinal+.152*streak)*mix(vec3(.58,.57,.732),vec3(1.16,1.06,.965),bounceLight);
      coat+=shine*band*(.68+.182*longitudinal+.13*streak)*smoothstep(-.26,.91,nl);
      coat+=edge*ochre*.106;
    #elif defined(AMU_Strand)
      coat=inkColor*(.53+.47*bounceLight);
    #elif defined(AMU_Bronze) || defined(AMU_Gem)
      float spec=pow(max(.0,dot(normal,normalize(keyView+vec3(0.,0.,1.)))),31.);
      coat=inkColor*tonalRamp*(.72+.36*cos(14.*normal.y)+.31*bounceLight)+vec3(.97,.781,.464)*spec*.957+edge*ochre*.28;
      #ifdef AMU_Gem
      coat=inkColor*(.37+.83*smoothstep(-.29,.791,-normal.y))+vec3(.52,.96,.99)*spec+.118*edge;
      #endif
    #else
      float highlight=pow(1.-facing,2.);
      coat=coat*.92+outgoingLight*.076+inkColor*(.064*highlight);
      coat+=ochre*.132*edge;
    #endif
    #if defined(AMU_Hair) || defined(AMU_Face) || defined(AMU_Strand)
    float brimMask=smoothstep(1.757,1.842,basePoint.y+.103*basePoint.x+.011*sunLocal.z);
    coat*=mix(vec3(1.),vec3(.534,.588,.782),brimShade*brimMask);
    #endif
    outgoingLight=coat*mix(vec3(1.),vec3(.966,.706,.657),evening);
    #if !defined(AMU_Iris) && !defined(AMU_Ink)
    outgoingLight+=ochre*edge*(.177+.314*evening);
    #endif
    #include <opaque_fragment>`)
  };
  dyes.set(name,m);return m
 }
 for(const node of file.nodes)if(node.mesh!==undefined){
  const mesh=file.meshes[node.mesh];
  for(const src of mesh.primitives){
   const g=new T.BufferGeometry(),A=src.attributes;
   for(const [to,from] of Object.entries({position:'POSITION',normal:'NORMAL',uv:'TEXCOORD_0',color:'COLOR_0',skinIndex:'JOINTS_0',skinWeight:'WEIGHTS_0'}))g.setAttribute(to,attribute(A[from]));
   g.setIndex(attribute(src.indices));
   
   if(src.targets){
    const P=g.attributes.position.array;
    for(let j=0;j<P.length;j+=3){
     const x=P[j],y=P[j+1],z=P[j+2],X=abs(x);
     const front=clamp((z-.054)/.042,0,1),cheek=front*Math.exp(-(((y-1.735)/.032)**2));
     const jaw=front*Math.exp(-(((y-1.689)/.029)**2));
     const lid=front*clamp((.079-X)/.017,0,1)*clamp((X-.001)/.014,0,1)*Math.exp(-(((y-1.772)/.024)**2));
     P[j]=x*(1+.021*cheek-.058*jaw)+.046*(x-.035*Math.sign(x))*lid;
     P[j+1]=y+(y-1.772)*.093*lid+front*.0016*Math.exp(-(((y-1.709)/.014)**2))*clamp(X/.021,0,1);
     P[j+2]=z+.00136*cheek-.0024*front*Math.exp(-(((y-1.741)/.018)**2+(x/.012)**2));
    }
    movable.push(facialMesh(g,src,mesh))
   }
   const material=file.materials[src.material].name;
   const o=new T.SkinnedMesh(g,paint(material));o.name=node.name;parent.add(o);
   o.bind(bones,new T.Matrix4());o.castShadow=material!=='Iris'&&material!=='Ink';o.receiveShadow=!['Iris','Ink','Skin','Hair','Face'].includes(material);
   o.frustumCulled=false;

  }
 }
 parent.rotation.y=PI+.32;
 const body=links.Root,head=links.Head;
 const orient=new T.Quaternion();
 // The eyes acquire a target before the head turns. A greeting and a memory
 // have separate timing for the brows, lid closure, cheek volume and lips.
 let recallAt=-40,hoverAt=-40,hoverStart=-40,focusX=0,focusY=0;
 function remember(t){recallAt=t}
 function glance(x,y,t){
  const cold=t-hoverAt>1.82;if(cold)hoverStart=t;
  const w=cold?1:clamp((t-hoverAt)*19,.085,.93);
  focusX=mix(focusX,clamp(x,-1,1),w);focusY=mix(focusY,clamp(y,-1,1),w);hoverAt=t
 }
 function wind(t,run){
  const wave=sin(phase),chest=links.Chest;
  chest.rotation.y=-.093*run*wave+.019*sin(t*1.39);chest.rotation.x=run*.065+.012*sin(2.78*t);
  links.Neck.rotation.x=-.028-run*.131;
  const still=1-run,context=portrait?1:0;
  const b=t%16.37;
  const step=(a,c,x)=>{let k=clamp((x-a)/(c-a),0,1);return k*k*(3-2*k)};
  const pulse=(x,a,c,d,e)=>step(a,c,x)*(1-step(d,e,x));
  const blinkAt=(x,at,span=1)=>pulse((x-at)/span,-.089,-.016,.03,.152);
  const note=max(toll,recallAt),since=portrait&&greetAt>=note?t-greetAt:100;
  const ago=note>(portrait?greetAt:-50)?t-note:100;
  const listening=pulse(ago,.01,.203,.504,1.041),memory=pulse(ago,.732,1.61,3.21,4.85);
  const linger=pulse(ago,3.41,4.53,5.44,6.98),little=pulse(b,7.71,8.716,9.436,10.684);
  const notice=pulse(since,.032,.188,.245,.542);
  const greet=pulse(since,.092,.507,2.638,3.663);
  const happy=pulse(since,.379,.961,1.914,3.35),nod=pulse(since,.19,.475,.526,.935);
  const attention=max(greet,notice,listening,memory,linger);
  const calm=still*(1-attention);
  const wistful=still*memory+.765*little*calm;
  const hello=still*(.84*happy+.42*linger);
  const lift=still*max(notice,listening);
  const hand=context*step(0,.127,t-hoverStart)*(1-step(.81,1.81,t-hoverAt))*(1-attention);
  const seeking=hand*step(.107,.399,t-hoverStart);
  const distant=calm*pulse(b,1.27,1.94,4.38,5.205);
  const mirth=hello+.31*calm*(.47+.53*cos(.952*t))*(1-little);
  const follow=still*context*(greet+.288*linger+.345*seeking);
  const turn=sin(turnHead);

  const shift=pulse(b,1.121,1.22,4.192,4.328)-.61*pulse(b,5.58,5.689,6.993,7.114)+.54*pulse(b,11.49,11.592,12.814,12.912);
  const see=pulse(since,.016,.132,2.697,3.159);
  const focus=clamp(see+.879*hand+.29*linger,0,1)*context;
  const automatic=max(blinkAt(b,3.17),blinkAt(b,6.8,.88),blinkAt(b,7.131,.83),blinkAt(b,10.094,1.32),blinkAt(b,14.593));
  const glanceDown=pulse(ago,.837,1.169,2.851,3.847);
  const blink=max(automatic*(1-attention),blinkAt(since,.412),blinkAt(since,2.81),blinkAt(ago,.863,1.29),blinkAt(ago,3.702,1.64));
  const gazeX=clamp((1-focus)*(.211*sin(1.7*t)+.311*Math.tanh(12*sin(3.7*t))+2.62*turn*context)
    +2.94*shift*calm+focus*(turn*(8.55-2.44*greet)+focusX*5.19*hand)
    -4.18*listening-2.56*glanceDown+1.88*little*calm,-6.6,6.6);
  const pitch=portrait?(typeof tiltHead==='number'?tiltHead:typeof tilt==='number'?tilt:0):0;
  const gazeY=clamp(.271*sin(t*1.89)+.23*Math.tanh(7*cos(2.212*t))+(.57+.876*shift)*calm
      +lift*1.53-(4.84*glanceDown+3.85*little*calm)+focus*(.73+pitch*11+focusY*5.48*hand+1.33*nod),-5.6,4.61);
  eyeTravel.value.set(gazeX,gazeY);
  head.rotation.z=.019*sin(t*.971)+.017*run*cos(phase)+.037*hello-.068*wistful+.053*lift;
  head.rotation.x=.047+.016*sin(1.64*t)-.063*lift+.119*nod+.163*wistful-.017*hello-.014*distant-.061*follow*pitch-.05*seeking*focusY;
  head.rotation.y+=turn*(.185*context+.42*follow)+.114*run*wave+.145*distant-.152*listening-.068*wistful+.087*seeking*focusX;
  links.Neck.rotation.y=.094*follow*turn-.06*wistful;
  links.Neck.rotation.z=.019*hello;
  chest.rotation.x+=.017*nod+.034*wistful;
  const grin=pulse(since,.669,.993,1.35,1.852)*still;
  const open=1-blink;
  for(const j of [-1,1]){
   const suf=j===1?'.L':'.R';
   const squash=clamp(.082+.13*distant+.334*hello+.239*wistful+.43*run+.039*j*sin(t),0,.77);
   const set=(key,x)=>acting[key+suf]=clamp(x,0,1);
   set('Blink',blink);
   set('LookUp',open*max(0,gazeY)/5.28);
   set('LookDown',open*max(0,-gazeY)/6.13);
   set('LidRaise',open*(.54*lift+.075*(1-attention)+.063*hand));
   set('LidTighten',open*squash);
   set('BrowInnerUp',(.416-.039*j)*lift+(.891+.077*j)*wistful+.14*hello+.137*calm+.14*hand);
   set('BrowOuterUp',(.34+.163*j)*lift+(.187+.141*j)*hello+.118*distant);
   set('BrowDown',.57*run+.141*blink*(1-.08*j)+.059*distant+.127*calm);
   set('BrowKnit',.411*run+.381*wistful+.073*distant);
   set('CheekLift',mirth*(.94+j*.064)+.08*run);
   set('NoseSneer',(.161+.058*j)*grin+.081*run);
   set('Smile',(.824+j*.091)*mirth+.029*j*happy);
   set('Stretch',.153*grin+.247*run);
   set('Frown',(.559-.057*j)*wistful+.089*run);
   set('Dimple',(.263+.113*j)*mirth+.082*distant);
   set('LowerLipDown',.114*lift+.13*grin);
  }
  acting.LipsPart=clamp(.014+.357*lift+.497*grin+.129*linger+.335*run+.246*distant,0,1);
  acting.JawOpen=.165*lift+.182*grin+.132*run+.066*linger;
  acting.MouthRound=.12*lift+.042*distant;
  acting.LipPress=.436*wistful+.176*calm*(1-distant);
  acting.Pucker=.146*wistful+.066*lift;
  acting.ChinUp=.336*wistful+.13*run;
  acting.MouthLeft=.193*hello+.089*calm;
  acting.MouthRight=.147*wistful;
  expression.value.set(mirth,grin+.35*lift,.76*sunset+.19*lift+.18*hello,2.71*sin(2.41*t));
  for(const apply of movable)apply(acting);
  links.Fringe.rotation.x=.028*sin(2.41*t)+.05*run*wave;links.Fringe.rotation.z=.026*sin(3*t+.2)+.018*run;
  links.Chime.rotation.z=.16*sin(4*t)+.08+.31*run*wave;
  links.Chime.rotation.x=.22*nod+.15*sin(t*3.21)+run*.17*cos(phase);
  links.Satchel.rotation.x=.035*sin(3.2*t)+run*.082*sin(2*phase);
  for(let i=0;i<5;i++){
   let b=links['Mantle'+i],m=sin(t*3.32-i*.7);
   b.rotation.x=run*.045+.035*m;b.rotation.y=.028*cos(t*3-i*.88);
   for(let j=0;j<2;j++){
    const l=links['Wind'+j+'_'+i];
    l.rotation.x=.096*sin(3.44*t-i*1.386+j)+.028*run;l.rotation.y=.071*cos(3*t-i*.822+j);
    l.rotation.z=.045*sin(3.18*t-i*1.26)
   }
  }
 }
 function illuminate(){
  paper.value=pigment;day.value=sunset;
  key.value.copy(portrait?softbox.position:sun.position).normalize();
  head.getWorldQuaternion(orient);sunLocal.value.copy(key.value).applyQuaternion(orient.invert())
 }
 const limbs=a=>['.R','.L'].map(k=>links[a+k]);
 return {parent,body,head,links,wind,illuminate,glance,remember,eyeTravel,expression,sunLocal,legs:limbs('Leg'),shins:limbs('Shin'),feet:limbs('Foot'),arms:limbs('Arm'),fore:limbs('Elbow')}
}
const amu=await dressAmu(),hero=amu.parent;
// C · the folded travelling hat. A loft along a curved spine carries the tip
// into a downward fold. The brim is lined, so it also reads from below.
function travelHat(){
 const root=group(amu.head,0,.154,.006),felt=group(root),gold=0xffc054;
 const brim=(q,a,side=0)=>{
  const r=(.132+.120*q)*(1+.018*cos(3*a+.2)+.013*sin(5*a)*q);
  return [r*sin(a)-.009*q,.012+.016*cos(a)-.009*sin(a)+q*(.024*sin(2*a-.8)-.038+.034*cos(a)+.015*cos(3*a+.1))+.024*q*q*q+side,
   r*1.075*cos(a)+.004*q]
 };
 const turn=f=>span(72,s=>f(s*tau));
 const brimSheet=(a,b,offset,dye)=>surf(felt,span(7,t=>turn(x=>brim(mix(a,b,t),x,offset))),dye);
 brimSheet(.025,1,0,0x343463);brimSheet(1,0,-.007,0x282448);
 surf(felt,[turn(a=>brim(1,a)),turn(a=>brim(1,a,-.007))],0x262249);
 brimSheet(.909,.927,.0006,0xf2ad48);
 tube(felt,turn(a=>brim(.992,a,-.001)),.0019,0x9e6945,'paint',96,5);
 const spine=new T.CatmullRomCurve3([[0,0,0],[.012,.088,-.013],[.027,.156,-.031],[.018,.212,-.045],[-.053,.252,-.049],[-.136,.233,-.025],[-.206,.174,.012],[-.255,.141,.035],[-.264,.103,.056]].map(p=>v(...p)));
 const widths=[.154,.131,.106,.084,.068,.053,.035,.018,.005];
 function row(t,extra=0){
  const O=spine.getPoint(t),Y=spine.getTangent(t),X=Y.clone().cross(v(0,0,1)).normalize(),Z=X.clone().cross(Y).normalize();
  const n=min(7,Math.floor(t*8)),w=mix(widths[n],widths[n+1],t*8-n)+extra;
  return turn(a=>{
   const k=w*(1+.039*cos(5*a+3*t)+.022*cos(8*a-8*t)+.016*sin(7*a)+.033*cos(t*42+2*a)+.025*sin(24*t+3*sin(a-.4)));
   const pt=O.clone().addScaledVector(X,sin(a)*k).addScaledVector(Z,cos(a)*k*(1+.065*(1-t))).addScaledVector(Y,(.018*cos(a)-.006*sin(a))*Math.exp(-10*t));
   if(t<.145){
    const z=t/.145;
    const lip=brim(clamp((k-.132)/.120,0,.35),a)[1];
    pt.y=mix(lip+.001+O.y,pt.y,z*z*(3-2*z))
   }
   return pt.toArray()
  })
 }
 const lining=turn(a=>[.077*sin(a),.001+.013*cos(a),.085*cos(a)]);
 surf(felt,[turn(a=>brim(0,a,-.007)),lining],0x231f41);
 surf(felt,[row(.019,-.005),turn(a=>brim(.009,a,-.004))],0x31264b);
 const crown=surf(felt,span(64,t=>row(1-t)),0x414174);
 crown.userData.weave=(i,u,w)=>{
  const a=u*tau,fold=cos(w*42+2*a),sheen=cos(5*a+3*w);
  const grain=.078*sin(21*a+6*w)+.047*sin(37*a+34*w);
  return .92+.22*fold+.11*sheen+grain+.3*max(0,sin(8*a-8*w))**7
 };
 const strip=(a,b,d,y)=>surf(felt,span(6,t=>row(mix(b,a,t),d+.0018*sin(PI*t))),y);
 strip(.019,.104,.005,0xd58a31);strip(.033,.094,.0066,0xffb733);
 strip(.094,.102,.0065,0xffdd81);strip(.024,.031,.0067,0x945327);
 const clasp=group(felt,...row(.046,.009)[12],PI/3);
 for(let j=-3;j<=3;j++){
  const a=.259*j;const rib=ball(clasp,.012*sin(a),.012*cos(a),.004,.0031,.010,.0034,0xffdf8d,'metal');rib.rotation.z=-a
 }
 ball(clasp,0,0,.006,.005,.005,.004,0x40c4c4,'metal');
 batch(felt);
 const chime=group(root,-.264,.105,.056);
 tube(chime,[[0,.005,0],[0,-.011,.002],[0,-.023,.004]],.0024,0x67383a);
 ball(chime,0,-.018,.003,.006,.007,.006,gold,'metal');
 lathe(chime,0,-.019,.004,[[0,0],[.009,-.002],[.016,-.008],[.019,-.025],[.024,-.035],[.024,-.039],[.02,-.039],[.014,-.033],[0,-.028]].reverse(),0xd59036,'metal',32);
 ring(chime,0,-.052,.004,.021,.0024,0xffd375,'metal');
 ball(chime,0,-.059,.004,.007,.007,.007,0x724729,'metal');batch(chime);
 const mark=o=>{if(o.isMesh)o.userData.cap=true};root.traverse(mark);
 animate(t=>{
  root.rotation.z=-.033+.013*sin(t*1.71)+vel*.035*sin(phase+.45);
  root.rotation.x=-.023+.011*sin(t*2.81)+vel*.017*cos(phase*2);
  chime.rotation.z=-.19+.128*sin(t*3.2)+.43*vel*sin(phase-.58)+.49*sin((t-toll)*8)*Math.exp(-1.66*max(0,t-toll));
  chime.rotation.x=.16*sin(t*2.3)+.32*vel*cos(phase)
 });
 return root
}
const cap=travelHat();
function toggleHat(){
 cap.visible=!cap.visible;brimShade.value=Number(cap.visible);$('hat').setAttribute('aria-pressed',String(cap.visible));
 $('hat').title=cap.visible?'摘帽（B）':'戴帽（B）';$('hat').setAttribute('aria-label',$('hat').title);
 if(portrait)framing=cap.visible?.735:.483
}
$('hat').onclick=toggleHat;

// Keep the first edition's garden planting seed independent of future costume edits.
seed=3304561292;
// Old port. Screen axes are diagonal to the lanes. The bakery spans the rear lane.
function stonework(g,x,y,z,w,h,d,tone=0xf9eee2){
 let b=block(g,x,y,z,w,h,d,tone);
}
function tiles(g,x,y,z,w,d,r,blue=0){
 let top=group(g,x,y,z),half=d/2,nx=Math.max(3,Math.round(w/.375)),nz=Math.max(2,Math.round(half/.39)),sw=w/nx;
 for(let j of [-1,1]){
  let face=group(top,0,0,0,j<0?PI:0);
  let at=t=>r*(1-t)-sin(PI*t)*.084;
  for(let k=0;k<nz;k++){
   let z0=k*half/nz,z1=(k+1)*half/nz,dy=at(k/nz)-at((k+1)/nz);
   let strip=rail(face,0,at(k/nz)-dy/2-.076,(z0+z1)/2,w-.07,.138,hypot(z1-z0,dy)+.014,0x9a8786);strip.rotation.x=atan2(dy,z1-z0);
   for(let i=0;i<nx;i++){
    let x0=(i-nx*.5)*sw+.005;
    let shade=pick(blue?[0x415977,0x405375,0x3f5272,0x3e4771,0x3e4b72,0x4e6869]:[0x668b78,0x659286,0x528e85,0x61867c,0x718f79,0x537977,0x789885]);
    let warp=rand(.055,.105),ex=rand(.022,.093);
    const path=(t,u)=>[x0+sw*u,at((k+t)/nz)+warp*sin(PI*u)-t*.012+.097+.014*sin(i*61+k*22+t*1.75+u*2.966),z0+(z1-z0)*t+t*ex+.012*t*sin(u*PI)];
    const dark=c(shade).multiplyScalar(.31).getHex();
    const front=span(5,u=>path(1,u)),back=span(5,u=>path(0,u).map((q,k)=>q-(k===1?.051:0)));
    surf(face,[back,front],shade);
    surf(face,[front,front.map(([x,y,z])=>[x,y-.074,z-.012])],dark);
    for(let side of [0,5])surf(face,[[back[side],front[side]],[back[side].map((v,i)=>v-(i===1?.06:0)),front[side].map((v,i)=>v-(i===1?.06:0))]],dark);
    tube(face,front,.009,pick([0xb18e66,0xac9567,0x9c9367]),'paint',6,4)
   }
  }
  for(let a of [-1,1])tube(face,span(6,t=>[a*(w/2-.021),at(t)-.06,t*half]),.067,0xb58b68,'oak',6,7);
 }
 beam(top,[-w*.5-.044,r+.02,0],[w*.5+.044,r+.02,0],.114,.121,0xce9e6f,'oak',true)
}
function archLight(g,x,y,z,s){
 let o=group(g,x,y,z);o.scale.setScalar(s);
 box(o,0,0,.01,.705,.615,.09,0x603d2d);
 ball(o,0,.29,.015,.355,.325,.042,0x593325);
 box(o,0,.02,.061,.54,.49,.027,0xe99a49,'glow');ball(o,0,.243,.065,.269,.275,.022,0xe2994d,'glow');
 for(let j of [-1,1])rail(o,j*.304,-.036,.122,.078,.61,.088,oak);
 tube(o,span(12,u=>[.305*cos(PI*u),.244+.305*sin(PI*u),.114]),.054,oak,'oak',14,7);
 rail(o,0,.24,.117,.65,.06,.064,oak);rail(o,0,.104,.127,.054,.813,.063,oak);rail(o,0,-.35,.122,.86,.088,.261)
}
function bougain(p,x,y,z,size=1,red=true){
 let g=group(p,x,y,z);g.scale.setScalar(size);
 const colors=[0x5c7838,0x979d33,0xc4a749,0x697b37,0x465932,0x314931,0x889f31,0xada049];
 for(let j=0;j<23;j++){
  let theta=j*2.408,r=sqrt(rnd())*.378,xx=r*cos(theta),zz=r*sin(theta),yy=.129-r*.37+rand(-.084,.127);
  let a=shape(g,blade,xx,yy,zz,pick(colors),'paint',.177,.114,.122);a.rotation.set(rand(-.72,.5),-theta,rand(-.57,.63));
  if(red&&j<8){
   let f=group(g,xx,yy+.092,zz,theta);f.rotation.x=.572;
   for(let k=0;k<4;k++){
    let t=k*PI*.5,bl=shape(f,blade,.074*sin(t),.023,.074*cos(t),pick([0xd52941,0xf74b4f,0xed4850,0xb61037,0xdd2a51]),'paint',.093,.079,.079);
    bl.rotation.set(.02,t-PI/2,.21);
   }
   ball(f,0,.039,0,.022,.029,.024,0xffcd58)
  }
 }
}
function grow(g,x,y,z,n,scale=1,red=true){
 for(let i=0;i<n;i++)bougain(g,x+.292*i,y+.159*sin(i*1.7),z+.075*sin(i*1.16),scale*rand(.7,1.14),red&&i%3!==0)
}
function archGate(){
 const g=group(scene,-3.88,0,-5.41,PI/4);
 for(let i of [-1,1]){
  const dx=i<0?1.05:2.56;
  block(g,i*(.857+dx*.5),1.777,-.919,dx,3.57,2.44,0xfff8fb);if(i>0){let side=group(g,3.42,0,-1,PI/2);archLight(side,0,1.93,.014,1.12);grow(side,-.544,.26,.382,5,.671,false)}
  for(let j=0;j<5;j++)block(g,i*.965,.153+j*.304,.046,.271,.299,.834,0xd8c8bc);
  rail(g,i*1.125,2.922,.357,.144,1.274,.139,aged)
 }
 for(let j=0;j<17;j++){
  let t=(j+.5)*PI/17,a=box(g,.967*cos(t),1.49+.956*sin(t),.096,.263,.181,.764,0xd6c4b2,'plaster');a.rotation.z=t;
 }
 const archrow=z=>span(26,t=>[.88*cos(t*PI),1.484+.88*sin(t*PI),z]);
 let f=archrow(.278),b=archrow(-2.14);
 for(let row of [f,b])surf(g,[row,row.map(q=>[q[0],3.55,q[2]])],0xfff7f4,'plaster');
 surf(g,[f,b],0xd5c0a3,'plaster');block(g,0,3.532,-.92,1.89,.15,2.45);
 rail(g,.69,2.459,.336,3.96,.132,.166,aged);archLight(g,.054,3.04,.309,.98);
 let bakeryBay=group(g,2.161,1.049,.303);bakery(bakeryBay,0,0,2.51);bakeryBay.scale.set(.619,.611,.58);
 for(let j of [-1,1]){
  rail(g,2.18+.873*j,2.394,.37,.099,1.199,.14,oak);
  beam(g,[2.175+.81*j,2.27,.374],[2.17+.78*j,2.898,.85],.12,.104);
 }
 tiles(g,.735,3.517,-.887,5.846,3.441,.79);
 rail(g,2.169,2.931,.594,2.672,.106,.603);
 const eaves=group(g,2.179,3.11,.431);eaves.rotation.y=PI/2;tiles(eaves,0,0,0,1.36,2.65,.446);
 grow(g,-1.836,2.224,.433,3,.917);grow(g,2.98,1.26,.353,3,.761,false);
 // Tie the hanging vines to the stone with woody leaders.
 for(let sign of [-1,1]){
  const x=sign>0?3.237:-1.66;
  tube(g,[[x,.018,.423],[x+.068,.61,.411],[x-.022,.955,.424],[x+.047,1.28,.395],[x-.084,sign>0?1.294:2.126,.372]],.038,0x745633,'oak');
  const old=seed;
  for(let i=0;i<7;i++)bougain(g,x+.096*sin(i*1.78),.081+.219*i,.436,.555+.064*cos(2*i),false);
  seed=old
 }
 for(let i=0;i<4;i++){
  block(g,3.244,.17+i*.337,.33,.35,.319,.208,0xeddfce);
  block(g,3.388,.167+i*.337,.062,.204,.329,.483,0xe2cebb);
 }
 shade(g,2.117,.001,.364,4.31,1.43);shade(g,-1.299,.001,.323,1.68,1.22);
 shade(g,3.45,.002,-.814,1.54,3.83);shade(g,3.38,.001,.232,1.92,1.69);
 for(let i=0;i<6;i++)bougain(g,-1.645-.093*sin(i),2.39-.281*i,.41,.788,i===1||i===3);
 bougain(g,1.01,.186,.641,.818,false);grow(g,-1.831,.17,.61,3,.68,false);
 shade(g,0,0,-.764,3.433,5.112);shade(g,0,.002,-.919,2.524,4.028);lamp(g,-.733,1.466,-1.86,.67);
 batch(g);cover(g,-3.902,-5.51,3.051,3.17,0,4.36);
 // Colliders follow the diagonal shop walls, leaving the full arch usable.
 for(let i of [-1,1])for(let j=0;j<(i<0?4:9);j++)for(let k=0;k<7;k++){
  let a=g.localToWorld(v(i*(1.06+.293*j),0,.207-.35*k));stop(a.x,a.z,.256,.265)
 }
}
archGate();
const west=group(scene,-4.925,0,2.643,PI/2);
block(west,0,2,-1.986,4.963,4.04,4.032,0xfff9f5);
tiles(west,0,3.933,-2,5.454,5.02,1.134);
archLight(west,1.58,3.239,.018,.97);archLight(west,-.76,3.239,.028,.95);
door(west,.134,0,.033,0x75452c);
for(let i of [-1,1])rail(west,i*1.016,1.19,.052,.111,2.39,.161,aged);
const porch=group(west,0,2.746,.029);
porch.rotation.y=PI/2;tiles(porch,0,0,0,1.544,4.81,.36,1);
for(let j of [-1,1])beam(west,[j*1.932,2.163,.07],[j*1.932,2.686,.642],.13,.118);
awning(west,.187,2.272,.127,2.254,'fish');
const netG=group(west,-1.414,1.31,.426);netG.rotation.z=.086;
for(let k=0;k<10;k++){
 let y=.77-k*.142,x=k*.131-.58;
 tube(netG,span(11,t=>[1.184*t-.583,y-.336*sin(PI*t),.184*sin(PI*t)]),.012,0xdeb77b,'paint',10,5);
 tube(netG,span(9,t=>[x-.121*t,.77-1.33*t-.336*sin(k/9*PI),.184*sin(k/9*PI)+sin(t*PI)*.058]),.01,0xf3d394,'paint',9,4)
}
for(let i=0;i<6;i++)ball(netG,i*.235-.595,.763-.336*sin(PI*i/5),.141*sin(PI*i/5),.067,.094,.066,0xc1814e);
barrel(west,1.484,0,.658,.903);pot(west,2.12,0,.56,1.379,0x85b79c,false);
rail(west,2.18,2.72,.609,.089,.085,1.336);lamp(west,2.178,2,1.155,1.21);
halo(west,2.2,.06,1,2.482,true);shade(west,0,.001,.12,5.588,2.221);grow(west,1.5,.108,.891,3,.567,false);
grow(west,-1.83,3.04,.533,10,.94);grow(west,-1.38,4.163,.377,6,1.3);
batch(west);cover(west,-6.876,2.643,4.498,5.312,0,5.2);stop(-6.878,2.643,4.13,5.005);
stop(-4.327,.851,.688,1.336);stop(-4.45,4,.62,1.209);
const south=group(scene,1.71,0,9.775);
block(south,0,1.73,0,5.561,3.46,4.052,0xeaded2);
for(let i of [-1,1])surf(south,[[[2.78*i,3.395,-2.032],[2.78*i,3.395,2.032]],[[2.78*i,5.318,0],[2.78*i,5.318,0]]],0xd8c1ae,'plaster');
rail(south,0,3.612,-2.054,5.713,.232,.221,oak);
archLight(south,1.51,2.489,-2.146,1);
for(let x of [1.432,1.952,2.656])for(let j=0;j<4;j++)bougain(south,x+.24*sin(1.97*j),3.107+.306*j,-2.367,.971,j%3!==0);

tiles(south,.173,3.49,0,6.57,5.16,1.85,1);
grow(south,-.288,3.724,-2.42,13,1.233);grow(south,.113,3.497,-2.67,11,1.309);
for(let j=0;j<6;j++)bougain(south,2.965,3.244-j*.27,-2.175,.921,j%2===0);
for(let i=0;i<26;i++){
 const x=2.72+i%6*.229,y=3.789-Math.floor(i/6)*.247;
 bougain(south,x,y,-2.56+.127*sin(i),1.474,i%4!==0)
}
for(let j=0;j<6;j++){
 let y=3.549-j*.412;rail(south,2.793,y,-1.21,.11,.059,1.747,0x9f754c);
 for(let i=0;i<4;i++)bougain(south,2.946+.139*sin(i+2*j),y-.069*cos(i*2),-2.1+.292*i,.896+i*.062,j%3!==1&&i<2)
}
batch(south);cover(south,1.71,9.76,6.19,5.17,0,4.63);stop(1.71,9.76,5.56,4.06);

// The fishing lane runs under the bakehouse and comes out beside the second staircase.
const coastX=z=>z< -2.49?3.17:min(7.66,3.17+.474*(z+2.49)+.127*(z+2.49)**2);
const boardwalkEdge=span(111,t=>{let z=-4.26+t*15.26;return [coastX(z),0,z]});
F(-.72,3.37,16.76,15.26,(a,b)=>a<=coastX(b)?0:-10,'quay');
const shore=surf(land,boardwalkEdge.map(([x,y,z])=>[[-9.1,0,z],[x,0,z]]),0xfff9f3,'stone');
let p0=shore.geometry.attributes.position;
for(let i=0;i<p0.count;i++){let x=p0.getX(i),z=p0.getZ(i);shore.geometry.attributes.uv.setXY(i,(.918*x+.39*z)/5.73,(.39*x-.918*z)/5.59)}
surf(land,[boardwalkEdge,boardwalkEdge.map(([a,,b])=>[a,-.826,b])],0xb5a194,'plaster');
for(let i=0;i<25;i++){
 let z0=-4.25+i*.61,z1=z0+.61,a=coastX(z0),b=coastX(z1),cx=(a+b)/2,cz=z0+.305,d=hypot(b-a,.61);
 const edge=group(land,cx,0,cz,atan2(b-a,.61));
 block(edge,0,-.17,0,.414,.337,d+.006,0xe1cebc);
 block(edge,0,-.514,0,.43,.35,d+.003,0xc1b9b4);
 if(i>0&&i<13){
  block(edge,0,.126,0,.337,.291,d+.01,pick([0xf3e3cf,0xf7e7d1,0xfff5da]));
  block(edge,0,.335,0,.371,.142,d+.005,0xf7e6d3);
  stop(cx,cz,.34,.49);
  if(i===6){
    cone(edge,-.094,.316,.091,.139,.163,1.042,0xdcaa7e,'oak',13);
    for(let j=0;j<5;j++)ring(edge,-.094,.345+j*.041,.091,.168,.027,0xd0a570,'paint',14)
  }
 }
}
plaza(-9.1,1.118,-5.14,-4.26);
plaza(-9.1,-2.765,-15.85,-5.14);plaza(-2.765,-1.521,-15.85,-9.52);
plaza(-2.765,-1.016,-9.52,-5.14);
plaza(-16,-9.1,-15.85,10.9,2.17);
plaza(-9.11,-5.89,-8.1,-4.09,2.17);
plaza(-9.11,-7.24,.069,10.9,2.17);
seawall(1.116,-5.13,-2.14,0);seawall(-1.022,-5.13,0,-4.381);
seawall(-1.508,-9.52,0,-6.33);seawall(-1.517,-15.85,-7.53,0);
seawall(7.65,11,-16.75,0);
seawall(-9.08,-15.85,0,3.2,2.17);seawall(-9.08,-9.94,0,1.84,2.17);
seawall(-5.889,-8.1,0,4.01,2.17);seawall(-5.89,-8.1,-3.21,0,2.17);
seawall(-7.232,.069,0,10.83,2.17);
stairs(-6.796,-11.318,2.812,4.61,14,2.17,true);
for(let j=0;j<15;j++){
 let t=j/15,h=2.17*(j+1)/15,x=-4.373-(j+.5)*4.73/15,z=-1.97-1.088*t*t,w=3.185;
 
 block(land,x,h/2-.13,z,.32,h+.257,w+.28,0xe9d3c8);
 box(land,x,h-.043,z,.35,.087,w+.17,0xfff4e8,'plaster');
 for(let s of [-1,1]){
  let zz=z+s*(w/2+.176);
  block(land,x,.5*h+.117,zz,.346,h+.495,.354,0xe6d6c4);
  box(land,x,h+.386,zz,.358,.122,.378,0xfff6e7,'plaster').rotation.z=-.371;
  if(j%3===2)bougain(land,x,h+.387,zz,.63,j>8&&s<0)
 }
 F(x,z,.329,w+.058,(a,b)=>clamp((-4.373-a)/4.73,0,1)*2.17,'steps')
}

for(let [x,z,y] of [[-.84,-4.21,0],[-1.274,-5.326,0],[-4.132,-3.811,0],[-4.126,-.378,0],[2.996,-4.244,0],[-1.684,-9.512,0]]){
 block(land,x,y+.221,z,.471,.546,.51,0xdac7b6);
 if(z< -4){for(let j=0;j<3;j++)bougain(land,x-.318+.193*j,y+.166+.025*j,z+.193,.61,false)}
}
function backStreet(){
 for(let [x,y,z,w,d,h,a,style] of [[-12.819,2.17,-1.062,5.58,3.09,3.31,PI/2,'plain'],[-12.683,2.17,-7.504,4.31,3.54,3.63,PI/2,'plain'],[-12.971,2.17,-13.155,4.89,4.11,3.42,PI/2,'fish'],[-11.168,2.17,5.812,4.11,4.284,4.06,0,'plain'],[-6.65,0,8.75,4.595,3.87,3.41,PI,'plain'],[-5.774,0,-15.605,4.025,3.6,3.5,0,'plain']])cottage(x,y,z,w,d,h,a,style);
 for(const [x,z,y,s] of [[-7.962,-13.604,0,.8],[-13.226,8.941,2.17,1.21],[-7.29,5.312,2.17,.48],[-11.8,2.43,2.17,.65],[-14.411,-10.56,2.17,1.043],[-7.262,-6.635,2.17,.72],[-4.094,-13.21,0,.39],[6.836,8.95,0,.7]]){
  let a=group(scene,x,y,z);tree(a,0,0,0,s);batch(a);cover(a,x,z,3.6*s,3.6*s,y,y+4.64*s);stop(x,z,.54,.54)
 }
 for(let j=0;j<14;j++){
  const z=-6.22-.227*j;
  bougain(land,-5.763,.14+rand(-.064,.091),z,.735,j%3===1);
  shade(land,-5.733,.001,z,.724,.776)
 }
 barrel(land,-1.885,0,-10.722,.8);stop(-1.885,-10.722,.529,.499);
 barrel(land,-2.499,0,-10.352,.613);stop(-2.499,-10.352,.4,.4);
}
backStreet();
const frame=group(scene,-.096,0,-4.441,.397);
for(let j of [-1,1]){
 const pts=[[.748*j,0,0],[.764*j,.576,.056],[.883*j,1.141,.009],[.808*j,1.791,0],[.58*j,2.216,.016],[.246*j,2.413,0],[0,2.444,.003]];
 tube(frame,pts,.159,0xf2ca9c,'oak',22,10);
 tube(frame,pts.map(([x,y,z])=>[x-.047*j,y,z+.119]),.035,0xd1a06f,'oak',17,6);
 for(let i=0;i<3;i++)tube(frame,pts.map(([x,y,z])=>[x+(.071*i-.065)*j,y,z+.147]),.009,i===1?0x704432:0xbb8152,'paint',16,4);
 beam(frame,[j*.756,2.007,0],[j*1.06,2.204,0],.129,.14,oak);
 stop(-.096+.748*j*cos(.397),-4.441-.748*j*sin(.397),.343,.345)
}
const bellTop=group(frame,0,2.406,0,PI/2);tiles(bellTop,0,0,0,.958,2.514,.68);
rail(frame,0,2.481,0,.19,.457,.152,aged);
shade(frame,0,0,0,2.49,.938);
for(let x of [-.769,.791])shade(frame,x,.002,0,.982,.834);
for(let i=0;i<5;i++){bougain(land,-1.682+i*.227,.183,-4.824,.809,false)}
for(let [x,z] of [[-.84,-4.21],[-1.274,-5.326],[-4.132,-3.811],[-4.126,-.378],[2.996,-4.244],[-1.684,-9.512]]){
 shade(land,x,.002,z,1.56,1.43)
}
for(let i of [-1,1]){
 const x=i*.756;
 for(let j=0;j<3;j++){
  const t=.11+.05*j;
  ring(frame,x,t,.02,.169,.021,j===1?0x996036:0xc39b64,'paint',15);
 }
}

batch(frame);stop(-.096,-4.441,.774,.713);cover(frame,-.096,-4.441,1.82,.62,.58,3.24);
const bell=group(frame,0,2.458,0);
ring(bell,0,-.126,0,.106,.034,0x584734).rotation.x=0;
lathe(bell,0,-1.083,0,[[.375,.003],[.477,0],[.48,.068],[.406,.173],[.359,.574],[.321,.716],[.275,.766],[.093,.813],[.06,.921],[.019,.924]],0xb99a51,'metal',44);
for(let [r,h] of [[.477,.037],[.426,.157],[.369,.532],[.353,.636]])ring(bell,0,-1.083+h,0,r,.016,0xeeaf46,'metal',42);
for(let i of [-1,1])tube(bell,span(85,t=>[.408*sin(t*tau),-.789+sin(t*tau*6)*.077+i*.032,.408*cos(t*tau)]),.017,0xffcf64,'metal',85,6);
ball(bell,0,-1.159,0,.089,.104,.089,bronze,'metal');
for(let i of [-1,1])surf(bell,span(13,s=>{let a=i*s*.054-.084*sin(s*4);return [[a-.034,-1.229-s*.637,.021+s*.093],[a+.033,-1.23-s*.622,.045+s*.097]]}),0xd43523);
batch(bell);let toll=-99;
animate(t=>bell.rotation.z=.021*sin(t*1.88)+.482*sin((t-toll)*6.95)*Math.exp(-1.56*(t-toll)));

// Two-way pier, posts and rope rails
const pier=group(scene);
function post(x,z,h=.54){
 cone(pier,x,-.171,z,.123,.14,h+1.36,aged,'oak',10);cone(pier,x,.498+h*.5,z,.129,.128,.067,oak,'oak',10);
 for(let i=0;i<3;i++)ring(pier,x,-.09+i*.051,z,.14,.027,0xcaa274,'paint',12);
 stop(x,z,.218,.218)
}
function boards(x,z,w,d,across=false,y=-.20){
 F(x,z,w,d,y,'wood');let n=Math.ceil((across?w:d)/.273),step=(across?w:d)/n;
 for(let i=0;i<n;i++){
  let a=-n*step*.5+step*(i+.5);
  let b=rail(pier,x+(across?a:0),y-.076+rand(-.008,.008),z+(across?0:a),across?step-.012:w+rand(-.045,.045),.15,across?d+rand(-.033,.033):step-.011,pick([0xeee4ec,0xfff9ea,0xf8e4d9,0xdbced9,0xfcf2e5]));b.rotation.z=rand(-.005,.005);
 }
 for(let i of [-1,1])rail(pier,x+(across?0:i*w*.38),y-.21,z+(across?i*d*.38:0),across?w:.165,.159,across?.17:d,aged)
}
boards(2.07,-9.636,1.984,10.88,false,.324);
boards(-.213,-14.274,2.697,1.517,true,.172);
for(let j=0;j<3;j++){
 let z=-3.575-j*.267;
 box(land,2.07,.048*(j+1),z,2.065,.096*(j+1),.28,0xfff3dd,'plaster');F(2.07,z,2.055,.28,.096*(j+1),'step')
}
for(let i of [1.091,3.048]){
 rail(pier,i,.332,-9.638,.122,.094,10.91,0xefd1ad);
 for(let j=0;j<7;j++){
  if(i<2&&j===6)continue;
  let z=-4.469-j*1.727;
  let postH=rand(.99,1.161);post(i,z,postH);
  if(i>2&&j===0||i<2&&j===3) {
   const lampG=group(pier,i,.532+postH*.5,z,.68);
   lathe(lampG,0,0,0,[[.116,0],[.123,.035],[.082,.072],[.109,.084]],0x745034,'metal',16);
   ball(lampG,0,.172,0,.105,.128,.105,0xffd37c,'glow');
   lathe(lampG,0,.27,0,[[.125,0],[.131,.026],[.089,.038],[.038,.097],[.022,.111]],0xb8833c,'metal',20);
   ring(lampG,0,.427,0,.044,.012,bronze).rotation.x=0;
   for(let m=0;m<6;m++)beam(lampG,[.105*sin(m*PI/3),.067,.105*cos(m*PI/3)],[.105*sin(m*PI/3),.28,.105*cos(m*PI/3)],.012,.012,0x755334,'metal');
   halo(lampG,.018,.162,.094,1.45)
  }
  for(let k=0;k<3;k++)ring(pier,i,.452+.042*k,z,.139,.023,0xc8985c,'paint',13)
 }
}
for(let j=0;j<2;j++){
 let x=1.36+j*.352;
 for(let k of [-1,1])rail(pier,x,.521,-7.558+k*.157,.061,.42,.074);
}
rail(pier,1.515,.759,-7.515,.534,.076,.537);
const net=group(pier,2.119,1.302,-7.746,.481);
function knot(t,u){return [-.011+.701*t+.052*sin(PI*t)+.017*sin(17*u),-.928*t+.031*sin(u*16)-.11*sin(PI*t),(.159+.451*t)*(u*2-1)+.027*sin(11*t)]}
for(let i=0;i<=12;i++){
 tube(net,span(9,u=>knot(i/12,u)),.007,0xeacda4,'paint',10,4);
 tube(net,span(9,t=>knot(t,i/12)),.006,0xfbe1be,'paint',11,4)
}
for(let k=0;k<2;k++)rail(land,-1.85, .682,-12.703+k*1.361,.063,1.391,.068);
rail(land,-1.85,1.366,-12.013,.06,.065,1.658);
for(let j=0;j<4;j++){
 let o=group(land,-1.855,1.362,-12.568+j*.324,rand(-.44,.192));
 tube(o,[[0,0,0],[0,-.055,.009],[0,-.155,0]],.007,0xaa805e);
 ball(o,0,-.447,.007,.047,.253,.078,0xb5b6ac);cone(o,0,-.164,0,.068,.008,.143,0x8a9297);
 ball(o,.049,-.582,0,.009,.012,.012,0x252b31)
}
batch(pier);
const pierLight=new T.PointLight(0xffac55,0,4.27,1.5);pierLight.position.set(2.914,1.46,-4.478);scene.add(pierLight);
function gull(x,y,z,a,s){
 let g=group(scene,x,y,z,a);g.scale.setScalar(s);const body=group(g,0,.12,0);
 loft(body,[[-.028,.003,.005,0,.01],[-.01,.078,.127,0,.035],[.068,.13,.217,0,.016],[.12,.135,.245,0,-.018],[.167,.122,.207,0,.018],[.191,.091,.113,0,.139],[.228,.1,.108,0,.168],[.264,.09,.1,0,.171],[.302,.058,.065,0,.167],[.318,.002,.003,0,.166]],0xfffae5,'paint',26);
 let bill=group(body,0,.214,.244);bill.rotation.x=PI*.54;
 loft(bill,[[0,.038,.029],[.033,.041,.025],[.109,.023,.017],[.142,.004,.004,0,.008]],0xe4931f,'paint',14);
 for(const i of [-1,1]){
  ball(body,i*.075,.234,.237,.02,.02,.018,0x273744);
  let wing=group(body,i*.102,.113,.123);wing.rotation.x=-1.76;
  loft(wing,[[0,.019,.029],[.087,.046,.077],[.189,.051,.088],[.312,.039,.068], [.453,.012,.012,-i*.049,0]],0x9eacbd,'paint',17);
  for(let j=0;j<3;j++)lock(wing,[[.021*i,.245,.034*(j-1)],[.01*i,.321,.028*(j-1)],[-.046*i,.495-j*.029,.029*(j-1)]],.025,0x42496a);
  cone(g,i*.059,.067,0,.016,.017,.133,0xe89a3f);ball(g,i*.059,.014,.03,.038,.02,.079,0xe89a3f)
 }
 batch(body,false);batch(g,false);
 animate(t=>{body.rotation.x=.06+.51*pow(.5+.5*sin(t*2.52+x),19);body.rotation.y=.15*sin(t*2.07+z)})
}
gull(3.04,1.058,-11.39,-.81,.802);gull(2.261,.324,-11.77,.5,.78);
function skiff(x,z,s,ry,sail){
 const g=group(scene,x,-.696,z,ry);g.scale.setScalar(s);
 shade(land,x,-.699,z,2.85*s,5.96*s).rotation.z=ry;
 const pts=(a,b,t)=>[a*(.86-.22*t)*(1-.85*t*t),b+.28*t*t,2.17*t];
 const line=(a,b)=>span(14,t=>pts(a,b,2*t-1));
 for(let i of [-1,1]){
  surf(g,[line(i*.1,-.461),line(i*.79,.025),line(i,.336),line(i,.49)],0x95b5b5,'paint');
  surf(g,[line(i*.91,.29),line(i,.49),line(i*.769,.013)],0xba8b6b,'oak');
  for(let [a,b,r,color] of [[1,.49,.064,0xc69b66],[.93,.217,.064,0xa6c3c4],[.865,.117,.023,0xe9cba3]])tube(g,line(i*a,b),r,color,'paint',15);
  beam(g,pts(-1,.46,i),pts(1,.46,i),.108,.096,aged);
 }
 surf(g,[line(-.735,.211),line(.735,.211)],0xd9baa3,'oak',2,.9);
 for(let t of [-.62,-.21,.24,.66])rail(g,0,.31+.16*t*t,t*2.17,1.38*(1-.85*t*t),.084,.307,oak);
 for(let i of [-1,1])rail(g,0,.55,i*2.13,.174,.69,.142,aged);
 rail(g,0,1.615,.137,.091,3.131,.103,aged);
 const rod=group(g,0,1.477,0);rod.rotation.x=.269;
 rail(rod,0,0,0,.09,.084,3.5,aged);
 for(let j of [-1,1]){
  beam(g,[0,3.107,.14],[0,1.477-j*.447,j*1.69],.019,.019,0xddb880,'paint',true);
  beam(g,[0,3.108,.14],[0,.74,j*2.1],.013,.014,0xf7d59f,'paint',true)
 }
 if(s===1||s>1.1){
  const sailcloth=group(g,0,1.225,.12);
  const sailPoint=(u,t)=>[.369*sin(PI*t)*sin(PI*u)+.064*sin(t*3.1),.085+1.293*t-.175*sin(PI*u)*(1-t),(u-.5)*(3.09-2.87*t)-.16];
  for(let i=0;i<5;i++)surf(sailcloth,span(10,t=>span(5,u=>sailPoint((i+u)*.2,t))),[sail,0xffc276,sail,0xe35a35,sail][i]);
  for(let j of [0,1])tube(sailcloth,span(12,t=>sailPoint(j,t)),.017,0xffd690);
  tube(sailcloth,span(12,u=>sailPoint(u,0)),.023,0xffd690);
  batch(sailcloth,false);animate(t=>sailcloth.scale.x=.58+.33*sin(t*1.8+x))
 }
 surf(rod,span(14,q=>span(19,u=>{let z=(u-.5)*3.06;
  return [.05+.18*sin(PI*q)+.067*cos(24*u+q),.069-q*(.483+.127*sin(PI*u))+.041*sin(19*u+q*4),z]})),sail);
 for(let i=0;i<2;i++)ball(rod,-.072,i*.066,0,.113,.122,1.571,sail);
 for(let i of [-1,-.33,.33,1])ring(rod,-.079,.084,i*1.25,.174,.02,0xedc682,'paint').rotation.x=0;
 surf(g,[[[0,3.16,.14],[.12,3.12,.48],[.17,2.99,.9]],[[0,2.86,.14],[.12,2.869,.47],[.17,2.99,.9]]],sail);
 basket(g,.1,.35,1.19,.661,false);
 for(let j=0;j<5;j++)ring(g,-.018,.367+j*.057,.666,.222+j*.016,.034,0xc49c76,'paint',18);
 batch(g,true);
 let phase=rand(0,6);animate(t=>{g.position.y=-.629+.041*sin(phase+t*1.68);g.rotation.z=.042*sin(t*1.12+phase);g.rotation.x=.024*sin(phase+t*1.52)});
}
skiff(4.265,-5.795,.74,-.05,0xbf4933);
skiff(4.508,-13.943,.95,.49,0x717f8e);skiff(9.41,5.92,1.066,.21,0xb85741);
for(let j=0;j<84;j++){
 const x=rand(3.4,14),z=rand(-18,-4.63),s=rand(.164,.83);
 petal(land,x,-1.953,z,s,.49+.635*s,s*.817,pick([0x59817b,0x537675,0x6b9672,0x558782]),1)
}
// Barnacled shallows. Only the upper faces of the basalt shelves catch the sun.
for(let [x,z,w,h,d,k] of [[4.87,-3.44,.71,.53,.44,1],[5.47,-3.06,.61,.53,.52,2],[5.55,-2.24,.714,.697,.62,0],[4.86,-2.41,.62,.448,.52,1],[6.39,-2.31,.611,.447,.388,2],[5.9,-2.874,.438,.44,.34,1],[6.62,-2.85,.29,.24,.24,2],[5.74,-1.51,.37,.39,.41,0],[5.95,-1.02,.65,.49,.38,1],[.1,-11.02,.8,.53,.64,2],[-.61,-10.79,.577,.4,.56,1],[5.78,-9.2,.431,.32,.39,1]]){
 // Uneven outcrops taper into the seabed below the waterline.
 const y=-.69-h+.032*k;
 const strip=(level,r)=>span(11,t=>{
  let angle=t*tau+.9*sqrt(abs(x)),rad=r*(.94+.084*sin(3*angle+z*6)+.064*cos(angle*5+x));
  return [x+w*rad*sin(angle)+level*.108,y+h*level+rad*(.057*sin(3*angle+x)+.086*cos(angle-z)),z+d*rad*cos(angle)]
 });
 const rim=strip(.721,.789),cap=strip(.916,.46);
 surf(land,[strip(-2.5,1.16),strip(.17,1),rim],[0x244756,0x335c5d,0x3b6669][k],'paint');
 surf(land,[rim,cap,strip(1,0)],[0x749e71,0x658968,0x83a578][k],'paint');
 for(let i=0;i<7;i++){
  const u=(i+3*k)%11,lo=rim[u],hi=cap[u],end=cap[u+1];
  surf(land,[[lo,lo],[hi,end]],[0x749867,0x779460,0x84a573,0x969f6d][i%4],'paint').position.y=.004;
 }
}
batch(land);
const seaT={value:0},duskU={value:0},seaGeo=new T.PlaneGeometry(124,124);
seaGeo.rotateX(-PI/2);
const seaMat=new T.MeshStandardMaterial({transparent:true,opacity:.85,roughness:.79,depthWrite:false});
seaMat.onBeforeCompile=s=>{
 s.uniforms.uT=seaT;s.uniforms.dusk=duskU;
 s.vertexShader='varying vec3 wPos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwPos=(modelMatrix*vec4(position,1.)).xyz;');
 s.fragmentShader=`
 varying vec3 wPos;
 uniform float uT,dusk;
 float hash2(vec2 p){vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
 float nse(vec2 p){vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash2(a),hash2(a+vec2(1.,0.)),f.x),mix(hash2(a+vec2(0.,1.)),hash2(a+1.),f.x),f.y);}
 `+s.fragmentShader.replace('#include <color_fragment>',`
 vec2 p=wPos.xz;float t=uT;
 float d=min(length(max(vec2(0),vec2(p.x-7.67,-p.y-4.26))),length(max(vec2(0),p-vec2(-1.2,12.))));
 vec2 q=vec2(p.x-p.y,p.y+p.x);
 float flow=nse(q*vec2(.52,.78)+vec2(-.15*t,.14*t));
 vec2 grid=vec2(.875*q.x+flow,3.29*q.y+1.36*flow-.33*q.x)+vec2(.15*t,.47*t);
 float a=nse(grid+1.64*nse(.9*p-t*.29));float b=nse(p*vec2(.53,1.2)-vec2(t*.26,.15*t));float ripple=nse(grid*1.98-t*.9);
 float stepD=smoothstep(.0,7.4,d+1.64*(b-.5)+.7*(a-.5));
 vec3 base=mix(vec3(.001,.32,.338),vec3(.002,.116,.189),stepD);
 base+=vec3(.035,.104,.112)*(floor((a*.62+b*.33+ripple*.16)*8.)/8.-.37);
 float light=smoothstep(.745,.828,.65*a+.25*ripple+.19*b);
 float glimmer=smoothstep(.766,.863,.48*a+.44*ripple+.13*flow);
 base+=vec3(.54,.59,.48)*glimmer*(.63-.37*dusk);
 base*=.834+.223*flow;
 float foam=(1.-smoothstep(.01,.098,abs(d-.09-.10*sin(p.y*4.+t*2.)-b*.38)))*smoothstep(.17,.65,a);
 float net=(1.-smoothstep(.018,.067,abs(a*.65+b*.35-.56)))*smoothstep(.25,.81,b);
 float reflection=0.;
 for(int i=0;i<4;i++){
  vec2 post=i==0?vec2(3.43,-4.65):i==1?vec2(1.015,-9.87):vec2(-.766,(i==2?-6.74:-12.32));
  vec2 delta=(p-post-vec2(.08*a,.37))*vec2(1.57,.79);
  reflection+=max(0.,1.-length(delta)*.58);
 }
 float postShade=mix(.51,1.,smoothstep(.5,1.68,abs(p.x-2.08)+(a-.5)*.27));
 base*=mix(1.,postShade,smoothstep(4.08,4.31,-p.y));base*=.54+.46*smoothstep(.5,1.26,length((p-vec2(4.44,-6.15))*vec2(1.,.44))+.142*a);
 float wallD=length(max(vec2(0),vec2(p.x-3.3-.51*max(.0,p.y+2.4)-.12*pow(max(0.,p.y+2.4),2.),-p.y-4.21)));
 base*=.69+.31*smoothstep(.0,.82,wallD+.22*(b-.5)); 
 base+=vec3(.74,.26,.034)*reflection*reflection*(.018+1.74*dusk)*(.38+1.61*smoothstep(.41,.76,a));
 base+=vec3(.4,.56,.58)*(light*.335+foam*.214+net*.019)+vec3(.034,.075,.091)*smoothstep(.58,.98,ripple);
 diffuseColor=vec4(base*mix(vec3(1.),vec3(.71,.65,.91),dusk),mix(.72,.971,smoothstep(.09,2.88,d)));
 `);
};
const sea=new T.Mesh(seaGeo,seaMat);sea.position.y=-.557;sea.receiveShadow=true;sea.renderOrder=1;scene.add(sea);
const fish=group(scene,6,-.699,3.8);
for(let i=0;i<8;i++){
 let f=group(fish,rand(-.94,.96),rand(-.075,.048),rand(-1.18,1.17),rand(-.18,.19));
 ball(f,0,0,0,.056,.048,.153,0x133c50);cone(f,0,0,-.16,.013,.056,.09,0x193d51).rotation.x=PI/2
}
batch(fish,false);animate(t=>{fish.position.x=6.46+sin(t*.35)*.621;fish.position.z=-4.139+cos(.35*t)*.649;fish.rotation.y=atan2(-.81*cos(t*.35),.964*sin(t*.35))});
const shell=group(scene,2.58,.405,-4.362,-.4);
// Fluted spiral around the columella. The flared final rim opens onto a rose nacre interior.
function conch(t,u,inside=0){
 const a=t*4.34*tau,b=u*tau,k=t**2.2,r=.008+k*.116,flute=1+.036*sin(b*13+a*.37)+.051*sin(a*11);
 const R=r*(.493+.739*k)*flute*(1-inside*.102),d=r*.62+R*cos(b);
 return [.239-.326*t+R*sin(b)*.816,d*cos(a),d*sin(a)]
}
for(let i=0;i<27;i++)surf(shell,span(6,v=>span(32,u=>conch((i+v)/27,u))),[0xfa9b79,0xfbc6ab,0xffefdc,0xffdec0,0xf7b39a][i%5]);
surf(shell,span(20,t=>span(32,u=>conch(.941+t*.059,u,1))),0xc95a44);
tube(shell,span(44,u=>conch(1,u)),.012,0xffedde,'paint',52,6);
shell.position.y=.467;shell.rotation.set(-.885,-.323,.143);shell.scale.setScalar(.861);batch(shell);

const residents=[];
for(let [x,y,z,a,role] of [[1.52,.324,-7.464,1.999,'net'],[-3.531,0,-9.134,2.467,'baker'],[-10.428,2.17,-5.563,1.6,'baker'],[-2.19,0,-11.365,2.02,'dry']]){
 let n=rig(x,y,z,role,a);residents.push(n.parent);stop(x,z,.5,.48);
 if(role==='dry'){n.parent.scale.setScalar(.775);n.arms[0].rotation.x=-1.4;n.arms[1].rotation.x=-1.3}
 if(role==='net'){
  n.body.position.y=-.446;n.parent.scale.setScalar(.934);
  for(let j of [0,1]){n.legs[j].rotation.x=-1.52;n.shins[j].rotation.x=1.416;n.arms[j].rotation.x=-1.156;n.fore[j].rotation.x=-1.026}
  n.head.rotation.x=.431
 }
 animate(t=>{
  let lean=.011*sin(t*1.8+x);n.head.rotation.y=.176*sin(t*.81+x);
  if(role==='net'){n.body.position.z=-.043+lean;n.body.rotation.x=.279+lean;n.head.rotation.x=.172;n.body.position.y=-.318+lean;n.fore[0].rotation.x=-1.176+.179*sin(3*t);n.fore[1].rotation.x=-1.193-.164*sin(3*t)}
  else if(role==="dry"){n.body.position.y=lean;n.fore[0].rotation.x=-.75+.2*sin(t*1.4);n.fore[1].rotation.x=-.62-.15*sin(t*1.6)}else{n.body.position.y=lean;n.arms[0].rotation.x=-.235+.143*sin(t*1.721);n.arms[1].rotation.x=-.489+.151*cos(t*1.396);n.fore[1].rotation.x=-.818}
 })
}
const cat=group(scene,-3.751,0,-5.11,-.43);
// Orange tabby. The belly and haunches taper continuously into the neck.
loft(cat,[[.127,.052,.108],[.163,.112,.206],[.247,.137,.254],[.331,.122,.247,0,-.009],[.363,.101,.162,0,.065],[.397,.087,.101,0,.161],[.444,.052,.054,0,.182]],0xea8839);
const muzzle=group(cat,0,.387,.207);
loft(muzzle,[[-.102,.014,.02,0,.05],[-.081,.087,.071,0,.026],[-.038,.14,.119,0,.012],[.013,.147,.134],[.075,.135,.121],[.126,.088,.074],[.141,.025,.025]],0xf19542);
loft(muzzle,[[-.096,.028,.031,0,.071],[-.067,.075,.049,0,.089],[-.035,.068,.042,0,.111],[-.012,.019,.015,0,.128]],0xfff0c9);
const collar=ring(cat,0,.35,.172,.113,.016,0x246973,'paint');collar.rotation.x+=.21;
for(let j of [-1,1]){
 const ear=group(muzzle,.097*j,.081,-.003);ear.rotation.z=-.331*j;
 loft(ear,[[0,.057,.043],[.044,.052,.034],[.113,.01,.008],[.124,.002,.002]],0xe18743,'paint',16);
 surf(ear,[[[-.045,.016,.032],[.037,.016,.039]],[[0,.099,.019],[.007,.095,.018]]],0xfbba98);
 ball(muzzle,j*.068,.007,.123,.015,.021,.011,0x382128);
 ball(muzzle,j*.069,.014,.134,.0045,.005,.004,0xffedbe);
 for(let k of [0,1])tube(muzzle,[[j*.054,-.04+k*.016,.133],[j*.117,-.034+k*.018,.149],[j*.184,-.056+k*.023,.139]],.0028,0xffefd8,'paint',7,4);
 for(let l of [-1,1]){
  let leg=group(cat,.073*j,0,.161*l);
  loft(leg,[[.008,.039,.045,0,.019],[.028,.044,.057,0,.019],[.058,.035,.041],[.103,.035,.034],[.154,.049,.049],[.247,.063,.058]],0xffddb0,'paint',14);
  loft(leg,[[.103,.036,.036],[.159,.051,.053],[.25,.064,.066]],0xe58635,'paint',14)
 }
 for(let i=0;i<3;i++)lock(cat,[[.026*j,.357,-.155+.089*i],[.098*j,.328,-.124+.092*i],[.132*j,.265,-.103+.076*i]],.014,0xa44f2c)
}
ball(muzzle,0,-.023,.147,.015,.009,.009,0x7f362c);
batch(muzzle);animate(t=>{muzzle.rotation.y=.171*sin(t*1.86);muzzle.rotation.x=-.109+.074*sin(2.81*t)});
const tail=group(cat,0,.21,-.21);tube(tail,[[0,0,0],[0,.119,-.12],[0,.337,-.17],[0,.429,-.09]],.038,0xed8832);lock(tail,[[0,.338,-.171],[0,.424,-.092],[0,.424,-.018]],.041,0xffda9f);
cat.scale.setScalar(.726);batch(tail);shade(cat,0,0,0,.67,.74);batch(cat);
let catTime=-99;animate(t=>{tail.rotation.z=sin(2.17*t)*.54;let f=clamp((t-catTime)/3,0,1);
 if(catTime>0){cat.position.z=-5.11-3.765*f;cat.position.x=-3.751-2.31*f+.473*f*f;cat.position.y=abs(sin(f*PI*12))*.078;cat.rotation.y=f<1?PI-.5*f:-.67}
});


// Navigation samples the built terraces. All movement, including auto-walking, uses this same transition rule.
const P=hero.position,rad=.215;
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
const goalRing=group(scene);ring(goalRing,0,0,0,.229,.022,0xffefa8,'glow');batch(goalRing,false);goalRing.visible=false;
let route=[],clock=0,phase=0,vel=0,idle=0,zoom=1,yaw=PI/4,tilt=.49,angle=yaw,pitch=tilt,lens=zoom;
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
function activeSpot(point){
 return !(point===hotspots[1]&&hasShell || point===hotspots[4]&&catTime>0 || point===hotspots[5]&&(catTime<0||clock<catTime+3))
}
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
let echoes=[];
animate(t=>{if(echoes.length&&echoes[0]<t){
 sound(echoes.length===1?1.24:.148);echoes.shift()
}});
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
function say(s,n=4){saidAt=P.clone();$('msg').textContent=s;spoken=clock+n;$('msg').hidden=false;$('act').hidden=true;tipTime=-1;route=[];goalRing.visible=false}
use(-.096,-4.441,1.691,'拉動鐘繩',()=>{toll=clock;ringCount++;sound();if(hasShell){seen=true;echoes=[clock+.57,clock+.79,clock+1.01,clock+1.39];say('鐘聲落下，海螺裡傳來三短一長。是姊姊的暗號。')}else say('鐘聲傳向外海。棧橋邊，好像有什麼在回應。')});
use(2.58,-4.362,1.29,'拾起海螺',()=>{hasShell=true;shell.visible=false;say('海螺裡有一小段風聲。把它帶回鐘下聽聽。')});
use(1.52,-7.464,1.65,'聽漁夫說話',()=>say(seen?'「三短一長？她小時候就這樣敲我家的門。」':'「今天沒漲潮，海螺卻落在棧橋上。怪事。」'));
use(-3.531,-9.134,1.566,'和麵包師說話',()=>say('「看見橘子了嗎？牠老是鑽過拱門，往後院去。」'));
use(-3.751,-5.11,1.45,'蹲下來看貓',()=>{catTime=clock;say('橘子甩了甩尾巴，往拱門後面跑了。',2.4)});
use(-5.588,-8.875,1.344,'摸摸橘子',()=>say('橘子翻了個身。項圈底下，有一枚阿澄的木扣子。'));
use(-10.428,-5.563,1.66,'問候街坊',()=>say('「走下後頭那道小梯，就能抄近路回到麵包店。」'));
use(-2.19,-11.365,1.68,'聽船工說話',()=>say('「等風停了，我再帶你去看外海的鯨。」'));
let greetAt=-10,portrait=false,turnHead=.7,tiltHead=.095,framing=.842;
function lookCloser(on){
 clearMovement();portrait=on;greetAt=-10;amu.remember(-40);
 turnHead=.405;tiltHead=.012;framing=cap.visible?.735:.483;
 document.body.classList.toggle('portrait',on);
 $('portrait').setAttribute('aria-pressed',String(on));$('portrait').title=on?'回到風港（V）':'近看阿沐（V）';
 $('portrait').setAttribute('aria-label',$('portrait').title);help()
}
$('portrait').onclick=()=>lookCloser(!portrait);
const help=()=>{$('tips').innerHTML=portrait?(mobile?'點一下打招呼　拖曳旋轉　雙指縮放':'<em>拖曳</em> 旋轉　<em>滾輪</em> 縮放　點一下打招呼　<em>B</em> 戴帽／摘帽　<em>M</em> 想念　<em>V</em> 返回　<em>H</em> 隱藏介面'):mobile?'<em>拖曳</em> 走動　輕點地面前往　雙指縮放、轉向':'<em>WASD</em> 或點地面走動　<em>右鍵拖曳</em> 轉視角　<em>滾輪</em> 縮放　<em>V</em> 近看　<em>B</em> 戴帽／摘帽　<em>E</em> 互動　<em>H</em> 隱藏介面';tipTime=clock+8};
help();
function resetCamera(){if(portrait){turnHead=.405;tiltHead=.012;framing=cap.visible?.735:.483;return}yaw=PI/4;tilt=.49;zoom=1;angle=yaw+Math.atan2(sin(angle-yaw),cos(angle-yaw))}
function changeTime(){dark=!dark;$('light').setAttribute('aria-pressed',dark?'true':'false')}
$('light').onclick=changeTime;$('cam').onclick=resetCamera;$('info').onclick=help;$('act').onclick=()=>interact?.fn();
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
  let speed=key('ShiftLeft','ShiftRight')?4.641:2.853;
  if(magnitude>1){x/=magnitude;z/=magnitude}
  let stride=route.length?min(dt*speed,dist(P,route.at(-1).x,route.at(-1).z)):dt*speed;
  move(x*stride,z*stride);
  let diff=atan2(x,z)-hero.rotation.y;hero.rotation.y+=atan2(sin(diff),cos(diff))*(1-Math.exp(-dt*19));
  tipTime=min(tipTime,clock+1.4)
 }
 let progress=hypot(P.x-beforeX,P.z-beforeZ);
 if(route.length&&progress<.0001){stepping+=dt;if(stepping>.31){route=[];goalRing.visible=false}}else stepping=0;
 vel=mix(vel,min(1,progress/(dt*2.18+.00001)),1-Math.exp(-dt*18));phase+=progress*3.37;
 let surfaceY=floorAt(P.x,P.z);P.y=mix(P.y,surfaceY,1-Math.exp(-dt*30));if(surfaceY>P.y)P.y=surfaceY;
 amu.body.position.y=0;
 const rig=amu.links;
 const beat=sin(phase),cross=cos(phase),idleSway=sin(.89*clock);
 rig.Hips.position.x=(1-vel)*(.014+.004*idleSway)+.019*vel*cross;
 rig.Hips.rotation.y=.094*vel*beat-.056*(1-vel);
 rig.Hips.rotation.z=vel*.036*cross+.011*(1-vel)*idleSway;
 rig.Spine.rotation.z=-rig.Hips.rotation.z*.68;
 rig.Spine.rotation.x=.006+.097*vel;
 rig.Spine.rotation.y=-.176*vel*beat+.071*(1-vel);
 rig.Head.rotation.y=.057*sin(1.49*clock)-.047;
 let floor=1;
 for(let k=0;k<2;k++){
  const j=k?1:-1,side=k?'.L':'.R',s=j*beat,q=j*cross;
  const recovery=max(0,-q),lift=max(0,s),strike=max(0,-s);
  const knee=.225+.196*max(0,q)+1.08*recovery+.31*recovery*s;
  const hip=.447*s-.486*knee-.052-.076*recovery;
  const ankle=.057+.495*lift**2+.43*recovery-.076*strike;
  const a=amu.legs[k],b=amu.shins[k],f=amu.feet[k];
  a.rotation.z=j*(.064-.072*vel)-.012*(1-vel);
  a.rotation.x=mix(.117*j-.091,hip,vel);
  b.rotation.x=mix(.169-.102*j,knee,vel);
  f.rotation.x=mix(-.056,ankle-hip-knee,vel);
  f.rotation.y=j*(.108-.064*vel);
  rig['Toe'+side].rotation.x=-vel*.233*lift*max(q,0);
  const ankleH=.977-.447*cos(hip)-.426*cos(hip+knee)-.01*sin(hip)+.011*sin(hip+knee);
  floor=min(floor,ankleH-.104*cos(ankle)-max(.137*sin(ankle),.184*sin(ankle)-.018));
  const elbow=j*sin(phase-.16);
  amu.arms[k].rotation.x=mix(.073+.065*sin(2.1*clock+j),.336-.541*elbow,vel);
  amu.arms[k].rotation.z=j*(.041+.117*vel);
  amu.arms[k].rotation.y=-j*.13*vel;
  amu.fore[k].rotation.x=mix(-.245-.043*j,-1.12-.112*elbow,vel);
  rig['Hand'+side].rotation.x=-.09*vel;
  rig['Hand'+side].rotation.z=-j*(.055+.121*vel);
  rig['Thumb'+side].rotation.x=.314*vel;
  for(let i=0;i<4;i++)rig['Digit'+i+side].rotation.z=-j*(.104+.025*sin(2*clock+.66*i)+vel*(.682-.053*i))
 }
 amu.body.position.y=mix(.0025*sin(2.72*clock),-clamp(floor,-.059,.116)+.073*max(0,(abs(beat)-.63)/.37)**2,vel);
 amu.wind(clock,vel);
 interact=null;
 for(const point of hotspots){
  if(!activeSpot(point))continue;
  if(dist(P,point.x,point.z)<point.r&&abs(floorAt(point.x,point.z)-P.y)<.63&&(!interact||dist(P,point.x,point.z)<dist(P,interact.x,interact.z)))interact=point
 }
 if(saidAt&&dist(P,saidAt.x,saidAt.z)>2.05){spoken=0;saidAt=null}
 const prompt=interact&&clock>spoken;
 $('act').hidden=!prompt;if(prompt){let label=(mobile?'':'E　')+interact.name;if($('act').textContent!==label)$('act').textContent=label}
 $('msg').hidden=clock>=spoken;$('tips').style.opacity=clock<tipTime&&(portrait||!interact&&clock>spoken)?'1':'0';
}



// Layers of bougainvillea shadow travel across the pavement independently
// of the view. The same mask is sampled by both renderers.
const dapple=texture(768,768,(g,w,h)=>{
 const rememberSeed=seed;seed=7252;
 g.fillStyle='#000';g.fillRect(0,0,w,h);
 for(let i=0;i<52;i++){
  const x=rand(0,w),y=rand(0,h),d=rand(24,79),a=rand(-.9,.5);
  for(let j=0;j<66;j++){
   const radius=sqrt(rnd())*d,angle=rnd()*tau,u=x+cos(angle)*radius,l=y+sin(angle)*radius*.63;
   const size=rand(3,14);
   g.fillStyle='rgba(255,255,255,'+rand(.22,.65)+')';
   for(const dx of [-w,0,w])for(const dy of [-h,0,h]){
    if(u+dx< -16||u+dx>w+16||l+dy< -16||l+dy>h+16)continue;
    g.beginPath();g.ellipse(u+dx,l+dy,size,size*.55,a+rand(-1,1),0,tau);g.fill()
   }
  }
 }
 seed=rememberSeed
});
dapple.colorSpace=T.NoColorSpace;
// Wind over the port carries a few flowers from the lane down to the jetty.
const breeze=group(scene),drift=[];
{
 const old=seed;seed=4291;
 for(let i=0;i<33;i++){
  const f=group(breeze);
  const size=rand(.022,.048);
  shape(f,leafG,0,0,0,pick([0xe85856,0xff8a70,0xffbf93,0xffc79d,0xd73855]),'paint',size*1.19,size*.35,size*.77);
  batch(f,false);
  drift.push({f,a:rand(0,tau),x:rand(-11,3),y:rand(0,1),z:rand(-10,5),speed:rand(.069,.114)})
 }
 seed=old
}
animate(t=>{
 const gust=2.9*max(0,1-(t-toll)*.48);
 for(const {f,a,x,y,z,speed} of drift){
  const s=(t*speed+y)%1;
  f.position.set(x+5.74*s+.75*cos(t*1.36+a),4.21*(1-s)+.126*sin(a+t*3.95)+.07+gust*.19,z-2.96*s+.39*sin(a+t*1.44)+gust*.14);
  f.rotation.set(t*2.31+a,.74*sin(a+2.87*t),t*2.56+a);
  f.scale.setScalar(min(1,15*s,11*(1-s)))
 }
});
// A dry brush texture stays on the world surfaces while the camera moves.
const pigment=texture(512,512,(g,w,h)=>{
 g.fillStyle='#808080';g.fillRect(0,0,w,h);
 for(let i=0;i<10700;i++){
  const x=rnd()*w,y=rnd()*h,big=i<1800,l=big?rand(12,69):rand(4,27),b=big?rand(3,15):rand(.5,5.2);
  const k=rand(.076,.256);let a=sin(.04*x)*.36+sin(.023*y)*.6+.52+rand(-.26,.28);
  g.fillStyle=(rnd()<.5?'rgba(252,240,210,':'rgba(8,36,81,')+k+')';
  g.save();g.translate(x,y);g.rotate(a);g.beginPath();g.moveTo(-l/2,b*.27);g.lineTo(-l*.41,-b*.42);g.lineTo(l*.41,-b*.311);g.lineTo(l*.521,b*.097);g.lineTo(.12*l,b*.28);g.lineTo(0,b*.43);g.closePath();g.fill();
  if(i%3===0)g.fillRect(-l*.29,b*.5,l*.73,.82);g.restore()
 }
},true);pigment.colorSpace=T.NoColorSpace;
for(const m of [...opaque,mats.metal]){
 const paintLayer=shader=>{
  shader.uniforms.daub={value:pigment};shader.uniforms.bough={value:dapple};shader.uniforms.windClock=seaT;
  shader.vertexShader='varying vec3 brushXYZ,worldPigment;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbrushXYZ=position;worldPigment=(modelMatrix*vec4(position,1.)).xyz;');
  shader.fragmentShader='varying vec3 brushXYZ,worldPigment;uniform sampler2D daub,bough;uniform float windClock;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
  #include <color_fragment>
  vec2 st=vec2(brushXYZ.x-.751*brushXYZ.z,brushXYZ.y-.472*brushXYZ.z-.361*brushXYZ.x);
  vec3 fleck=(texture2D(daub,st*.224).rgb-.5)*.368+(texture2D(daub,st*.631).rgb-.5)*.245;
  
  vec2 p=worldPigment.xz;
  float foliage=texture2D(bough,p*.096+vec2(.0029*sin(.98*windClock+.76*p.y),.0019*cos(.63*windClock+p.x))).r;
  float floorMask=(1.-smoothstep(.02,.21,abs(worldPigment.y)))*smoothstep(-.9,3.2,-p.x+.53*p.y+2.);
  diffuseColor.rgb*=1.+clamp(fleck*1.25,vec3(-.37),vec3(.42));
  diffuseColor.rgb*=mix(vec3(1.),vec3(.44,.49,.774),floorMask*foliage);
  
  `).replace('#include <opaque_fragment>',`
    float rim=pow(1.-clamp(abs(normal.z),0.,1.),3.);
    outgoingLight+=vec3(.071,.049,.028)*rim*max(0.,normal.x+.406*normal.y);
    #include <opaque_fragment>`);
 };
 m.onBeforeCompile=paintLayer
}
const ground=new T.WebGLRenderTarget(1,1,{samples:mobile||needsCPU||!renderer?.getContext().getContextAttributes()?.antialias?0:2,depthBuffer:true,colorSpace:T.SRGBColorSpace});

// Portrait lens. Render the same rig against the live harbour from the character's eye level.
// Sky and receding headlands visible from the low portrait lens.
const horizonMat=new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,fog:false,uniforms:{evening:duskU},
 vertexShader:'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`
  varying vec3 ray;uniform float evening;
  float hash(vec2 s){return fract(sin(dot(s,vec2(17.13,51.51)))*431.8);}
  float field(vec2 s){vec2 i=floor(s),f=fract(s);f=f*f*(3.-2.*f);
   return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
  void main(){
   vec3 d=normalize(ray);float y=d.y,a=atan(d.x,d.z);
   float glow=pow(max(0.,dot(d,normalize(vec3(.85,.05,.22)))),5.);
   float cloud=field(vec2(13.*a,55.*y))*.46+field(vec2(4.*a,23.*y))*.54;
   vec3 warm=mix(vec3(1.,.703,.412),vec3(1.,.445,.207),evening);
   vec3 col=mix(warm,mix(vec3(.212,.412,.727),vec3(.218,.182,.407),evening),smoothstep(-.028,.381,y));
   col=mix(col,mix(vec3(1.,.914,.76),vec3(.964,.454,.339),evening),smoothstep(.533,.656,cloud)*.686);
   col+=glow*.17;
   for(int i=0;i<3;i++){
    float q=float(i),u=a*6.1+q*4.2;
    float high=.013+(.19-.047*q)*(.51+.29*sin(1.576*u)+.18*sin(u*3.46)+.094*sin(u*6.1)+.022*sin(u*19.9));
    vec3 ridge=mix(vec3(.421,.473,.554),vec3(.048,.198,.229),.285+q*.332);
    ridge=mix(ridge,vec3(.174,.118,.222),evening*.604);
    col=mix(col,ridge,1.-smoothstep(high-.004,high,y));
   }
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
  }`
});
const dome=new T.Mesh(new T.SphereGeometry(49,44,28),horizonMat);dome.position.y=-.611;dome.renderOrder=-10;dome.visible=false;scene.add(dome);
let backdropStamp=-1,backdropAngle=0,backdropPitch=0,backdropSize=0;
const cityLens=new T.PerspectiveCamera(29,1,.04,70);
const portraitCam=new T.OrthographicCamera(-1,1,1,-1,.02,70),scenery=new T.WebGLRenderTarget(384,216,{colorSpace:T.SRGBColorSpace});
scenery.texture.generateMipmaps=true;scenery.texture.minFilter=T.LinearMipmapLinearFilter;
const softbox=new T.DirectionalLight(0xffe0c0,2.5),bounce=new T.HemisphereLight(0xffeadc,0xe5a086,1.78),rimLight=new T.DirectionalLight(0xffcd8c,3.13);
for(const l of [softbox,bounce,rimLight]){l.layers.set(1);scene.add(l)}
function exposePortrait(){
 const view=portraitCam;
 const a=turnHead+hero.rotation.y,p=tiltHead,scale=framing*max(1,.824/aspect),h=scale/2;
 view.left=-h*aspect;view.right=h*aspect;view.top=h;view.bottom=-h;view.updateProjectionMatrix();
 const target=v(P.x,P.y+1.738-.767*clamp((framing-.735)/1.46,0,1)+.17*max(0,.555-framing)+(cap.visible?.125*clamp((framing-.39)/.345,0,1):0),P.z);
 const gaze=v(sin(a)*cos(p),sin(p),cos(a)*cos(p));view.position.copy(target).addScaledVector(gaze,1.12+scale*.881);view.lookAt(target);
 softbox.position.set(sin(a-.96),.63,cos(a-.96));rimLight.position.set(sin(a+2.47),.56,cos(a+2.47));
 if(software){amu.illuminate();view.updateMatrixWorld();return}
 hero.traverse(o=>o.layers.set(1));view.layers.set(0);
 const background=scene.background;
 scenery.setSize(Math.ceil(240*aspect),240);
 cityLens.aspect=aspect;cityLens.position.copy(view.position);cityLens.quaternion.copy(view.quaternion);cityLens.updateProjectionMatrix();
 if(backdropStamp<0||clock-backdropStamp>.135||a!==backdropAngle||p!==backdropPitch||scale!==backdropSize){
  dome.visible=true;renderer.setRenderTarget(scenery);renderer.render(scene,cityLens);dome.visible=false;
  backdropStamp=clock;backdropAngle=a;backdropPitch=p;backdropSize=scale
 }
 softbox.color.set(0xffe0c0).lerp(c(0xffb994),sunset);rimLight.color.set(0xffdc93).lerp(c(0xff8b3b),sunset);
 amu.illuminate();scene.background=null;view.layers.set(1);renderer.setClearColor(0x000000,0);
 renderer.setRenderTarget(ground);renderer.render(scene,view);
 hero.traverse(o=>o.layers.set(0));scene.background=background;renderer.setClearColor(0x000000,1)
}
const canvasScene=new T.Scene(),quadCam=new T.OrthographicCamera(-1,1,1,-1,0,1),dim=new T.Vector2();
const finish=new T.ShaderMaterial({
 depthTest:false,depthWrite:false,
 uniforms:{closeUp:{value:0},blurTex:{value:scenery.texture},colorTex:{value:ground.texture},daub:{value:pigment},resolution:{value:dim},dusk:duskU},
 vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`
 uniform sampler2D colorTex,daub,blurTex; uniform float closeUp;uniform vec2 resolution;uniform float dusk;varying vec2 v;
 float lum(vec3 c){return dot(c,vec3(.24,.63,.13));}
 vec3 ink(vec2 p){
  vec4 tex=texture2D(colorTex,p);
  if(closeUp>.5)tex.rgb+=textureLod(blurTex,p,1.24).rgb*(1.-tex.a);
  return sqrt(max(tex.rgb,vec3(0.)));
 }
 void main(){
  vec2 pix=1./resolution,coord=v*resolution;
  vec2 dry=texture2D(daub,coord/456.).rg-.5;
  float grain=texture2D(daub,coord/207.).r-.5;
  vec2 uv=v+pix*vec2(dry.x+grain,dry.y-grain)*1.04;
  vec3 center=ink(uv);
  vec2 B=vec2(1.26,.44+dry.y*2.)*pix,D=vec2(-.54,1.19)*pix;
  vec3 e=ink(uv+B),w=ink(uv-B),n=ink(uv+D),s=ink(uv-D);
  vec3 blend=.25*(e+w+n+s);
  vec3 edge=center-blend;
  vec3 rgb=mix(center,blend,.245);
  float broad=lum(ink(uv+3.24*B)+ink(uv-3.24*B)+ink(uv+D*3.24)+ink(uv-D*3.24))*.25;
  float Y=lum(center),val=lum(rgb);
  float tooth=dot(dry,vec2(.024,.028))+grain*.036;
  rgb+=tooth*(.561+val*.738);
  rgb+=min(.084,max(-.13,(Y-broad)*.47))*vec3(.84,.88,.78);
  rgb-=.112*max(0.,-lum(edge));
  // Thin, coloured edge on the darker side of the silhouette.
  float outline=smoothstep(.06,.34,max(max(lum(e),lum(w)),max(lum(n),lum(s)))-Y);
  rgb=mix(rgb,vec3(.12,.086,.175),(.12+.11*closeUp)*outline);
  vec3 seaGlass=vec3(.043,.042,.075);
  rgb=rgb*vec3(.945,.973,.956)+vec3(.014,.014,.017);
  rgb+=seaGlass*(1.-smoothstep(.19,.76,Y));
  rgb+=vec3(.053,.026,.004)*smoothstep(.69,.98,Y);
  rgb+=vec3(.061,.034,.014)*smoothstep(.15,1.2,v.y*.56+v.x*.63)*(.56+dusk);
  
  float shade=1.-smoothstep(.19,.818,Y);
  rgb+=mix(vec3(.014,.014,.031),vec3(-.005,.012,.048),dusk)*shade;
  rgb+=vec3(-.001,.017,.006)*smoothstep(.66,.92,val)*(1.-dusk);
  rgb=mix(vec3(lum(rgb)),rgb,1.041);
  rgb*=1.-(.122+.126*closeUp)*smoothstep(.29,.755,length(v-.5));
  gl_FragColor=vec4(clamp(rgb,0.,1.),1.);
 }`
});
canvasScene.add(new T.Mesh(new T.PlaneGeometry(2,2),finish));
function renderHarbor(){
 if(!portrait)amu.illuminate();
 if(software){
  if(portrait)exposePortrait();
  software.draw(cam,portrait?portraitCam:null,clock,sunset);
  return
 }
 if(renderer.capabilities.isWebGL2){
  renderer.getDrawingBufferSize(dim);ground.setSize(dim.x,dim.y);
  finish.uniforms.closeUp.value=portrait?1:0;
  if(portrait)exposePortrait();else {backdropStamp=-1;renderer.setRenderTarget(ground);renderer.render(scene,cam)}renderer.setRenderTarget(null);
  renderer.render(canvasScene,quadCam)
 }else renderer.render(scene,cam)
}

let focus=v(P.x,P.y,P.z),sizeY=10,aspect=1;
function resize(){
 aspect=innerWidth/innerHeight;
 if(!needsCPU){
  try{
   renderer.setPixelRatio(min(devicePixelRatio,1.8,Math.sqrt(3000000/max(1,innerHeight*innerWidth))));
   renderer.setSize(innerWidth,innerHeight,false)
  }catch{needsCPU=true}
 }
 sizeY=clamp(14.76/aspect,8.12,15.45)
}
addEventListener('resize',resize);resize();
const daySun=c(0xffdfac),nightSun=c(0xff995e),daySky=c(0xb7c9ff),nightSky=c(0x91a4ef),dayBounce=c(0xb19aba),nightBounce=c(0xaf88b3);
let lastShadow=-1,lastDark=-1;
function dissolve(a,hide,dt){
 if(!hide&&!a.amount)return;
 if(!a.parts){
  a.parts=[];a.g.traverse(m=>{
   if(!m.isMesh)return;
   const solid=m.material,fade=solid.clone();fade.transparent=true;fade.depthWrite=false;
   fade.side=T.FrontSide;a.parts.push({m,solid,fade})
  })
 }
 a.amount=clamp((a.amount||0)+(hide?6:-4.5)*dt,0,1);
 let alpha=1-.943*(a.amount*a.amount*(3-2*a.amount));
 for(const {m,solid,fade} of a.parts){
  m.material=a.amount?fade:solid;fade.opacity=solid.opacity*alpha
 }
}
let lensRequest=1,lensChanged=0;
function updateCamera(dt){
 let k=1-Math.exp(-dt*14);
 if(!portrait)yaw+=(key('KeyQ')-key('KeyR'))*dt*1.7;
 if(software){
  // A new angle requires re-projecting the entire town. Combine all changes
  // from a wheel/drag gesture and keep normal camera tracking while walking.
  if(zoom!==lensRequest){lensRequest=zoom;lensChanged=performance.now()}
  if(!pointers.size){
   angle=yaw;pitch=tilt;
   if(performance.now()-lensChanged>=120)lens=zoom
  }
 }else{angle=mix(angle,yaw,k);pitch=mix(pitch,tilt,k);lens=mix(lens,zoom,k)}
 let h=sizeY/lens/2,w=h*aspect;
 cam.left=-w;cam.right=w;cam.top=h;cam.bottom=-h;cam.updateProjectionMatrix();
 focus.lerp(P,k);
 const dx=sin(angle),dz=cos(angle);
 const lead=clamp((aspect-.43)*1.04,0,1),at=v(focus.x-dx*2.151+.988*lead*cos(angle),focus.y+.628,focus.z-dz*2.151-.988*lead*sin(angle));
 cam.position.copy(at).add(v(dx*cos(pitch),sin(pitch),dz*cos(pitch)).multiplyScalar(34));cam.lookAt(at);
 cam.updateMatrixWorld();
 for(const resident of residents){const p=v().copy(resident.position);p.y+=.73;p.project(cam);resident.visible=portrait||(abs(p.x)<1+1.75/w&&abs(p.y)<1+1.85/h)}
 for(const a of occluders){
  let hide=false;
  for(let u=.05;u<10;u+=.22){
   let high=P.y+.41+u*Math.tan(pitch);
   if(high>a.top+.48)break;
   if(high<a.y)continue;
   if(abs(P.x+dx*u-a.x)<a.w*.5+.16&&abs(P.z+dz*u-a.z)<a.d*.5+.16){hide=true;break}
  }
  if(a.g===frame){
   const x=a.x-P.x,z=a.z-P.z;
   const forward=x*dx+z*dz,side=abs(x*dz-z*dx);
   hide=hide&&forward>.68&&side<1.016&&hypot(x,z)>1.691;
  }
  dissolve(a,hide,dt);
 }
 sunset=mix(sunset,dark?1:0,1-Math.exp(-dt*3.34));
 if(abs(lastDark-sunset)>.0005){
  pierLight.intensity=.16+sunset*4.45;
  sun.color.copy(daySun).lerp(nightSun,sunset);hem.color.copy(daySky).lerp(nightSky,sunset);
  hem.groundColor.copy(dayBounce).lerp(nightBounce,sunset);
  sun.intensity=mix(2.96,1.72,sunset);hem.intensity=mix(1.524,1.79,sunset);
  sky.intensity=mix(.55,.29,sunset);sun.position.set(12-17*sunset,13.2-5*sunset,2.44-5.5*sunset);
  if(abs(sunset-lastShadow)>.16||Math.abs(sunset-Math.round(sunset))<.009){sun.shadow.needsUpdate=true;lastShadow=sunset}duskU.value=sunset;mats.halo.opacity=.46+sunset*.51;lastDark=sunset
 }
}
let shadowAt=-10;
let last=performance.now(),first=true;
async function switchToCPU(){
 needsCPU=true;
 if(!window.harborSoftware)await loadingCPU();
 software=window.harborSoftware({T,canvas,scene,amu,hero,sun,softbox,sea,mats,occluders,residents,
  cap,dapple,moving:[hero,bell,shell,cat,goalRing,fish,breeze]});
 document.body.dataset.renderer='compat';
 const note=document.createElement('div');note.id='mode-note';note.role='status';note.textContent='3D 相容模式';
 document.body.append(note);setTimeout(()=>note.remove(),4400);
 first=true;last=performance.now();requestAnimationFrame(frame3D)
}
function frame3D(now){
 if(!software&&(needsCPU||renderer.getContext().isContextLost())){switchToCPU().catch(report);return}
 if(software&&!first&&now-last<(portrait?50:33)) {requestAnimationFrame(frame3D);return}
 let dt=clamp((now-last)/1000,.001,first?.033:.224);last=now;
 if(!document.hidden){
  const slices=Math.ceil(dt/.049),step=dt/slices;
  for(let i=0;i<slices;i++){clock+=step;walk(step)}
  seaT.value=clock;updateCamera(dt);for(let f of dynamic)f(clock);
  if(!portrait&&(vel>.035||clock-shadowAt>.14||clock-toll<2.4||clock-catTime<3.4)){sun.shadow.needsUpdate=true;shadowAt=clock}
  try{renderHarbor()}catch(e){
   if(software){report(e);return}
   console.warn('切換風港繪圖模式',e);switchToCPU().catch(report);return
  }
  if(first){first=false;$('load').style.opacity='0';canvas.focus();document.body.dataset.ready='1'}
 }
 requestAnimationFrame(frame3D)
}
requestAnimationFrame(frame3D)
}
boot().catch(report);
