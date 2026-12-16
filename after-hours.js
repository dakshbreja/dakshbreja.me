(() => {
'use strict'
const $ = (s, root=document) => root.querySelector(s)
const $$ = (s, root=document) => Array.from(root.querySelectorAll(s))
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const features = [
  ['the-feeling-that-nothing-is-felt','The Feeling That<br><em>Nothing Is Felt</em>','On attention, privacy, and what happens when the next thought arrives too soon.',4],
  ['beyond-the-screen','Beyond<br><em>the Screen</em>','What would it feel like to reach out and move an idea around while you’re still thinking it through?',5],
  ['choosing-a-life','Choosing a Life<br><em>Before It Chooses You</em>','How much of your life can you spend getting ready for it to start?',4]
]
let size=innerWidth<720?18:20
function progress(){
  const line=$('.topline')
  if(!line)return
  const height=document.documentElement.scrollHeight-innerHeight
  line.style.transform='scaleX('+Math.min(1,Math.max(0,scrollY/(height||1)))+')'
}
addEventListener('scroll',progress,{passive:true})
addEventListener('resize',progress)
function textSize(by){
  size=Math.min(28,Math.max(16,size+by))
  $('#reader').style.setProperty('--type',size/16+'rem')
  $('#minus').disabled=size===16
  $('#plus').disabled=size===28
  progress()
}
function menu(open){
  if(!$('.mast'))return
  $('.mast').classList.toggle('open',open)
  $('.toggle').setAttribute('aria-expanded',String(open))
  $('.toggle').setAttribute('aria-label',open?'Close menu':'Open menu')
}
function home(){
  let slide=$$('#cinema>div').findIndex(el=>el.classList.contains('live'))
  function show(to){
    slide=(to+features.length)%features.length
    const [id,title,intro,min]=features[slide]
    $$('#cinema>div').forEach((el,i)=>el.classList.toggle('live',slide===i))
    $('#headline').innerHTML=title
    $('#headline').classList.toggle('long',slide===2)
    $('#standfirst').textContent=intro
    $('#readLength').textContent=min+' min read'
    $('#read').href=id+'.html'
    $('#count').textContent='0'+(slide+1)
    $('.track span').style.width=(slide+1)*100/3+'%'
    const box=$('.intro')
    box.classList.remove('switching')
    void box.offsetWidth
    box.classList.add('switching')
  }
  $('#back').onclick=()=>show(slide-1)
  $('#forward').onclick=()=>show(slide+1)
  $('.hero').onkeydown=e=>{
    if(e.target.closest('.mast'))return
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();show(slide+(e.key==='ArrowRight'?1:-1))}
  }
  let start
  $('.hero').ontouchstart=e=>{start=e.touches.length===1&&!e.target.closest('.mast')?e.changedTouches[0]:null}
  $('.hero').ontouchend=e=>{
    if(!start)return
    const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY
    if(Math.abs(dx)>60&&Math.abs(dx)>1.7*Math.abs(dy))show(slide+(dx<0?1:-1))
    start=null
  }
  $('#view-all').onclick=()=>{
    const all=$('#stories').classList.toggle('archive')
    $('#selection').textContent=all?'All essays':'Selected essays'
    $('#view-all').setAttribute('aria-expanded',String(all))
    $('#view-all span').textContent=all?'Show selected':'View all essays'
    $('#view-all use').setAttribute('href',all?'#tile':'#list')
    $$('#stories .card').forEach(a=>a.classList.toggle('archive-row',all))
    if($('#essays').getBoundingClientRect().top<0)$('#essays').scrollIntoView()
  }
}
$('#creditsbox').onclick=e=>{
  if(e.target!==$('#creditsbox'))return
  const r=e.target.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close()
}
const track=$('#track'),stop=$('#stop'),clips=[$('#early'),$('#late')],audio=[track,...clips]
let active=null,resume=false,rev=0,level=40,topVisible=true,toast
const upper=new IntersectionObserver(([e])=>{topVisible=e.isIntersecting;controls()})
const mixer=new IntersectionObserver(([e])=>stop.classList.toggle('in-mixer',e.isIntersecting))
function setLevel(v){
  level=v
  for(const file of audio){try{file.volume=v/100}catch{}}
  for(const x of $$('.music-volume')){
    x.hidden=Math.abs(track.volume-v/100)>.05
    x.value=v
    x.title='Music volume · '+v+'%'
    x.setAttribute('aria-valuetext',v+'%')
    x.style.setProperty('--level',v+'%')
  }
}
function controls(){
  const on=!!active
  document.body.classList.toggle('playing',on)
  for(const b of $$('[data-sound]')){
    b.setAttribute('aria-pressed',String(on))
    b.title=on?'Pause audio':'Play Way In · 122 BPM'
    if(b.classList.contains('reader-sound'))b.setAttribute('aria-label',b.title)
  }
  const text=$('.mast .sound span:last-child')
  if(text)text.textContent=on?'Sound on':'Sound off'
  stop.hidden=!on||topVisible||!!$('#reader')
  const label=active===clips[0]?'A · Earlier':active===clips[1]?'B · Later':'Way In'
  stop.lastElementChild.textContent=label
  stop.setAttribute('aria-label','Pause '+label)
  for(const b of $$('.take')){
    const a=document.getElementById(b.dataset.take),live=active===a
    b.classList.toggle('live',live)
    b.setAttribute('aria-label',(live?'Stop ':'Play ')+(a===clips[0]?'A, earlier entry':'B, later entry'))
    if(!live){
      b.style.setProperty('--heard','0%')
      $('.timer',b).textContent='0:16'
    }
  }
}
function select(next){
  const token=++rev
  for(const a of audio)if(a!==next&&!a.paused)a.pause()
  active=next
  controls()
  if(!next)return
  if(next!==track)next.currentTime=0
  next.play().catch(e=>{
    if(token!==rev)return
    resume=false;active=null;controls()
    if(e.name==='AbortError')return
    clearTimeout(toast)
    $('#notice').textContent='Playback paused. Tap Sound to try again.'
    toast=setTimeout(()=>$('#notice').textContent='',3200)
  })
}
function finishClip(){
  const on=resume
  resume=false
  select(on?track:null)
}
function stopAll(){resume=false;select(null)}
stop.onclick=stopAll
for(const clip of clips){
  clip.ontimeupdate=()=>{
    const b=$('[data-take="'+clip.id+'"]')
    if(!b||active!==clip||!clip.duration)return
    b.style.setProperty('--heard',100*clip.currentTime/clip.duration+'%')
    $('.timer',b).textContent='0:'+String(Math.ceil(clip.duration-clip.currentTime)).padStart(2,'0')
  }
  clip.onended=()=>{if(active===clip)finishClip()}
}
addEventListener('pagehide',stopAll)

function bind(){
  if($('.hero'))home()
  if($('#reader')){
    $('#minus').onclick=()=>textSize(-2)
    $('#plus').onclick=()=>textSize(2)
    textSize(0)
  }
  if($('.toggle'))$('.toggle').onclick=()=>menu(!$('.mast').classList.contains('open'))
  if($('#credits'))$('#credits').onclick=()=>$('#creditsbox').showModal()
  for(const b of $$('[data-sound]')){
    if(!b.previousElementSibling?.classList.contains('music-volume')){
      const x=document.createElement('input')
      x.type='range';x.min=0;x.max=100;x.className='music-volume'
      x.setAttribute('aria-label','Music volume')
      x.oninput=()=>setLevel(+x.value)
      b.before(x)
    }
    b.onclick=()=>{
      if(active){stopAll();return}
      if(level===0)setLevel(40)
      select(track)
    }
  }
  setLevel(level)
  for(const b of $$('.take')){
    const a=document.getElementById(b.dataset.take)
    b.onclick=()=>{
      if(a===active){finishClip();return}
      if(active===track)resume=true
      select(a)
    }
  }
  const mix=$('#mix-open')
  if(mix)mix.onclick=()=>{
    const panel=$('#mixer'),show=panel.hidden
    panel.hidden=!show
    mix.textContent=show?'Close comparison':'Compare the timing'
    mix.setAttribute('aria-expanded',String(show))
    if(show)panel.scrollIntoView({block:'nearest',behavior:motion.matches?'instant':'smooth'})
    else if(active&&active!==track)finishClip()
  }
  upper.disconnect();mixer.disconnect();topVisible=true
  stop.classList.remove('in-mixer')
  if(mix)mixer.observe($('#mixer'))
  upper.observe($('[data-sound]'))
  controls()
}
// Keep the player mounted as the reader opens. Each URL also works on its own.
const pages=new Map()
let path=location.pathname,request=0
function remember(){
  pages.set(path,{node:$('#surface'),title:document.title,y:scrollY,focus:document.activeElement})
}
async function visit(url,back=false,replace=false){
  const ticket=++request
  try{
    const dest=url.pathname
    let page=pages.get(dest)
    if(!page){
      const response=await fetch(url)
      if(!response.ok)throw new Error('Page unavailable')
      const html=new DOMParser().parseFromString(await response.text(),'text/html')
      page={node:$('#surface',html),title:html.title,y:0}
      if(!page.node)throw new Error('Use regular navigation')
    }
    if(ticket!==request)return
    remember()
    if(clips.includes(active))finishClip()
    if(!back){
      const reading=!!$('#reader')
      const nextIsReader=!!$('#reader',page.node)
      const state={fromSite:nextIsReader&&(!reading||history.state?.fromSite)}
      history[replace?'replaceState':'pushState'](state,'',url)
    }
    path=dest
    document.title=page.title
    $('#surface').replaceWith(page.node)
    bind()
    const target=document.getElementById(url.hash.slice(1))
    if(!back&&target)target.scrollIntoView({behavior:'instant'})
    else window.scrollTo({top:back?page.y:0,behavior:'instant'})
    if(back&&page.focus?.isConnected)page.focus.focus({preventScroll:true})
    else page.node.focus({preventScroll:true})
    progress()
  }catch{
    if(ticket===request)location.assign(url)
  }
}
document.addEventListener('click',e=>{
  if(!e.target.closest('.toggle'))menu(false)
  const a=e.target.closest('a[href]')
  if(!a||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||a.target||a.hasAttribute('download'))return
  const u=new URL(a.href)
  if(u.origin!==location.origin||u.pathname===path||!(u.pathname==='/'||u.pathname.endsWith('.html')))return
  e.preventDefault()
  const leave=a.matches('.leave,#exit')
  if(leave&&history.state?.fromSite){history.back();return}
  visit(u,false,!!$('#reader'))
})
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||$('#creditsbox').open)return
  if($('#reader'))$('#exit').click()
  else if($('.mast.open')){menu(false);$('.toggle').focus()}
})
addEventListener('popstate',()=>{
  ++request
  if(location.pathname!==path)visit(new URL(location.href),true)
})
bind()
})()
