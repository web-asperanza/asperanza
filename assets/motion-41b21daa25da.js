
(()=>{
 const quiet=matchMedia('(prefers-reduced-motion:reduce)');
 if(quiet.matches || !Element.prototype.animate)return;
 // Only gate late, undecoded images. Never re-hide a cached photograph.
 const selector=':is(main .flow,.album,main .college-photo,.impact-photo,.archive-print,.team-photo,.focus-frame,#entrepreneur-grid) img:not(.faculty-photo)';
 function finish(img){
  if(!img.hasAttribute('data-az-wait'))return;
  img.removeAttribute('data-az-wait');
  if(!quiet.matches && img.naturalWidth && !img.closest('[data-az-pending]')){
   img.animate([{opacity:0},{opacity:1}],{duration:360,easing:'cubic-bezier(.25,.65,.25,1)',fill:'backwards'});
  }
 }
 document.addEventListener('load',e=>{if(e.target instanceof HTMLImageElement)finish(e.target)},true);
 document.addEventListener('error',e=>{if(e.target instanceof HTMLImageElement)e.target.removeAttribute('data-az-wait')},true);
 for(const img of document.querySelectorAll(selector)){
   if(!img.complete && !img.naturalWidth)img.setAttribute('data-az-wait','');
 }
})();

(()=>{
const one=(s,el=document)=>el.querySelector(s),all=(s,el=document)=>[...el.querySelectorAll(s)],quiet=matchMedia('(prefers-reduced-motion: reduce)'),ease='cubic-bezier(.2,.75,.25,1)';
const focusSelector=window.CSS?.supports('selector(:focus-visible)')?':focus-visible':':focus';
const blocked=()=>document.hidden||document.body.classList.contains('menu-open')||one('dialog[open]');
// Prepare a small set of nearby images; never block reading on a slow network.
// A delayed script must never hide an element the visitor has already seen.
const painted=performance.getEntriesByName?.('first-contentful-paint').length>0 ||
 performance.now()>650 || document.readyState==='complete';
const preparing=new WeakMap(),running=new Set();
function prepare(img){
 if(!img||img.hidden)return Promise.resolve();
 const source=img.currentSrc||img.src;
 if(preparing.get(img)?.source===source)return preparing.get(img).promise;
 if(img.loading==='lazy')img.loading='eager';
 const promise=img.decode?img.decode().catch(()=>{}):Promise.resolve();
 preparing.set(img,{source,promise});
 return promise;
}
function entrance(node,frames,duration,delay=0){
 if(quiet.matches||!node.animate)return Promise.resolve();
 const motion=node.animate(frames,{duration,delay,easing:ease,fill:'backwards'});
 running.add(motion);
 return motion.finished.catch(()=>{}).finally(()=>running.delete(motion));
}
quiet.addEventListener('change',()=>{if(quiet.matches)for(const a of running)a.cancel()});
const rise=(node,distance,duration,delay)=>{
 const arriving=node.closest('[data-az-arrived]')!==null;
 return entrance(node,
 [{opacity:arriving ? .91:0,translate:'0 '+(arriving?3:distance)+'px'},{opacity:1,translate:'0 0'}],arriving?230:duration,arriving?0:delay);
}
function once(nodes,play,warm){
 if(quiet.matches||!nodes.length||!Element.prototype.animate)return;
 if(!('IntersectionObserver' in window)){nodes.forEach(n=>play(n,true));return}
 const pending=new Set(nodes);
 const near=warm&&new IntersectionObserver(entries=>{
  for(const e of entries)if(e.isIntersecting){near.unobserve(e.target);warm(e.target)}
 },{rootMargin:'300px 0px'});
 function show(node,skip,initial=false){
  if(!pending.delete(node))return;
  io.unobserve(node);near?.unobserve(node);
  node.removeAttribute('data-az-pending');
  if(skip||quiet.matches){play(node,true);return}
  if(initial && document.documentElement.hasAttribute('data-handoff'))node.setAttribute('data-az-arrived','');
  node.setAttribute('data-az-entering','');
  const settle=()=>{
   node.removeAttribute('data-az-entering');
   node.removeAttribute('data-az-arrived');
  };
  try{Promise.resolve(play(node,false)).then(settle,settle)}
  catch(err){settle();throw err}
 }
 const io=new IntersectionObserver(entries=>{
  for(const e of entries)if(e.isIntersecting)show(e.target,e.boundingClientRect.bottom<80);
 },{threshold:0});
 // Snapshot once. Mask only elements waiting below the fold, before the observer can fire.
 const boxes=nodes.map(node=>[node,node.getBoundingClientRect()]);
 for(const [node,box] of boxes){
  if(box.width && box.bottom>0 && box.top<innerHeight){
   show(node,painted || box.bottom<80 || node.matches(':focus-within'),true);
  }else if(box.width && box.bottom<=0){
   show(node,true)
  }else{
   near?.observe(node);io.observe(node);
   node.setAttribute('data-az-pending','');
  }
 }
 document.addEventListener('focusin',e=>{
  for(const node of pending)if(node.contains(e.target))show(node,true);
 });
 quiet.addEventListener('change',()=>{if(quiet.matches)for(const node of pending)show(node,true)});
}
if(document.body.dataset.page!=='0'){
 const targets=all('.team-photo,.archive-print,.intro-text>p,.intro-text>.actions,main h1,main h2,main .meta,main .heading p,.cover>div>p,.cover .actions,.intro .hint,.intro .search,.contact-main,.contact-shortcuts,.duties article,.split figure,.route a,#guide details,.detail-notes,.thanks-note,.focus-intro p,.reel-cover,main .cover figure,.album figure,.focus-frame,.split .lead,.section-intro,.guide-image,.steps li,.record-format,.prompt,.intro .eyebrow');
 const group=new Set(targets);
 once(targets.filter(el=>{
  for(let n=el.parentElement;n;n=n.parentElement)if(group.has(n))return false;
  return true;
 }), (el,skip)=>{
  if(skip)return;
  const photo=el.matches('figure,.focus-frame,.reel-cover,.guide-image');
  if(photo){
   const img=one('img',el);
   prepare(img);
   const photoMove=rise(el,14,620,0);
   const cap=one('figcaption',el);
   return cap?Promise.all([photoMove,rise(cap,6,400,85)]):photoMove;
  }else{
   const secondary=el.matches('p,.actions,.hint,.search,.contact-shortcuts');
   return rise(el,el.matches('h1,h2')?15:10,secondary?500:570,secondary?45:0);
  }
 },el=>window.asperanzaQueue?.([one('img',el)]));
}
const list=one('#profiles');
if(list){
 const box=document.createElement('div');box.className='flow profile-stream';box.tabIndex=0;box.setAttribute('aria-label','Entrepreneur profiles');list.before(box);box.append(list);list.classList.add('flow-track')
}
for(const row of all('.flow')){
 const track=one('.flow-track',row),cards=[...track.children],directory=track===list;
 let playing=false,busy=false,ready=false,paused=0,drag=null,cycle=0,ignore=false,hot=false;
 const touch=()=>{paused=performance.now()+2600;run()};
 function layout(){
  all('[data-copy]',track).forEach(c=>c.remove());
  row.scrollLeft=0;cycle=0;
  if(quiet.matches||cards.some(c=>c.hidden)||!cards.length)return;
  if(!track.animate||!window.CSS?.supports('translate','1px')||!window.IntersectionObserver)return;
  const stride=cards.length>1 ? cards[1].offsetLeft-cards[0].offsetLeft : cards[0].offsetWidth+(parseFloat(getComputedStyle(track).columnGap)||0);
  if(stride<=0)return;
  const count=Math.ceil(row.clientWidth/stride)+2;
  const fragment=document.createDocumentFragment();
  for(let n=0;n<count;n++){
   const j=n%cards.length,card=cards[j];
   const clone=card.cloneNode(true);clone.dataset.copy=j;clone.setAttribute('aria-hidden','true');clone.removeAttribute('id');
   all('[data-az-wait]',clone).forEach(x=>x.removeAttribute('data-az-wait'));
   all('[id]',clone).forEach(x=>x.removeAttribute('id'));all('a,button',clone).forEach(x=>x.tabIndex=-1);
   if(directory)one('button',clone).onclick=()=>{one('button',card).click()};
   fragment.append(clone)
  }
  track.append(fragment);
  cycle=track.children[cards.length].offsetLeft-cards[0].offsetLeft;
 }
 // Move the whole strip on the compositor. Convert its visual offset to
 // native scroll position while the visitor is using it.
 let loop=null, resumeTimer;
 const reverse=Boolean(row.closest('#faculty'));
 const speed=reverse ? .029 : .036;
 function freeze(){
   if(!loop)return;
   const offset=(Number(loop.currentTime)||0)*speed;
   loop.cancel();
   loop=null;
   row.scrollLeft=((reverse?-offset:offset)%cycle+cycle)%cycle;
 }
 function run(){
   clearTimeout(resumeTimer);
   if(!playing||!ready||!cycle||hot||drag||busy||blocked()||quiet.matches||
     row.matches(focusSelector)||one(focusSelector,row)){freeze();return}
   const remaining=paused-performance.now();
   if(remaining>0){freeze();resumeTimer=setTimeout(run,remaining+10);return}
   if(loop)return;
   const offset=(row.scrollLeft%cycle+cycle)%cycle;
   const frames=[{translate:'0px 0px'},{translate:'-'+cycle+'px 0px'}];
   row.scrollLeft=0;
   loop=track.animate(reverse?frames.reverse():frames,{duration:cycle/speed,easing:'linear',iterations:Infinity});
   loop.currentTime=(reverse?cycle-offset:offset)/speed;
 }
 function reset(){freeze();layout();run()}
 document.addEventListener('visibilitychange',run);
 document.addEventListener('asperanza:menu',run);
 row.addEventListener('focusin',run);
 row.addEventListener('focusout',()=>queueMicrotask(run));
 row.addEventListener('scroll',()=>{if(!loop&&playing&&!hot&&!busy)touch()},{passive:true});
 document.addEventListener('toggle',e=>{if(e.target.matches('dialog'))run()},true);
 document.addEventListener('close',run,true);
 let measuredWidth=-1;
 if(!window.IntersectionObserver)continue;
 if(window.ResizeObserver)new ResizeObserver(([entry])=>{
  const width=entry.target.getBoundingClientRect().width;
  if(width!==measuredWidth){measuredWidth=width;reset()}
 }).observe(row);
 else window.addEventListener('resize',reset,{passive:true});
 quiet.addEventListener('change',reset);
 if(directory){one('#search').addEventListener('input',reset);window.addEventListener('profiles:updated',reset)}
 new IntersectionObserver(es=>{playing=es[0].isIntersecting;run()}).observe(row);
 layout();measuredWidth=row.getBoundingClientRect().width;ready=quiet.matches;
 // Measure before starting any animations so siblings share the same first frame.
 function visibleCards(){
  const edge=row.getBoundingClientRect();
  return [...track.children].filter(x=>!x.hidden).map(x=>({x,rect:x.getBoundingClientRect()}))
   .filter(({rect})=>rect.left<edge.right&&rect.right>edge.left);
 }
 once([row],async(_,skip)=>{
  try{
   if(skip||busy||row.contains(document.activeElement)||row.hasAttribute('data-az-arrived'))return;
   const rowLeft=row.getBoundingClientRect().left;
   const shown=visibleCards().reverse();
   const moves=[];
   for(const [j,{x,rect}] of shown.entries()){
    const delay=Math.min(j,5)*50;
    prepare(one('img',x));
    const dx=rect.right-rowLeft+12;
    moves.push(entrance(x,[{translate:-dx+'px 0',opacity:0},{translate:'0 0',opacity:1}],610,delay));
    for(const label of all('.profile-label,.guest-copy,.maker-copy,.maker-card>div,.faculty-card>div:not(.faculty-avatar,.faculty-initials),.faculty-card>strong,.faculty-card>small,.faculty-card>h3,.faculty-card>p',x)){
     moves.push(rise(label,7,370,delay+125));
    }
   }
   await Promise.all(moves);
  }finally{ready=true;run()}
 },()=>window.asperanzaQueue?.(visibleCards().map(({x})=>one('img',x))));
 quiet.addEventListener('change',()=>ready=true);
 row.addEventListener('pointerenter',e=>{hot=e.pointerType==='mouse';run()});
 row.addEventListener('pointerleave',()=>{hot=false;run()});
 row.addEventListener('wheel',touch,{passive:true});row.addEventListener('keydown',touch);
 row.addEventListener('dragstart',e=>e.preventDefault());
 row.addEventListener('pointerdown',e=>{touch();ignore=false;busy=true;if(e.pointerType==='mouse'&&e.button===0)drag={x:e.clientX,left:row.scrollLeft}});
 row.addEventListener('pointermove',e=>{if(!drag)return;let delta=drag.x-e.clientX;if(Math.abs(delta)>5){ignore=true;row.setPointerCapture(e.pointerId);row.scrollLeft=drag.left+delta}});
 row.addEventListener('click',e=>{if(ignore&&e.detail){e.preventDefault();e.stopPropagation();ignore=false}},true);
 const stop=()=>{if(!busy)return;busy=false;drag=null;touch()};
 for(const type of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(type,stop);
 row.addEventListener('touchend',touch,{passive:true});
}
const shots=all('.shot:not([data-copy])');
if(!shots.length)return;
if(typeof HTMLDialogElement==='undefined'||!HTMLDialogElement.prototype.showModal){for(const shot of shots)shot.onclick=()=>location.assign(one('img',shot).src);return}
const cover=shots[0],caption=one('.cover figcaption strong'),number=one('.cover figcaption span');
const slides=shots.map(x=>({img:one('img',x).cloneNode(),title:one('figcaption',x.closest('figure')).firstElementChild.textContent}));
for(const slide of slides)slide.img.removeAttribute('data-az-wait');
let current=0,requested=0,serial=0,openIndex=0,visible=false,timer,hover=false;
const mod=n=>(n+slides.length)%slides.length;
const viewer=document.createElement('dialog');viewer.className='az-lightbox';viewer.setAttribute('aria-label','Photographs');viewer.innerHTML='<img alt=""><p aria-live="polite"></p><form method="dialog"><button aria-label="Close photograph">×</button></form>';document.body.append(viewer);
let viewerRevision=0;
async function display(i){
 const revision=++viewerRevision;
 openIndex=mod(i);const s=slides[openIndex],img=s.img.cloneNode();img.loading='eager';img.sizes='92vw';try{await img.decode()}catch{return}if(revision!==viewerRevision)return;one('img',viewer).replaceWith(img);one('p',viewer).textContent=(openIndex+1)+' / '+slides.length+'   ·   '+s.title;
 if(!viewer.open)viewer.showModal()
}
function schedule(){
 clearTimeout(timer);
 if(visible&&!quiet.matches&&!hover&&!cover.matches(focusSelector)&&!blocked()){
  prepare(one('img',shots[mod(current+1)]));
  timer=setTimeout(()=>change(1),5100)
 }
}
async function change(delta){
 clearTimeout(timer);const id=++serial;requested=mod(requested+delta);
 const item=slides[requested],next=item.img.cloneNode();next.loading='eager';next.classList.add('alt-highlight');next.sizes='(max-width:760px) 94vw, 54vw';
 try{await next.decode()}catch{if(id===serial)schedule();return}
 if(id!==serial)return;
 const old=one('img:not(.alt-highlight)',cover);
 one('.alt-highlight',cover)?.remove();
 cover.append(next);
 const cap=caption.parentElement;
 const fade=entrance(next,[{opacity:0},{opacity:1}],480);
 await entrance(cap,[{opacity:1},{opacity:0}],145);
 if(id!==serial){next.remove();return}
 current=requested;
 caption.textContent=item.title;
 number.textContent=(current+1)+' / '+slides.length;
 cover.setAttribute('aria-label','View photograph · '+item.img.alt);
 await Promise.all([fade,rise(cap,5,310,0)]);
 if(id!==serial){next.remove();return}
 old.remove();next.classList.remove('alt-highlight');schedule()
}
function gestures(el,fn){
 let start,skip=false;
 el.addEventListener('pointerdown',e=>{start=[e.clientX,e.clientY];skip=false;clearTimeout(timer);if(el===cover&&e.pointerType==='mouse')el.setPointerCapture(e.pointerId)});
 el.addEventListener('dragstart',e=>e.preventDefault());
 el.addEventListener('pointercancel',()=>{start=null;schedule()});
 el.addEventListener('pointerup',e=>{if(!start)return;let dx=start[0]-e.clientX,dy=start[1]-e.clientY;start=null;if(Math.abs(dx)>38&&Math.abs(dx)>1.4*Math.abs(dy)){skip=true;fn(Math.sign(dx))}else schedule()});
 el.addEventListener('click',e=>{if(skip){skip=false;e.stopImmediatePropagation()}},true);
 el.addEventListener('keydown',e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();fn(e.key==='ArrowRight'?1:-1)}})
}
gestures(cover,change);gestures(viewer,d=>display(openIndex+d));
viewer.onclick=e=>{if(e.target===viewer||e.target.tagName==='IMG')viewer.close()};viewer.onclose=()=>{viewerRevision++;schedule()};
for(const copy of all('.shot[data-copy]')){
 copy.onclick=()=>display(Number(copy.dataset.copy));
 copy.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();copy.click()}};
}
shots.forEach((s,i)=>{s.onclick=()=>display(i||current);s.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();s.click()}}});
cover.onpointerenter=e=>{hover=e.pointerType==='mouse';schedule()};cover.onpointerleave=()=>{hover=false;schedule()};cover.onfocus=schedule;cover.onblur=()=>queueMicrotask(schedule);
if(window.IntersectionObserver)new IntersectionObserver(es=>{visible=es[0].isIntersecting;schedule()},{threshold:.25}).observe(cover);
quiet.addEventListener('change',schedule);document.addEventListener('visibilitychange',schedule);document.addEventListener('asperanza:menu',schedule)
})();
