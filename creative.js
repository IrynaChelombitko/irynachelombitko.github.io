(() => {
 const root=document.documentElement
 // The shared motion controller takes over as soon as the first frame is painted.
 window.addEventListener('pageshow',()=>requestAnimationFrame(()=>document.getElementById('early-motion')?.remove()),{once:true})
 const returnTo=document.querySelector('#theater')
 const destinations=Array.from(document.querySelectorAll('.studio [id^="card-"]'),el=>el.id.slice(5))
 // Previously shared links still lead to the named subject.
 if(returnTo && destinations.some(s=>'#'+s===location.hash)){
   const url=new URL('story-'+location.hash.substring(1)+'.html',location.href)
   location.replace(url.href)
   return
 }
 function resumeCard(){
   const current=location.hash.slice(1)
   if(!current.startsWith('card-')||!destinations.includes(current.slice(5)))return
   const el=document.getElementById(current)
   if(!el)return
   el.scrollIntoView({block:'center',behavior:'instant'})
   el.querySelector('a').focus({preventScroll:true})
 }
 if(returnTo)window.addEventListener('load',resumeCard,{once:true})
 // The dashed line follows the wing from the drawing to the original fabric.
 const thread=document.querySelector('.wing-thread')
 if(thread&&window.IntersectionObserver){
   const observe=new IntersectionObserver(entries=>{
     for(const e of entries)if(e.isIntersecting){
       if(root.classList.contains('motion-on')&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&thread.animate){
         thread.animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0 0 0)'}],{duration:840,easing:'ease-out'})
       }
       observe.disconnect()
     }
   },{threshold:.32})
   observe.observe(thread)
 }
})()
