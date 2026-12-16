(() => {
  const one=(s,root=document)=>root.querySelector(s);
  const all=(s,root=document)=>[...root.querySelectorAll(s)];
  const tabs=all('.journey button'), panels=all('[role="tabpanel"]');
  const desktop=matchMedia('(min-width: 901px)');
  const mobileNav=one('.menu');
  const openMenu=state=>{
    mobileNav.setAttribute('aria-expanded',String(state));
    one('#nav').classList.toggle('open',state);
  };
  mobileNav.onclick=()=>openMenu(mobileNav.getAttribute('aria-expanded')!=='true');
  document.addEventListener('click',e=>{if(!e.target.closest('.menu'))openMenu(false)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&one('#nav.open')){openMenu(false);mobileNav.focus()}});
  const orient=()=>one('.journey').setAttribute('aria-orientation',desktop.matches?'vertical':'horizontal');
  orient();desktop.addEventListener('change',orient);
  const compact=matchMedia('(max-width: 735px)');
  const pips=one('.pips'),dots=all('button',pips);
  let slide=0;
  function chooseSlide(index){
    const panel=one('.panel:not([hidden])'),photos=all('.shot',panel);
    slide=photos[index]?index:0;
    pips.hidden=photos.length<2;
    photos.forEach((photo,i)=>{
      photo.hidden=compact.matches&&i!==slide;
      dots[i].setAttribute('aria-pressed',String(slide===i));
      dots[i].setAttribute('aria-label','Show '+photo.dataset.title.toLowerCase());
    });
  }
  dots.forEach((dot,i)=>dot.onclick=()=>chooseSlide(i));
  compact.addEventListener('change',()=>chooseSlide(0));
  chooseSlide(0);
  function select(i,focus=false){
    tabs.forEach((t,j)=>{
      t.setAttribute('aria-selected',String(j===i));t.tabIndex=j===i?0:-1;
      panels[j].hidden=j!==i;
    });
    chooseSlide(0);
    if(focus)tabs[i].focus({preventScroll:true});
    if(i===2)panels[i].classList.add('plotting');
  }
  tabs.forEach((t,i)=>{
    t.onclick=()=>select(i);
    t.onkeydown=e=>{
      const k=e.key;
      if(!['Home','End','ArrowUp','ArrowDown','ArrowRight','ArrowLeft'].includes(k))return;
      e.preventDefault();
      select(k==='Home'?0:k==='End'?tabs.length-1:(i+(['ArrowLeft','ArrowUp'].includes(k)?-1:1)+tabs.length)%tabs.length,true);
    };
  });
  const dialog=one('#viewer'),display=one('img',dialog),space=one('.image-space'),plus=one('#zoom');
  let siblings=[],active=0;
  const setSize=(real)=>{
    dialog.classList.toggle('actual',real);
    plus.setAttribute('aria-label',real?'Fit width':'Zoom in');
    space.scrollTo({left:Math.max(0,(space.scrollWidth-space.clientWidth)/2),top:0,behavior:'instant'});
  };
  function show(btn){
    const src=one('img',btn);
    dialog.classList.toggle('coach-view',Boolean(btn.dataset.image));
    display.alt=btn.dataset.description || src.alt;
    display.src=btn.dataset.image || src.src;
    one('#view-title').textContent=btn.dataset.title;
    one('#other').hidden=siblings.length<2;
    one('#other').textContent=siblings.length===2 && active===1?'Previous':'Next';
    if(!dialog.open)dialog.showModal();
    setSize(false);
    display.onload=()=>setSize(false);
  }
  all('.shot,.proof').forEach(btn=>btn.onclick=()=>{
    siblings=btn.matches('.proof') ? all('.proof',btn.closest('.coach-scenes')) :
      all('.shot',btn.closest('.two-screens,.retro-photos,.case-visual,.hero-art')||btn.parentElement);
    active=siblings.indexOf(btn);
    show(btn);
  });
  one('.enlarge').onclick=()=>one('.panel:not([hidden]) .shot:not([hidden])').click();
  const move=(by)=>{
    active=(active+by+siblings.length)%siblings.length;
    show(siblings[active]);
  };
  one('#other').onclick=()=>move(1);
  function enableSwipes(el,swipe){
    let x=0,y=0;
    el.addEventListener('touchstart',ev=>{
      x=ev.touches[0].clientX;y=ev.touches[0].clientY;
    },{passive:true});
    el.addEventListener('touchend',ev=>{
      const dx=ev.changedTouches[0].clientX-x,dy=ev.changedTouches[0].clientY-y;
      if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.7)swipe(dx<0?1:-1);
    },{passive:true});
  }
  enableSwipes(one('.gallery'),()=>{if(compact.matches&&!pips.hidden)chooseSlide(1-slide)});
  enableSwipes(space,by=>{if(siblings.length>1&&!dialog.classList.contains('actual'))move(by)});
  one('#dismiss').onclick=()=>dialog.close();
  plus.onclick=display.onclick=()=>setSize(!dialog.classList.contains('actual'));
  space.onclick=e=>{if(e.target===space)dialog.close()};
  dialog.addEventListener('keydown',e=>{
    if(siblings.length>1&&['ArrowRight','ArrowLeft'].includes(e.key)&&!dialog.classList.contains('actual')){
      e.preventDefault();move(e.key==='ArrowRight'?1:-1);
    }
  });
  if('IntersectionObserver' in window){
    const obs=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){
      entry.target.classList.add('plotting');obs.unobserve(entry.target);
    }}),{threshold:.22});
    all('.study,.sprints,.cue-demo').forEach(el=>obs.observe(el));
  }
  // Both links still open the team's YouTube video if the local player cannot run.
  const film=one('#film'),player=one('#demo-film'),closeFilm=one('#film-close');
  const backup=one('.film-backup',film);
  let opener;
  function unavailable(){
    player.hidden=true;
    one('.film-error',film).hidden=false;
    if(film.open)backup.focus();
  }
  player.addEventListener('error',unavailable);
  all('[data-play-film]').forEach(link=>link.addEventListener('click',ev=>{
    if(ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey||ev.button!==0 ||
       !film.showModal||player.error||!player.canPlayType('video/mp4'))return;
    ev.preventDefault();
    opener=link;
    film.showModal();
    if(!player.hasAttribute('src'))player.src='assets/tick-tock.mp4';
    if(player.ended)player.currentTime=0;
    player.play().catch(err=>{
      if(err.name==='NotSupportedError')unavailable();
      else if(film.open)player.focus();
    });
  }));
  closeFilm.onclick=()=>film.close();
  film.onclick=e=>{if(e.target===film)film.close()};
  backup.addEventListener('click',()=>player.pause());
  film.addEventListener('close',()=>{
    player.pause();
    if(opener)opener.focus({preventScroll:true});
  });
})();
