// Estimate scheduling pressure from short samples during real interaction.
// Only background preparation is adaptive. The visual timeline never changes.
(()=>{
 const root=document.documentElement, small=(navigator.deviceMemory>0&&navigator.deviceMemory<=2)||(navigator.hardwareConcurrency>0&&navigator.hardwareConcurrency<=2);
 const connection=navigator.connection||{};
 let busy=0,good=0,sampling=false,last=-Infinity,level=0;
 function limits(){
   const constrained=connection.saveData||['slow-2g','2g'].includes(connection.effectiveType);
   const budget=constrained||small?2:level;
   root.dataset.renderMode=small||level>0?'light':'full';
   root.dataset.workload=['normal','paced','serial'][budget];
   return [3,2,1][budget];
 }
 let slots=limits();
 const jobs=new Map(),pending=new Set();
 let running=0,timer;
 function drain(){
   if(root.classList.contains("silk-hold")||document.hidden||document.body?.classList.contains('menu-open'))return;
   while(running<slots&&jobs.size){
     const img=jobs.keys().next().value;
     jobs.delete(img);
     if(!img.isConnected||img.hidden||pending.has(img))continue;
     running++;pending.add(img);
     img.loading='eager';
     const done=()=>{
       if(!pending.delete(img))return;
       clearTimeout(expire);running--;
       clearTimeout(timer);timer=setTimeout(drain,slots===1?65:slots===2?24:0);
     };
     const expire=setTimeout(done,3500);
     Promise.resolve().then(()=>img.decode?.()).then(done,done);
   }
 }
 window.asperanzaQueue=images=>{
   for(const image of images)if(image&&!pending.has(image))jobs.set(image,true);
   drain();
 };
 function sample(){
   if(document.hidden||sampling||performance.now()-last<3200)return;
   last=performance.now();sampling=true;
   const times=[];
   let prev=0;
   function tick(t){
     if(document.hidden){sampling=false;return}
     if(t-last>1200){
       sampling=false;
       if(times.length>=6){busy++;good=0;if(busy>=2){level=Math.min(2,level+1);busy=0;slots=limits();drain()}}
       return
     }
     if(prev&&t>prev)times.push(t-prev);
     prev=t;
     if(times.length<20){requestAnimationFrame(tick);return}
     sampling=false;
     const base=times.slice().sort((a,b)=>a-b)[3];
     const late=times.filter(x=>x>Math.max(20,base*1.55)).length;
     if(late>=4||base>42){busy++;good=0}
     else if(late<=1){good++;busy=0}
     else{busy=good=0}
     if(busy>=2){level=Math.min(2,level+1);busy=0}
     if(good>=3){level=Math.max(0,level-1);good=0}
     slots=limits();drain();
   }
   requestAnimationFrame(tick);
 }
 let idle;
 addEventListener('scroll',()=>{
   sample();
   if(small||level>0){
     root.classList.add('scroll-priority');
     clearTimeout(idle);
     idle=setTimeout(()=>root.classList.remove('scroll-priority'),160);
   }
 },{passive:true});
 if(root.classList.contains('silk-hold')){
   const loaderWatch=new MutationObserver(()=>{
    if(!root.classList.contains('silk-hold')){loaderWatch.disconnect();drain()}
   });
   loaderWatch.observe(root,{attributes:true,attributeFilter:['class']})
 }
 function watchArchive(){
   const archive=document.querySelector('#editions .v-carousel');
   if(archive&&window.IntersectionObserver)new IntersectionObserver(([entry])=>{
     archive.classList.toggle('offstage',!entry.isIntersecting);
   },{rootMargin:'150px 0px'}).observe(archive);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',watchArchive,{once:true});
 else watchArchive();
 addEventListener('pointerdown',sample,{passive:true});
 connection.addEventListener?.('change',()=>{slots=limits();drain()});
 document.addEventListener('visibilitychange',drain);
 document.addEventListener('asperanza:menu',drain);
 // Background portraits have no bearing on whether the page can be read.
 function recover(img){
   if(!img.matches?.('img')||!img.src.startsWith('https://ik.imagekit.io/asperanza/'))return;
   if(img.closest('.edition-portrait,.gallery-card')||img.hasAttribute('onerror'))return;
   if(img.dataset.retried)return;
   img.dataset.retried='1';img.removeAttribute('srcset');
   const u=new URL(img.src);
   if(u.searchParams.has('tr')){u.searchParams.delete('tr');img.src=u.href}
 }
 document.addEventListener('error',e=>recover(e.target),true);
})();

(()=>{
 const root=document.documentElement,reduce=matchMedia('(prefers-reduced-motion:reduce)');
 // Keep the existing one-shot entrances. Only animate a small group as it clears the top edge.
 if(!window.IntersectionObserver||!Element.prototype.animate)return;
 const selector=[
  'main [data-reveal-text]','main [data-rv]','.edition-guest','.college-photo','.v-carousel',
  'main .flow','main .heading','main .meta','main .cover>div','main .cover figure','main .album figure',
  'main .intro h1','main .intro p','main .split figure','main .steps li','main .duties article',
  'main .reel-cover','main .coord-cards','main .section-intro','main .guide-image','main .record-format','main .thanks-note','main .dev-card',
  'main h2','#entrepreneur-grid>li','main .contact-main','main .contact-shortcuts','main .focus-frame','main .detail-notes'
 ].join(',');
 const nearby=new Set(),effects=new Map();
 function reset(el){if(effects.delete(el)){el.removeAttribute('data-az-exit');el.style.removeProperty('--az-fade');el.style.removeProperty('--az-scale')}}
 function clear(){for(const el of effects.keys())reset(el)}
 let pending;
 function update(){
  pending=0;
  if(reduce.matches||document.hidden||document.body.classList.contains('menu-open')){clear();return}
  const bounds=[];
  const edge=Math.max(0,document.getElementById('site-header')?.getBoundingClientRect().bottom||0);
  for(const el of nearby){
   const rect=el.getBoundingClientRect();
   if(rect.top>=edge){bounds.push([el,0]);continue}
   // An exit cannot override the opacity of an unfinished entrance.
   if(el.matches('[data-az-pending],[data-az-entering],[data-home-entering]') ||
      el.querySelector('[data-az-entering],.portrait-button.entering')){
     bounds.push([el,0]);continue
   }
   const top=rect.top-edge,bottom=rect.bottom-edge,height=rect.height;
   // Content in the reading area, long text and active controls always retain full opacity.
   const windowSize=Math.min(height*.72,innerHeight*.17,134);
   const fraction=windowSize>0&&top<0&&rect.bottom>0&&height<innerHeight*.94&&!el.matches(':focus-within')?
     Math.min(1,Math.max(0,1-bottom/windowSize)):0;
   bounds.push([el,fraction])
  }
  return ()=>{for(const [el,p] of bounds){
   if(!p){reset(el);continue}
   if(!effects.has(el)){el.setAttribute('data-az-exit','');effects.set(el,el.matches('.flow,.v-carousel'))}
   const row=effects.get(el),v=p*p*(3-2*p);
   el.style.setProperty('--az-fade',String(1-(row ? .42 : .54)*v));
   if(root.dataset.renderMode==='full')el.style.setProperty('--az-scale',String(1-(row ? .012 : .025)*v));
  }
 }
 }
 function schedule(){if(!pending&&nearby.size)pending=window.azFrame(update)}
 const watch=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
   if(isIntersecting)nearby.add(target);
   else {nearby.delete(target);reset(target)}
  }
  schedule()
 },{rootMargin:'60px 0px 0px 0px'});
 function setup(){
  const nodes=new Set(document.querySelectorAll(selector));
  for(const el of nodes){
   if(el.closest('#hero,dialog,.gallery-stage,.sky-stage,[data-copy]'))continue;
   if(el.parentElement.closest(selector))continue;
   watch.observe(el)
  }
 }
 if(document.readyState==='complete')setup();
 else document.addEventListener('DOMContentLoaded',setup,{once:true});
 for(const name of ['scroll','resize','pageshow'])addEventListener(name,schedule,{passive:true});
 for(const name of ['focusin','focusout','visibilitychange','asperanza:menu'])document.addEventListener(name,schedule);
 reduce.addEventListener?.('change',schedule);
 addEventListener('pagehide',clear);
})();
