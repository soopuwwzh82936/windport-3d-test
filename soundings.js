'use strict';
(()=>{
const $=s=>document.getElementById(s),{abs,min,max,hypot,exp,sin,cos,atan2,PI}=Math;
const clamp=(n,a=0,b=1)=>min(b,max(a,n)),smooth=(x,y,d)=>x+(y-x)*(1-exp(-d));
const opt=new URLSearchParams(location.search),touch=matchMedia('(pointer:coarse)').matches;
let can=$('harbour'),gl,render,usingGL,models={},mdl,m,loadNo=0,keyset=new Set(),contacts=new Map(),pad=[0,0],ready=false;
let t=0,last=0,zoom=1,aim=1,yaw=0,tilt=0,inspect=false,heading=0,start=0,tip=0,deadline=0,near=-1;
let trip=[],mission=-1,nextBell=-99,reply=-99,answer=-99,dbl=0;
const save=LastLight.memory(opt.get("slot")==="story"?"story":opt.get("slot")==="trial"),story=save.data,audio=HarbourAudio(save),lighting=HarbourLight($('mist'));
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let mode='land',voyage=null,chart=null,drag=null,auto=-1,sequence=null,strike=null;
let first=true,readyToSail=false,echoCount=0,lookAt=0,oldPhase=-1;
let dawn=story.dawn?1:0,softEntry=-99,saved=true;
const isLand=()=>mode==='land';
function storeProgress(patch){
 saved=save.save(patch);
 $('saving').textContent=saved?'進度會儲存在這部裝置的瀏覽器。':'瀏覽器未開放儲存，離開分頁後進度會消失。'
}
function write(id,val){const node=$(id);if(node.textContent!==val)node.textContent=val}
function pending(){
 if(story.dawn)return story.whale&&story.rescued?'風港的船都回來了。到岸邊，還能再聽一次回家的鐘聲。':'風港的燈又亮了。海上仍有未走過的水路，阿澄願意再陪你一趟。';
 if(story.route)return '海圖上留著先前的航跡。回到紅帆旁，和阿澄繼續出海。';
 if(story.bell)return '第五聲從燈塔傳回來了。阿澄正在紅帆下等你。';
 if(story.talked)return '你和阿澄小時候的暗號是三短一長。岸邊的銅鐘還能響嗎？';
 return '娘去霧裡找一艘失聯的船，再也沒有回來。今晚，阿澄聽見那座燈塔響了。'
}
function soundLabel(){
 const label=audio.muted?'開啟聲音':'關閉聲音';
 write('seaMute',label);$('sound').setAttribute('aria-label',label);$('sound').title=label+'（M）';
 $('sound').setAttribute('aria-pressed',String(audio.muted))
}
soundLabel();
function modeSet(value){
 mode=value;clearKeys();auto=-1;mission=-1;trip=[];tip=0;start=-99;
 for(const [id,state] of [['letter','letter'],['chord','bell'],['help','help'],['pause','pause'],['returning','end']])$(id).hidden=mode!==state;
 const water=['sail','pause','end'].includes(value);
 $('voyage').hidden=!water;
 if(!isLand()){document.body.classList.remove('clear');deadline=0;$('note').hidden=$('act').hidden=$('subtitle').hidden=true}
 if(value!=='bell'){strike=null;sequence=null}
 const focus=({help:'closeHelp',letter:'keep',sail:'chart',pause:'resume',end:'welcome'})[mode];
 const node=focus?$(focus):can;node.focus({preventScroll:true});
 document.querySelector('header').inert=water||mode==='letter';
 if(mode!=='sail')drag=null
}
const p={x:700,y:710,t:0,heading:.83,speed:0,phase:0,aim:.81,turn:0,watch:0,lookUp:0,run:0,stride:.57,detail:0,stop:1,motion:0,bell:0,wave:0,flash:0};
const b={x:836,y:470.5,w:1672,h:941,c:1,s:0,ct:1,st:0};
function fail(){
 $('wait').hidden=false;$('wait').innerHTML='<div>風港<span>素材載入未完成，請確認連線。</span><br><button>重新載入</button></div>';
 $('wait').querySelector('button').onclick=()=>location.reload()
}
function resize(){
 let ratio=min(devicePixelRatio||1,2,Math.sqrt((usingGL?3830000:1780000)/(innerWidth*innerHeight)));
 can.width=Math.round(innerWidth*ratio);can.height=Math.round(innerHeight*ratio);
 lighting.resize();if(chart)chart.resize();lens(1);
 if(ready&&!voyage&&(mode==="help"||mode==="letter"))render(mdl,b.subject||p,b)
}
let expensiveFrames=0;
function software(){
 if(gl||!can.getContext('2d')){
  let node=can.cloneNode(false);can.replaceWith(node);can=node;
  clearKeys();if(ready&&isLand())can.focus({preventScroll:true})
 }
 gl=null;usingGL=false;render=Harbor.cpu(can);resize()
}
try{
 if(opt.get('mode')!=='compat')gl=can.getContext('webgl2',{alpha:false,antialias:true,preserveDrawingBuffer:false,failIfMajorPerformanceCaveat:true});
 if(gl){
  render=Harbor.gpu(can,gl);usingGL=true;
  can.addEventListener('webglcontextlost',ev=>{ev.preventDefault();software()},{once:true})
 }else software()
}catch(e){console.warn('使用相容顯示',e);software()}
function lens(dt){
 if(!m)return;
 // Frame the full silhouette (including the scarf) and reserve space for
 // the return button. The inspection pose is separate from the game state.
 const aspect=innerWidth/innerHeight,k=dt*10,viewH=min(941,1672/aspect);
 const avail=clamp(.872-78/innerHeight,.56,.773);
 const fit=min(viewH*aspect/482,viewH*avail/(1.108*m.height));
 const limit=clamp(710+1225*min(0,fit-1),440,787);
 const viewerY=clamp(p.y,420,limit),viewerScale=Harbor.sOf(viewerY);
 const viewerX=clamp(p.x,247*viewerScale,1672-247*viewerScale);
 const tx=inspect?max(1,fit/viewerScale):aim;
 zoom=smooth(zoom,tx,k);
 const a=p.detail*p.detail*(3-2*p.detail);
 const sx=p.x+(viewerX-p.x)*a,sy=p.y+(viewerY-p.y)*a;
 b.subject=a>0?{...p,x:sx,y:sy}:p;
 const pan=yaw*(1-a),elev=tilt*(1-a);
 b.c=cos(pan);b.s=sin(pan);b.ct=cos(elev);b.st=sin(elev);
 const margin=abs(pan)*1.87+abs(elev)*2.75;
 b.h=viewH/(zoom+margin);b.w=b.h*aspect;
 let shift=(1-a)*clamp(1-(zoom-1)*1.42),z=Harbor.sOf(sy);
 let fx=sx+shift*(836-m.home[0]),fy=sy-m.height*z*(.5+.019*a)+b.h*.039*a;
 fy+=shift*(470.5-m.home[1]+m.height*.5);
 if(aspect<1.28){
  let panX=near===0?min(151,b.w*.268):near===2?-min(92,b.w*.197):near===1?0:clamp(1.35*sin(p.heading),-1,1)*min(83,b.w*.116);
  // Bring the red sail into frame when the distant bell answers.
  // On portrait screens keep enough room on either side to walk back.
  const home=!trip.length&&near<0&&hypot(p.x-m.home[0],p.y-m.home[1])<48;
  if(home)panX=clamp(1198-sx-b.w*.374,0,b.w*.294);
  const echoing=near===1&&story.bell&&isLand()&&t-reply<10&&t-reply>2.8;
  if(echoing&&p.speed<.12)panX=clamp(1190-sx-b.w*.337,0,b.w*.32);
  if(near===0)panX=min(198,b.w*.302);
  // Let the player see who called out, even when the two characters
  // cannot fit side-by-side. Movement immediately takes the camera back.
  if(!reduced&&b.w<705&&p.motion<.04&&!contacts.size&&!trip.length&&!inspect&&isLand()){
   const age=home?t-start:echoing?t-reply-2.83:-1;
   if(age>=0&&age<5.1){
    const weight=clamp((age-.55)/1.1)*clamp((5.1-age)/1.38);
    panX+=weight*(1168-b.w*.235-sx-panX)
   }
  }
  lookAt=smooth(lookAt,panX,dt*(reduced?15:4.8));
  fx=sx+lookAt*shift;
  if(near===1)fy-=52*shift
 }
 if(mode==='bell'&&!inspect)fy+=min(45,b.h*.11);
 let q=Harbor.project(fx,fy,Harbor.ground(sy)+75,b);
 let dw=max(0,(1672-b.w)*.5),dh=max(0,(941-b.h)*.5);
 const left=b.w*.5+min(dw,1200*abs(pan)),top=b.h*.5+min(dh,1450*abs(elev));
 b.x=clamp(q[0],left,1672-left);b.y=clamp(q[1],top,941-top);
}
function base(){
 modeSet("land");readyToSail=false;
 const angle=m.ink?.779:.84;
 [p.x,p.y]=m.home;Object.assign(p,{heading:angle,aim:angle,speed:0,phase:0,turn:0,gazeLead:0,greetStart:-99,greeting:0,watch:m.ink?-.54:-.45,lookUp:-.048,run:0,stride:.57,detail:0,stop:1,motion:0});
 trip=[];mission=-1;aim=zoom=1;yaw=tilt=0;near=-1;
 deadline=0;tip=0;inspect=false;lookAt=0;oldPhase=-1;start=-99;setLook();clearKeys();lens(1)
}
async function switchTo(id){
 if(ready&&mdl.which===id||voyage)return;
 let n=++loadNo;ready=false;clearKeys();$('wait').hidden=false;
 let prev=mdl,show=inspect,oldHeading=p.heading,locationId=near;
 try{
  let cur=await(models[id]||=Harbor.build(id,usingGL));
  if(n!==loadNo)return;
  mdl=cur;m=mdl.m;document.body.classList.toggle('doll',!!m.ink);
  document.title='風港 · 第五聲｜'+(m.ink?'微縮紅帆':'手繪暮潮');
  for(const i of ['A','C'])$(i).setAttribute('aria-pressed',String(id===i));
  let url=new URL(location.href);url.searchParams.set('art',id);url.searchParams.set('v','06.2');
  try{history.replaceState(null,'',url)}catch{}
  base();
  if(prev&&locationId>=0){[p.x,p.y]=m.spots[locationId];face(locationId)}
  if(show){heading=p.heading;p.aim=p.heading=oldHeading;inspect=true;setLook()}
  resize();ready=true;last=performance.now();start=prev?-99:t;tip=prev?0:t+7.5;
  if(first){storeProgress({});first=false}
  write('subtitle',story.dawn?'潮又漲了。風港的廚房裡，多了一副碗筷。':story.bell?'霧裡傳來第五聲。阿澄已經把帆升起來了。':story.talked?'三短一長。這次，會有人回應嗎？':'「阿沐！昨晚，娘失蹤的那座燈塔響了。」');

  $('tips').textContent=touch?'點碼頭走動　點人物交談　雙指縮放':'點地面或 WASD 走動　 E 互動　 V 近看';
  $('wait').hidden=true;can.focus({preventScroll:true})
 }catch(e){if(n!==loadNo)return;delete models[id];console.error(e);fail()}
}
function clearKeys(){keyset.clear();contacts.clear();pad=[0,0];$('pad').hidden=true}
function allowed(x,y){return m.walk.some(r=>Harbor.inside(x,y,r))}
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
function path(x,y,who=-1){
 const origin=[p.x,p.y],end=[x,y];
 let dist=(a,c)=>hypot(c[0]-a[0],(c[1]-a[1])*(m.ink?3.06:2.28));
 if(!allowed(x,y)){
  let best=79;
  for(const r of m.walk)for(let i=0,j=r.length-2;i<r.length;j=i,i+=2){
   let dx=r[j]-r[i],dy=r[j+1]-r[i+1],u=clamp(((x-r[i])*dx+(y-r[i+1])*dy)/(dx*dx+dy*dy));
   for(const sign of [-1,1]){
    const n=sign*2/hypot(dx,dy),a=r[i]+dx*u+dy*n,b=r[i+1]+dy*u-dx*n;
    const d=hypot(x-a,y-b);if(d<best&&allowed(a,b)){end[0]=a;end[1]=b;best=d}
   }
  }
  if(best>78)return false
 }
 function take(points){
  trip=points;mission=who;tip=0;return true
 }
 if(direct(origin,end))return take([end]);
 if(!graphs.has(m)){
  // Interior points along the quay and stairs. Build all sight lines once.
  const deck=(m.ink?
   [[250,736],[371,675],[449,616],[517,587],[502,503],[492,461],[467,404],[433,338],[542,528],[565,551],[607,531],[688,518],[454,757],[519,809],[846,487],[1037,509],[815,670]]:
   [[173,620],[281,578],[392,526],[431,451],[420,344],[429,307],[450,542],[484,580],[524,547],[507,642],[473,681],[393,743],[376,794],[548,567],[614,500],[669,477],[803,516],[848,489],[956,465],[1100,498],[784,636],[553,805]])
  .concat(m.spots.map(q=>q.slice(0,2)),[m.home]).filter(v=>allowed(v[0],v[1]));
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
function where(x,y){
 let a=b.x+(x/innerWidth-.5)*b.w,c=b.y+(y/innerHeight-.5)*b.h;
 let u=a,v=c;
 for(let i=0;i<4;i++){
  let [A,B]=Harbor.project(u,v,Harbor.ground(v),b);u+=a-A;v+=c-B
 }return [u,v]
}

function tap(x,y,world){
 if(inspect){p.aim+=PI*.25;return}
 let [u,v]=world||where(x,y);
 const id=m.spots.findIndex(([x,y,l,top,r,bot])=>u>=l&&u<=r&&v>=top&&v<=bot);
 if(id>=0){
  if(id===near){action();return}
  if(path(m.spots[id][0],m.spots[id][1],id))lighting.step(m.spots[id][0],m.spots[id][1],t);
  return
 }
 if(!allowed(u,v)&&abs(u-p.x)<59&&v<p.y&&v>p.y-m.height*Harbor.sOf(p.y)){look();return}
 if(path(u,v)){let end=trip[trip.length-1];lighting.step(end[0],end[1],t)}
}
function say(s,l,sec=5){
 const strong=document.createElement('strong');strong.textContent=s;
 $('note').replaceChildren(strong,document.createTextNode(l));
 deadline=t+sec;tip=0;start=-99
}
function action(){
 if(near<0||inspect||!isLand())return;audio.open();trip=[];mission=-1;auto=-1;
 const id=near;face(id);
 if(id===0){
  if(story.bell&&readyToSail){beginSail();return}
  p.greetStart=t;answer=t;
  if(story.dawn){
   readyToSail=true;
   say('阿澄',!story.whale?'「石階下的海水，會跟著鯨魚一起唱歌。要去北邊聽嗎？」':!story.rescued?'「南邊還有一盞小小的船燈。陪我去看看？」':'「娘說，煮好湯以前回來就行。」',6)
  }else if(!story.bell){
   say('阿澄',story.talked?'「娘回港前總會等你。敲敲岸上的鐘，三短、一長。」':'「你還記得怎麼喊娘回家嗎？岸上的銅鐘，敲三短一長。我在船上回你。」',7.2)
  }else{
   readyToSail=true;
   say('阿澄',story.route?'「我在海圖上記了個點。要從那裡接著走嗎？」':story.letter?'「信上說的第五聲……娘還在等我們。這回，換你掌舵。」':'「我只回了四聲。第五聲從燈塔來的！阿沐，我們去接娘。」',7)
  }
  storeProgress({talked:true})
 }else if(id===1){
  if(story.dawn){
   nextBell=t;audio.bell(true);audio.bell(false,true,.98);answer=t+.98;
   say('屋裡','一聲小鈴，接著是瓷碗輕碰桌面的聲音。娘喊你們吃飯了。');return
  }
  if(story.bell){nextBell=t;audio.bell(true);reply=t+.82;echoCount=4;answer=t+1.2;say('阿沐','「阿澄，等我！我們一起去接她。」');return}
  openBell()
 }else if(id===2){
  audio.effect('paper');storeProgress({letter:true});modeSet('letter')
 }else{
  storeProgress({wall:true});audio.bell(false,true,.12,-.62);
  say('石牆上的鯨',story.whale?'鯨魚背上多了一道金線，從北灣一直連回家門。':'牆上刻著一頭白鯨。牠背上有娘的小字「北灣聽見歌聲，就敲一下。牠認得你。」',7.7)
 }
}
function openBell(){
 modeSet('bell');sequence=LastLight.code();bellDisplay();
 write('bellTitle','回家的暗號');
 write('tune',story.talked?'三短一長。輕按是短，按到光圈滿是長。':'輕按敲短音，按滿光圈敲長音。阿澄記得暗號。');
 $('pull').disabled=false;writePull()
}
function writePull(){
 const k=sequence?.fraction(performance.now()/1000)||0;
 $('charge').style.strokeDashoffset=String((1-k)*100);
 $('pull').classList.toggle('charged',k>=1);
 const node=$('pull').lastElementChild;const word=k>=1?'鬆開敲長音':k>0?'鬆開敲短音':touch?'拉鐘繩':'拉鐘繩　E';
 if(node.textContent!==word)node.textContent=word
}
function bellDisplay(fail=false){
 const beats=$('beats').children;
 for(let j=0;j<4;j++){
  const n=sequence.notes[j];
  beats[j].className=n==null?(story.talked?(j===3?'hold':'hint'):'')+(j===sequence.notes.length?' current':''):(n?'long':'short')
 }
}
function beginStrike(id){
 if(mode!=='bell'||strike!=null||!sequence||!sequence.start(performance.now()/1000))return;
 strike=id;audio.open();bellDisplay();writePull()
}
function cancelStrike(){
 if(!sequence)return;
 sequence.cancel();strike=null;writePull()
}
function endStrike(id){
 if(mode!=='bell'||!sequence||strike!==id)return;
 strike=null;const q=sequence.finish(performance.now()/1000);if(!q)return;
 nextBell=t;audio.bell(!!q.long);writePull();bellDisplay();
 const label=sequence.notes.map(n=>n?'長':'短').join('　');
 write('tune',label);
 if(q.ended){
  storeProgress({bell:true});echoCount=0;reply=t+.91;answer=reply;
  $('pull').disabled=true;write('bellTitle','海上的回音');
  write('tune','阿澄正在回答你……')
 }else if(q.restart){
  write('tune',label+'。再試一次，前三下短按，最後一下按住。');
  storeProgress({talked:true});
  write('bellTitle','三短一長 · 再拉一次鐘繩')
 }
}
function hear(){
 if(reply<0)return;
 const elapsed=t-reply;
 const limit=[0,.38,.76,1.28,3.16];
 while(echoCount<5&&elapsed>=limit[echoCount]){
  const k=echoCount++;
  audio.bell(k>2,true,0,k===4?-.36:.49);
  if(mode==='bell'&&sequence?.ended&&k<4){
   $('beats').children[k].classList.add('ringing');
   write('tune',k===3?'第四聲。再等一下……':'紅帆上傳來第'+['一','二','三'][k]+'聲。')
  }
  if(k===4){
   if(mode==='bell')modeSet('land');
   if(isLand()&&!inspect)say('第五聲',story.letter?'是信裡提過的那一聲。阿澄在紅帆下使勁朝你揮手。':'四聲過後，霧裡又響了一聲。阿澄在紅帆下使勁朝你揮手。',7.4);
   answer=t
  }
 }
}
function recap(){
 $('recall').textContent=pending();
 $('replay').hidden=!story.dawn;
 modeSet('help')
}
function beginSail(){
 audio.open();audio.effect('sail');storeProgress({sailed:true});
 modeSet('sail');readyToSail=false;
 const episode=LastLight.voyage(story,{effect:(id,arg)=>{
   audio.effect(id,arg);
   if(id==='arrive')storeProgress({dawn:true,route:null,played:true,whale:arg.found||story.whale,rescued:arg.towed||story.rescued})
  },checkpoint:route=>storeProgress({route})});
 try{
  voyage=episode;
  chart=LanternChart($('chart'),voyage);
  write('pilot',touch?'點水面掌舵':'點水面或 WASD 掌舵');
  $('sounder').disabled=false;$('marine').hidden=false;$('moor').hidden=false;
  last=performance.now()
 }catch(e){
  console.error(e);land();say('海圖','海圖沒有展開。請重新整理再試一次。')
 }
}
function land(){
 if(voyage&&!voyage.finished)voyage.save();
 voyage=null;chart=null;drag=null;
 $('chart').width=$('chart').height=1;modeSet('land');
 can.focus({preventScroll:true});last=performance.now();readyToSail=true;
 if(!story.dawn)say('阿澄',saved?'「航跡已經記好了。準備好再來找我。」':'「我會守著船，別關掉分頁就能接著走。」',4.8)
}
function pauseBoat(){
 if(mode!=='sail'||voyage.finished)return;
 voyage.pause(true);modeSet('pause');
 write('pauseMsg',saved?'海圖上已記下位置，回到紅帆旁就能續航。':'這個分頁還開著，就能回來繼續航行。')
}
function finish(){
 modeSet('end');
 const white=voyage.whale,rescue=voyage.towed;

 write('ending',white&&rescue?'一盞燈，三條航跡':rescue?'最後一封海上來信':white?'白鯨守著的光':'第五聲');
 write('mother',rescue?'娘一眼認出跟在紅帆後的郵船。她把點了整夜的燈吹熄了。「這下，名冊上每個人都到了。」':'「每晚我都只敲一下，怕錯過你們的暗號。」娘攤開磨紅的手。「今晚，終於有人數到第五聲了。」');
 write('keepsake',white?(rescue?'郵船載滿了沒寄出的信。白鯨一路伴著紅帆，把你們送回風港。':'白鯨把霧推開。娘把鯨形木扣交給你，又在帽尖的鈴鐺綁了紅線。'):rescue?'船長從郵袋底掏出一封信。收件人是阿沐和阿澄。':'娘在帽尖的鈴鐺上綁了一小段紅線。「下次，就算起霧也聽得見你。」')
}
function homecoming(){
 land();softEntry=t;reply=answer=-99;dawn=0;base();p.greetStart=t+.52;
 say('阿澄',story.rescued?'「你聽，連郵船也學會我們的暗號了。」':'「窗戶又亮了。阿沐，這次換我去開門。」',6.4)
}
function sailFrame(dt){
 if(mode!=='sail')return;
 const hold=(a,b)=>keyset.has(a)||keyset.has(b)?1:0;
 voyage.tick(dt,hold('KeyD','ArrowRight')-hold('KeyA','ArrowLeft'),hold('KeyS','ArrowDown')-hold('KeyW','ArrowUp'));
 chart.render(dt);write('logline',voyage.message);
 $('sounder').style.setProperty('--wait',100*(1-voyage.cool)+'%');
 $('sounder').disabled=voyage.cool>0;
 write('echoText',voyage.near==='light'?'回應燈塔':voyage.near==='wreck'?'引航':voyage.near==='whale'?'回應鯨歌':voyage.near==='whirl'?'平息潮眼':touch?'敲鐘':'敲鐘 E');
 if(voyage.finished){
  $('marine').hidden=$('moor').hidden=true;
  if(voyage.arrival>3.65)finish()
 }
}

function face(id){p.aim=(m.ink?[1.26,.113,-.659,-.38]:[1.17,-.318,-.79,-.26])[id]}
function setLook(){
 $('inspect').setAttribute('aria-pressed',String(inspect));$('leave').hidden=!inspect;
 document.body.classList.toggle('inspection',inspect);start=-99;
 $('help').hidden=true;clearKeys();trip=[];mission=-1;deadline=0;tip=0
}
function look(){
 if(!ready||voyage||mode==="letter")return;modeSet("land");
 if(inspect){p.aim=heading;inspect=false}
 else {heading=p.heading;inspect=true;p.aim=p.heading+atan2(sin(2.74-p.heading),cos(2.74-p.heading))}
 setLook()
}
function move(dt){
 const press=(...keys)=>isLand()&&keys.some(c=>keyset.has(c))?1:0;
 const spin=press('KeyF')-press('KeyQ');
 let dx=press('KeyD','ArrowRight')-press('KeyA','ArrowLeft')+pad[0],dy=press('KeyS','ArrowDown')-press('KeyW','ArrowUp')+pad[1];
 let length=hypot(dx,dy),oldX=p.x,oldY=p.y;
 const sy=sin(m.ink?.333:.454),worldScale=Harbor.sOf(p.y);
 const meters=m.ink?m.height*322/734:m.height/2.045*1.018;
 const sprint=press('ShiftLeft','ShiftRight');
 let active=false;
 p.detail=smooth(p.detail,inspect?1:0,dt*10);
 if(inspect){
  p.aim-=dt*(spin+dx)*2.13;
 }else{
  yaw=clamp(yaw+dt*spin*.077,-.032,.032);
  if(length>.05){
   trip=[];mission=-1;auto=-1;dx/=length;dy=sy*dy/length
  }else if(trip.length){
   const [x,y]=trip[0];dx=x-p.x;dy=y-p.y;let d=max(.001,hypot(dx,dy/sy));
   dx/=d;dy/=d;length=d
  }
  if(length>.05||trip.length){
   let desired=atan2(dx,-dy/sy);
   let error=atan2(sin(desired-p.heading),cos(desired-p.heading));
   // Pivot before setting off on a sharp reversal. Only metres actually
   // covered on the quay advance the animation, including wall slides.
   const pivot=.105+.895*clamp((2.17-abs(error))/1.68);
   const strength=trip.length?1:clamp(length*1.4,.29,1);
   p.motion=smooth(p.motion,(m.ink?(sprint?3.13:1.46):(sprint?2.77:1.205))*strength,dt*12.6);
   const stride=dt*p.motion*meters*worldScale*pivot;
   let jump=trip.length?min(length,stride):stride;
   const n=max(1,Math.ceil(jump/3));
   for(let u=0;u<n;u++){
    const x=p.x+dx*jump/n,y=p.y+dy*jump/n;
    if(allowed(x,y)){p.x=x;p.y=y}
    else if(allowed(x,p.y))p.x=x;
    else if(allowed(p.x,y))p.y=y
   }
   const rx=p.x-oldX,rz=(oldY-p.y)/sy,distance=hypot(rx,rz);
   if(distance>.002){
    active=true;tip=0;deadline=0;start=-99;
    p.aim=atan2(rx,rz);
    p.run=smooth(p.run,sprint,dt*9);
    p.stride=.604+.237*p.run;
    const travel=distance/(meters*worldScale);
    p.phase=(p.phase+PI*travel/p.stride)%(2*PI);
    p.speed=smooth(p.speed,clamp(travel/(dt*.83)),dt*17);
    p.stop=0;
    const beat=(p.phase/PI)|0;
    if(beat!==oldPhase&&oldPhase>=0&&p.speed>.45)audio.foot(m.ink?p.x<438||p.y<501&&p.x<546:p.x<482||p.y<525&&p.x<701,!!sprint);
    oldPhase=beat
   }else p.aim=desired;
   if(trip.length&&(length<=stride+.0001||distance<.00001)){
    trip.shift();if(!trip.length&&mission>=0){face(mission);auto=mission;mission=-1}
   }
  }
 }
 if(!active){
  if(p.stop===0){p.lastSpeed=p.speed;p.lastRun=p.run}
  p.stop=min(1,p.stop+dt/.36);
  const ease=1-p.stop*p.stop*(3-2*p.stop);
  p.speed=(p.lastSpeed||0)*ease;p.run=(p.lastRun||0)*ease;
  p.motion=0;if(p.stop>.85)oldPhase=-1
 }
 const delta=atan2(sin(p.aim-p.heading),cos(p.aim-p.heading));
 // Smooth over the seam from -pi to pi. In the model viewer the camera can
 // orbit all the way around without forcing the gaze to chase the pointer.
 const turn=inspect?p.aim-p.heading:delta;
 const change=clamp(turn*(1-exp(-(inspect?17:10.8)*dt)),-dt*(inspect?20:8.15),dt*(inspect?20:8.15));
 p.gazeLead=smooth(p.gazeLead||0,inspect?0:clamp(delta,-.918,.918),dt*16);
 p.heading+=change;
 p.turn=smooth(p.turn,inspect?0:clamp(change/(dt*9.54),-1,1),dt*11);
 let best=1;near=-1;
 for(let i=0;i<m.spots.length;i++){
  let [x,y]=m.spots[i],d=hypot(p.x-x,(p.y-y)*1.17)/[144,133,115,91][i];
  if(d<best){near=i;best=d}
 }
 // Look at the actual point of interest rather than the foot of its hitbox.
 let homeLook=near<0&&!inspect&&hypot(p.x-m.home[0],p.y-m.home[1])<23&&cos(p.heading-(m.ink?.779:1.05))>.96;
 let glance=homeLook?(m.ink?-.54:-.416):0,pitch=homeLook?-.048:0;
 if(!inspect&&near>=0&&p.speed<.5){
  const spot=m.spots[near],x=(spot[2]+spot[4])*.5,y=spot[1];
  const bearing=atan2(x-p.x,(p.y-y)/sy+94);
  const off=atan2(sin(p.heading-bearing),cos(p.heading-bearing));
  if(abs(off)<1.71){
   const weight=1-p.speed*2;
   glance=clamp(off,-.465,.465)*weight;
   pitch=[-.065,-.158,.118,.055][near]*weight
  }
 }
 p.watch=smooth(p.watch,glance,dt*6.5);p.lookUp=smooth(p.lookUp,pitch,dt*6.5);

 if(near!==0)readyToSail=false;
 if(auto>=0&&isLand()&&near===auto&&p.speed<.23){auto=-1;action()}
}
function hud(){
 let free=isLand()&&!inspect;
 if(mode==='bell'&&strike!==null)writePull();
 let show=free&&near>=0&&!trip.length&&auto<0&&(deadline<=t||readyToSail);
 $('act').hidden=!show;
 if(show){
  const text=near===0&&readyToSail?(story.route?'沿航跡續航':story.dawn?'再次揚帆':'一起出海'):near===0&&story.bell?'找阿澄':near===1&&!story.bell?'拉鐘繩':m.spots[near][6];
  if($('act').dataset.spot!==text){
   $('act').dataset.spot=text;let span=document.createElement('span');
   if(!touch){let k=document.createElement('kbd');k.textContent='E';span.append(k)}
   span.append(text);$('act').replaceChildren(span)
  }
 }
 $('note').hidden=deadline<=t||!free;$('tips').style.opacity=tip>t&&near<0&&free?'1':'0';
 $('subtitle').hidden=!(free&&near<0&&deadline<=t&&t-start>.65&&t-start<6.9)
}
function frame(now){
 requestAnimationFrame(frame);
 if(!ready||document.hidden||now-last<(usingGL||voyage?13:26))return;
 const elapsedFrame=(now-last)*.001;
 const dt=min(.4,elapsedFrame);last=now;
 if(usingGL&&!voyage&&isLand()&&p.detail<.05&&opt.get('mode')!=='gl'){
  // Some embedded views only expose slow, software WebGL. Switch on
  // sustained stalls, never on a single first frame or a background tab.
  expensiveFrames=elapsedFrame>.102?expensiveFrames+1:max(0,expensiveFrames-2);
  if(expensiveFrames>=7){software();expensiveFrames=0}
 }
 audio.update(t+(voyage?.t||0),!!voyage);
 if(voyage){sailFrame(dt);return}
 if(mode==='letter'||mode==='help')return;
 const count=Math.ceil(dt*90),part=dt/count;
 for(let tick=0;tick<count;tick++){t+=part;p.t=t;move(part)}
 hear();hud();
 let hits=t-nextBell,echo=t-reply;
 p.bell=(reduced?.023:.11)*sin(9*hits)*exp(-1.73*hits);
 p.flash=max(0,1-hits*1.3);
 p.wave=clamp(1.64-(t-answer)*.63)*Number(t>=answer);
 if(p.motion>.3||inspect)p.greetStart=-99;
 const elapsed=t-(p.greetStart??-99);
 const armLift=clamp(elapsed/.45)*clamp((1.95-elapsed)/.51);
 p.greeting=armLift*armLift*(3-2*armLift);
 p.whale=story.whale;p.dawn=story.played;
 dawn=smooth(dawn,story.dawn?1:0,dt*1.3);
 lens(dt);
 try{
  render(mdl,b.subject||p,b);
  lighting.frame(mdl,b.subject||p,b,{time:t,dawn,ring:hits,echo,aim:trip.length,reduce:reduced})
 }catch(e){
  if(usingGL)software();else{ready=false;console.error(e);fail()}
 }
}
function hide(){
 if(voyage||mode==='letter')return;
 if(!isLand())modeSet('land');
 document.body.classList.toggle('clear');tip=0
}
function help(){if(voyage)return;if(mode==='help')modeSet('land');else recap()}
function escape(){
 if(mode==='pause'){unpause();return}
 if(mode==='end'){homecoming();return}
 if(voyage){pauseBoat();return}
 if(!isLand()){modeSet('land');return}
 if(inspect)look();
 else if(document.body.classList.contains('clear'))hide();
 else if(trip.length){trip=[];auto=mission=-1}
 else if(deadline>t)deadline=0;else recap()
}
function unpause(){modeSet('sail');last=performance.now();voyage.pause(false);audio.open()}
function mute(){audio.mute();soundLabel()}
function activate(id,fn){
 $(id).onclick=e=>{if(!ready)return;audio.open();fn(e);if(ready&&isLand())can.focus({preventScroll:true})}
}
for(let id of ['A','C'])activate(id,()=>switchTo(id));
activate('how',help);activate('closeHelp',help);activate('act',action);
activate('inspect',look);activate('leave',look);activate('restore',hide);activate('hide',hide);
activate('home',()=>base());activate('sound',mute);activate('unhook',()=>modeSet('land'));
activate('fold',()=>modeSet('land'));activate('keep',()=>modeSet('land'));
activate('seaMute',mute);activate('moor',pauseBoat);activate('resume',unpause);activate('land',land);
activate('sounder',()=>{voyage?.ping();$('chart').focus({preventScroll:true})});
activate('welcome',homecoming);
activate('replay',()=>{save.replay();dawn=0;reply=answer=nextBell=-99;base();say('阿澄','「阿沐！你還記得娘離開那晚的暗號嗎？」')});
const pull=$('pull');
pull.addEventListener('pointerdown',e=>{
 if(e.button!==0||strike!==null)return;
 e.preventDefault();pull.setPointerCapture(e.pointerId);beginStrike(e.pointerId)
});
pull.addEventListener('pointerup',e=>endStrike(e.pointerId));
pull.addEventListener('lostpointercapture',e=>{if(strike===e.pointerId)cancelStrike()});
pull.addEventListener('click',e=>{if(e.detail===0&&strike==null&&mode==='bell'){beginStrike('assist');endStrike('assist')}});
function away(){
 clearKeys();cancelStrike();drag=null;
 if(mode==='sail')pauseBoat();
 audio.suspend()
}
addEventListener('blur',away);
addEventListener('focus',()=>{last=performance.now();audio.resume()});
addEventListener('resize',resize);
addEventListener('pagehide',()=>{if(voyage&&!voyage.finished)voyage.save();away()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)away();else{last=performance.now();audio.resume()}});
addEventListener('keydown',ev=>{
 if(!ready||ev.ctrlKey||ev.altKey||ev.metaKey)return;
 const code=ev.code,use=['Space','KeyE','Enter'].includes(code);
 if(code==='Tab'&&['help','letter','pause','end','bell'].includes(mode)){
  const box=$(({help:'help',bell:'chord',letter:'letter',pause:'pause',end:'returning'})[mode]);
  const tabs=[...box.querySelectorAll('button:not([hidden]):not(:disabled)')];
  if(tabs.length){
   let i=tabs.indexOf(document.activeElement);ev.preventDefault();
   tabs[(i+(ev.shiftKey?-1:1)+tabs.length)%tabs.length].focus()
  }return
 }
 if(ev.target.tagName==='BUTTON'&&ev.target!==pull&&['Space','Enter'].includes(code))return;
 if(['ArrowDown','ArrowUp','ArrowRight','ArrowLeft','Space','Slash','Enter'].includes(code))ev.preventDefault();
 if(ev.repeat)return;
 if(code==='KeyM'){mute();return}
 audio.open();
 if(code==='Escape'){escape();return}
 if(mode==='pause'||mode==='end'){if(use)escape();return}
 if(mode==='sail'){if(use)voyage.ping();else keyset.add(code);return}
 if(mode==='letter'){if(use)modeSet('land');return}
 if(code==='Slash'){help();return}
 if(mode==='help')return;
 if(mode==='bell'){
  if(use){beginStrike(code);ev.preventDefault();return}
  if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight'].includes(code))modeSet('land');
  else return
 }
 keyset.add(code);
 switch(code){
  case 'KeyV':look();break;case 'KeyR':base();break;
  case 'KeyE':case 'Space':case 'Enter':if(!inspect)action();break;
  case 'KeyH':hide();break;case 'Digit1':switchTo('A');break;case 'Digit2':switchTo('C');break
 }
});
addEventListener('keyup',ev=>{endStrike(ev.code);keyset.delete(ev.code)});

addEventListener('wheel',e=>{
 if(!ready||inspect||!isLand()||e.target!==can)return;
 e.preventDefault();aim=clamp(aim*exp(-e.deltaY*.00122),1,2.34)
},{passive:false});
addEventListener('contextmenu',e=>{if(e.target===can)e.preventDefault()});
addEventListener('pointerdown',e=>{
 if(e.target===$('chart')&&mode==='sail'&&drag==null){
  audio.open();$('chart').setPointerCapture(e.pointerId);$('chart').focus({preventScroll:true});
  drag=e.pointerId;voyage.steer(...chart.world(e.clientX,e.clientY));return
 }
 if(e.target===$('letter')){modeSet('land');return}
 if(e.target!==can||!ready||voyage)return;
 if(!isLand()){modeSet('land');return}
 audio.open();can.setPointerCapture(e.pointerId);can.focus({preventScroll:true});
 let x=e.clientX,y=e.clientY;
 const world=where(x,y);
 contacts.set(e.pointerId,{world,x,y,x0:x,y0:y,turn:e.button===2||e.shiftKey,moved:false});
 if(contacts.size===2){
  let [a,b]=contacts.values();a.multi=b.multi=true;
  dbl=aim/max(1,hypot(a.x-b.x,a.y-b.y));pad=[0,0];$('pad').hidden=true
 }
});
addEventListener('pointermove',e=>{
 if(mode==='sail'&&drag===e.pointerId){
  voyage.steer(...chart.world(e.clientX,e.clientY));return
 }
 let a=contacts.get(e.pointerId);if(!a||!ready)return;
 const x=e.clientX,y=e.clientY,dx=x-a.x,dy=y-a.y,u=x-a.x0,v=y-a.y0;a.x=x;a.y=y;
 if(hypot(u,v)>6)a.moved=true;
 if(contacts.size===2){
  let [i,j]=contacts.values();if(!inspect)aim=clamp(dbl*hypot(i.x-j.x,i.y-j.y),1,2.34);return
 }
 if(a.multi||!a.moved)return;
 if(inspect){p.aim-=dx*.012;return}
 if(a.turn){yaw=clamp(yaw+dx*.000225,-.032,.032);tilt=clamp(tilt+dy*.00018,-.019,.019);return}
 let k=max(35,hypot(u,v));pad=[u/k,v/k];const d=$('pad');d.hidden=false;d.style.left=a.x0+'px';d.style.top=a.y0+'px';d.firstElementChild.style.transform='translate('+pad[0]*33+'px,'+pad[1]*33+'px)'
});
addEventListener('pointerup',e=>{
 if(drag===e.pointerId)drag=null;
 let a=contacts.get(e.pointerId);contacts.delete(e.pointerId);pad=[0,0];$('pad').hidden=true;
 if(ready&&a&&!a.multi&&!a.moved&&!a.turn)tap(e.clientX,e.clientY,a.world)
});
addEventListener('pointercancel',()=>{drag=null;clearKeys();cancelStrike()});
addEventListener('lostpointercapture',ev=>{
 if(ev.target===can&&contacts.has(ev.pointerId))clearKeys();
 if(drag===ev.pointerId)drag=null
});
requestAnimationFrame(frame);switchTo(opt.get('art')==='A'?'A':'C')
})();
