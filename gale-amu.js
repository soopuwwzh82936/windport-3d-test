'use strict';
/* Windport A • A directional theatre rig. An artist's view is attached to
   each bone. No facial synthesis or interpolation between different drawings.
   Coordinates in the two colour plates are always in native texels. */
function QuayWardrobe(east,west,bake){
 const parts={};
 function cut(id,src,contour){
  const path=contour.trim().split(/[,\s]+/).map(Number);
  if(path.length%2)throw Error(id);
  const X=path.filter((_,i)=>!(i%2)),Y=path.filter((_,i)=>i%2);
  const x=Math.min(...X),y=Math.min(...Y),w=Math.max(...X)-x,h=Math.max(...Y)-y;
  const data=new Uint8ClampedArray(w*h*4),dest=new Uint32Array(data.buffer);
  const read=new Uint32Array(src.data.buffer,src.data.byteOffset,src.w*src.h);
  for(let v=0;v<h;v++){
   const cuts=[],yy=y+v+.5;
   for(let j=X.length-1,i=0;i<X.length;j=i++){
    if((Y[j]>yy)!=(Y[i]>yy))cuts.push(X[i]+(yy-Y[i])*(X[j]-X[i])/(Y[j]-Y[i]))
   }
   cuts.sort((a,b)=>a-b);
   for(let i=0;i<cuts.length;i+=2){
    const start=Math.round(cuts[i]),stop=Math.round(cuts[i+1]);
    let d=v*w+start-x,s=(y+v)*src.w+start;
    for(let u=start;u<stop;u++,s++,d++)if(read[s]>>>24>23)dest[d]=read[s]
   }
  }
  parts[id]={x,y,w,h,c:bake(w,h,data,id)}
 }
 const A=(n,p)=>cut(n,east,p),B=(n,p)=>cut(n,west,p);
 // North, north-east, east, south-east, south, south-west, west, north-west.
 // Hat tips end at the ring. Chimes are pendulums on independent attachments.
 A('h0','629 25 884 25 885 193 826 211 809 225 773 233 730 218 694 201 679 155 685 117 632 117');
 A('h1','170 30 470 30 456 201 399 205 382 213 344 226 281 216 246 202 245 127 170 127');
 A('h2','1031 19 1309 19 1308 202 1250 200 1193 209 1119 216 1114 134 1032 134');
 A('h3','1434 26 1710 26 1710 206 1660 194 1630 222 1555 204 1524 210 1503 176 1503 132 1434 132');
 B('h4','95 5 358 5 357 114 299 114 298 179 233 187 200 210 167 191 120 184 94 141');
 B('h5','505 2 798 2 799 116 745 116 734 195 660 191 620 197 576 199 565 184 505 179');
 B('h6','950 4 1254 4 1254 128 1186 128 1160 201 1089 197 1048 189 1000 198 951 190');
 B('h7','1371 3 1670 3 1670 112 1600 112 1595 197 1512 208 1445 194 1381 178');
 A('chime','1067 134 1077 134 1077 146 1092 154 1099 184 1078 195 1044 195 1044 152 1066 145');
 // Neck, shoulder yoke and column of the jacket. The lower cuffs of the
 // puffed sleeves are free of the jacket, so a shoulder can swing past it.
 A('b0','710 204 739 222 774 230 813 222 844 202 896 316 856 338 811 421 816 499 844 549 819 583 769 600 695 584 649 551 686 441 694 394 683 351 666 327 654 315 688 252');
 A('b1','290 204 332 224 372 214 428 195 462 310 450 330 419 345 389 392 395 439 348 467 268 494 251 439 259 352 285 310 342 276 296 252');
 A('b2','1145 201 1189 209 1233 202 1266 192 1291 230 1293 271 1275 294 1286 369 1294 494 1271 495 1265 436 1269 411 1259 370 1241 324 1212 325 1162 374 1152 397 1132 418 1159 308 1172 269 1140 244');
 A('b3','1543 201 1580 209 1629 220 1662 195 1690 179 1735 344 1710 366 1681 327 1682 395 1697 451 1691 489 1627 488 1571 464 1578 319 1515 352 1504 333');
 B('b4','106 175 158 184 196 207 233 188 269 164 268 236 321 321 272 302 250 284 245 363 243 414 245 461 215 461 201 422 191 465 163 459 138 432 145 361 145 301 104 309 70 327 63 287');
 B('b5','535 167 570 182 590 202 637 191 669 178 689 230 722 323 683 304 641 283 614 288 622 383 615 464 544 468 535 440 540 356 537 314 508 339 503 312');
 B('b6','975 189 1017 190 1060 190 1110 190 1123 242 1078 257 1057 279 1011 288 998 348 1005 404 993 472 975 475 971 415 975 380 963 382 972 324');
 B('b7','1390 180 1430 182 1509 207 1544 187 1564 236 1533 260 1556 369 1592 499 1526 544 1477 545 1441 379 1445 311 1404 292 1374 316 1367 298');
 // Graphic patterns below and behind the belt. One family of weights keeps
 // the gold embroidery, bag flap and black folds in precisely the same place.
 A('mantle','343 264 375 258 353 327 334 403 293 460 282 529 257 566 244 554 210 617 128 570 132 515 88 498 76 429 129 394 219 367 273 329');
 A('lining','1126 347 1168 312 1146 415 1142 441 1126 510 1162 531 1155 573 1130 557 1131 607 1008 551 1016 531 988 507 994 466 1046 433 1108 404');
 A('ribbon','10 247 182 244 237 267 278 259 304 251 360 271 310 309 275 326 231 335 188 330 117 377 86 378 83 410 7 397');
 A('bag','321 415 342 420 344 430 398 442 408 454 402 478 387 535 372 541 302 527 289 516 299 466 308 439 320 431');
 B('hip','136 473 154 467 209 465 231 470 235 540 212 558 183 546 153 552 127 522');
 A('core','709 322 748 312 772 323 796 372 797 465 782 483 742 478 706 481 693 463 699 362');
 A('gusset','359 684 371 682 394 684 385 709 370 715 353 708');
 A('link','1226 436 1231 428 1246 424 1254 452 1231 457');
 A('straplink','759 279 770 279 812 396 807 407 796 400');
 B('belt','159 367 232 365 241 388 223 397 166 391');
 A('strap','815 422 839 412 870 430 861 506 847 516 827 497');
 A('fall','561 245 668 264 713 250 701 276 667 319 627 327 562 367 510 349 487 317');
 // Each upper sleeve finishes in a roll of ivory. Forearms go behind the
 // roll, hands follow on a soft delay about the wrist.
 A('sleeve','1208 302 1231 310 1247 336 1253 361 1262 381 1260 390 1267 410 1264 418 1210 431 1199 425 1192 412 1198 400 1190 390 1194 362');
 A('arm','1210 416 1248 406 1252 449 1257 451 1261 478 1235 485 1228 457 1231 449');
 A('hand','1236 473 1260 469 1272 506 1266 536 1254 546 1231 540 1232 523 1237 507');
 A('thigh','348 537 364 517 397 505 416 514 425 532 428 603 433 630 411 656 353 657 336 631 347 611');
 A('leg','350 596 423 594 434 624 418 649 414 667 400 684 387 722 350 722 355 710 354 675 339 665 347 646 335 627');
 A('boot0','682 710 711 713 744 709 741 787 745 823 742 842 674 849 658 804 679 778');
 A('boot1','336 706 370 716 410 706 419 776 449 793 447 848 331 848 331 789');
 A('boot2','1143 704 1189 718 1232 703 1233 776 1299 793 1296 851 1143 849');
 A('boot3','1617 710 1648 719 1685 702 1689 750 1745 807 1741 841 1604 838 1608 766');
 B('boot4','104 699 147 715 182 699 181 864 84 864 89 764');
 return parts
}

function QuayCostume(parts){
 const {sin,cos,hypot,atan2,PI,round,min,max,abs}=Math,{clamp,delta}=JettySteps;
 const head=[
  [771,223,656,117,1],[357,216,208,127,1],[1228,205,1072,134,1],[1612,211,1466,132,1],
  [196,199,323,114,.963],[619,195,772,116,.98],[1040,194,1215,128,.98],[1481,199,1634,112,.98]];
 const tops=[[770,226,1],[359,216,1],[1227,206,1],[1610,215,1],[197,202,.963],[600,193,.975],[1043,194,.978],[1487,195,.973]];
 const shoes=[[716,837,1],[371,834,1],[1186,837,1],[1651,831,1],[145,840,.967]];
 let seen=-1,gaze=-1;
 function view(theta,last){
  // Hysteresis protects the 22.5-degree boundaries from footfall flutter.
  if(last>=0&&abs(delta(theta,last*PI/4))<.442)return last;
  return (round(theta*4/PI)%8+8)%8
 }
 return function pose(p,put){
  const J=p.joints(),{legs,arms,pelvis:P,chest:C,neck:N}=J;
  const m=seen=view(p.body,seen),k=gaze=view(p.head,gaze);
  const f=sin(p.body),b=cos(p.body),S=p.swing,T=p.t;
  const twist=delta(p.body,m*PI/4);
  const tilt=atan2(C.x-P.x,P.y-C.y),nod=tilt*.55+.011*sin(2.46*T)+.009*p.roll;
  function draw(id,X,Y,cx,cy,a=0,s=1,t=1,light=1){
   const part=parts[id];put(part,X,Y,cx-part.x,cy-part.y,a,s,t,light)
  }
  function joint(id,a,d,cx,cy,len,rest,width,over,tone=1){
   const dx=d.x-a.x,dy=d.y-a.y,ang=atan2(-dx,dy);
   draw(id,a.x,a.y,cx,cy,ang-rest,width,clamp((hypot(dx,dy)+over)/len,.5,1.39),tone);
   return ang
  }
  function leg(l){
   const {i,yaw,hip,knee,ankle,sole,pitch}=l;
   const light=1+clamp(hip.z/430,-.116,.013);
   const m=view(yaw),j=min(m,8-m),[bx,by,z]=shoes[j],mirror=m>4||m===4&&i<0||m===0&&i>0;
   joint('thigh',hip,knee,382,541,88,-.028,.98,1,light);
   joint('gusset',knee,ankle,377,659,69,.16,1.005,3,light);
   joint('leg',knee,ankle,385,626,141,.083,.988,6,light);
   const ank={x:ankle.x,y:ankle.y};
   draw('boot'+j,ank.x,ank.y,bx,by-44,pitch*sin(yaw),mirror?-z:z,z*(1-.045*abs(cos(yaw))),light)
  }
  function arm(a,near){
   const {i,top,elbow,hand}=a;
   let shade=near?1:.883;
   joint('link',elbow,hand,1234,410,81,-.17,1.09,0,shade);
   const ang=joint('arm',elbow,hand,1229,413,118,-.214,.984,2,shade);
   draw('hand',elbow.x+(hand.x-elbow.x)*.488,elbow.y+(hand.y-elbow.y)*.488,1249,477,ang*.88-.098-.033*S*i,.98,.99,shade);
   joint('sleeve',top,elbow,1221,305,115,-.055,1,7,shade)
  }
  const farArm=arms[0].top.z<arms[1].top.z?0:1;
  const sideOn=abs(f)>.42,front=b<-.38;
  if(sideOn||!front)arm(arms[farArm],false);
  const leftNear=legs[0].ankle.z>legs[1].ankle.z;
  // Boot overlaps are sorted by the actual gait, not the view number.
  leg(legs[leftNear?1:0]);leg(legs[leftNear?0:1]);
  draw('hip',P.x,P.y-25,179,505,tilt,1.40-.45*abs(f),1.19);
  const trailing=-cos(p.yaw)*12,wind=p.tail;
  // The cape rotates from its suspension at the back, independent of
  // the belt. Keeping the breeze in world space avoids mirrored scarfs.
  const cape=()=>{
   let x=N.x-15*f+5,y=N.y+49-14*b;
   const r=.008+wind*.75+tilt*.47+trailing*.002;
   const sx=clamp(.93+f*.135-p.walk*.06,.68,1.18);
   draw('mantle',x,y,345,275,r,sx,1.048,front?.89:1)
  };
  cape();
  const tailAngle=-.123+wind*.62+tilt*.24;
  const scarf=()=>draw('ribbon',N.x-17*f-9,N.y+50-6*b,334,274,tailAngle,1.485+.029*sin(T*2.7),.846);
  if(b<.15)scarf();
  draw('core',N.x,N.y+30,747,329,tilt,1.43-.071*abs(f),1.45,.92);
  if(m===2||m===6){
   draw('belt',P.x-2*f,P.y-83,197,378,tilt,1.38,.86);
   draw('core',N.x-28*f,N.y+32,747,329,tilt,.77,1.50,.93);
  }
  if(m===0)draw('strap',P.x+67,P.y-43,842,448,tilt,1,1);
  const [tx,ty,ts]=tops[m];
  if(!sideOn&&!front)arm(arms[1-farArm],true);
  function cloak(){
   draw('b'+m,N.x+twist*b*9,N.y,tx,ty,tilt*.9+S*.014,ts*(1-.09*twist*f),ts)
  }
  function satchel(){
   if(m>=5&&m<=7)return;
   const X=P.x+61*b-67*f-6*S;
   const Y=P.y-15+(33*f+18*b)*.41;
   if(m===4||m===3||m===2||m===1)draw('bag',X,Y,348,471,tilt*.8+.07*S+.024*sin(T*3),.953,.94)
  }
  if(m===2)joint('straplink',{x:N.x-10,y:N.y+52},{x:P.x-81,y:P.y-53},764,283,120,-.30,1,1);
  if(m>=1&&m<=4)satchel();
  if(sideOn||front)arm(arms[1-farArm],true);
  if(!sideOn&&front)arm(arms[farArm],true);
  cloak();
  if(m===0)draw('bag',P.x+69,P.y-19,348,471,tilt,.63,.92);
  if(m===1)draw('bag',P.x+61*b-67*f-6*S,P.y-15+(33*f+18*b)*.41,348,471,tilt*.8+.07*S+.024*sin(T*3),.953,.94);
  // Head swivel, followed by the little free brass bob on the hat.
  const [hx,hy,bx,by,hs]=head[k],hd=delta(p.head,k*PI/4);
  const a=nod*.6+.031*hd,scale=hs*.997;
  const X=N.x+hd*cos(p.head)*19,Y=N.y+8+.011*p.roll;
  const tipX=X+((bx-hx)*cos(a)-(by-hy)*sin(a))*scale,tipY=Y+((bx-hx)*sin(a)+(by-hy)*cos(a))*scale;
  draw('h'+k,X,Y,hx,hy,a,scale,scale);
  draw('chime',tipX,tipY,1072,134,p.chime+.05*sin(T*4),scale*.94,scale*.94);
  if(b>=.15)scarf();
  return J
 }
}
