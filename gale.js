'use strict';
(async function(){
 const $=id=>document.getElementById(id),c=$('game');
 const {min,max,atan2,sin,hypot,abs,exp}=Math;
 function load(n){
  return new Promise((done,fail)=>{
   const im=new Image();im.onload=()=>done([n,im]);im.onerror=()=>fail(Error(n));im.src=n+'.png'
  })
 }
 function report(e){
  console.error(e);$('load').hidden=false;$('load').style.opacity=1;
  $('status').textContent='這次沒能載入完整畫面，請確認連線後再試。';
  $('reload').hidden=false;$('reload').onclick=()=>location.reload()
 }
 try{
 const images=Object.fromEntries(await Promise.all(['coastA','amuA','portside','salt-lane'].map(load)));
 const stage=GalaStage(c,images),{Walker,clamp,depth}=JettySteps;
 let muted=false;try{muted=localStorage.getItem('gale:quiet')==='yes'}catch{}
 const audio=HarbourAudio({data:{mute:muted},save(o){try{localStorage.setItem('gale:quiet',o.mute?'yes':'no')}catch{}}});
 const keys=new Set(),event={ring:12,aim:null},history={};
 const notes=new QuayMotion.Group();
 let map,p,walk,m,now=0,acc=0,old=0,near=-1,scene=null,fade=0,hold=0,pad=null,stick=null,storyUntil=-1,showHint=true,lastInput=-2,gesture=-25;
 const streets=WindStreets.map(m=>WindPath(m));
 const shade=n=>$('curtain').style.opacity=String(n);
 const soundLabel=()=>$('sound').setAttribute('aria-pressed',String(!audio.muted));
 const toggleSound=()=>{audio.mute();soundLabel()};
 const resume=()=>{audio.open();if(showHint){showHint=false;$('hint').classList.remove('show')}};
 function hideStory(){storyUntil=-1;$('story').hidden=true}
 function speak(name,text,ttl=4.9){
  $('voice').textContent=name;$('line').textContent=text;
  $('story').hidden=false;storyUntil=now+ttl;$('prompt').hidden=true
 }
 function clearInput(){
  keys.clear();pad=stick=null;$('pad').hidden=true;walk?.stop()
 }
 function home(id=0,fromLane=false){
  clearInput();hideStory();map=id;m=WindStreets[id];scene=null;gesture=-25;
  const origin=fromLane?[422,365]:m.home;
  p=new Walker(...origin,fromLane?2.87:(id?-.145:.83));
  walk=new JettyWalk(p,streets[id],interact,()=>audio.foot(map===1||p.x<444&&p.y<716,p.speed>280));
  event.aim=null;event.ring=21;near=-1;notes.removeAll();
  c.setAttribute('aria-label',(id?'鹽麵包街':'風港碼頭')+'，點地面移動或按方向鍵行走，E 互動，H 操作說明');
  $('prompt').hidden=true;stage.frame(p,map,now,1,event)
 }
 function pass(id){
  if(scene)return;
  scene={id,swapped:false};fade=0;clearInput();hideStory();audio.effect('sail')
 }
 function interact(i){
  if(scene||i<0)return;
  const q=m.spots[i];p.goal=q[7];event.aim=null;
  if(map===0)switch(i){
   case 0:
    gesture=now;audio.effect('hull');
    if(history.sent)speak('阿澄','下回聽見兩聲，就來這裡接我。');
    else if(history.bread&&history.bell){
     history.sent=true;audio.effect('arrive');
     speak('阿澄','這次你先掰。大的留給你。等我回來，我們再分一個。',6.2);
    }else if(history.bread)speak('阿澄','我聞到麵包香了！還差一聲開船鐘，阿沐。');
    else speak('阿澄','阿沐，還記得嗎？以前每次離港，我們都分一個鹽麵包。',5.9);
    break;
   case 1:if(event.ring<.55)break;event.ring=0;history.bell=true;audio.bell(true);
    speak('阿沐',history.roof?'連藍門的小鈴也在答我。原來那個聲音一直都在。':'鐘聲過了海面，石巷裡卻又傳來細細的一聲。');break;
   case 2:audio.effect('paper');speak('門後的聲音','鹽麵包剛出爐。繞過大鐘，順著石巷的香味走。');break;
   case 3:pass(1);break;
  }else switch(i){
   case 0:audio.effect('paper');speak('麵包師',history.bread?'還熱著呢，趁她沒走遠。':'你姐姐連錢都付過了。她說，要讓你自己挑個最大的。');history.bread=true;break;
   case 1:audio.bell(false,true);history.roof=true;speak('藍門','一枚缺了角的小銅鈴。背面歪歪斜斜刻著「沐」和「澄」。');break;
   case 2:audio.effect('paper');speak('貝殼舖','布簾背面縫了兩行小字。「離岸一聲，歸帆兩聲。」');break;
   case 3:pass(0);break;
   case 4:audio.effect('sail');speak('阿沐','巷子那頭，烤麵包的香氣裡混著一點海鹽。');break;
   case 5:audio.effect('hull');speak('阿沐','浪頭越過了繫船的結。快滿潮了。');break
  }
 }
 function tap(x,y){
  if(scene)return;
  const [u,v]=stage.at(x,y);let i=m.spots.findIndex(a=>u>a[2]&&u<a[4]&&v>a[3]&&v<a[5]);
  if(!map&&v>392&&u>478&&u<724)i=-1;
  if(i>=0&&near===i){walk.stop();interact(i);return}
  const goal=i<0?[u,v]:m.spots[i];
  const dst=walk.go(goal[0],goal[1],i);
  if(dst){hideStory();event.aim={a:dst[0],b:dst[1],age:0}}
  else if(abs(u-p.x)+abs(v-p.y)>24){walk.stop();p.goal=atan2(u-p.x,(p.y-v)/depth)}
 }
 function input(){
  if(stick)return stick;
  const down=(a,b)=>keys.has(a)||keys.has(b)?1:0;
  const dx=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft'),dy=down('KeyS','ArrowDown')-down('KeyW','ArrowUp');
  return (dx||dy)?{angle:atan2(dx,-dy/depth),speed:keys.has('ShiftLeft')||keys.has('ShiftRight')?1.38:1}:null
 }
 function nearest(){
  let best=99,idx=-1;
  for(let i=0;i<m.spots.length;i++){
   const a=m.spots[i],d=hypot(a[0]-p.x,(a[1]-p.y)*1.27);
   if(d<best){idx=i;best=d}
  }
  return idx
 }
 function update(dt){
  now+=dt;if(scene){
   fade+=dt;
   const f=clamp(fade/.82);shade(QuayMotion.Easing.Sinusoidal.InOut(1-abs(2*f-1)));
   if(f>=.5&&!scene.swapped){
    const target=scene;home(target.id,!target.id);target.swapped=true;scene=target;
    lastInput=now
   }
   if(f>=1){scene=null;shade(0)}
   return
  }
  const v=input();
  if(v){hideStory();event.aim=null;gesture=-25}
  walk.update(dt,v);
  if(v&&map===0&&p.y<272&&p.x<485){pass(1);return}
  if(v&&map===1&&p.y>908){pass(0);return}
  event.ring+=dt;if(event.aim&&(event.aim.age+=dt)>.74)event.aim=null;
  const age=now-gesture;
  p.wave=age>.16&&age<2.08?QuayMotion.Easing.Sinusoidal.InOut(clamp(min((age-.16)*3.27,(2.08-age)*3.6))):0;
  if(now>=storyUntil&&!$('story').hidden)hideStory();
 }
 function hud(){
  near=nearest();
  const can=near>=0&&!scene&&now>storyUntil&&!walk.active&&p.speed<65;
  if(can){
   const label=m.spots[near][6],sp=$('prompt').lastElementChild;
   if(sp.textContent!==label)sp.textContent=label
  }
  $('prompt').hidden=!can;
  $('utilities').classList.toggle('quiet',now-lastInput>3.35);
  $('hint').classList.toggle('show',showHint&&now>.48&&now<4.75)
 }
 function act(){
  resume();
  if(now<storyUntil){hideStory();return}
  if(near<0||scene)return;
  walk.stop();interact(near)
 }
 function guide(on){
  clearInput();$('guide').hidden=!on;
  if(on){$('resume').focus();audio.suspend()}else{old=performance.now();c.focus();audio.resume()}
 }
 function frame(ts){
  try{
   const dt=old?min(.075,max(0,(ts-old)*.001)):.016;old=ts;
   if(!document.hidden&&$('guide').hidden){
    acc+=dt;
    while(acc>=1/120){update(1/120);acc-=1/120}
    audio.update(now,map===0&&p.x>500);hud();stage.frame(p,map,now,dt,event)
   }
   requestAnimationFrame(frame)
  }catch(e){report(e)}
 }
 function handle(el,fn){$(el).addEventListener('click',()=>{resume();c.focus({preventScroll:true});fn()})}
 handle('zoom',()=>stage.zoom());handle('sound',toggleSound);handle('help',()=>guide(true));
 handle('resume',()=>guide(false));handle('prompt',act);
 const controls=['KeyA','KeyD','KeyS','KeyW','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','ShiftLeft','ShiftRight','Space','KeyE','KeyM','KeyZ','KeyH','KeyR','Escape','Enter'];
 addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||!controls.includes(e.code))return;
  if(e.target.tagName==='BUTTON'&&['Space','Enter'].includes(e.code))return;
  e.preventDefault();resume();
  if(!e.repeat&&(e.code==='KeyH'||e.code==='Escape')){guide($('guide').hidden);return}
  if(!$('guide').hidden||e.repeat)return;
  if(e.code==='KeyR'){shade(0);home();return}
  if(e.code==='KeyZ'){stage.zoom();return}
  if(e.code==='KeyM'){toggleSound();return}
  if(e.code==='Space'||e.code==='KeyE'||e.code==='Enter'){act();return}
  keys.add(e.code)
 });
 addEventListener('keyup',e=>keys.delete(e.code));
 c.addEventListener('pointerdown',e=>{
  if(pad||e.button!==0||scene)return;
  resume();c.focus({preventScroll:true});c.setPointerCapture(e.pointerId);
  pad={id:e.pointerId,x:e.clientX,y:e.clientY};lastInput=now
 });
 c.addEventListener('pointermove',e=>{
  if(!pad||pad.id!==e.pointerId)return;
  const x=e.clientX-pad.x,y=e.clientY-pad.y,d=hypot(x,y);
  if(d<9&&!pad.drag)return;
  pad.drag=true;walk.stop();
  const s=min(1,40/max(1,d)),node=$('pad');
  node.hidden=false;node.style.left=pad.x+'px';node.style.top=pad.y+'px';
  node.firstElementChild.style.transform='translate('+s*x+'px,'+s*y+'px)';
  stick=d>7?{angle:atan2(x,-y/depth),speed:clamp(d/46,.33,1.33)}:null
 });
 function release(e){
  if(pad?.id!==e.pointerId)return;
  if(e.type==='pointerup'&&!pad.drag)tap(e.clientX,e.clientY);
  pad=stick=null;$('pad').hidden=true
 }
 for(const k of ['pointerup','pointercancel','lostpointercapture'])c.addEventListener(k,release);
 addEventListener('blur',clearInput);
 document.addEventListener('visibilitychange',()=>{
  clearInput();old=0;if(document.hidden)audio.suspend();else if($('guide').hidden)audio.resume()
 });
 addEventListener('resize',stage.resize);soundLabel();home();
 $('load').style.opacity=0;$('load').style.pointerEvents='none';
 setTimeout(()=>{$('load').hidden=true},460);
 requestAnimationFrame(frame)
 }catch(e){report(e)}
})();
