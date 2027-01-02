'use strict';
// Windport / 阿沐. Blender glTF skin, shared by the hardware and the software renderer.
// All coordinates below are in metres. +Z faces forward in the bind pose.
const QuayActor=(()=>{
const T=THREE,{sin,cos,atan2,abs,max,min,PI,exp,hypot,sqrt,acos}=Math,TAU=2*PI;
const sat=(x,a=0,b=1)=>max(a,min(b,x)),mix=(a,b,t)=>a+t*(b-a);
function fade(a,b,x){let k=sat((x-a)/(b-a));return k*k*(3-2*k)}
const wrap=x=>atan2(sin(x),cos(x));
let pending;
function load(){
 return pending||=fetch('Amu.glb').then(res=>{if(!res.ok)throw Error('Amu.glb '+res.status);return res.arrayBuffer()}).then(create)
}
function create(bytes){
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

 const parent=new T.Group();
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

 const ids=Object.fromEntries(joints.map((o,i)=>[o.name,i]));
 // Keep indexed triangles and all nonzero skin weights. Keep sparse facial
 // offsets in memory, no texture atlas or view-dependent silhouettes.
 const batches=[],morphs=[];
 let count=0;
 function add(name,pos,normal,colors,tri,indices,weights,uv){
  const n=pos.length/3,j=indices||new Uint16Array(n*4),w=weights||new Float32Array(n*4);
  if(!weights)for(let i=0;i<n;i++){j[i*4]=ids.Head;w[i*4]=1}
  const part={name,pos,normal,colors,tri,j,w,uv,offset:count};
  batches.push(part);count+=n;return part
 }
 for(const node of file.nodes)if(node.mesh!=null){
  const mesh=file.meshes[node.mesh];
  for(const s of mesh.primitives){
   const get=k=>attribute(s.attributes[k]).array;
   const name=file.materials[s.material].name;
   const part=add(name,get('POSITION'),get('NORMAL'),get('COLOR_0'),attribute(s.indices).array,get('JOINTS_0'),get('WEIGHTS_0'),get('TEXCOORD_0'));
   if(!s.targets)continue;
   const rest=part.pos.slice(),deltas=[];
   s.targets.forEach((a,i)=>{
    const key=mesh.extras.targetNames[i];
    if(!/^(Blink|LidRaise|BrowInnerUp|BrowOuterUp|CheekLift|Smile|LipsPart|LookUp|LookDown|LidTighten|JawOpen|Dimple)/.test(key))return;
    const off=attribute(a.POSITION).array,indices=[],vals=[];
    for(let k=0;k<off.length;k++)if(abs(off[k])>1e-8){indices.push(k);vals.push(off[k])}
    deltas.push([key,new Uint32Array(indices),new Float32Array(vals)])
   });
   morphs.push(weights=>{
    const v=part.pos;v.set(rest);
    for(const [key,ii,a] of deltas){
     const f=weights[key];if(!(f>.0005))continue;
     for(let k=0;k<a.length;k++)v[ii[k]]+=a[k]*f
    }
   })
  }
 }
 // A bent, stitched wool hat tailored to the Blender hair volume. Sections
 // turn around the curved centreline so the folded point hangs under gravity.
 const wool=[.035,.043,.122],felt=[.020,.024,.075],brass=[.72,.354,.066];
 function loft(name,n,h,point,flip=false){
  let xyz=[],rgb=[],tri=[];
  for(let i=0;i<=h;i++)for(let j=0;j<n;j++){
   const [x,y,z,color,tone=1]=point(i,j/n*TAU,j);
   xyz.push(x,y,z);for(let c of color)rgb.push(tone*c);
   if(i===h)continue;
   const a=i*n+j,b=i*n+(j+1)%n,c=a+n,d=b+n;
   if(flip)tri.push(a,b,c,b,d,c);else tri.push(a,c,b,b,c,d)
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setIndex(tri);g.computeVertexNormals();
  return add(name,g.attributes.position.array,g.attributes.normal.array,new Float32Array(rgb),tri)
 }
 const capStart=batches.length;
 const brim=[[.106,-.002],[.144,-.005],[.191,-.007],[.229,-.005],[.248,-.002],[.254,.001],[.254,.006],[.25,.01],[.242,.011],[.224,.01],[.20,.009],[.183,.009],[.162,.01],[.131,.012]];
 function brimAt(r,a,h){
  let w=(r-.103)*.098*(1.04*cos(2*a+.31)+.48*sin(3*a-.63))+.026*r*sin(5*a);
  return [r*cos(a),1.846+w+.216*r*sin(a)-.064*r*cos(a)+h,.012+r*1.035*sin(a)]
 }
 loft('Felt',96,brim.length-1,(i,a,j)=>{
  let [r,h]=brim[i];return [...brimAt(r,a,h),i<5?felt:wool,(i===6?1.32:1)+.07*sin(j*31+i*5)]
 });
 const path=[[0,-.006,.165,0],[0,.018,.164,0],[.003,.033,.154,.08],[.003,.042,.16,.1],[.002,.049,.157,.09],[.004,.065,.151,.11],[.006,.077,.15,.12],[.008,.086,.146,.14],[.009,.089,.137,.17],[.011,.097,.144,.19],[.015,.109,.142,.25],[.019,.126,.128,.31],[.023,.14,.119,.36],[.029,.16,.117,.45],[.043,.178,.109,.57],[.061,.20,.087,.79],[.08,.211,.076,1.03],[.097,.217,.072,1.26],[.112,.222,.06,1.46],[.122,.22,.063,1.63],[.138,.222,.06,1.77],[.159,.215,.048,1.99],[.177,.202,.042,2.19],[.196,.184,.04,2.43],[.212,.168,.029,2.52],[.218,.15,.03,2.71],[.223,.133,.022,2.93],[.225,.113,.015,3.05],[.224,.107,.009,3.15]];
 function cap(i,a){
  let [x,y,r,theta]=path[i],w=r*(1+.037*cos(3*a+i*.29)+.039*sin(5*a-.73*i)+.014*sin(8*a+.21*i));
  const axis=.764,normal=w*cos(a),depth=w*sin(a);
  const shift=1.38*x+normal*cos(theta);
  const X=cos(axis)*shift+sin(axis)*depth,Z=-sin(axis)*shift+cos(axis)*depth;
  const warp=.19*Z+.031*r*sin(3*a);
  return [X,1.846+y-w*cos(a)*sin(theta)+warp,.012+Z-y*.123]
 }
 const tipStart=batches.length;
 loft('Felt',72,path.length-1,(i,a,j)=>[...cap(i,a),i>=3&&i<=7?brass:wool,(.918+.12*sin(1.31*i)+.09*sin(6*a-i*.6)+.042*sin(j*18+i*42))*(i===2||i===8?.6:1)]);
 // Fine stitched hems and gold laurel embroidery follow the brim surface.
 for(let k=0;k<60;k++){
  const a=k*TAU/60;
  loft('Bronze',6,3,(i,q)=>[...brimAt(.233+.0013*cos(q),a+i*.021,.0108+.00125*sin(q)),brass])
 }
 for(let k=0;k<3;k++)for(let j=-3;j<=3;j++){
  const a=TAU*(k/3+.065)+j*.128;
  loft('Bronze',8,7,(i,q)=>{
   const u=i/7,w=.0045*sin(u*PI);
   return [...brimAt(.181+.042*u+w*cos(q),a+.116*u*Math.sign(j),.011+.0014*sin(q)),brass]
  })
 }
 const chimeStart=batches.length;
 const point=cap(path.length-1,PI/2),dome=[[.078,.006],[.077,.018],[.071,.026],[.063,.032],[.052,.033],[.035,.035],[.027,.04],[.024,.044],[.019,.045],[.017,.04],[.022,.032],[.026,.011],[.012,.011],[.009,.006]];
 loft('Bronze',40,dome.length-1,(i,a)=>[point[0]+dome[i][1]*cos(a),point[1]-.105+dome[i][0],point[2]+dome[i][1]*sin(a),brass,i>9?.36:1],true);
 loft('Bronze',20,8,(i,a)=>[point[0]+.007*cos(a),point[1]-.032+i*.0048,point[2]+.007*sin(a),brass],false);

 // Narrow the brim while preserving the sculpted crown and its pendant.
 for(let k=capStart;k<chimeStart;k++){
  if(k===tipStart)continue;
  const v=batches[k].pos;
  for(let i=0;i<v.length;i+=3){v[i]*=.91;v[i+2]*=.92}
 }
 const idx=new Uint32Array(batches.reduce((n,p)=>n+p.tri.length,0));
 let it=0;
 for(const mesh of batches){
  for(let i of mesh.tri)idx[it++]=i+mesh.offset;
  // Collapse the palette indices once. Matrix blend is shared by both backends.
  mesh.slots=new Uint16Array(mesh.j.length);
  for(let i=0;i<mesh.j.length;i++)mesh.slots[i]=mesh.j[i]*16;
  const type=mesh.name,albedo=mesh.colors.slice(),v=mesh.pos,uv=mesh.uv;
  for(let i=0,j=0;i<v.length;i+=3,j+=2){
   const x=v[i],y=v[i+1],z=v[i+2];
   let r=albedo[i],g=albedo[i+1],b=albedo[i+2];
   if(type==='Hair'||type==='Strand'){r*=.965;g*=.92;b*=.88}
   if(type==='Indigo'||type==='Wool'){g*=.8;b*=.84}
   if(type==='Leather'){r*=2.35;g*=1.72;b*=.91}
   if(type==='Silk'){g*=.924;b*=.9}
   if(type==='Indigo'){r*=1.21;g*=1.04}
   if(type==='Bronze'){r*=.87;g*=.877}
   if(type==='Leather'||(r>g*2.1&&r>.105&&g<.18&&y<1.51)){r*=.71;g*=.85;b*=1.08}
   if(type==='Face'){
    const blush=exp(-(((abs(x)-.046)/.022)**2+((y-1.744)/.017)**2));
    g*=1-.29*blush;b*=1-.16*blush
   }
   if(!['Face','Iris','Skin','Ink','Lips'].includes(type)){
    const grain=.97+.06*sin(621*x+732*y+826*z)+.075*cos(2388*x-1327*y+781*z);
    r*=grain;g*=grain;b*=grain
   }
   albedo[i]=r;albedo[i+1]=g;albedo[i+2]=b
  }
  mesh.albedo=albedo
 }
 const out={idx,v:new Float32Array(count*6),support:[[0,0,0],[0,0,0]],shadow:new Float32Array(count*3),
    joints:links,triangleCount:idx.length/3,pose};
 const weights=Object.create(null),foot=new T.Vector3();
 // A full cycle of the gait has two planted intervals. Solve the ankle
 // against the ground, then use both segment lengths to solve the knee.
 function step(u,stride,run,walk,side,hip,cross,turn,state){
  const suffix=side>0?'.L':'.R',leg=links['Leg'+suffix],knee=links['Shin'+suffix],ankle=links['Foot'+suffix],toe=links['Toe'+suffix];
  // On release, finish the foot already in swing before taking the
  // smaller balancing step. The planted foot is stationary until then.
  const stopping=state.stop>0&&state.stop<1;
  const first=u>=.455&&u<.955;
  const f=stopping?fade(first?0:.428,first?.523:1,state.stop):0;
  const reach=stopping?state.lastSpeed*(1-f):walk;
  const motion=stopping?state.lastRun:run;
  const stance=.565-.177*motion,travel=2*stride;
  const swing=sat((u-stance)/(1-stance)),start=stance*stride;
  // The planted sole moves back exactly the distance the root advances.
  const mid=fade(0,1,swing);
  const lead=start-travel*u+travel*mid;
  const rise=(.104+.097*motion)*sin(PI*swing)**2*(1+.29*cos(PI*swing))*reach+(stopping?.043*sin(PI*f)*state.lastSpeed:0);
  let toeOff=fade(stance-.18,stance+.073,u)*(1-fade(.2,.91,swing));
  let heel=(1-fade(0,.116,u))+fade(.66,1,swing);
  const pitch=reach*((.42+.28*motion)*toeOff-.142*heel);
  const pivot=pitch>0?.137:-.078;
  const ankleHeight=.104*cos(pitch)+pivot*sin(pitch)+rise;
  const forward=reach*lead-(1-reach)*side*.062+.104*sin(pitch)+pivot*(1-cos(pitch))+.088*side*sin(cross);
  const h=hip-ankleHeight;
  const A=.4471,B=.4262,len=sat(hypot(h,forward),.35,A+B-.00018);
  const bend=acos(sat((len*len-A*A-B*B)/(2*A*B),-1,1));
  const flex=-atan2(forward,h)-atan2(B*sin(bend),A+B*cos(bend));
  leg.rotation.set(flex+.0224,-cross*.91,-side*.009*walk+.018*sin(u*TAU)*walk*side,'YXZ');
  knee.rotation.x=bend-.0482;
  ankle.rotation.x=pitch-flex-bend+.0258;
  ankle.rotation.y=side*(.087-.05*walk);
  toe.rotation.x=-pitch*(pitch>0?.8:.25);
  const arm=links['Arm'+suffix],elbow=links['Elbow'+suffix],hand=links['Hand'+suffix];
  const swingArm=cos(TAU*(u-.029));
  arm.rotation.set(.061+walk*((.304+.19*run)*swingArm+.12*run),-side*.09,side*(.018+walk*.041)+.025*turn);
  elbow.rotation.x=-.204-.063*side-walk*(.131+.54*run+.109*max(0,-swingArm));
  hand.rotation.y=side*.088;hand.rotation.z=-side*(.064+.047*walk);
  for(let i=0;i<4;i++)links['Digit'+i+suffix].rotation.z=-side*(.148+.049*i+.22*walk);
  return (1-fade(.009,.081,rise))*(1-.12*abs(pitch))
 }
 function pose(p,m,cam,scale){
  const t=p.t,doll=m.ink,inspect=p.detail||0,phase=p.phase,u=phase/TAU-Math.floor(phase/TAU);
  const walk=sat(p.speed),run=sat(p.run||0),turn=p.turn||0;
  const head=links.Head,neck=links.Neck,hip=links.Hips;
  const factor=doll?1.775:1.335;
  const yaw=PI-p.heading;
  parent.rotation.y=yaw;
  parent.scale.set(doll?1.285:1.07,1,doll?1.18:1.04);
  head.scale.set(factor*(doll?.957:1),factor,factor);head.position.y=doll?.161:.124;
  const chest=links.Chest,breath=sin(t*2.24);
  const gait=cos(phase-.13)*walk,lift=sin(phase*2-.52);
  const shift=sin(phase+.18)*walk;
  const cross=-.078*gait+(1-walk)*.049;
  const settling=p.stop>0&&p.stop<1;
  const support=settling?p.lastSpeed*(1-fade(.55,.99,p.stop)):walk;
  const pelvis=.969+support*(-.036-(.026+run*.012)*cos(2*phase-.23)+.015*run)+.002*breath*(1-walk);
  hip.position.set(-shift*.026+(1-walk)*.024,pelvis,-.006);
  hip.rotation.y=cross;
  const lead=(wrap(p.aim-p.heading)||0)*(1-inspect);
  const watch=p.watch||0,lookUp=p.lookUp||0;
  const scanning=(1-walk)*(1-inspect)*fade(.45,1.5,t%9.1)*(1-fade(2.4,3.32,t%9.1));
  const focus=sat(-lead*.75+watch+scanning*.162,-.63,.63);
  const listen=p.flash||0;
  const lean=.047*walk+.109*run;
  links.Spine.rotation.set(lean*.57,-cross*.8,.027*shift+.042*turn);
  chest.rotation.set(.01*breath+lean*.43,-cross*1.28+.18*focus,.019*shift-.024*turn);
  // The neck follows the gaze first. Counter-rotate the thorax, keep
  // a quiet horizon in the walk cycle, and let the eyes precede a turn.
  const nod=sin(t*1.52)*.017+lift*walk*.015;
  neck.rotation.set(-lean*.59-.03+.42*lookUp,.36*focus-.5*chest.rotation.y,-.021*shift);
  head.rotation.set(nod-lean*.38-.036+.61*lookUp-.102*listen-.056*inspect,.49*focus-.37*chest.rotation.y-.013*gait+.04*sin(t*1.32)*(1-walk),.016*sin(t*1.017)-.027*shift-.041*turn,'YXZ');
  const blink=1-fade(.038,.119,min(...[2.41,6.33,6.7,11.42,15.73].map(k=>abs(t%17.07-k))));
  const smile=.22+.38*(p.wave||0)+.22*inspect+.068*sin(t*1.45);
  for(let s of ['.R','.L']){
   weights['Blink'+s]=blink;weights['Smile'+s]=smile;
   weights['LidRaise'+s]=.096+.36*listen;weights['LidTighten'+s]=.23*run;
   weights['BrowInnerUp'+s]=.18+.23*listen;
   weights['BrowOuterUp'+s]=(s==='.R'?.15:.051)+.23*listen;weights['CheekLift'+s]=smile*.78;
   weights['Dimple'+s]=smile*.4;weights['LookUp'+s]=max(0,-lookUp)*.61;
   weights['LookDown'+s]=max(0,lookUp)*.83
  }
  weights.LipsPart=.023+.16*run+.17*listen;weights.JawOpen=.074*listen;
  for(let morph of morphs)morph(weights);
  links.Fringe.rotation.x=.016*sin(t*2)+.019*gait;
  links.Chime.rotation.set(.08*sin(t*2.5)+.19*gait,0,.105*cos(t*3.4)+.106*turn);
  links.Satchel.rotation.x=.03*breath+.068*walk*lift;
  for(let i=0;i<5;i++){
   const mantle=links['Mantle'+i];
   mantle.rotation.set(.035*sin(t*2.17-i*.72)+.047*walk+.046*run,.028*cos(t*2.11-i*.8)-.055*turn,.015*sin(t*2.9-i*.39));
   for(let j=0;j<2;j++){
    const tail=links['Wind'+j+'_'+i];
    tail.rotation.set(.065*sin(t*3.33-i*1.07+j*.41)+.025*walk,.061*cos(t*2.59-i*.81+j*.29)-.079*turn,.025*sin(t*3.4-i*.91))
   }
  }
  let stride=p.stride||.609;
  out.support[0][2]=step(u,stride,run,walk,1,pelvis,cross,turn,p);
  out.support[1][2]=step((u+.5)%1,stride,run,walk,-1,pelvis,cross,turn,p);
  parent.updateMatrixWorld(true);bones.update();
  const elev=.454-.297*inspect,sy=sin(elev),cy=cos(elev);
  const size=scale*m.height/(doll?2.29:2.045);
  for(let n=0;n<2;n++){
   const a=links[n?'Foot.R':'Foot.L'];
   foot.set(0,-.097,a.rotation.x>.1?.138:.035).applyMatrix4(a.matrixWorld);
   out.support[n][0]=foot.x*size;out.support[n][1]=sy*foot.z*size
  }
  skin(bones.boneMatrices,p,size,sy,cy,focus,doll,inspect,cam);
 }

 function skin(M,p,size,sy,cy,focus,doll,inspect,cam){
  const P=out.v,S=out.shadow;
  const lightX=doll?.62:.692,lightY=doll?.765:.665,lightZ=doll?.117:-.234;
  const Y=p.y,dep=1.73*(Y-710);
  const eyeX=focus*5+.29*sin(2*p.t),eyeY=-(p.lookUp||0)*6+.27*sin(1.55*p.t);
  for(const part of batches){
   const {name,pos:A,normal:N,slots:J,w:W,albedo:C,uv:U}=part;
   const face=name==='Face',eyes=name==='Iris',metal=name==='Bronze',hair=name==='Hair'||name==='Strand';
   const ink=name==='Ink'||name==='Lips',wool=name==='Felt'||name==='Indigo';
   for(let i=0,j=0,k=6*part.offset,l=3*part.offset;i<A.length;i+=3,j+=4,k+=6,l+=3){
    const x=A[i],y=A[i+1],z=A[i+2],a=N[i],b=N[i+1],c=N[i+2];
    let X=0,H=0,Z=0,nx=0,ny=0,nz=0;
    for(let n=j;n<j+4;n++){
     const o=J[n],w=W[n];if(!w)continue;
     X+=w*(M[o]*x+M[o+4]*y+M[o+8]*z+M[o+12]);
     H+=w*(M[o+1]*x+M[o+5]*y+M[o+9]*z+M[o+13]);
     Z+=w*(M[o+2]*x+M[o+6]*y+M[o+10]*z+M[o+14]);
     nx+=w*(M[o]*a+M[o+4]*b+M[o+8]*c);
     ny+=w*(M[o+1]*a+M[o+5]*b+M[o+9]*c);
     nz+=w*(M[o+2]*a+M[o+6]*b+M[o+10]*c)
    }
    const inv=1/sqrt(.000001+nx*nx+ny*ny+nz*nz);
    nx*=inv;ny*=inv;nz*=inv;
    const dot=nx*lightX+ny*lightY+nz*lightZ;
    const view=abs(ny*sy+nz*cy);
    let rim=sat(1-view);rim*=rim*rim*sat(dot*1.24+.24);
    let shade=doll?sat(.36+.67*dot):.28*sat(.48+dot*.71)+.72*fade(-.18,.29,dot);
    const ao=1-.24*fade(.09,0,H);
    let r=C[i],g=C[i+1],b0=C[i+2];
    if(doll&&!eyes&&!ink){
     if(metal){r*=.83;g*=.804;b0*=.78}
     if(wool){r*=1.12;g*=.944;b0*=.93}
     if(face){r*=1.045;g*=.957;b0*=.887}
    }
    let glow=0;
    if(eyes){
     const u=U[j/2],v=U[j/2+1],side=u>.5?1:-1;
     const tx=(((u-(u>.5?.54:0))/.46-.443)*side*44-eyeX)/10.56,ty=((y-1.781)*1000+10.23-eyeY)/11.48;
     const radius=sqrt(tx*tx+ty*ty);
     const sclera=fade(.84,1.08,radius);
     const amber=fade(.43,.58,radius)*(1-fade(.7,.98,radius))*sat(.4-ty);
     const gleam=1-fade(.009,.052,(tx+.26)**2+(ty-.24)**2);
     const lid=1-.53*fade(.55,.99,v);
     r=(.027+.53*amber+.87*sclera)*lid+gleam;
     g=(.012+.22*amber+.784*sclera)*lid+gleam;
     b0=(.011+.025*amber+.71*sclera)*lid+gleam;
     shade=.87;rim=0
    }else if(face||name==='Skin'){
     const brim=fade(1.75,1.823,y);
     shade=shade*.51+.38-.215*brim;
     r*=1.1;g*=.99;b0*=.91;rim*=.43
    }else if(ink){
     shade=.35;rim=0;
     if(name==='Lips'){r=.11;g=.021;b0=.026}
    }else if(hair){
     glow=.048*fade(.2,.77,dot)*(1-fade(.12,.37,abs(ny-.25)));
     shade*=.84
    }else if(metal||name==='Gem'){
     let glint=sat(nx*.43+ny*.721+nz*.54);glint*=glint;glint*=glint;glint*=glint;
     glow=.71*glint*glint;
     shade=sat(shade*1.15-.072)
    }else if(wool)glow=.019*sat(ny+.23);
    let energy=ao*(.397+.69*shade);
    const light=glow+rim*(doll?.148:.182);
    P[k+3]=min(255,260*sqrt(energy*r+light)+3);
    P[k+4]=min(255,248*sqrt((energy+.026)*g+light*.642)+2);
    P[k+5]=min(255,242*sqrt((.58+.364*shade)*b0+light*.317)+4);
    X*=size;Z*=size;H*=size;
    S[l]=X;S[l+1]=H;S[l+2]=Z*sy;
    P[k]=p.x+X;P[k+1]=Y-H*cy+Z*sy;P[k+2]=dep+H*sy+Z*cy+28;
   }
  }
 }
 return out
}
return {load,create}
})();
