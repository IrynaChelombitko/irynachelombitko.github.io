(() => {
  const clock = document.querySelector('.local-time');
  if (clock) try {
    const local = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Kyiv', hour: '2-digit', minute: '2-digit' });
    const updateTime = () => {
      const now = new Date();
      clock.textContent = local.format(now);
      clock.dateTime = now.toISOString();
    };
    updateTime();
    window.setInterval(updateTime, 15000);
    document.addEventListener('visibilitychange', updateTime);
  } catch {
    // Older browsers may not know the Europe/Kyiv timezone.
    clock.hidden = true;
  }

  const menu = document.querySelector('.menu-button');
  const nav = document.querySelector('.navigation');
  if (menu) {
    const narrow = matchMedia('(max-width: 780px)');
    const toggle = open => {
      if (!open && !nav.classList.contains('is-open')) return;
      menu.setAttribute('aria-expanded', String(open));
      menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      nav.classList.toggle('is-open', open);
      if (open) nav.querySelector('.nav-pages a').focus({preventScroll:true});
    };
    menu.hidden = false;
    nav.classList.add('enhanced');
    menu.addEventListener('click', () => toggle(!nav.classList.contains('is-open')));
    document.addEventListener('click', event => {
      if (!menu.contains(event.target)) toggle(false);
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && nav.classList.contains('is-open')) {
        toggle(false);
        menu.focus();
      }
    });
    document.addEventListener('focusin', event => {
      if (!nav.contains(event.target)) toggle(false);
    });
    if (narrow.addEventListener) narrow.addEventListener('change', () => toggle(false));
  }

  const $ = (s, scope=document) => scope.querySelector(s);
  const all = (s, scope=document) => Array.from(scope.querySelectorAll(s));
  const root = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const buttons = all('.motion-toggle');
  const grid = $('.work-grid');
  const scenes = all('[data-scene]');
  const activeScenes = new Set();
  const read = key => { try {return sessionStorage.getItem('ic.motion.'+key);} catch {return null;} };
  const remember = (key,value) => { try {sessionStorage.setItem('ic.motion.'+key,value);} catch {} };
  let motion = false;
  let rig = null;

  // The still is always available, even when the device doesn't allow autoplay.
  for (const movie of all('video.clip')) {
    movie.muted = true;
    movie.addEventListener('playing', () => movie.classList.add('playing'));
    movie.addEventListener('error', () => movie.classList.remove('playing'));
  }
  function updateScene(scene) {
    const movie = $('.clip',scene);
    const on = motion && activeScenes.has(scene) && !document.hidden && !document.querySelector('dialog[open]');
    scene.classList.toggle('running',on);
    if (!movie) return;
    if (!on) { movie.pause(); return; }
    if (!movie.hasAttribute('src')) {
      movie.src = movie.offlineClip || movie.dataset.clip;
      if (scene.dataset.scene==='swell') movie.currentTime = 5.75;
    }
    if (movie.paused) movie.play().catch(()=>{});
  }
  function refreshScenes() {
    scenes.forEach(updateScene);
  }
  if ('IntersectionObserver' in window) {
    const films = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const scene=entry.target;
        if (entry.isIntersecting && entry.intersectionRatio >= .22) {
          activeScenes.add(scene);
          scene.classList.add('entered');
        } else activeScenes.delete(scene);
        updateScene(scene);
      }
    }, {threshold:[0,.22,.45,.75]});
    scenes.forEach(scene=>films.observe(scene));
  } else scenes.forEach(scene=>activeScenes.add(scene));
  // Local files have a different origin on every page. Let the browser share
  // elements on web origins and use the in-page transitions everywhere else.
  const webOrigin=location.protocol==='https:' || location.protocol==='http:';
  const crossPage=webOrigin?document.createElement('style'):null;
  if(crossPage)document.head.appendChild(crossPage);
  function setMotion(on) {
    if(crossPage)crossPage.textContent=on?'@view-transition{navigation:auto}':'';
    motion = on;
    root.classList.toggle('motion-off', !motion);
    root.classList.toggle('motion-on', motion);
    for (const button of buttons) {
      const label = motion ? 'Pause motion' : 'Play motion';
      button.setAttribute('aria-label',label);
      button.title=label;
      $('.motion-label',button).textContent=label;
      button.hidden=false;
    }
    if (rig) rig.reset();
    refreshScenes();
  }
  function restoreMotion() {
    const saved = read('enabled');
    setMotion(saved === null ? !reduced.matches : saved === 'true');
  }
  buttons.forEach(button=>button.addEventListener('click',()=>{
    remember('enabled',String(!motion));
    setMotion(!motion);
  }));
  restoreMotion();
  reduced.addEventListener?.('change',()=>{
    try {sessionStorage.removeItem('ic.motion.enabled');} catch {}
    restoreMotion();
  });
  document.addEventListener('visibilitychange',refreshScenes);
  window.addEventListener('pageshow', event=>{if(event.persisted) restoreMotion()});
  window.addEventListener('pagehide',()=>all('.clip').forEach(media=>media.pause()));
  for (const dialog of all('dialog')) new MutationObserver(refreshScenes).observe(dialog,{attributes:true,attributeFilter:['open']});

  // Gallery and list share the eight live scenes. Reflow the existing nodes in place.
  const switcher=$('.switcher');
  if (switcher) {
    const views=all('[data-layout]',switcher);
    const apply=(name,animate)=>{
      const list=name==='list';
      const flip=animate && motion && list!==grid.classList.contains('list');
      const old=flip ? scenes.map(s=>s.getBoundingClientRect()) : null;
      grid.classList.toggle('list',list);
      views.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.layout===name)));
      if(flip) {
        scenes.forEach((s,i)=>{
          const a=old[i],b=s.getBoundingClientRect();
          if((a.top>innerHeight && b.top>innerHeight) || !a.width || !b.width) return;
          s.animate([
            {transformOrigin:'0 0',transform:'translate('+(a.left-b.left)+'px,'+(a.top-b.top)+'px) scale('+(a.width/b.width)+')'},
            {transformOrigin:'0 0',transform:'none'}
          ],{duration:520,delay:Math.min(4,i)*24,easing:'cubic-bezier(.17,.78,.2,1)',fill:'backwards'});
        });
        all('.caption,.project-context',grid).forEach(c=>c.animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:310,delay:210,fill:'backwards'}));
      }
    };
    apply(read('layout') || 'gallery',false);
    views.forEach(button=>{
      button.setAttribute('aria-label',button.textContent.trim());
      button.addEventListener('click',()=>{apply(button.dataset.layout,true);remember('layout',button.dataset.layout)});
    });
    switcher.hidden=false;
    for(const item of all('.project-link')) {
      const scene=$('.mockup',item);
      let pending=0,x=0,y=0;
      const paint=()=>{pending=0;scene.style.setProperty('--tx',x);scene.style.setProperty('--ty',y)};
      item.addEventListener('pointermove',event=>{
        if (!motion || event.pointerType!=='mouse') return;
        const r=scene.getBoundingClientRect();
        x=Math.min(1,Math.max(-1,(event.clientX-r.left)*2/r.width-1));
        y=Math.min(1,Math.max(-1,(event.clientY-r.top)*2/r.height-1));
        if(!pending)pending=requestAnimationFrame(paint);
      });
      item.addEventListener('pointerleave',()=>{x=y=0;paint()});
    }
  }
  // Case comparisons are real screen changes, not simulated interactions in the posters.
  for (const group of all('.comparison,.size-switch')) {
    group.addEventListener('click',e=>{
      if(!motion || !e.target.closest('button'))return;
      const image=$('.inspect',group.closest('section')?.querySelector('.state:not([hidden])')||group.closest('section'));
      image?.animate([{opacity:.28,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:395,easing:'cubic-bezier(.18,.8,.2,1)'});
    });
  }
  const historySection=$('#experience.trajectory');
  const view=$('.show-roles');
  let expAnimation;
  if(historySection && view){
    const openHistory=(open,scroll=false)=>{
      expAnimation?.cancel();
      historySection.hidden=false;
      view.setAttribute('aria-expanded',String(open));
      $('span',view).textContent=open?'Hide experience':'View experience';
      function finish(){
        historySection.style.overflow='';
        historySection.hidden=!open;
        if (scroll && open) {
          historySection.focus({preventScroll:true});
          historySection.scrollIntoView({behavior:motion?'smooth':'instant',block:'start'});
        }
      }
      if(!motion){finish();return}
      historySection.style.overflow='hidden';
      const h=historySection.offsetHeight;
      expAnimation=historySection.animate(
        [{height:'0px',opacity:0},{height:h+'px',opacity:1}],
        {duration:open?485:355,easing:open?'cubic-bezier(.16,.74,.22,1)':'cubic-bezier(.76,0,.66,.98)',direction:open?'normal':'reverse'});
      expAnimation.onfinish=finish;
    };
    view.addEventListener('click',e=>{
      if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
      e.preventDefault();
      openHistory(view.getAttribute('aria-expanded')!=='true');
    });
    const jump=$('.experience-target');
    jump?.addEventListener('click',e=>{
      if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
      e.preventDefault();
      if(!historySection.hidden){
        historySection.focus({preventScroll:true});historySection.scrollIntoView({block:'start'});
      }else openHistory(true,true);
    });
    if(location.hash==='#experience'){
      historySection.hidden=false;
      view.setAttribute('aria-expanded','true');
      $('span',view).textContent='Hide experience';
      requestAnimationFrame(()=>historySection.scrollIntoView({behavior:'instant'}));
    }
  }
  // Match the cursor to the width of the two words. A short click and keyboard
  // commands are alternatives to dragging, including on the narrow layout.
  const lockup=$('.lockup');
  if(lockup)rig=makeTypeTool(lockup);
  function makeTypeTool(stage){
    const input=$('#width-control'),target=$('.resize-control'),note=$('.drag-note span:last-child');
    const stacked=matchMedia('(max-width:660px)');
    let value=42,actual=value,speed=0,frame=0,last=0,grab=null,tilt=0,lift=0,aim=0,lean=0;
    const render=makeCursor($('.cursor-glass'),target);
    const span=()=>stacked.matches?19:21.5;
    const constrain=v=>Math.max(0,Math.min(100,v));
    const describe=v=>Math.round(stage.clientWidth*((stacked.matches?53.5:22.55)+span()*v*.01)/100);
    function place(){
      const width=(stacked.matches?53.5:22.55)+span()*actual*.01;
      stage.style.setProperty('--spread',width.toFixed(3)+'%');
      render(tilt,lift,actual);
      if(grab)note.textContent=describe(actual)+' px';
    }
    function update(ts){
      frame=0;
      const dt=Math.min(.033,Math.max(.001,(ts-last)/1000));last=ts;
      speed+=((value-actual)*(grab?386:188)-(grab?32:16)*speed)*dt;
      actual+=speed*dt;
      tilt+=((aim+Math.max(-.22,Math.min(.22,speed*.0007)))-tilt)*(1-Math.exp(-dt*9));
      lift+=(lean-lift)*(1-Math.exp(-dt*8));
      if(Math.abs(speed)+Math.abs(actual-value)+Math.abs(tilt-aim)*33+Math.abs(lift-lean)*33<.035) {
        actual=value;speed=0;tilt=aim;lift=lean;
      }else if(!document.hidden)frame=requestAnimationFrame(update);
      place();
    }
    function run(){
      if(!motion){actual=value;speed=0;tilt=lift=0;place();return}
      if(!frame){last=performance.now()-12;frame=requestAnimationFrame(update)}
    }
    function set(v){
      value=Math.round(constrain(v));input.value=value;
      input.setAttribute('aria-valuetext',describe(value)+' pixels wide');
      run();
    }
    input.addEventListener('input',()=>set(+input.value));
    input.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0)return;
      e.preventDefault();
      stage.classList.add('using-pointer');
      input.focus({preventScroll:true});input.setPointerCapture(e.pointerId);
      grab={id:e.pointerId,start:e.clientX,v:value,travel:0};
      target.classList.add('dragging');note.textContent=describe(value)+' px';
    });
    input.addEventListener('pointermove',e=>{
      if(!grab||grab.id!==e.pointerId)return;
      const dx=e.clientX-grab.start;
      grab.travel=Math.max(grab.travel,Math.abs(dx));
      set(grab.v+dx*100/(stage.clientWidth*span()*.01));
    });
    function release(e,cancel=false){
      if(!grab || e.pointerId!==undefined && grab.id!==e.pointerId)return;
      const previous=grab;grab=null;
      if(input.hasPointerCapture(previous.id))input.releasePointerCapture(previous.id);
      target.classList.remove('dragging');note.textContent='Drag to resize';
      if(cancel)set(previous.v);
      else if(previous.travel<4)set(value<40?42:value<65?87:12);
      aim=lean=0;run();
    }
    input.addEventListener('pointerup',e=>release(e));
    input.addEventListener('lostpointercapture',e=>release(e,true));
    input.addEventListener('pointercancel',e=>release(e,true));
    input.addEventListener('click',e=>e.preventDefault());
    input.addEventListener('blur',()=>stage.classList.remove('using-pointer'));
    input.addEventListener('keydown',e=>{
      stage.classList.remove('using-pointer');
      if(e.key==='Escape'){if(grab)release(e,true);else set(42)}
      if(e.key==='Enter'||e.key===' '){e.preventDefault();set(value<40?42:value<65?87:12)}
    });
    stage.addEventListener('pointermove',e=>{
      if(!motion||e.pointerType!=='mouse')return;
      const rect=stage.getBoundingClientRect();
      aim=((e.clientX-rect.left)/rect.width-.5)*.65;
      lean=((e.clientY-rect.top)/rect.height-.5)*.54;
      run();
    });
    stage.addEventListener('pointerleave',()=>{if(!grab){aim=lean=0;run()}});
    if(motion && !location.hash){actual=22;aim=0;tilt=-.38;lift=.29}
    function reset(){cancelAnimationFrame(frame);frame=0;speed=0;actual=value;tilt=lift=aim=lean=0;place()}
    stacked.addEventListener?.('change',reset);
    const labelWidth=()=>input.setAttribute('aria-valuetext',describe(value)+' pixels wide');
    if(window.ResizeObserver)new ResizeObserver(labelWidth).observe(stage);
    labelWidth();place();run();
    return {reset};
  }
  // Each curved corner has its own fillet. Successive contours roll over the
  // front and back of a solid cursor, so its bevel catches light as it turns.
  function makeCursor(canvas,holder){
    const fallback=holder.querySelector('.cursor-under');
    const tiltSVG=(y,x,v)=>fallback.style.transform='perspective(700px) rotateY('+(y*55)+'deg) rotateX('+(x*52)+'deg) rotate('+((v-42)*.053)+'deg)';
    let gl;
    try {
      const chooseSize=()=>Math.round(Math.min(576,Math.max(208,holder.clientWidth*Math.min(devicePixelRatio*1.18,2.2))));
      canvas.width=canvas.height=chooseSize();
      gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
      if(!gl)return tiltSVG;
      const corners=[[48,28,10],[60,263,9],[122,208,3.5],[171,295,11],[231,263,11],[181,176,3.5],[269,155,9]];
      const outline=[], vertices=[],faces=[];
      function outside(a,b){
        const x=b[0]-a[0],y=b[1]-a[1],len=Math.hypot(x,y);
        return [-y/len,x/len];
      }
      const arcs=corners.map((p,i)=>{
        const a=outside(corners[(i+6)%7],p),b=outside(p,corners[(i+1)%7]);
        const start=Math.atan2(a[1],a[0]);
        const d=a[0]*b[0]+a[1]*b[1],arc=Math.atan2(a[0]*b[1]-a[1]*b[0],d);
        const r=arc<0?p[2]:-p[2],cx=p[0]-r*(a[0]+b[0])/(1+d),cy=p[1]-r*(a[1]+b[1])/(1+d);
        return t=>{
          const nx=Math.cos(start+t*arc),ny=Math.sin(start+t*arc);
          return [cx+r*nx-160,cy+r*ny-160,nx,ny];
        };
      });
      arcs.forEach(arc=>{
        for(let j=0;j<10;j++)outline.push(arc(j/10));
        const a=arc(1);
        outline.push(a);
      });
      const count=outline.length;
      const rings=[];
      for(const side of [-1,1]) {
        for(let n=0;n<=15;n++){
          const angle=(side<0?n-15:n)*Math.PI/30;
          rings.push([8.7*(1-Math.cos(angle)),side*15.6+8.7*Math.sin(angle),Math.cos(angle),Math.sin(angle)]);
        }
      }
      for(let j=0;j<rings.length;j++){
        const [inset,z,nxy,nz]=rings[j];
        outline.forEach(([x,y,nx,ny],i)=>{
          const a=j*count+i,b=j*count+(i+1)%count;
          vertices.push(x-nx*inset,y-ny*inset,z,nx*nxy,ny*nxy,nz,inset);
          if(j)faces.push(a,b,b-count,a,b-count,a-count);
        });
      }
      for(const side of [-1,1]){
        const hub=vertices.length/7,base=side<0?0:(rings.length-1)*count;
        vertices.push(-39,-26,side*24.3,0,0,side,78);
        for(let i=0;i<count;i++)faces.push(hub,base+i,base+(i+1)%count);
      }
      const program=gl.createProgram();
      function compile(type,code){
        const shader=gl.createShader(type);
        gl.shaderSource(shader,code);gl.compileShader(shader);
        if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader));
        gl.attachShader(program,shader);gl.deleteShader(shader);
      }
      compile(gl.VERTEX_SHADER, `#version 300 es
layout(location=0) in vec3 point;
layout(location=1) in vec3 normal;
layout(location=2) in float edge;
out vec3 n;
out vec3 world;
out vec3 model;
out float rim;
uniform vec3 angles;
vec3 turn(vec3 p){
  vec3 c=cos(angles),s=sin(angles);
  p.yz=mat2(c.x,s.x,-s.x,c.x)*p.yz;
  p.xz=mat2(c.y,-s.y,s.y,c.y)*p.xz;
  p.xy=mat2(c.z,s.z,-s.z,c.z)*p.xy;
  return p;
}
void main(){
  world=turn(point);
  model=point;
  n=turn(normal);
  rim=edge;
  float w=1.-world.z/1500.;
  gl_Position=vec4((world.x+2.)/160.,(2.-world.y)/160.,-world.z/450.,w);
}
`);
      compile(gl.FRAGMENT_SHADER, `#version 300 es
precision highp float;
in vec3 n;
in vec3 world;
in vec3 model;
in float rim;
out vec4 frag;
float softbox(vec3 r,vec3 light,vec3 tangent,vec2 size,float penumbra){
  vec3 a=normalize(light);
  vec3 v=normalize(cross(a,tangent));
  vec3 u=cross(v,a);
  vec2 uv=abs(vec2(dot(r,u),dot(r,v)))/max(.01,dot(r,a));
  vec2 t=1.-smoothstep(size-penumbra,size+penumbra,uv);
  return step(0.,dot(r,a))*t.x*t.y;
}
void main(){
  vec3 normal=normalize(n);
  float faceWeight=smoothstep(8.28,8.73,rim);
  normal=normalize(normal+faceWeight*vec3(world.xy*vec2(.00124,.00118),0.));
  vec3 eye=normalize(vec3(0.,0.,1500.)-world);
  float nv=clamp(dot(normal,eye),0.,1.);
  vec3 r=reflect(-eye,normal);
  float lum=clamp(dot(normal,normalize(vec3(-.26,-.77,.52)))*.5+.5,0.,1.);
  float fres=pow(1.-nv,4.);
  float d=model.x*.004-model.y*.003;
  vec3 pigment=mix(vec3(.92,.09,.014),vec3(1.03,.305,.012),clamp(.48+d,0.,1.));
  pigment+=vec3(.032,.043,.012)*sin(.03*model.y+.018*model.x);
  float side=1.-smoothstep(.1,8.79,rim);
  float reflection=dot(normal,normalize(vec3(-.33,.81,.5)));
  float stripe=.5+.5*cos(.32*model.z+.021*model.x+reflection*3.);
  vec3 edge=mix(vec3(.27,.017,.004),vec3(.805,.094,.006),stripe*.82+.36*lum);
  edge+=vec3(.045,.21,.035)*pow(abs(reflection),5.);
  vec3 col=mix(pigment,edge,side);
  col+=vec3(.13,.037,.007)*exp(-.16*abs(rim-4.));
  col+=vec3(.18,.06,.014)*smoothstep(-.65,.34,dot(eye,r))*smoothstep(.05,.45,lum);
  vec3 diag=vec3(.92,-.39,0.);
  float mainbox=softbox(r,vec3(-.71,-1.,.47),diag,vec2(.87,.37),.095);
  float strip=softbox(r,vec3(-.71,-1.,.46),diag,vec2(.76,.306),.015);
  float cut=softbox(r,vec3(-.71,-1.,.46),diag,vec2(.78,.29),.008);
  float key=softbox(r,vec3(-1.,-.09,-.11),vec3(0.,1.,.02),vec2(2.,.23),.048);
  float top=softbox(r,vec3(.26,-1.,-.07),vec3(1.,.33,0.),vec2(2.3,.22),.06);
  float right=softbox(r,vec3(.77,.49,.35),vec3(-.22,.4,-.87),vec2(1.3,.21),.045);
  float kick=softbox(r,vec3(.63,.95,-.67),vec3(1.,-.31,.12),vec2(1.1,.11),.03);
  float under=softbox(r,vec3(.28,1.,.06),vec3(.69,0.,.72),vec2(.9,.12),.025);
  float gloss=.14*mainbox+.06*strip+.32*(strip-cut)+.80*key+.79*top+.56*right+.62*kick+.65*under;
  col+=vec3(.069,.062,.025)*lum*smoothstep(.05,.84,-r.y);
  col=mix(col,vec3(1.,.964,.877),clamp(gloss*(1.+fres)+.16*fres,0.,1.));
  col+=vec3(.19,.21,.085)*pow(1.-smoothstep(0.,.65,abs(nv-.28)),6.)*(.18+lum*.95);
  float shine=softbox(r,vec3(-.57,-.54,.62),diag,vec2(.82,.56),.33);
  col+=vec3(.12,.056,.03)*shine;
  col*=mix(.59,1.,smoothstep(.04,.16,nv));
  col=mix(col,vec3(.99,.69,.28),.53*smoothstep(7.08,7.65,rim)*(1.-smoothstep(7.8,8.1,rim)));
  frag=vec4(col,1.);
}
`);
      gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
      for(const [i,n,offset] of [[0,3,0],[1,3,12],[2,1,24]]){
        gl.vertexAttribPointer(i,n,gl.FLOAT,false,28,offset);gl.enableVertexAttribArray(i);
      }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(faces),gl.STATIC_DRAW);
      const angles=gl.getUniformLocation(program,'angles');
      gl.enable(gl.DEPTH_TEST);
      gl.clearColor(0,0,0,0);
      let lastY=0,lastX=0,lastV=42;
      const render=(y,x,v)=>{
        lastY=y;lastX=x;lastV=v;
        if(gl.isContextLost()){tiltSVG(y,x,v);return}
        gl.viewport(0,0,canvas.width,canvas.height);
        gl.uniform3f(angles,.287+x*.87,-.319+y*.89,(v-42)*.0013);
        gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        gl.drawElements(gl.TRIANGLES,faces.length,gl.UNSIGNED_SHORT,0);
      };
      render(0,0,42);
      if(gl.getError()!==gl.NO_ERROR||gl.isContextLost())return tiltSVG;
      holder.classList.add('with-glass');
      if(window.ResizeObserver){
        let scheduled;
        new ResizeObserver(()=>{
          clearTimeout(scheduled);
          scheduled=setTimeout(()=>{
            const size=chooseSize();
            if(canvas.width===size||gl.isContextLost())return;
            canvas.width=canvas.height=size;
            render(lastY,lastX,lastV);
          },140);
        }).observe(holder);
      }
      canvas.addEventListener('webglcontextlost',()=>holder.classList.remove('with-glass'));
      return render;
    }catch{
      holder.classList.remove('with-glass');
      return tiltSVG;
    }
  }
})();
