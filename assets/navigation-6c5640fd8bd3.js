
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

  toggle.addEventListener('click', () => setMenu(!open, open));
  nav.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!open || !link) return;
    const target = link.getAttribute('href').startsWith('#') ? document.querySelector(link.hash) : null;
    // Retain the menu for the outgoing snapshot. pageshow resets it on return.
    if(!target && !event.defaultPrevented && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey &&
       !link.target && link.origin===location.origin && link.pathname!==location.pathname)return;
    setMenu(false);
    if (target) {
      target.tabIndex = -1;
      requestAnimationFrame(() => target.focus({preventScroll:true}));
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
    setMenu(false, returnFocus);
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
  addEventListener('pageshow',()=>{setMenu(false);measureHeader();updateScroll()});
  document.fonts.ready.then(measureHeader);
  setMenu(false);
  measureHeader();
  updateScroll();
})();

