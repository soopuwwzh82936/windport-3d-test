'use strict';
// Windport / 阿沐. Blender glTF skin, shared by the hardware and the software renderer.
// All coordinates below are in metres. +Z faces forward in the bind pose.
const QuayActor=(()=>{
const T=THREE,{sin,cos,atan2,abs,max,min,PI,exp,hypot,sqrt,acos}=Math,TAU=2*PI;
const sat=(x,a=0,b=1)=>max(a,min(b,x)),mix=(a,b,t)=>a+t*(b-a);
function fade(a,b,x){let k=sat((x-a)/(b-a));return k*k*(3-2*k)}
const wrap=x=>atan2(sin(x),cos(x));
let pending;
function load(cast){
 if(cast)return Promise.resolve(create(null,cast));
 const raw=pending||=fetch('Amu.glb').then(res=>{if(!res.ok)throw Error('Amu.glb '+res.status);return res.arrayBuffer()});
 return raw.then(bytes=>create(bytes,cast))
}
function create(bytes,cast){
 const parent=new T.Group(),links={},batches=[],morphs=[];
 let count=0,out,travel,bones;
 if(!cast){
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

 const skeleton=file.skins[0],bind=attribute(skeleton.inverseBindMatrices).array;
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
 bones=new T.Skeleton(joints);

 const ids=Object.fromEntries(joints.map((o,i)=>[o.name,i]));
 // Keep indexed triangles and all nonzero skin weights. Keep sparse facial
 // offsets in memory, no texture atlas or view-dependent silhouettes.

 function add(name,pos,normal,colors,tri,indices,weights,uv){
  const n=pos.length/3,j=indices||new Uint16Array(n*4),w=weights||new Float32Array(n*4);
  if(!weights)for(let i=0;i<n;i++){j[i*4]=ids.Head;w[i*4]=1}
  const part={name,pos,normal,colors,tri,j,w,uv,offset:count};
  batches.push(part);count+=n;return part
 }
 // Sculpt in head coordinates, then carry the same deformation through every
 // shape key. The lid, iris and face seam must meet even during a blink.
 function portrait(src,doll){
  const out=src.slice();
  for(let i=0;i<src.length;i+=3){
   let x=1000*src[i],h=1000*src[i+1]-1781,z=1000*src[i+2],q=abs(x),side=x<0?-1:1;
   const front=fade(56,113,z),lower=fade(-17,-103,h);
   const eye=fade(0,14,q)*fade(79,58,q)*fade(31,8,h)*fade(-43,-25,h)*front;
   const jaw=fade(-18,-63,h)*fade(-125,-68,h);
   const tip=exp(-((x/12)**2+((h+43)/10.8)**2))*front;
   const lips=fade(-47,-66,h)*fade(-104,-83,h)*fade(57,29,q)*front;
   const a=(q-36)/22;
   let dx=(doll?7.1:2.3)*-a*eye+(doll?1:-.5)*eye;
   let dh=eye*((h+11)*(doll?.171:.004)-a*(doll?2.1:.67));
   dx-=(doll?.311:.164)*q*lips;
   dh+=lips*(doll?1:.6)+tip*1.25;
   let dz=-(doll?6.6:4.2)*tip+front*(1.85*fade(-45,-67,h)-12*fade(-78,-118,h))-.65*lips+.42*eye;
   dx+=q*jaw*(doll?.015:-.063);
   dh+=lower*(doll?12:3.7);
   out[i]=side*(q+dx)*.001;out[i+1]=(1781+h+dh)*.001;out[i+2]=(z+dz)*.001
  }
  return out
 }
 // Bake the tint into the two distinct face meshes once. Recalculate
 // normals from the new cheek and nose contours, not the old head.
 function complexion(part,rest,doll){
  const mesh=new T.BufferGeometry();
  mesh.setAttribute('position',new T.BufferAttribute(rest,3));
  mesh.setIndex(new T.BufferAttribute(part.tri,1));mesh.computeVertexNormals();
  const rgb=part.colors.slice();
  for(let i=0;i<rgb.length;i+=3){
   const x=rest[i],y=rest[i+1],z=rest[i+2];
   let r=rgb[i],g=rgb[i+1],b0=rgb[i+2];
   const blush=exp(-(((abs(x)-.048)/.021)**2+((y-1.747)/.015)**2));
   const lip=fade(.043,.018,abs(x))*fade(.014,.005,abs(y-(doll?1.721:1.711)))*fade(.075,.12,z);
   const soft=.685-.33*lip;
   r=mix(r,.983,soft);g=mix(g,.602,soft);b0=mix(b0,.407,soft);
   g*=1-(doll?.21:.146)*blush;b0*=1-.132*blush;
   const chin=fade(1.713,1.656,y);
   const bridge=exp(-((x/.01)**2+((y-(doll?1.742:1.738))/.011)**2));
   const underNose=exp(-((x/.0093)**2+((y-(doll?1.734:1.73))/.004)**2));
   r*=1.033-.082*underNose;g*=.983-.043*chin-.102*bridge-.22*underNose;b0*=.931-.057*chin-.096*bridge-.19*underNose;
   const crease=fade(.029,.011,abs(x))*exp(-(((y-(doll?1.717:1.711))/.0045)**2))*fade(.07,.105,z);
   g*=1-.21*crease;b0*=1-.18*crease;

   const socket=exp(-(((abs(x)-.038)/.025)**2+((y-1.781)/.012)**2))*fade(.06,.105,z);
   const hairShade=fade(1.776,1.838,y);
   const cheekLight=exp(-(((abs(x)-.046)/.023)**2+((y-1.753)/.008)**2));
   rgb[i]=r*(1-.16*socket-.12*hairShade+.057*cheekLight);
   rgb[i+1]=g*(1-.29*socket-.22*hairShade+.04*cheekLight);
   rgb[i+2]=b0*(1-.27*socket-.19*hairShade+.043*cheekLight)
  }
  const normals=mesh.attributes.normal.array;
  for(let i=0;i<normals.length;i++)normals[i]=mix(part.normal[i],normals[i],.232);
  return {rgb,normals}
 }
 function shapeSet(part,s,mesh,doll){
  const basis=part.pos,rest=portrait(basis,doll),deltas=[];
  const skin=part.name==='Face'?complexion(part,rest,doll):null;
  s.targets.forEach((a,i)=>{
   const key=mesh.extras.targetNames[i];
   if(!/^(Blink|LidRaise|BrowInnerUp|BrowOuterUp|BrowKnit|BrowDown|CheekLift|Smile|LipsPart|LookUp|LookDown|LidTighten|JawOpen|Dimple|LipPress|Frown|MouthLeft|MouthRound)/.test(key))return;
   const off=attribute(a.POSITION).array,indices=[],vals=[];
   const moved=portrait(basis.map((v,k)=>v+off[k]),doll);
   for(let k=0;k<off.length;k++)if(abs(moved[k]-rest[k])>1e-8){indices.push(k);vals.push(moved[k]-rest[k])}
   deltas.push([key,new Uint32Array(indices),new Float32Array(vals)])
  });
  return function(weights){
   const v=part.pos;v.set(rest);
   if(skin){part.albedo.set(skin.rgb);part.normal.set(skin.normals)}
   for(const [key,ii,a] of deltas){
    const f=weights[key];if(!(abs(f)>.0005))continue;
    for(let k=0;k<a.length;k++)v[ii[k]]+=a[k]*f
   }
  }
 }
 for(const node of file.nodes)if(node.mesh!=null){
  const mesh=file.meshes[node.mesh];
  for(const s of mesh.primitives){
   const get=k=>attribute(s.attributes[k]).array;
   const name=file.materials[s.material].name;
   const part=add(name,get('POSITION'),get('NORMAL'),get('COLOR_0'),attribute(s.indices).array,get('JOINTS_0'),get('WEIGHTS_0'),get('TEXCOORD_0'));
   // Tailor the shoulder line and round off the cap of the sleeve.
   if(!s.targets){
    const v=part.pos;
    for(let i=0;i<v.length;i+=3){
     const x=v[i],y=v[i+1],z=v[i+2];
     const shoulder=fade(.116,.272,abs(x))*fade(1.262,1.443,y)*fade(1.63,1.54,y)*fade(.228,.113,abs(z));
     v[i]-=.046*x*shoulder;
     v[i+1]-=.019*shoulder;
     if(y>.73&&y<1.541&&z<-.17&&abs(x)<.47){
      const lift=fade(-.173,-.34,z)*fade(1.54,1.182,y);
      v[i]+=.064*lift
     }
    }
    continue
   }
   morphs.push(shapeSet(part,s,mesh,false))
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

 // A length of the same crimson thread on the painted traveller.
 for(let side of [1,-1])loft('Promise',9,15,(i,a)=>{
  const d=i/15;
  return [point[0]+side*(.007+.022*d)+.004*sin(a),point[1]-.013-d*(side>0?.117:.078),point[2]-.136*d+.002*cos(a),[.72,.062,.014]]
 });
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
 out={idx,v:new Float32Array(count*6),support:[[0,0,0],[0,0,0]],shadow:new Float32Array(count*3),
    joints:links,triangleCount:idx.length/3,pose};
 // Build a separate small-screen index buffer for the harbour camera.
 // Seam vertices that control the eyes and mouth are never welded into
 // the cheeks. Keep the full authored topology in the portrait viewer.
 function makeTravelMesh(){
  let total=0;const tri=[],draw=[];
  for(const src of batches){
   const {name,pos,tri:faces}=src;
   if(name==='Strand')continue;
   const cell={Ink:.0026,Face:.0068,Iris:.0022,Lips:.0021,Hair:.0154,
     Skin:.010,Silk:.014,Bronze:.0085,Felt:.021,Indigo:.018,Linen:.018,Wool:.018,Leather:.016,Gem:.008}[name]||.005;
   const lut=new Map(),entries=[],indices=new Uint32Array(pos.length/3);
   for(let i=0;i<pos.length;i+=3){
    const x=pos[i],y=pos[i+1],z=pos[i+2];
    const lip=name==='Face'&&z>.086&&abs(x)<.034&&abs(y-1.709)<.006;
    const eye=name==='Face'&&z>.074&&abs(x)<.062&&abs(y-1.771)<.014;
    const d=lip?.0015:eye?.0028:cell;
    let key=Math.round(x/d)+4096*Math.round(y/d)+16777216*Math.round(z/d);
    // Preserve rings of the crown and trim, which have different dyes on
    // adjacent courses. Reduce around their circumference, never across.
    if(name==='Felt')key=Math.floor(i/6);
    else if(name==='Silk'&&pos.length>30000)key=key*8+Math.round(src.albedo[i]*5);
    else if(name==='Indigo'||name==='Linen'||name==='Leather')key=key*64+Math.round(src.albedo[i]*16);
    let j=lut.get(key);
    if(j==null){
     j=total+entries.length;lut.set(key,j);entries.push(i)
    }
    indices[i/3]=j
   }
   const seen=new Set();
   for(let i=0;i<faces.length;i+=3){
    const x=indices[faces[i]],y=indices[faces[i+1]],z=indices[faces[i+2]];
    if(x===y||x===z||y===z)continue;
    const l=min(x,y,z),r=max(x,y,z),key=l*4294967296+(x+y+z-l-r)*65536+r;
    if(!seen.has(key)){seen.add(key);tri.push(x,y,z)}
   }
   draw.push({...src,offset:total,samples:Uint32Array.from(entries)});
   total+=entries.length
  }
  return {v:new Float32Array(6*total),shadow:new Float32Array(3*total),
    idx:Uint32Array.from(tri),draw,support:out.support}
 }
 travel=makeTravelMesh();
 out.travelTriangles=travel.idx.length/3;
 }else{
  // The miniature has its own bind geometry and pivots. The controller
  // only needs local rotations, so loading the A model is unnecessary.
  const names=['Root','Hips','Spine','Chest','Neck','Head','Fringe','Chime','Satchel'];
  for(const side of ['.L','.R'])for(const part of ['Clavicle','Arm','Elbow','Hand','Thumb','Digit0','Digit1','Digit2','Digit3','Leg','Shin','Foot','Toe'])names.push(part+side);
  for(let i=0;i<5;i++)names.push('Mantle'+i,'Wind0_'+i,'Wind1_'+i);
  for(const name of names)links[name]=new T.Bone();
  out=cast;out.pose=pose;out.joints=links;
 }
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
  const stance=.59-.208*motion,travel=2*stride;
  const swing=sat((u-stance)/(1-stance)),start=stance*stride;
  // The planted sole moves back exactly the distance the root advances.
  const mid=fade(0,1,swing);
  const lead=start-travel*u+travel*mid;
  const rise=(.075+.117*motion)*sin(PI*swing)**2*(1+.23*cos(PI*swing))*reach+(stopping?.034*sin(PI*f)*state.lastSpeed:0);
  let toeOff=fade(stance-.195,stance+.064,u)*(1-fade(.17,.81,swing));
  let heel=(1-fade(0,.116,u))+fade(.66,1,swing);
  const pitch=reach*((.48+.273*motion)*toeOff-.102*heel);
  const pivot=pitch>0?.137:-.078;
  const ankleHeight=.1068*cos(pitch)+pivot*sin(pitch)+rise;
  const forward=reach*lead-(1-reach)*side*.079+.104*sin(pitch)+pivot*(1-cos(pitch))+.088*side*sin(cross);
  // The stance leg stays under the weight of the trunk. Offset the leg
  // from the moving pelvis so a planted boot doesn't sway sideways.
  const lateral=links.Hips.position.x;
  const roll=links.Hips.rotation.z,offset=side*(.014+.037*walk)+lateral;
  const h=hip-ankleHeight+side*.088*sin(roll);
  const abd=-atan2(offset,h)-roll;
  const A=.4471,B=.4262,len=sat(hypot(h,forward,offset),.35,A+B-.00018);
  const bend=acos(sat((len*len-A*A-B*B)/(2*A*B),-1,1));
  const flex=-atan2(forward,h)-atan2(B*sin(bend),A+B*cos(bend));
  leg.rotation.set(flex+.0224,-cross*.98,abd,'YZX');
  knee.rotation.x=bend-.0482;
  ankle.rotation.x=pitch-flex-bend+.0258;
  ankle.rotation.y=side*(.139-.103*walk);ankle.rotation.z=-abd-roll;
  toe.rotation.x=-pitch*(pitch>0?.8:.25);
  if(cast){
   const target=cast.feet[side>0?1:0];
   target.y=rise*322;
   target.z=322*(reach*lead-(1-reach)*side*.079);
   target.x=side*(50-9*reach);
   target.pitch=pitch;target.splay=side*(.152-.121*reach)
  }
  const arm=links['Arm'+suffix],elbow=links['Elbow'+suffix],hand=links['Hand'+suffix];
  // Clavicle, upper arm, forearm and fingers overlap in time. The
  // elbows lead on the backswing, wrists follow on the return.
  const phi=TAU*u,rest=1-walk,breath=sin(2.24*state.t+.66*side);
  const armSwing=cos(phi-.06),foreSwing=cos(phi-.43);
  const clav=links['Clavicle'+suffix];
  const wave=side>0?(state.greeting||0)*rest:0;
  const greet=wave*sin(state.t*11.7),bendWrist=sin(phi-.86)*walk;
  clav.rotation.set(.015*breath,side*(.022+.066*armSwing*walk+.065*wave),
   side*(-.112+.012*breath+.048*sin(phi-.34)*walk+.148*wave));
  const pull=walk*(.336+.218*run);
  arm.rotation.set(.193+.028*breath*rest+.047*side*rest+pull*armSwing-1.304*wave,
   side*(-.115-.071*foreSwing*walk-.11*wave),side*(.127+.066*walk+.015*side-.02*breath*rest+.31*wave)+.048*turn,'ZXY');
  elbow.rotation.set(-.314+rest*(.098*side-.045*breath)-walk*(.133+.435*run+.127*max(0,-foreSwing))+.102*foreSwing*walk-1.355*wave,
   side*(.101+.033*armSwing*walk+.268*wave),-side*(.075+.071*max(0,-foreSwing)*walk)+.136*greet,'YXZ');
  hand.rotation.set(.076+.078*bendWrist-.357*wave,side*(.161+.052*breath-1.413*wave),-side*(.056+.034*walk)+.296*greet);
  for(let i=0;i<4;i++)links['Digit'+i+suffix].rotation.z=-side*(.097+.058*(3-i)+.074*walk+.136*run-.191*wave);
  return (1-fade(.009,.081,rise))*(1-.12*abs(pitch))
 }
 function pose(p,m,cam,scale){
  const t=p.t,doll=m.ink,inspect=p.detail||0,phase=p.phase,u=phase/TAU-Math.floor(phase/TAU);
  const walk=sat(p.speed),run=sat(p.run||0),turn=p.turn||0;
  const head=links.Head,neck=links.Neck,hip=links.Hips;
  const factor=doll?1.91:1.403;
  const yaw=PI-p.heading;
  parent.rotation.y=yaw;
  parent.scale.set(doll?1.175:1.018,1,doll?1.135:1.015);
  head.scale.set(factor*(doll?.967:1),factor*(doll?.983:1),factor);head.position.y=doll?.122:.115;
  const chest=links.Chest,breath=sin(t*2.24);
  const gait=cos(phase-.13)*walk,lift=sin(phase*2-.52);
  const shift=sin(phase+.18)*walk;
  const cross=-.101*gait+(1-walk)*.084;
  const settling=p.stop>0&&p.stop<1;
  const support=settling?p.lastSpeed*(1-fade(.45,.99,p.stop)):walk;
  const pelvis=.963+support*(-.039-(.024+run*.017)*cos(2*phase-.48)+.011*run)+.002*breath*(1-walk);
  const settle=(1-walk)*(.038+.006*sin(.91*t));
  const sway=(.036-.012*run)*shift;
  hip.position.set(sway+settle,pelvis,-.006);
  hip.rotation.set(0,cross,.042*shift+.032*(1-walk),'YXZ');
  const lead=(p.gazeLead??(wrap(p.aim-p.heading)||0))*(1-inspect);
  const watch=p.watch||0,lookUp=p.lookUp||0;
  const scanning=(1-walk)*(1-inspect)*fade(.45,1.5,t%9.1)*(1-fade(2.4,3.32,t%9.1));
  const focus=sat(-lead*.69+watch+scanning*.135+.094*inspect*sin(.83*t),-.603,.603);
  const listen=p.flash||0;
  const lean=.022+.037*walk+.163*run;
  links.Spine.rotation.set(lean*.64,-cross*.89,-.083*shift-.086*(1-walk)+.048*turn);
  chest.rotation.set(.008*breath+lean*.36,-cross*1.14+.18*focus-.066*(p.greeting||0),.014*shift+.031*(1-walk)+.012*turn);
  // The neck follows the gaze first. Counter-rotate the thorax, keep
  // a quiet horizon in the walk cycle, and let the eyes precede a turn.
  const nod=sin(t*1.52)*.012+lift*walk*.013+.018*sin(t*.83)*(1-walk)+.061*(p.greeting||0)*sin(5.1*t);
  neck.rotation.set(-lean*.59-.03+.42*lookUp,.36*focus-.5*chest.rotation.y,.017*shift+.012*(1-walk));
  head.rotation.set(nod-lean*.38-.016+.61*lookUp-.102*listen-.014*inspect,.49*focus-.37*chest.rotation.y-.013*gait+.04*sin(t*1.32)*(1-walk),.016*sin(t*1.017)-.027*shift-.041*turn,'YXZ');
  if(!cast){
  const blink=1-fade(.038,.119,min(...[2.41,6.33,6.7,11.42,15.73].map(k=>abs(t%17.07-k))));
  const quiet=1-walk,notice=sat(abs(focus)*1.35+listen*.72),joy=p.wave||0;
  const smile=(doll?.125:.048)+(doll?.52:.39)*joy+.048*sin(t*1.1)*quiet-.05*run;
  const thinking=quiet*fade(2.1,2.8,t%11)*(1-fade(4.2,5.1,t%11));
  for(let s of ['.R','.L']){
   const left=s==='.L',open=1-blink;
   weights['Blink'+s]=blink;
   weights['Smile'+s]=smile*(left?.92:1.05);
   weights['LidRaise'+s]=(.19*notice+.084*thinking)*open;
   weights['LidTighten'+s]=((doll?.005:.093)+.153*run+.251*joy+.13*thinking)*open;
   weights['BrowInnerUp'+s]=(doll?.18:.08)+.19*notice+.18*thinking;
   weights['BrowOuterUp'+s]=.027+(left?.198:.106)*notice+.036*sin(1.1*t);
   weights['BrowKnit'+s]=.18*thinking+.16*run;
   weights['BrowDown'+s]=.145*run;
   weights['CheekLift'+s]=max(0,smile)*.64;
   weights['Frown'+s]=.105*thinking;
   weights['Dimple'+s]=max(0,smile)*.37;weights['LookUp'+s]=max(0,-lookUp)*.61*open;
   weights['LookDown'+s]=max(0,lookUp)*.83*open
  }
  weights.LipsPart=.104+.153*run+.17*listen+.116*joy;
  weights.MouthRound=.064*listen;weights.LipPress=.112*thinking;
  weights.JawOpen=.067*listen+.045*joy;weights.MouthLeft=.045*thinking;
  for(let morph of morphs)morph(weights,doll);
  }
  links.Fringe.rotation.x=.016*sin(t*2)+.019*gait;
  links.Chime.rotation.set(.08*sin(t*2.5)+.19*gait,0,.105*cos(t*3.4)+.106*turn);
  links.Satchel.position.z=-.121-.029*walk;
  links.Satchel.rotation.set(.015*breath+.089*walk*(lift+.58),.052*gait,-.038*shift);
  for(let i=0;i<5;i++){
   const mantle=links['Mantle'+i];
   mantle.rotation.set(.039*sin(t*2.17-i*.72)+.058*walk+.048*run+.023*sin(2*phase-i*.77)*walk,.04*cos(t*2.11-i*.8)-.074*turn+.029*shift,.032*sin(t*2.9-i*.39));
   for(let j=0;j<2;j++){
    const tail=links['Wind'+j+'_'+i];
    tail.rotation.set(.071*sin(t*3.33-i*1.07+j*.41)+.024*walk-.021*(1-walk)+.019*walk*cos(phase-i*.76),.066*cos(t*2.59-i*.81+j*.29)+.083*walk-.094*turn,.023*sin(t*3.4-i*.91))
   }
  }
  let stride=p.stride||.609;
  out.support[0][2]=step(u,stride,run,walk,1,pelvis,cross,turn,p);
  out.support[1][2]=step((u+.5)%1,stride,run,walk,-1,pelvis,cross,turn,p);
  if(cast)return cast.deform(links,p,scale*m.height,cam);
  parent.updateMatrixWorld(true);bones.update();
  const elev=.454-.297*inspect,sy=sin(elev),cy=cos(elev);
  const size=scale*m.height/(doll?2.29:2.045);
  for(let n=0;n<2;n++){
   const a=links[n?'Foot.R':'Foot.L'];
   foot.set(0,-.097,a.rotation.x>.1?.138:.035).applyMatrix4(a.matrixWorld);
   out.support[n][0]=foot.x*size;out.support[n][1]=sy*foot.z*size
  }
  const target=inspect<.08&&(cam.h>605||cam.w>970)?travel:out;
  skin(bones.boneMatrices,p,size,sy,cy,focus,doll,inspect,target);
  return target;
 }

 function skin(M,p,size,sy,cy,focus,doll,inspect,target){
  const P=target.v,S=target.shadow;
  const lightX=doll?.62:.692,lightY=doll?.765:.665,lightZ=doll?.117:-.234;
  const Y=p.y,dep=1.73*(Y-710);
  const saccade=fade(.4,.55,p.t%6.73)*(1-fade(1.66,1.82,p.t%6.73));
  const eyeX=focus*6.7+(saccade*2.88-.85)*(1-p.speed),eyeY=-(p.lookUp||0)*8+.42*sin(1.55*p.t)-.54*saccade;
  for(const part of target.draw||batches){
   const {name,pos:A,normal:N,slots:J,w:W,albedo:C,uv:U}=part;
   const face=name==='Face',eyes=name==='Iris',metal=name==='Bronze',hair=name==='Hair'||name==='Strand';
   const ink=name==='Ink'||name==='Lips',wool=name==='Felt'||name==='Indigo';
   const samples=part.samples,n=samples?samples.length:A.length/3;
   for(let vtx=0,k=6*part.offset,l=3*part.offset;vtx<n;vtx++,k+=6,l+=3){
    const i=samples?samples[vtx]:vtx*3,j=i/3*4;
    if(name==='Promise'&&!p.dawn){P[k]=p.x;P[k+1]=p.y;P[k+2]=dep;S[l]=S[l+1]=S[l+2]=0;continue}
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
     // In a miniature the dark iris fills the opening. In the painted
     // character the upper eyelid casts a soft shadow on a warm sclera.
     const u=U[j/2],v=U[j/2+1],side=u>.5?1:-1;
     const tx=(((u-(u>.5?.54:0))/.46-.453)*44*side-eyeX)/(doll?16.9:12.66);
     const ty=((y-1.781)*1000+10.55-eyeY)/(doll?13.96:12.3);
     const radius=sqrt(tx*tx+ty*ty),pool=fade(.42,.63,radius)*(1-fade(.74,.987,radius));
     const sclera=fade(.9,1.055,radius),amber=pool*sat(.358-ty);
     const gleam=(1-fade(.006,.048,((tx+.276)*(doll?1.14:1))**2+(ty-.214)**2))*.92
      +.3*(1-fade(.001,.019,(tx-.28)**2+(ty+.375)**2));
     const lid=1-.56*fade(.63,1,v),a=doll?.68:1;
     r=(.019+.278*amber*a+.75*sclera*a)*lid+gleam;
     g=(.009+.106*amber*a+.65*sclera*a)*lid+gleam*.91;
     b0=(.009+.023*amber*a+.56*sclera*a)*lid+gleam*.8;
     shade=.85;rim=0
    }else if(face||name==='Skin'){
     const brim=fade(1.758,1.82,y);
     if(face){
      const side=sat(.52+.46*dot),under=fade(-.45,-.81,ny);
      shade=.164+.647*side-.19*brim-.15*under;
      glow=.037*fade(.54,.98,dot)+.082*fade(.134,.149,z);
      rim*=.39
     }else{shade=shade*.66+.249-.16*brim;rim*=.35}
    }else if(ink){
     shade=.42;rim=0;
     if(name==='Lips'){r=.134;g=.032;b0=.021}
     else if(y<1.742){r=.411;g=.15;b0=.093}
     else if(r>.15){r=.685;g=.355;b0=.221}
     else if(y>1.784){r=.066;g=.025;b0=.019}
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
