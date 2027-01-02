'use strict';
// Diegetic effects only. The chime is a set of decaying inharmonic
// partials. Wind, shore wash and footfalls share one small noise buffer.
function HarbourAudio(memory){
 let ctx,main,bus,wash,noise,shore,muted=memory.data.mute,water=false;
 function open(){
  if(muted||document.hidden)return;
  try{
   if(!ctx){
    ctx=new(window.AudioContext||window.webkitAudioContext)();
    main=ctx.createGain();main.gain.value=.72;
    const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-14;limiter.ratio.value=4;
    main.connect(limiter).connect(ctx.destination);
    noise=ctx.createBuffer(1,Math.round(ctx.sampleRate*4.8),ctx.sampleRate);
    const data=noise.getChannelData(0);let x=0;
    for(let j=0;j<data.length;j++)data[j]=x=.46*x+.54*(Math.random()*2-1);
    bus=ctx.createGain();bus.gain.value=1;bus.connect(main);
    shore=ctx.createBiquadFilter();shore.type='lowpass';shore.frequency.value=770;
    wash=ctx.createGain();wash.gain.value=0;wash.connect(shore).connect(main);
    const src=ctx.createBufferSource();src.buffer=noise;src.loop=true;
    src.connect(wash);src.start()
   }
   if(ctx.state!=='running')ctx.resume().catch(()=>{})
  }catch{}
 }
 function silence(stop){
  if(ctx&&main){
   const t=ctx.currentTime;
   main.gain.cancelScheduledValues(t);
   main.gain.setTargetAtTime(stop?0:.72,t,.025);
   if(stop){bus?.disconnect();bus=ctx.createGain();bus.connect(main)}
  }
 }
 function mute(){
  muted=!muted;memory.save({mute:muted});silence(muted);if(!muted)open();return muted
 }
 function tone(f,h,life,at,p=0,tail=1){
  if(!bus||muted)return;
  const v=ctx.createGain(),q=ctx.createOscillator(),time=ctx.currentTime+at;
  q.frequency.setValueAtTime(f,time);
  if(tail!==1)q.frequency.exponentialRampToValueAtTime(f*tail,time+life);
  v.gain.setValueAtTime(.00001,time);v.gain.linearRampToValueAtTime(h,time+.005);
  v.gain.exponentialRampToValueAtTime(.00001,time+life);
  q.connect(v);
  if(p&&ctx.createStereoPanner){
   const pan=ctx.createStereoPanner();pan.pan.value=p;v.connect(pan).connect(bus)
  }else v.connect(bus);
  q.start(time);q.stop(time+life+.025)
 }
 function tap(f,h,life,at=0,rate=1){
  if(!bus||muted)return;
  const tap=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),v=ctx.createGain(),time=ctx.currentTime+at;
  tap.buffer=noise;tap.playbackRate.value=rate;
  filter.type='lowpass';filter.frequency.value=f;filter.Q.value=.61;
  v.gain.setValueAtTime(.0001,time);v.gain.linearRampToValueAtTime(h,time+.009);v.gain.exponentialRampToValueAtTime(.0001,time+life);
  tap.connect(filter).connect(v).connect(bus);tap.start(time,Math.random()*2);tap.stop(time+life+.03)
 }
 function bell(long=false,remote=false,at=0,p=.02){
  let base=remote?740:367,level=remote?.59:1,life=long?3.7:.85;
  for(let [ratio,gain,decay] of [[.51,.038,1.1],[1,.125,1],[1.012,.044,.82],[2.026,.024,.59],[2.68,.021,.43],[4.07,.012,.26],[5.405,.007,.18]]){
   tone(base*ratio,gain*level,life*decay,at,p);
   if(ratio===1)tone(base*.997,gain*.128*level,life,at+.13,-p)
  }
  if(!remote)tap(3360,.123,.13,at)
 }
 function foot(stone,fast){
  const v=fast?1.16:.9,f=.93+.11*Math.random();
  if(stone){tap(2170,.145*v,.099,0,f);tap(880,.19*v,.171,.044,f);tone(181*f,.017*v,.113,0,.01,.64)}
  else{tap(892,.219*v,.157,0,f);tone(128*f,.043*v,.182,0,.01,.61);tone(265*f,.014,.14,.023,.02,.82)}
 }
 function effect(id,v){
  switch(id){
   case 'chime':bell(true);break;
   case 'echo':bell(false,true,0,v*.67);break;
   case 'arrive':bell(true,true,.79,.35);break;
   case 'hull':tap(560,.54,.44);tone(143,.113,.28,0,.01,.43);break;
   case 'whale':tone(217,.101,1.63,.26,-.2,.54);tap(1700,.24,.83,.31);break;
   case 'rescue':bell(true,true,.61,-.35);break;
   case 'paper':tap(4650,.086,.33);tap(2140,.097,.51,.084);break;
   case 'sail':tap(730,.29,1.86);tap(1420,.18,1.26,.28);break
  }
 }
 function update(t,onWater){
  if(!ctx||!wash||muted)return;
  const u=ctx.currentTime;
  if(onWater!==water){water=onWater;shore.frequency.setTargetAtTime(water?1250:770,u,.6)}
  const crest=Math.sin(t*1.16+.75*Math.sin(.67*t));
  wash.gain.setTargetAtTime((water?.114:.072)*(.82+.4*crest+.11*Math.sin(t*.46)),u,.29)
 }
 function suspend(){if(ctx){silence(true);ctx.suspend().catch(()=>{})}}
 function resume(){if(ctx&&!muted){silence(false);open()}}
 return {open,suspend,resume,update,bell,effect,mute,foot,get muted(){return muted}}
}
