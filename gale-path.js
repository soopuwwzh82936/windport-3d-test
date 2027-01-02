'use strict';
function QuayInside(x,y,path){
 let ok=false;
 for(let j=path.length-2,i=0;i<path.length;j=i,i+=2){
  const xa=path[j],ya=path[j+1],xb=path[i],yb=path[i+1];
  if((ya>y)!=(yb>y)&&x<(xb-xa)*(y-ya)/(yb-ya)+xa)ok=!ok
 }return ok
}
const WindStreets=[
 {home:[736,712],img:'coastA',walk:[
 [185,938,262,881,365,812,425,734,496,675,474,659,444,596,489,541,600,468,693,411,733,409,809,454,826,479,890,451,953,428,986,420,1018,410,1084,443,1139,475,1162,501,1083,541,1017,573,879,654,747,728,623,809,537,879,409,936],
 [316,819,252,770,239,700,280,625,352,582,390,566,431,565,500,533,554,576,513,672,426,737],
 [118,634,206,592,279,535,337,490,392,437,370,340,391,277,416,244,463,248,476,352,460,398,491,472,545,529,490,612,391,599,250,684,180,674]
 ],nodes:[[214,615],[259,621],[337,547],[427,541],[418,448],[413,374],[422,294],[452,574],[475,590],[369,605],[330,664],[320,746],[366,752],[434,695],[501,634],[526,572],[610,493],[756,473],[840,500],[937,468],[1043,475],[1091,489],[790,626],[487,771],[353,864]],
 spots:[
 [1013,483,1097,211,1264,474,'向阿澄揮手',1.13],
 [669,449,502,24,764,383,'拉一下鐘繩',-.22],
 [323,534,147,236,346,484,'敲敲木門',-.6],
 [417,292,359,61,480,324,'往鹽麵包街',-.16]],
 lamp:[320,314]},
 {home:[795,817],img:'salt-lane',walk:[
 [185,692,342,605,452,535,377,494,368,438,512,404,601,348,649,311,673,275,804,272,873,350,980,363,1226,320,1301,308,1421,231,1456,240,1326,312,1230,386,1143,430,1097,488,1088,549,1138,670,1183,764,1343,886,1420,934,475,934,293,815],
 [442,444,467,382,407,311,378,241,318,194,424,168,504,208,595,301,625,355,567,415],
 [1220,351,1280,293,1378,232,1441,211,1460,231,1306,327,1224,388]
 ],nodes:[[392,474],[488,482],[543,391],[551,337],[463,338],[465,292],[399,227],[405,184],[652,370],[752,329],[801,337],[761,418],[1000,391],[1102,375],[1195,353],[1267,335],[1324,302],[1384,253],[1111,437],[1060,528],[1102,742],[1012,804],[816,837],[699,725],[580,556],[370,697],[320,693],[557,813]],
 spots:[
 [1025,375,878,52,1265,333,'問問今天的爐火',-.04],
 [399,211,302,4,475,187,'聽藍門上的風鈴',-.27],
 [478,529,64,243,361,615,'掀開貝殼布簾',-1.21],
 [799,877,638,850,1015,949,'走回碼頭',3.14],
 [743,302,639,62,842,269,'走進拱門',0],
 [1376,271,1450,66,1672,654,'望向外海',1.37]],
 lamp:[349,344]}
];
function WindPath(m){
 const {hypot,min,max,abs}=Math,{clamp,depth}=JettySteps;
 function allowed(x,y){return m.walk.some(r=>QuayInside(x,y,r))}
// A sampled ray could skip over a hairline inlet and strand a walking
// character at the corner of the steps. Split the segment at every
// polygon edge and require each whole open interval to be walkable.
function direct(a,c){
 const dx=c[0]-a[0],dy=c[1]-a[1],cuts=[0,1];
 if(!allowed(c[0],c[1]))return false;
 for(const r of m.walk)for(let j=r.length-2,i=0;i<r.length;j=i,i+=2){
  const vx=r[i]-r[j],vy=r[i+1]-r[j+1],det=dx*vy-dy*vx;
  if(abs(det)<1e-8)continue;
  const x=r[j]-a[0],y=r[j+1]-a[1],t=(x*vy-y*vx)/det,s=(x*dy-y*dx)/det;
  if(t>0&&t<1&&s>=-1e-7&&s<=1.0000001)cuts.push(t)
 }
 cuts.sort((x,y)=>x-y);
 for(let i=1;i<cuts.length;i++){
  const u=(cuts[i]+cuts[i-1])*.5;
  if(!allowed(a[0]+u*dx,a[1]+u*dy))return false
 }
 return true
}
const graphs=new WeakMap();
function path(p,x,y){
 const origin=[p.x,p.y],end=[x,y];
 let dist=(a,c)=>hypot(c[0]-a[0],(c[1]-a[1])*(1/depth));
 if(!allowed(x,y)){
  let best=109;
  for(const r of m.walk)for(let i=0,j=r.length-2;i<r.length;j=i,i+=2){
   let dx=r[j]-r[i],dy=r[j+1]-r[i+1],u=clamp(((x-r[i])*dx+(y-r[i+1])*dy)/(dx*dx+dy*dy));
   for(const sign of [-1,1]){
    const n=sign*2/hypot(dx,dy),a=r[i]+dx*u+dy*n,b=r[i+1]+dy*u-dx*n;
    const d=hypot(x-a,y-b);if(d<best&&allowed(a,b)){end[0]=a;end[1]=b;best=d}
   }
  }
  if(best>108)return false
 }
 function take(points){return points}
 if(direct(origin,end))return take([end]);
 if(!graphs.has(m)){
  // Interior points along the quay and stairs. Build all sight lines once.
  const deck=m.nodes.concat(m.spots.map(q=>q.slice(0,2)),[m.home]).filter(v=>allowed(v[0],v[1]));
  const weights=deck.map(a=>deck.map(c=>direct(a,c)?dist(a,c):Infinity));
  graphs.set(m,{deck,weights})
 }
 const {deck,weights}=graphs.get(m),cost=deck.map(n=>direct(origin,n)?dist(origin,n):Infinity),from=deck.map(()=>-1);
 const queue=new Set(deck.keys());
 let last=-1,best=Infinity;
 while(queue.size){
  let k=-1;for(const i of queue)if(cost[i]<best&&(k<0||cost[i]<cost[k]))k=i;
  if(k<0)break;
  queue.delete(k);
  const d=cost[k]+dist(deck[k],end);
  if(d<best&&direct(deck[k],end)){last=k;best=d}
  for(const i of queue){
   let v=cost[k]+weights[k][i];if(v<cost[i]){cost[i]=v;from[i]=k}
  }
 }
 if(last<0)return false;
 let route=[end];while(last>=0){route.unshift(deck[last]);last=from[last]}
 return take(route)
}

 function move(x,y,dx,dy){
  if(allowed(x+dx,y+dy))return {x:x+dx,y:y+dy};
  // Resolve the displacement along the actual tangent of the boundary,
  // not along a screen axis. This keeps diagonal walls free of snags.
  let value=0,q={x,y};
  for(const r of m.walk)for(let i=0,j=r.length-2;i<r.length;j=i,i+=2){
   const a=r[j]-r[i],b=r[j+1]-r[i+1],d=a*a+b*b;
   const u=clamp(((x-r[i])*a+(y-r[i+1])*b)/d);
   if(hypot(x-r[i]-a*u,y-r[i+1]-b*u)>6)continue;
   const t=(dx*a+dy*b/(depth*depth))/(a*a+b*b/(depth*depth));
   const n=hypot(a*t,b*t/depth);
   if(n>value&&allowed(x+a*t,y+b*t)){value=n;q={x:x+a*t,y:y+b*t}}
  }
  return q
 }
 return {allowed,path,move,direct}
}

function JettyWalk(p,nav,arrive,foot){
 const {min,hypot,abs,atan2}=Math,{unit,depth,delta,clamp}=JettySteps;
 let tail=[],target=-1,stall=0,dest=null;
 function stop(){tail.length=0;target=-1;dest=null;stall=0}
 function go(x,y,id=-1){
  const track=nav.path(p,x,y);if(!track?.length)return null;
  tail=track;target=id;dest=tail[tail.length-1];stall=0;return dest
 }
 function update(dt,analog){
  let pace=0,theta=null;
  if(analog){
   stop();theta=analog.angle;pace=analog.speed
  }
  if(tail.length){
   const [x,y]=tail[0],dx=x-p.x,dz=(y-p.y)/depth;
   let d=hypot(dx,dz);
   if(tail.length>1&&nav.direct([p.x,p.y],tail[1])){tail.shift();return update(dt,null)}
   if(d<4.1||tail.length>1&&d<7.5){
    tail.shift();
    if(tail.length)return update(dt,null);
    if(!tail.length){const id=target;stop();p.speed=0;if(id>=0)arrive(id)}
   }else{
    theta=atan2(dx,-dz);
    pace=clamp(d/(unit(p.y)*190),.139,1);
    if(abs(delta(theta,p.yaw))>1.02)pace=0;
    if(stall>.23){
     const q=nav.path(p,dest[0],dest[1]);
     if(q)tail=q;else stop();stall=0
    }
   }
  }
  // When a path is followed, the soles turn toward the next tangent before
  // the centre of mass advances. Clicks can never cut through a wall.
  const ox=p.x,oy=p.y;
  p.advance(dt,theta,pace,(x,y,dx,dy)=>{
   if(tail.length){
    const [a,b]=tail[0],v=hypot(a-x,(b-y)/depth),d=hypot(dx,dy/depth);
    const k=min(v?d/v:0,1);
    if(nav.allowed(x+(a-x)*k,y+(b-y)*k))return {x:x+(a-x)*k,y:y+(b-y)*k}
   }
   return nav.move(x,y,dx,dy)
  },foot);
  stall=tail.length&&pace>.05&&hypot(ox-p.x,oy-p.y)<dt*1?stall+dt:0
 }
 return {go,update,stop,get active(){return !!tail.length}}
}
