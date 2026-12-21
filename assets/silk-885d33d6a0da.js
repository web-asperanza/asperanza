(()=>{
const plane=document.getElementById('silk-welcome');
if(!plane)return;
const stop=plane.finish,root=document.documentElement;
async function launch(){
 const sheet=plane.sheet;
 if(document.readyState==='loading')await new Promise(resolve=>document.addEventListener('DOMContentLoaded',resolve,{once:true}));
 if(!plane.isConnected)return;
 const hero=document.querySelector('#hero'),pageLogo=document.querySelector('.brand-logo');
 const W=innerWidth,H=innerHeight,cx=W*.5;
 let split=hero.getBoundingClientRect().bottom;
 const wide=W>900;
 let ready=false;
 const decode=async img=>{
  if(img.decode)await img.decode();
  else if(!img.complete)await new Promise((ok,fail)=>{img.addEventListener('load',ok,{once:true});img.addEventListener('error',fail,{once:true})});
  if(!img.naturalWidth)throw Error('Missing image')
 };
 // Only wait for the visible hero, header and fonts. Remote galleries load separately.
 const shots=hero.querySelectorAll((wide?'.ah3-desktop-stage':'.ah3-stage')+' img,.ah3-sil img');
 Promise.all([document.fonts?.ready,...Array.from(shots,img=>decode(img).catch(()=>{}))]).then(()=>ready=true,()=>ready=true);
 await Promise.all([decode(sheet),decode(pageLogo)]);
 if(!plane.isConnected)return;
 const lean=root.dataset.renderMode==='light';
 const field=document.createElement('canvas'),surface=document.createElement('canvas');
 const d=Math.min(devicePixelRatio||1,lean?1.25:3,Math.sqrt((lean?1000000:3200000)/(W*H)));
 surface.width=Math.round(W*d);surface.height=Math.round(H*d);
 const ctx=surface.getContext('2d');
 ctx.scale(surface.width/W,surface.height/H);ctx.imageSmoothingQuality='high';
 plane.append(field,surface);
 let dest;
 function measure(){
  split=hero.getBoundingClientRect().bottom;
  let x=0,y=0;
  for(let el=pageLogo;el;el=el.offsetParent){x+=el.offsetLeft;y+=el.offsetTop}
  const style=getComputedStyle(pageLogo);
  dest={x,y,width:pageLogo.offsetWidth,height:pageLogo.offsetHeight,inset:parseFloat(style.paddingLeft)+parseFloat(style.borderLeftWidth)}
 }
 measure();
const paper=[252,251,253],violet=[116,75,196],ink='#1c113e',pi=Math.PI,ta=pi*2;
const {sin,cos,exp,sqrt,abs,pow,min,max}=Math;
const clamp=v=>max(0,min(1,v)),mix=(a,b,k)=>a+(b-a)*k;
const smooth=(a,b,x)=>{let q=clamp((x-a)/(b-a));return q*q*(3-2*q)};
const ease=(a,b,x)=>{let q=clamp((x-a)/(b-a));return q*q*q*(10-15*q+6*q*q)};
const pop=(a,b,x)=>1-pow(1-clamp((x-a)/(b-a)),3);
// A small fragment shader paints the same silk field as the CPU fallback.
function gpu(){
 if(lean)return;
 const gl=field.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,failIfMajorPerformanceCaveat:true,powerPreference:'low-power'});
 if(!gl)return;
 const prog=gl.createProgram();
 function shader(type,src){
  const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);
  gl.attachShader(prog,sh);gl.deleteShader(sh)
 }
 shader(gl.VERTEX_SHADER,'attribute vec2 p;varying vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}');
 shader(gl.FRAGMENT_SHADER,`precision highp float;
 varying vec2 uv; uniform vec4 viewport;uniform vec3 timing;
 void main(){
 float t=timing.x,phase=timing.y*2.88,shift=timing.y*1.64+.15;
 float x=(uv.x-.5)*viewport.x/viewport.w,v=(.5-uv.y)*viewport.y/viewport.w;
 float base=(viewport.z-(1.-uv.y)*viewport.y)/viewport.w;
 float level=timing.z,f=1.-level,sine=sin(level*3.14159265);
 float s1=sin(5.*v+shift)*.055;
 float bow=.23*sin(3.9*x-2.3*v+shift*1.15)+s1;
     float band=6.05*(v+.55*x+bow)+shift*1.55;
     float other=5.85*(v-.30*x+.20*cos(4.*x-1.45*v+shift*.82))-shift*1.5;
     float A=sin(band),B=sin(other);
     float depth=smoothstep(-.6,.85,cos(band+1.2*B));
     float F=A*.61+.20*B;
     float edge=.009+.106*depth*depth;
     float shade=clamp(.45+.22*B+.30*cos(band-.8)+.09*sin(2.2*band),0.,1.);
     float plane=base+f*.18*sin(4.*x+phase-1.2);
     float value=f*F+level*plane;
     float width=max(.002,edge*f+.033*sine);
     float q=smoothstep(-width,width,value);
     float pass=smoothstep(1.99,2.93,t-.29*v-.17*x+.053*F);
     float sat=4.*pass*(1.-pass);
     float high=4.*q*(1.-q);
     float silk=sin(band-.35+.14*B);
     float highlight=1./(1.+24.*silk*silk);
     float inner=1./(1.+215.*silk*silk);
     float soft=(.33+.67*(1.-depth))*f;
     float lustre=(highlight*.60+inner*.19+.25*B*B)*soft;
     float shadow=1./(1.+27.*value*value);
     float twist=smoothstep(-.025,.14,B-.12);
     float fold=.25+.75*smoothstep(-.78,.8,sin(band+.65));
     float tint=.18+.60*twist+.20*depth;
     float pale=f*(tint*.36+.12*shadow+.09*sin(band*2.7+.5))*(1.-.52*smoothstep(1.80,3.16,t));
     float red=mix(5.+shade*15.,116.,pass)-sat*23.+lustre*36.;
     float grn=mix(128.+shade*77.,75.,pass)-sat*22.+lustre*38.;
     float blu=mix(82.+shade*51.,196.,pass)+sat*47.+lustre*49.;
     float glint=f*high*(1.-depth)*fold;
     
 gl_FragColor=vec4((mix(vec3(252.-pale*98.,251.+pale*4.,253.-pale*48.),vec3(red,grn,blu),q)+glint*vec3(20.,29.,35.))/255.,1.);
 }`);
 gl.linkProgram(prog);
 if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
 gl.useProgram(prog);
 const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 const a=gl.getAttribLocation(prog,'p');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
 const loc=gl.getUniformLocation(prog,'timing'),vp=gl.getUniformLocation(prog,'viewport');
 const ratio=min(1.3,sqrt(950000/(W*H)));
 field.width=Math.round(W*ratio);field.height=Math.round(H*ratio);
 gl.viewport(0,0,field.width,field.height);
 field.addEventListener('webglcontextlost',stop);
 plane.dispose=()=>{field.removeEventListener('webglcontextlost',stop);gl.getExtension('WEBGL_lose_context')?.loseContext()};
 return (t,time)=>{
  gl.uniform4f(vp,W,H,split,wide?H*1.13:W);
  gl.uniform3f(loc,t,time,ease(2.03,3.35,t));gl.drawArrays(gl.TRIANGLES,0,3)
 }
}
let paint;
try{paint=gpu()}catch{}
if(!paint){
 const cpu=document.createElement('canvas'),g=cpu.getContext('2d',{alpha:false});
 field.replaceWith(cpu);
 const target=lean?5:8;
 let wave;let pixels=lean?13000:38000,frame;
 function backdrop(t,time){
 const then=performance.now();
 const nx=Math.round(sqrt(pixels*W/H)),ny=Math.round(nx*H/W);
 if(cpu.width!==nx||!frame){cpu.width=nx;cpu.height=ny;frame=g.createImageData(nx,ny)}
 const buf=frame.data;
 const flat=ease(2.03,3.35,t),f=1-flat,phase=2.88*time,shift=time*1.64+.15;
 const half=smooth(1.80,3.16,t);
 const length=wide?H*1.13:W;
 const sine=sin(flat*pi);
 if(!wave||wave.length!==nx)wave=new Float64Array(nx);
 for(let k=0;k<nx;k++)wave[k]=f*.18*sin(4*((k+.5)/nx-.5)*W/length+phase-1.2);
 let i=0;
 for(let j=0;j<ny;j++){
   const y=(j+.5)/ny*H,v=(y-H*.5)/length,base=(split-y)/length;
   const s1=sin(5*v+shift)*.055;
   for(let k=0;k<nx;k++){
     const x=((k+.5)/nx-.5)*W/length;
     const bow=.23*sin(3.9*x-2.3*v+shift*1.15)+s1;
     const band=6.05*(v+.55*x+bow)+shift*1.55;
     const other=5.85*(v-.30*x+.20*cos(4*x-1.45*v+shift*.82))-shift*1.5;
     const A=sin(band),B=sin(other);
     const depth=smooth(-.6,.85,cos(band+1.2*B));
     const F=A*.61+.20*B;
     const edge=.009+.106*depth*depth;
     const shade=clamp(.45+.22*B+.30*cos(band-.8)+.09*sin(2.2*band));
     const plane=base+wave[k];
     const value=f*F+flat*plane;
     const width=max(.002,(2.8*W/(nx*length))*f,edge*f+.033*sine);
     const q=smooth(-width,width,value);
     const pass=smooth(1.99,2.93,t-.29*v-.17*x+.053*F);
     const sat=4*pass*(1-pass);
     const high=4*q*(1-q);
     const silk=sin(band-.35+.14*B);
     const highlight=1/(1+24*silk*silk);
     const inner=1/(1+215*silk*silk);
     const soft=(.33+.67*(1-depth))*f;
     const lustre=(highlight*.60+inner*.19+.25*B*B)*soft;
     const shadow=1/(1+27*value*value);
     const twist=smooth(-.025,.14,B-.12);
     const fold=.25+.75*smooth(-.78,.8,sin(band+.65));
     const tint=.18+.60*twist+.20*depth;
     const pale=f*(tint*.36+.12*shadow+.09*sin(band*2.7+.5))*(1-.52*half);
     let red=mix(5+shade*15,116,pass)-sat*23+lustre*36;
     let grn=mix(128+shade*77,75,pass)-sat*22+lustre*38;
     let blu=mix(82+shade*51,196,pass)+sat*47+lustre*49;
     const glint=f*high*(1-depth)*fold;
     buf[i++]=mix(252-pale*98,red,q)+glint*20;
     buf[i++]=mix(251+pale*4,grn,q)+glint*29;
     buf[i++]=mix(253-pale*48,blu,q)+glint*35;
     buf[i++]=255;
   }
 }
 g.putImageData(frame,0,0);
 const cost=performance.now()-then;
 if(cost>target*1.45&&pixels>9600)pixels=max(9600,Math.floor(pixels*.71))
}
 paint=backdrop;
}
plane.dataset.renderer=paint.name==='backdrop'?'canvas':'webgl';
function circle(x,y,r,fill){ctx.fillStyle=fill;ctx.beginPath();ctx.arc(x,y,r,0,ta);ctx.fill()}
function star(x,y,r,color,rot=0){
 ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,-r);
 for(let j=0;j<4;j++){ctx.bezierCurveTo(r*.14,-r*.29,r*.29,-r*.14,r,0);ctx.rotate(pi/2)}
 ctx.fill();ctx.restore();
}
function arc(r,a,b,width,stroke){
 ctx.beginPath();ctx.arc(0,0,r,a,b);ctx.lineWidth=width;ctx.lineCap='round';ctx.strokeStyle=stroke;ctx.stroke()
}
const [[crest],letters,accents,people]=[[[3, 3, 595, 465, 52, 16, 349.5, 248.5]], [[604, 3, 85, 115, 63, 483, 105.5, 540.5], [695, 3, 75, 104, 123, 468, 160.5, 520], [776, 3, 68, 108, 184, 455, 218, 509], [850, 3, 60, 107, 250, 446, 280, 499.5], [916, 3, 65, 104, 307, 445, 339.5, 497], [3, 474, 63, 108, 367, 446, 398.5, 500], [72, 474, 78, 112, 429, 452, 468, 508], [156, 474, 79, 112, 487, 465, 526.5, 521], [241, 474, 85, 115, 536, 483, 578.5, 540.5]], [[332, 474, 27, 25, 603, 80, 616.5, 92.5], [365, 474, 42, 38, 51, 106, 72, 125], [413, 474, 42, 42, 21, 140, 42, 161], [461, 474, 26, 25, 14, 192, 27, 204.5], [493, 474, 30, 29, 639, 427, 654, 441.5], [529, 474, 22, 21, 626, 465, 637, 475.5]], [[557, 474, 37, 45, 338, 197, 356.5, 219.5], [600, 474, 38, 41, 159, 218, 178, 238.5], [644, 474, 38, 41, 480, 227, 499, 247.5], [688, 474, 134, 208, 464, 244, 531, 348], [828, 474, 141, 182, 284, 245, 354.5, 336], [3, 688, 125, 195, 90, 257, 152.5, 354.5], [134, 688, 31, 32, 260, 295, 275.5, 311], [171, 688, 107, 105, 211, 318, 264.5, 370.5], [284, 688, 69, 109, 418, 322, 452.5, 376.5]]].map(row=>row.map(([sx,sy,w,h,l,top,x,y])=>({sx,sy,w,h,l,top,x,y})));
function stamp(o){ctx.drawImage(sheet,o.sx,o.sy,o.w,o.h,o.l,o.top,o.w,o.h)}
function spring(q){return 1-pow(1-q,3.15)*cos(q*5.05)}
function pose(o,q,x,y,fromScale,turn,pivotX=o.x,pivotY=o.y){
 if(q<=0)return;
 const r=1-spring(q);
 ctx.save();ctx.globalAlpha*=smooth(0,.36,q);ctx.translate(pivotX+x*r,pivotY+y*r);ctx.rotate(turn*r);
 ctx.scale(1-(1-fromScale)*r,1-(1-fromScale)*r);ctx.translate(-pivotX,-pivotY);stamp(o);ctx.restore()
}
const path=s=>new Path2D(s);
const crestShape=path('M103 474 A295 295 0 1 1 592 477 Q348 376 103 474Z');
const panels=[
 ['M-30 335Q55 59 201 33Q140 242 289 304L-15 431Z','#ffe923',-169,62,-.52,-.16],
 ['M148 65Q317 22 405 342L192 367Q134 168 154 87Z','#201007',-47,-201,-.37,-.12],
 ['M-45 405Q200 62 478 372Q187 551 12 477Z','#114f32',-166,96,.74,-.115],
 ['M189 233Q333 171 432 354Q273 341 189 233Z','#030108',108,-144,.31,-.07],
 ['M51 313Q153 452 332 338Q413 324 479 421L207 566L30 511Z','#00607d',-37,180,.38,-.065],
 ['M381 400 Q467 222 612 97 L702 365 L530 489Z','#100d26',186,-36,-.72,-.10],
 ['M419 370 Q564 333 619 120 Q777 360 565 535 L424 489Z','#ec2181',205,87,.7,-.135]
].map(([s,...r])=>[path(s),...r]);
function emblem(t){
 ctx.save();ctx.clip(crestShape);
 ctx.fillStyle='#1c0c3d';ctx.fillRect(0,0,680,480);
 for(let [p,c,x,y,ang,delay] of panels){
   let k=1-ease(delay,.80+delay,t+.405*(1-smooth(0,.82,t)));
   ctx.save();ctx.translate(347+x*k,319+y*k);ctx.rotate(ang*k);ctx.translate(-347,-319);
   ctx.shadowBlur=k*14;ctx.shadowOffsetY=9*k;ctx.shadowColor='#16112f66';ctx.fillStyle=c;ctx.fill(p);
   let gl=ctx.createLinearGradient(0,125,190,500);
   gl.addColorStop(0,'#fff0');gl.addColorStop(.46,'#fff2');gl.addColorStop(1,'#fff0');
   ctx.fillStyle=gl;ctx.globalAlpha=.15+sin(pi*k)*.85;ctx.fill(p);ctx.restore();
 }
 ctx.restore();
 ctx.save();ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(680,0);ctx.lineTo(680,522);ctx.quadraticCurveTo(340,325,0,522);ctx.closePath();ctx.clip();
 for(const o of people){
   let j=o.x<205?0:o.x<311?1:o.x<418?2:o.x<476?3:4;
   let q=clamp((t-.105-j*.103)/.59);
   pose(o,q,(j-2)*13,74,.785,(j-2)*.08,[166,262,351,449,535][j],424);
 }
 const wheel=clamp((t-.208)/.61);
 if(wheel>0){
   ctx.save();ctx.globalAlpha=smooth(0,.4,wheel);ctx.translate(244-44*(1-spring(wheel)),446+22*(1-spring(wheel)));
   ctx.rotate(1.2*(1-wheel));arc(41,0,ta,6,'#fcffff');arc(32,0,ta,3,'#fff');ctx.restore()
 }
 ctx.restore();
 // Each glint lands on a star in the photographed mark.
 for(let [x,y,r,t0,col] of [[232,105,16,.51,'#fff'],[483,147,11,.78,'#ffec37'],[499,124,9,.88,'#fff'],[516,148,19,.94,'#fff']]){
   let q=clamp((t-t0)/.40);
   if(q>0){
    ctx.save();ctx.translate(x,y);ctx.rotate((1-q)*1.4);ctx.beginPath();
    for(let j=0;j<10;j++){let th=j*pi/5-pi/2;let s=r*spring(q)*(j%2?.6:1);ctx.lineTo(cos(th)*s,sin(th)*s)}
    ctx.fillStyle=col;ctx.fill();ctx.restore()
   }
 }
}
function build(t){
 const settle=smooth(1.01,1.285,t);
 if(settle<1)emblem(t);
 if(settle>0){ctx.save();ctx.globalAlpha=settle;stamp(crest);ctx.restore()}
 for(const o of accents){
   const heart=abs(o.x-72)<6;
   const q=clamp((t-.49-o.y*.00077-(o.x>400?.16:0))/.55);
   ctx.save();if(heart){const b=1+.37*exp(-(((t-1.54)*12)**2))+.17*exp(-(((t-1.79)*13)**2));ctx.translate(o.x,o.y);ctx.scale(b,b);ctx.translate(-o.x,-o.y)}
   pose(o,q,Math.sign(o.x-340)*-92,72,.1,.55);ctx.restore();
 }
 for(let j=0;j<letters.length;j++){
   const o=letters[j],q=clamp((t-.627-j*.063)/.56);
   pose(o,q,(o.x-343)*.066,47,.88,(j-4)*.05);
 }
}
function glint(x,y,r,t){
 if(t<=0||t>=.61)return;
 let q=t/.61,amount=sin(q*pi)**3;
 ctx.save();ctx.translate(x,y);ctx.globalCompositeOperation='screen';ctx.globalAlpha=amount;
 const halo=ctx.createRadialGradient(0,0,0,0,0,r*1.52);
 halo.addColorStop(0,'rgba(255,238,170,.93)');halo.addColorStop(.45,'rgba(255,204,139,.26)');halo.addColorStop(1,'rgba(255,207,179,0)');
 circle(0,0,1.6*r,halo);
 ctx.rotate(.76*q-.37);ctx.scale(.76,1);star(0,0,r*amount,'#fff');ctx.restore()
}
function glints(t){
 glint(232,105,46,t-1.02);
 glint(483,147,25,t-1.32);
 glint(499,124,19,t-1.48);
 glint(516,148,51,t-1.66);
}
function finish(t){
 if(t<1.91)build(t);else [crest,...letters,...accents].forEach(stamp);
 glints(t)
}
function logo(t){
 const fly=ease(2.42,3.61,t),dx=dest.x+dest.width/2,dy=dest.y+dest.height/2;
 const arcAmount=sin(pi*fly);
 const x=mix(cx,dx,fly)+(wide?-28:32)*arcAmount;
 const y=mix(H/2,dy,fly)+(wide?53:-5)*arcAmount+4.5*sin(t*3.3+.9)*(1-fly);
 const enter=clamp(t/.92);
 const inScale=1-.20*pow(1-enter,3)*cos(5.45*enter);
 const release=1+.044*sin(pi*clamp((t-2.03)/.73))**2;
 const dockRadius=dest.width/2;
 const radius=mix((min(H*.21,wide?min(W*.19,H*.173):W*.21))*inScale*release,dockRadius,fly);
 const gloss=1-smooth(2.49,3.46,t);
 ctx.save();ctx.translate(x,y);
 ctx.save();ctx.shadowColor='rgba(16,9,39,'+.24*gloss+')';ctx.shadowBlur=.40*radius*d;ctx.shadowOffsetY=.17*radius*d;circle(0,0,radius,ink);ctx.restore();
 ctx.save();ctx.beginPath();ctx.arc(0,0,radius,0,ta);ctx.clip();
 const fill=ctx.createRadialGradient(-radius*.44,-radius*.84,0,0,0,radius*1.46);
 fill.addColorStop(0,'#462b78');fill.addColorStop(.42,'#241449');fill.addColorStop(.83,'#1a1038');fill.addColorStop(1,'#351954');
 ctx.save();ctx.globalAlpha=gloss;circle(0,0,radius,fill);ctx.restore();
 const swap=smooth(.73,.98,fly);
 if(swap<1){
   ctx.save();
   ctx.rotate(-.11*(1-ease(-.07,.90,t)));
   const masterScale=radius/410;
   ctx.scale(masterScale,masterScale);ctx.translate(-340,-302);
   finish(t);ctx.restore()
 }
 if(swap>0){
   const b=dest.width-2*dest.inset;
   const w=radius*b/dockRadius;
   ctx.save();ctx.globalAlpha=swap;ctx.drawImage(pageLogo,-w/2,-w/2,w,w);ctx.restore()
 }
 ctx.save();
 ctx.globalAlpha=gloss;
 const ring=ctx.createRadialGradient(0,0,.81*radius,0,0,radius);
 ring.addColorStop(0,'#ffffff00');ring.addColorStop(.7,'#cdbdf605');ring.addColorStop(.95,'#e4d4ff22');ring.addColorStop(1,'#9b86cd3c');
 circle(0,0,radius,ring);
 if(t>.94&&t<2.36){
   ctx.save();ctx.rotate(.36);
   const r=mix(-1.9,1.9,smooth(.94,2.36,t))*radius;
   const band=ctx.createLinearGradient(r-radius*.53,0,r+radius*.53,0);
   for(const [j,v] of [[0,0],[.34,.036],[.52,.133],[.56,.109],[.68,.041],[1,0]])band.addColorStop(j,'rgba(255,244,255,'+v+')');
   ctx.fillStyle=band;ctx.fillRect(-radius,-radius,radius*2,radius*2);ctx.restore()
 }
 ctx.restore();ctx.restore();
 ctx.save();ctx.rotate(.47*sin(t*2.69));
 const bevel=ctx.createLinearGradient(-radius,-radius,radius,radius);
 for(let [j,v] of [[0,1],[.16,.95],[.38,.34],[.62,.82],[.82,.42],[1,1]])bevel.addColorStop(j,'rgba(255,255,255,'+mix(.7,v,gloss)+')');
 arc(radius-.51,0,ta,1+.30*gloss,bevel);ctx.restore();
 ctx.restore();
}
let measured=false,start,previous,stall=0,blocked=0,skip=lean, lastField=-Infinity;
const variable=(k,v)=>root.style.setProperty('--silk-'+k,v);
function tick(now){
 if(!plane.isConnected)return;
 try{
  start??=now;
  // Keep the logo on the display clock. Pace only the expensive background.
  if(previous && now-previous>0 && now-previous<100){
    stall=now-previous>28 ? stall+1 : Math.max(0,stall-1);
    if(stall>=4)skip=true;
  }

  previous=now;
  let elapsed=(now-start)*.001;
  if(!ready&&elapsed>1.8)blocked=min(1.95,elapsed-1.8);
  const t=elapsed-blocked;
  if(t>=3.68){
   const tail=(el,from,ms,y=0)=>el?.animate?.([{opacity:from,translate:'0 '+y+'px'},{opacity:1,translate:'0 0'}],{duration:ms,easing:'ease-out'});
   tail(document.querySelector('#about'),smooth(3.54,4.27,t),580,12);
   tail(document.querySelector('.brand-name'),smooth(3.42,3.84,t),160);
   if(wide)tail(document.querySelector('#main-navigation'),smooth(3.33,3.86,t),180);
   stop();return
  }
  if(t<3.39){
   if(!skip || now-lastField>=30 || t>=3.32){
    paint(t,elapsed);lastField=now
   }
   plane.style.background='transparent';
   plane.firstElementChild.style.opacity=1-smooth(3.14,3.39,t)
  }
  if(t>=1.8&&t<2.5&&ready&&!measured){measure();measured=true}
  ctx.clearRect(0,0,W,H);logo(t);
  if(t>3.12){
   const hd=smooth(3.125,3.586,t);
   variable('head',hd);variable('y',-100*pow(1-hd,1.5)+'%');
   variable('name',smooth(3.42,3.84,t));variable('nav',smooth(3.33,3.86,t));
   variable('art',smooth(3.29,3.62,t));variable('about',smooth(3.54,4.27,t));
   if(t>=3.35)root.classList.remove('silk-hold')
  }
  requestAnimationFrame(tick)
 }catch(e){stop()}
}
requestAnimationFrame(tick)
}
launch().catch(stop);
})();
