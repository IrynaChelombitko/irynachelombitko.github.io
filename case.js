(() => {
  const $ = (s, scope=document) => scope.querySelector(s);
  const all = s => [...document.querySelectorAll(s)];
  const motion = () => document.documentElement.classList.contains('motion-on');

  // The photographs and screens are in the document even when motion is paused.
  if ('IntersectionObserver' in window) {
    const reveal = new IntersectionObserver(entries => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add('in-view');
        reveal.unobserve(e.target);
      }
    }, {rootMargin:'0px 0px -9% 0px'});
    all('.chapter').forEach(c=>reveal.observe(c));
  }

  // Allow natural horizontal swipes on phones. If the entire set fits, omit the controls.
  for (const track of all('.screens')) {
    const strip = track.parentNode, tools = $('.rail-tools',strip);
    const count = $('.counter',tools), prev = $('.prev',tools), next = $('.next',tools);
    const items = [...track.children];
    const max = () => track.scrollWidth-track.clientWidth;
    const offsets = () => items.map(i=>Math.min(max(),i.offsetLeft-items[0].offsetLeft));
    let index = 0, frame;
    function display() {
      frame = null;
      tools.hidden = max() < 3;
      if (tools.hidden) return;
      const distances = offsets().map(point=>Math.abs(point-track.scrollLeft));
      index = distances.indexOf(Math.min(...distances));
      const line = (index+1)+' / '+items.length;
      if (count.textContent!==line) count.textContent=line;
      prev.setAttribute('aria-disabled',String(index===0));
      next.setAttribute('aria-disabled',String(index===items.length-1));
    }
    function step(n) {
      if (!items[index+n]) return;
      track.scrollTo({left:offsets()[index+n],behavior:motion()?'smooth':'instant'});
    }
    prev.addEventListener('click',()=>step(-1));
    next.addEventListener('click',()=>step(1));
    track.addEventListener('scroll',()=>{if(!frame) frame=requestAnimationFrame(display)},{passive:true});
    if (window.ResizeObserver) new ResizeObserver(display).observe(track);
    else window.addEventListener('resize',display);
    display();
  }

  const dialog = $('.viewer');
  if (!dialog?.showModal) return; // The images are ordinary links without dialog support.
  const sheet = $('.sheet',dialog), photo = $('img',sheet), zoomButton = $('[data-zoom]',dialog);
  const label = $('#viewer-label'), number = $('#image-number'), close = $('[data-close]',dialog);
  const sources = all('[data-enlarge]');
  let images = [];
  const player = document.createElement('video');
  player.className='screen-film';
  player.muted=true;
  player.playsInline=true;
  player.loop=true;
  player.preload='none';
  player.setAttribute('aria-hidden','true');
  player.hidden=true;
  player.disablePictureInPicture=true;
  sheet.appendChild(player);
  const play = $('[data-play]',dialog);
  let active=0, opener, dragged, zoomed=false, movie=null, playing=false;
  let touch, drag;
  function setPlayback(on) {
    playing=!!on;
    play.setAttribute('aria-label',on?'Pause animation':'Play animation');
    play.setAttribute('aria-pressed',String(on));
    if (!on) {player.pause();return}
    if (!movie) return;
    player.play().then(()=>{
      if (playing) {player.hidden=false;photo.hidden=true}
    }).catch(()=>{if (playing) setPlayback(false)});
  }
  play.addEventListener('click',()=>setPlayback(!playing));
  function reset() {
    zoomed=false;
    sheet.classList.remove('zoomed','drag');
    sheet.scrollLeft=sheet.scrollTop=0;
    zoomButton.setAttribute('aria-label','Zoom in');
    zoomButton.setAttribute('aria-pressed','false');
    for(const m of [photo,player]) {m.style.width='';m.style.height=''}
  }
  function show(target, clicked) {
    active=(target+images.length)%images.length;
    reset();
    const link = clicked || images[active];
    number.textContent=(active+1)+' / '+images.length;
    label.textContent=link.dataset.enlarge;
    setPlayback(false);
    player.hidden=true;
    player.removeAttribute('src');
    player.load();
    photo.hidden=false;
    photo.alt=link.dataset.enlarge;
    photo.src=link.href;
    movie=$('video',link);
    play.hidden=!movie;
    if(movie) {
      player.src=movie.offlineClip||movie.dataset.clip;
      player.currentTime=movie.currentTime;
      if (motion()) setPlayback(true);
    }
  }
  function zoom(e) {
    if (zoomed) {reset();return}
    const area=sheet.getBoundingClientRect();
    const w=photo.naturalWidth||player.videoWidth, h=photo.naturalHeight||player.videoHeight;
    if(!w||!h)return;
    const factor=Math.min(area.width/w,area.height/h);
    const fx = e ? (e.clientX-area.left-area.width/2)/(factor*w)+.5 : .5;
    const fy = e ? (e.clientY-area.top-area.height/2)/(factor*h)+.5 : .5;
    // Give a wide desktop image enough room to be read on a phone.
    const newWidth=Math.max(w*factor*1.85,Math.min(w,w*factor*4,1512));
    zoomed=true;
    sheet.classList.add('zoomed');
    zoomButton.setAttribute('aria-label','Zoom out');
    zoomButton.setAttribute('aria-pressed','true');
    for(const m of [photo,player]){
      m.style.width=newWidth+'px';
      m.style.height=(newWidth*h/w)+'px';
    }
    sheet.scrollLeft=fx*newWidth-sheet.clientWidth/2;
    sheet.scrollTop=fy*newWidth*h/w-sheet.clientHeight/2;
  }
  for(const link of sources) {
    link.addEventListener('click',e=>{
      if (e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0) return;
      e.preventDefault();
      opener=link;
      const area=link.closest('.act,.mural')||document;
      const group=area===document ? sources : [...area.querySelectorAll('[data-enlarge]')].filter(a=>!a.closest('[hidden]'));
      images=[...new Map(group.map(a=>[a.href,a])).values()];
      dialog.showModal();
      show(images.findIndex(item=>item.href===link.href),link);
      close.focus({preventScroll:true});
    });
  }
  close.addEventListener('click',()=>dialog.close());
  zoomButton.addEventListener('click',()=>zoom());
  $('[data-next]',dialog).addEventListener('click',()=>show(active+1));
  $('[data-prev]',dialog).addEventListener('click',()=>show(active-1));
  dialog.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      if (zoomed && document.activeElement===sheet) return;
      e.preventDefault();
      show(active+(e.key==='ArrowLeft'?-1:1));
    }
    if(['+','=','-','0'].includes(e.key)){
      e.preventDefault();
      if ((e.key==='+'||e.key==='=')!==zoomed)zoom();
    }
    if (e.key===' ' && e.target===sheet && movie) {e.preventDefault();setPlayback(!playing)}
  });
  sheet.addEventListener('click',e=>{
    if (dragged) {dragged=false;return}
    if (e.target!==sheet || zoomed) zoom(e);
  });
  sheet.addEventListener('pointerdown',e=>{
    dragged=false;
    if(!zoomed||e.pointerType!=='mouse'||e.button) return;
    drag={x:e.clientX+sheet.scrollLeft,y:e.clientY+sheet.scrollTop,left:e.clientX,top:e.clientY};
  });
  sheet.addEventListener('pointermove',e=>{
    if(!drag||e.buttons!==1)return;
    if (Math.hypot(e.clientX-drag.left,e.clientY-drag.top)>4) {
      dragged=true;sheet.classList.add('drag');sheet.setPointerCapture(e.pointerId);
    }
    if(dragged) {sheet.scrollLeft=drag.x-e.clientX;sheet.scrollTop=drag.y-e.clientY}
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(type,()=>{drag=null;sheet.classList.remove('drag')});
  sheet.addEventListener('touchstart',e=>{touch=e.touches.length===1&&!zoomed?e.touches[0]:null},{passive:true});
  sheet.addEventListener('touchend',e=>{
    if (!touch||zoomed||window.visualViewport?.scale>1.01)return;
    const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY;
    if (Math.abs(dx)>52 && Math.abs(dx)>Math.abs(dy)*1.5) {dragged=true;show(active+(dx>0?-1:1))}
    touch=null;
  },{passive:true});
  sheet.addEventListener('touchcancel',()=>{touch=null},{passive:true});
  dialog.addEventListener('close',()=>{
    setPlayback(false);
    player.removeAttribute('src');player.load();
    photo.removeAttribute('src');
    reset();
    opener?.focus({preventScroll:true});
  });
  document.addEventListener('visibilitychange',()=>{
    if(!dialog.open||!playing)return;
    if(document.hidden) player.pause();else setPlayback(true);
  });
  window.addEventListener('resize',()=>{if(dialog.open&&zoomed)reset()});
})();

