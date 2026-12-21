
(() => {
  const header = document.querySelector('#site-header');
  const nav = header.querySelector('#main-navigation');
  const toggle = header.querySelector('.menu-toggle');
  const pill = nav.querySelector('.nav-pill');
  const progress = header.querySelector('.hd-progress');
  const main = document.querySelector('#main');
  const skip = document.querySelector('.skip-link');
  const compact = matchMedia('(max-width: 900px)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const links = [...nav.querySelectorAll(':scope > a')];
  const targets = links.map(link => link.getAttribute('href').startsWith('#') ? document.querySelector(link.hash) : null);
  const menuLinks = [...nav.querySelectorAll('a')];
  let open = false;
  let active = null;

  let frame = 0;

  function placeHighlight(link) {
    if (compact.matches || !link) {
      pill.style.opacity = '0';
      return;
    }
    pill.style.width = link.offsetWidth + 6 + 'px';
    pill.style.transform = `translate3d(${link.offsetLeft-3}px,-50%,0)`;
    pill.style.opacity = '1';
  }

  function setMenu(next, returnFocus = false) {
    const changed = next !== open;
    if(next && !open){cancelArrival();finishExit()}
    else if(!next && open){
      if(!nav.querySelector('.menu-origin'))active?.classList.add('menu-origin');
      startExit();
    }
    open = next;
    nav.inert = compact.matches && !open;
    document.documentElement.classList.toggle("menu-locked", open);
    main.inert = open;
    skip.inert = open;
    nav.classList.toggle('is-open', open);
    document.body.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Menu');
    header.classList.remove('is-hidden');
    if (open) toggle.focus({preventScroll:true});
    else if (returnFocus && compact.matches) toggle.focus({preventScroll:true});
    if (changed) document.dispatchEvent(new Event('asperanza:menu'));
  }

  const root=document.documentElement;
  let finishTimer;
  function finishExit(){
    clearTimeout(finishTimer);
    nav.classList.remove('menu-exiting');
    root.classList.remove('menu-unfold');
    nav.style.removeProperty('--az-phase');
    nav.querySelector('.menu-origin')?.classList.remove('menu-origin');
  }
  function startExit(){
    if(!compact.matches||reduce.matches){finishExit();return}
    root.classList.add('menu-unfold');
    nav.classList.add('menu-exiting');
    clearTimeout(finishTimer);
    finishTimer=setTimeout(finishExit,740);
  }
  nav.addEventListener('transitionend',e=>{
    if(!open && e.target===nav && e.propertyName==='clip-path')finishExit();
  });
  function rememberMenu(link){
    try {
      const drift=nav.getAnimations?.({subtree:true}).find(a=>a.animationName==='az-menu-drift');
      sessionStorage.setItem('asperanza.menu.v1',JSON.stringify({
        to:link.href,time:Date.now(),top:nav.scrollTop,current:links.indexOf(active),
        phase:((Number(drift?.currentTime)||0)-(parseFloat(nav.style.getPropertyValue('--az-phase'))||0))%12000
      }));
    } catch {}
  }
  const path=url=>url.pathname.replace(/(?:index)?\.html$/,'').replace(/\/$/,'')||'/';
  function focusAt(el){
    if(el!==document.body && !el.hasAttribute('tabindex'))el.tabIndex=-1;
    el.focus({preventScroll:true});
  }
  toggle.addEventListener('click', () => setMenu(!open, open));
  header.addEventListener('click', event => {
    const link=event.target.closest('a[href]');
    if(!link || event.defaultPrevented || event.button!==0 || event.metaKey || event.ctrlKey ||
       event.shiftKey || event.altKey || link.hasAttribute('download'))return;
    if(link.target || link.origin!==location.origin){
      if(open)setMenu(false,true);
      return;
    }
    const local=path(link)===path(location) && link.search===location.search;
    if(!local){
      if(open && !reduce.matches)rememberMenu(link);
      return;
    }
    const target=link.hash ? document.getElementById(link.hash.slice(1)) : main;
    if(!target)return;
    const jump=()=>{
      root.classList.add('az-jump');
      try{
        if(link.hash && link.hash!==location.hash)location.hash=link.hash;
        if(!link.hash && location.hash)history.pushState(null,'',link.href);
        if(!link.hash||link.hash==='#top')window.scrollTo({top:0,behavior:'instant'});
        else target.scrollIntoView({block:'start',behavior:'instant'});
        focusAt(target===document.body?main:target);
      }finally{requestAnimationFrame(()=>root.classList.remove('az-jump'))}
    };
    if(open){
      event.preventDefault();
      setMenu(false);
      jump();
    }else if(!compact.matches && nav.contains(link) && document.startViewTransition && !reduce.matches){
      event.preventDefault();
      const transition=document.startViewTransition(jump);
      transition.ready.catch(()=>{});
    }
  });
  document.addEventListener('keydown', event => {
    if (!open) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      setMenu(false, true);
    } else if (event.key === 'Tab') {
      const stops = [toggle, ...menuLinks];
      const current = stops.indexOf(document.activeElement);
      const movement = event.shiftKey ? -1 : 1;
      const next = current < 0 ? 0 : (current + movement + stops.length) % stops.length;
      event.preventDefault();
      stops[next].focus();
    }
  });
  compact.addEventListener('change', () => {
    const returnFocus = compact.matches && nav.contains(document.activeElement);
    setMenu(false, returnFocus);finishExit();
    placeHighlight(active);
  });
  reduce.addEventListener('change', () => header.classList.remove('is-hidden'));

  links.forEach(link => {
    link.addEventListener('pointerenter', () => placeHighlight(link));
    link.addEventListener('focus', () => placeHighlight(link));
  });
  nav.addEventListener('pointerleave', () => placeHighlight(active));
  nav.addEventListener('focusout', event => {
    if (!nav.contains(event.relatedTarget)) placeHighlight(active);
  });
  header.addEventListener('focusin', () => header.classList.remove('is-hidden'));

  const supportsBar=window.CSS?.supports('animation-timeline:scroll(root)');
  let nativeBar=supportsBar&&!reduce.matches;
  reduce.addEventListener('change',()=>{nativeBar=supportsBar&&!reduce.matches;updateScroll()});
  function updateScroll() {
    window.azFrame(readHeader);
  }
  function readHeader() {
    frame = 0;
    const top = scrollY;

    const available = nativeBar ? 0 : document.documentElement.scrollHeight - innerHeight;
    const page=Number(document.body.dataset.page);
    let current = links[page===0?0:page===6?2:page===7?3:page===8?4:page===9?5:1];
    targets.forEach((target, index) => {
      if(!target || !index)return;
      const rect=target.getBoundingClientRect();
      if(rect.top<=innerHeight*.5 && rect.bottom>innerHeight*.35)current=links[index];
    });
    return ()=>{
    if(!nativeBar)progress.style.transform = 'scaleX('+(available>0?top/available:0)+')';
    header.classList.toggle('is-scrolled', top > 16);
    if (current !== active) {
      if (active) {
        active.classList.remove('is-active');
        active.removeAttribute('aria-current');
      }
      active = current;
      if (active) {
        active.classList.add('is-active');
        active.setAttribute('aria-current', 'location');
      }
      placeHighlight(active);
    }
    }
  }

  function measureHeader() {
    document.documentElement.style.setProperty('--visible-header', header.offsetHeight + 'px');
    placeHighlight(active);
  }
  addEventListener('scroll', () => {
    if (!frame) frame = window.azFrame(readHeader);
  }, {passive:true});
  addEventListener('resize', measureHeader, {passive:true});
  if ('ResizeObserver' in window) new ResizeObserver(measureHeader).observe(header);
  addEventListener('pagehide',()=>{
    cancelArrival();open=false;setMenu(false);
    finishExit();
  });
  addEventListener('pageshow',()=>{if(!window.azMenuReturn)setMenu(false);measureHeader();updateScroll()});
  document.fonts.ready.then(measureHeader);
  function cancelArrival(){
    clearTimeout(window.azMenuTimer);
    root.removeAttribute('data-menu-return');
    delete window.azMenuReturn;
  }
  if(window.azMenuReturn){
    nav.inert=true;
    nav.scrollTop=window.azMenuReturn.top||0;
    // Let the destination paint the carried panel before starting the common exit.
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      if(!window.azMenuReturn)return;
      cancelArrival();
      open=true;
      setMenu(false);
    }));
  }else setMenu(false);
  measureHeader();
  updateScroll();
})();

