'use strict';
// World positions are surveyed on the painted ground. Local dimensions
// are in the costume rest units; +Z is towards the viewer and Y is height.
const JettySteps=(()=>{
 const {sin,cos,hypot,exp,abs,sqrt,PI,min,max,atan2}=Math,V=THREE.Vector3;
 const {Easing:E}=QuayMotion;
 const depth=.51,unit=y=>.409*(1+.000893*(y-712));
 const clamp=(n,a=0,b=1)=>min(b,max(a,n)),mix=(a,b,f)=>a+(b-a)*f;
 const delta=(to,from)=>atan2(sin(to-from),cos(to-from));
 const ease=(k,dt)=>1-exp(-k*dt),side=a=>new V(cos(a),0,sin(a)),forward=a=>new V(sin(a),0,-cos(a));
 function two(a,b,pole,upper,lower){
  const n=b.clone().sub(a),d=max(.01,n.length());n.divideScalar(d);
  const s=clamp((d*d+upper*upper-lower*lower)/(2*d),0,upper);
  const tangent=pole.addScaledVector(n,-n.dot(pole)).normalize();
  return a.clone().addScaledVector(n,s).addScaledVector(tangent,sqrt(max(0,upper*upper-s*s)))
 }
 function Walker(x=736,y=712,yaw=.83){
  const self=this;
  Object.assign(this,{x,y,yaw,head:yaw,body:yaw,goal:yaw,t:0,speed:0,walk:0,swing:0,twist:0,roll:0,tail:0,chime:0,breath:0,vx:0,vz:0,dx:0,dz:0,feet:[],wave:0});
  let next=1,stride=null,stop=0,clock=0,air=0,flap=0,flex=0;
  function anchor(f,a,lead=0){
   const s=unit(self.y),l=f.sign*52;
   return {x:self.x+s*(l*cos(a)+lead*sin(a)),y:self.y+depth*s*(l*sin(a)-lead*cos(a))}
  }
  for(let sign of [-1,1]){const f={sign};this.feet.push(Object.assign(f,anchor(f,yaw),{yaw:yaw+sign*.112,lift:0,pitch:0,weight:1}))}
  function sweep(f,amount,fast,moving){
   const length=clamp(.395-.107*fast-.095*max(0,amount-1),.235,.44);
   stride={f,x:f.x,y:f.y,a:f.yaw,secs:moving?length:clamp(.15+amount*.066,.16,.272),u:0};
   stride.dest=anchor(f,self.goal);
   stride.step=length
  }
  this.advance=function(dt,dir,pace,collision,footfall){
   this.t+=dt;
   if(dir!=null)this.goal=dir;
   const turn=delta(this.goal,this.yaw),err=abs(turn);
   // Look ahead, then shoulder girdle, then pivot the pelvis over a sole.
   const spin=clamp(turn*15,-10.9,10.9);
   this.yaw+=spin*dt;
   this.body+=clamp(delta(this.goal,this.body)*15,-12.7,12.7)*dt;
   this.head+=clamp(delta(this.goal,this.head)*17,-14.6,14.6)*dt;
   const s=unit(this.y),base=574*s,fast=clamp((pace-1)*1.9);
   const demand=base*pace*clamp((2.05-err)/1.58,.013,1);
   this.speed=mix(this.speed,demand,ease(demand>this.speed?12:21,dt));
   if(this.speed<1&&demand<1)this.speed=0;
   const steer=this.yaw+delta(this.goal,this.yaw)*clamp(1.6-err);
   let dx=sin(steer)*this.speed*dt,dz=-cos(steer)*this.speed*dt;
   const at=collision(this.x,this.y,dx,dz*depth),m=hypot(at.x-this.x,(at.y-this.y)/depth);
   this.vx=(at.x-this.x)/dt;this.vz=(at.y-this.y)/(depth*dt);
   const speed=m/dt,amount=clamp(speed/base);
   this.x=at.x;this.y=at.y;
   this.walk=mix(this.walk,amount,ease(11,dt));this.roll=mix(this.roll,spin,ease(11,dt));
   this.dx=mix(this.dx,this.vx/s,ease(10,dt));this.dz=mix(this.dz,this.vz/s,ease(10,dt));
   const from=(f,o=anchor(f,this.yaw))=>hypot(f.x-o.x,(f.y-o.y)/depth)/s;
   if(!stride){
    const [l,r]=this.feet;
    const diff=f=>from(f)+28*abs(delta(this.goal,f.yaw-f.sign*.11));
    const d0=diff(l),d1=diff(r),move=speed>17&&err<1.53;
    if(move||max(d0,d1)>10){
     if(!move||abs(d0-d1)>100)next=d0>d1?0:1;
     const f=this.feet[next];
     sweep(f,err,fast,move);next=1-next
    }
   }
   let rocking=0;
   if(stride){
    const q=stride,f=q.f;
    // The supporting shoe stays fixed in world space during the entire pass.
    // Predict contact at half the next stride. Shorten on approach to a wall.
    const halt=pace<.02||err>1.27||amount<.046;
    q.u=clamp(q.u+dt/q.secs*(halt?1.48:1));
    const u=q.u,arc=sin(PI*u),swing=E.Sinusoidal.InOut(u);
    const dir2=this.yaw+delta(this.goal,this.yaw)*.75;
    const lead=halt?0:min(130,speed/s*(q.step*(1-u+.47)));
    let c=anchor(f,dir2,lead);
    if(!q.locked){
     const k=clamp(dt*30+.11);
     q.dest.x=mix(q.dest.x,c.x,k);q.dest.y=mix(q.dest.y,c.y,k);
     if(u>.87)q.locked=true
    }
    const gap=hypot(q.x-q.dest.x,(q.y-q.dest.y)/depth)/s;
    const open=clamp(gap/155);
    f.lift=arc*arc*(20+open*(31+24*fast))*(1.3-.6*u);
    f.pitch=arc*(.14+.23*cos(PI*u))*open;
    f.weight=1-arc;
    const stepYaw=q.a+delta(dir2+f.sign*.087,q.a)*E.Quadratic.InOut(u);
    f.yaw=stepYaw;
    f.x=mix(q.x,q.dest.x,swing)+cos(stepYaw)*s*f.sign*arc*6;
    f.y=mix(q.y,q.dest.y,swing)+sin(stepYaw)*depth*s*f.sign*arc*6;
    rocking=-f.sign*arc;
    if(u>=1){
     f.lift=f.pitch=0;f.weight=1;stride=null;
     if(gap>61)footfall?.(f)
    }
   }
   let reach=0;
   for(const f of this.feet){
    const d=from(f);reach=max(reach,d);
    // Only break a plant if an abrupt reversal would leave a dislocated leg.
    if(d>213){
     const t=anchor(f,this.yaw);
     f.x=t.x+(f.x-t.x)*213/d;f.y=t.y+(f.y-t.y)*213/d
    }
   }
   const front=this.feet.map(f=>((f.x-this.x)*sin(this.yaw)-(f.y-this.y)/depth*cos(this.yaw))/s);
   this.swing=mix(this.swing,clamp((front[0]-front[1])/235,-1.12,1.12),ease(23,dt));
   this.twist=mix(this.twist,rocking,ease(21,dt));
   const target=clamp((reach-42)*.225,0,32);
   stop=mix(stop,target,ease(29,dt));
   this.drop=stop;this.breath=sin(this.t*2.46)*(1.9-this.walk);
   const wind=-.028+.052*sin(this.t*3.42)+.042*sin(this.t*5.86)+this.walk*.15+this.roll*.016;
   air+=(wind-this.tail)*82*dt;air*=exp(-9*dt);this.tail+=air*dt;
   flex+=(-.07*this.roll+.062*this.swing-flap)*104*dt;flex*=exp(-13*dt);
   flap+=flex*dt;this.chime=flap;
   clock+=dt
  };
  this.joints=function(){
   const f=this.feet,u=unit(this.y),hips=this.yaw-.09*this.swing;
   const chest=this.body+.145*this.swing;
   const h=337-(this.drop||0);
   const pelvis=new V(0,h,0).addScaledVector(side(hips),9*this.twist);
   const shoulder=pelvis.clone().add(new V(.65*this.roll,209-this.walk*3+this.breath,0)).addScaledVector(forward(chest),this.walk*26);
   const neck=shoulder.clone().add(new V(0,62,0)).addScaledVector(forward(this.head),9+this.walk*5);
   const screen=v=>({x:v.x,y:-v.y+v.z*depth,z:v.z});
   const legs=[],arms=[];
   for(let foot of f){
    const i=foot.sign;
    let hip=pelvis.clone().addScaledVector(side(hips),i*41);
    const sole=new V((foot.x-this.x)/u,foot.lift,(foot.y-this.y)/depth/u);
    const ankle=sole.clone();ankle.y+=44;
    const knee=two(hip,ankle,forward(foot.yaw).addScaledVector(side(hips),.095*i),153,144);
    legs.push({i,yaw:foot.yaw,hip:screen(hip),knee:screen(knee),ankle:screen(ankle),sole:screen(sole),pitch:foot.pitch,weight:foot.weight});
    const armSide=side(chest);
    const wave=i===1?this.wave:0;
    const a=shoulder.clone().addScaledVector(armSide,74*i);
    const swing=i*this.swing*.472-.105*this.walk;
    const across=forward(chest);
    const e=a.clone().addScaledVector(across,126*sin(swing)+wave*31).addScaledVector(armSide,i*(19+wave*63));
    e.y-=126*cos(swing)*(1-wave*.85);
    const bend=swing+.13+.087*this.walk;
    const hand=e.clone().addScaledVector(across,115*sin(bend)+wave*36).addScaledVector(armSide,i*(2+wave*(27+19*sin(11*this.t))));
    hand.y-=115*cos(bend)*(1-wave*1.94);
    arms.push({i,top:screen(a),elbow:screen(e),hand:screen(hand)})
   }
   return {legs,arms,pelvis:screen(pelvis),chest:screen(shoulder),neck:screen(neck),spine:chest}
  }
 }
 return {Walker,unit,depth,clamp,delta}
})();
