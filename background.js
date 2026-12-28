(() => {
 const theater=document.getElementById('theater'),mural=document.getElementById('mural')
 if(!theater||!mural)return
 const index=theater.querySelector('.gallery-index')
 const choices=Array.from(index.querySelectorAll('a'))
 const sections=Array.from(theater.querySelectorAll('.act'))
 const status=theater.querySelector('.gallery-status')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const known=hash=>hash==='#mural'||choices.some(a=>a.hash===hash)
 // A short line of stitches links the drawn wing to the fabric without editing either picture.
 const pair=theater.querySelector('.feather-study')
 const drawing=pair.querySelector('.play-feathers img'),fabric=pair.querySelector('.play-wing-fabric img')
 const thread=pair.querySelector('.stitch')
 function layThread(){
   if(!pair.offsetWidth)return
   const frame=pair.getBoundingClientRect(),paper=drawing.getBoundingClientRect(),detail=fabric.getBoundingClientRect()
   const width=Math.min(paper.height*1133/1560,paper.width)
   const x=paper.left-frame.left+paper.width/2+.34*width
   const y=paper.top-frame.top+.46*paper.height
   const right=detail.left-frame.left-12,end=detail.top-frame.top+.48*detail.height
   const length=right-x
   thread.style.display=length<26?'none':''
   if(length<26)return
   const arc=Math.min(55,length*.2)
   const path='M'+x+' '+y+' C '+(x+length*.4)+' '+(y-arc*1.35)+' '+(x+length*.62)+' '+(end+arc*1.1)+' '+right+' '+end
   thread.setAttribute('width',frame.width)
   thread.setAttribute('height',frame.height)
   thread.querySelector('path').setAttribute('d',path)
   for(const [circle,cx,cy] of [[thread.children[1],x,y],[thread.children[2],right,end]]){
     circle.setAttribute('cx',cx)
     circle.setAttribute('cy',cy)
   }
 }
 if('ResizeObserver' in window){
   const geometry=new ResizeObserver(layThread)
   ;[pair,drawing,fabric].forEach(el=>geometry.observe(el))
 }else window.addEventListener('resize',layThread)
 if('IntersectionObserver' in window){
   const trace=new IntersectionObserver(entries=>{
     if(!entries.some(e=>e.isIntersecting)||reduced.matches||!thread.animate||!document.documentElement.classList.contains('motion-on'))return
     thread.animate([{clipPath:'inset(0 80% 0 0)'},{clipPath:'inset(0 0 0 0)'}],{duration:850,easing:'ease-out'})
   },{threshold:.27})
   trace.observe(pair)
 }
 let active,opening=true
 function animate(target){
   if(!target?.animate||reduced.matches||!document.documentElement.classList.contains('motion-on'))return
   target.getAnimations().forEach(animation=>animation.cancel())
   target.animate([{opacity:.42,transform:'translateY(7px)'},{opacity:1,transform:'none'}],
     {duration:320,easing:'cubic-bezier(.2,.76,.19,1)'})
 }
 function choose(hash,{focus=false,scroll=false,motion=false}={}){
   const target=known(hash)?hash:'#theater'
   const all=target==='#theater',painting=target==='#mural'
   const visible=painting?mural:theater
   const link=choices.find(a=>a.hash===target)
   const changed=target!==active
   theater.hidden=painting
   mural.hidden=!painting
   theater.classList.toggle('show-all',all)
   for(const section of sections){
     section.hidden=!(all||'#'+section.id===target)
     section.querySelector('.act-foot').hidden=all
   }
   theater.querySelector('.all-foot').hidden=!all
   choices.forEach(a=>{
     if(a===link)a.setAttribute('aria-current','true')
     else a.removeAttribute('aria-current')
   })
   if(link&&changed)status.textContent=link.querySelector('.index-name').textContent
   active=target
   if(all||target==='#costumes')layThread()
   if(focus){
     const destination=painting?document.getElementById('mural-title'):link
     destination.focus({preventScroll:true})
   }
   if(scroll)visible.scrollIntoView({block:'start',behavior:'instant'})
   if(motion&&changed)animate(painting?mural.querySelector('.mural-pair'):theater.querySelector('.act:not([hidden])'))
 }
 function visit(a){
   if(a.hash!==location.hash){
     try{history.pushState(null,'',a.hash)}catch{location.hash=a.hash}
   }
   opening=false
   choose(a.hash,{focus:true,scroll:true,motion:true})
 }
 for(const link of document.querySelectorAll('a[data-gallery]')){
   link.addEventListener('click',event=>{
     if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return
     event.preventDefault()
     visit(link)
   })
 }
 index.addEventListener('keydown',event=>{
   if(event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return
   const i=choices.indexOf(event.target.closest('a'))
   if(i===-1)return
   const n=choices.length
   const lookup={ArrowLeft:(i+n-1)%n,ArrowRight:(i+1)%n,Home:0,End:n-1,' ':i}
   if(!Object.hasOwn(lookup,event.key))return
   event.preventDefault()
   visit(choices[lookup[event.key]])
 })
 const sync=()=>{
   if(document.querySelector('.viewer[open]'))document.querySelector('.viewer').close()
   if(known(location.hash)||!active||!location.hash)choose(location.hash,{scroll:known(location.hash)})
 }
 document.documentElement.classList.add('gallery-ready')
 window.addEventListener('hashchange',sync)
 sync()
 window.addEventListener('load',()=>{
   if(opening&&known(location.hash))sync()
   opening=false
 },{once:true})
})()

