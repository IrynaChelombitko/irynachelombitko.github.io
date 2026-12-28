(()=>{
 const theater=document.getElementById('theater')
 if(!theater)return
 const links=Array.from(theater.querySelectorAll('.act-links a'))
 const acts=links.map(a=>document.querySelector(a.hash))
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 function reveal(el){
   if(!el.animate||reduced.matches||!document.documentElement.classList.contains('motion-on'))return
   el.getAnimations().forEach(anim=>anim.cancel())
   el.animate([{opacity:.25,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:380,easing:'cubic-bezier(.22,.76,.18,1)'})
 }
 function pick(i,animate){
   acts.forEach((el,n)=>{
     links[n].setAttribute('aria-selected',n===i)
     links[n].tabIndex=n===i?0:-1
     el.hidden=n!==i
   })
   if(animate)reveal(acts[i])
 }
 function activate(n){
   pick(n,true)
   links[n].focus({preventScroll:true})
   try{history.replaceState(null,'',links[n].hash)}catch(e){}
 }
 theater.querySelector('.act-links').setAttribute('role','tablist')
 links.forEach((a,i)=>{
   a.setAttribute('role','tab')
   a.setAttribute('aria-controls',acts[i].id)
   acts[i].setAttribute('role','tabpanel')
   a.addEventListener('click',e=>{
     if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
     e.preventDefault()
     activate(i)
   })
   a.addEventListener('keydown',e=>{
     const d={ArrowLeft:(i+links.length-1)%links.length,ArrowRight:(i+1)%links.length,End:links.length-1,Home:0,' ':i}[e.key]
     if(d!==undefined){e.preventDefault();activate(d)}
   })
 })
 function sync(){
  const n=links.findIndex(a=>a.hash===location.hash)
  pick(n===-1?0:n,false)
  if(n>=0)theater.scrollIntoView({block:'start',behavior:'instant'})
 }
 theater.querySelectorAll('.swap').forEach(g=>{
   const controls=g.querySelector('.view-picks'), buttons=[...controls.children], photos=g.querySelectorAll('figure')
   function change(n,animate){
    photos.forEach((el,i)=>{el.hidden=n!==i;buttons[i].setAttribute('aria-pressed',n===i)})
    if(animate)reveal(photos[n].querySelector('img'))
   }
   buttons.forEach((b,i)=>b.addEventListener('click',()=>change(i,true)))
   controls.hidden=false
   change(0,false)
 })
 window.addEventListener('hashchange',()=>{if(links.some(l=>l.hash===location.hash))sync()})
 sync()
 if(links.some(l=>l.hash===location.hash))window.addEventListener('load',sync,{once:true})
})()
