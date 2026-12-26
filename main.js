const $=s=>document.querySelector(s)
const tabs=[...document.querySelectorAll('.tabs button')]
tabs.forEach((tab,i)=>tab.onclick=()=>{
 tabs.forEach(b=>b.setAttribute('aria-pressed',b===tab))
 $('#zoom img').src=['home','servers','routes','logs'][i]+'.png'
 $('#zoom img').alt=tab.textContent+' — Spark'
 $('#info').textContent=[
 'Следите за скоростью, объёмом трафика и активными соединениями. Расположите виджеты так, как вам удобно.',
 'Соберите подписки и отдельные ключи в одном списке. Сравните задержку серверов перед подключением.',
 'Оставьте игру на прямом соединении, а браузер направьте через VPN. Задайте правила для программ, групп и сайтов.',
 'Найдите соединение по домену или процессу и проверьте его маршрут. Справа видны события клиента и сетевого ядра.'
 ][i]
})
tabs[0].click()
const modal=$('dialog')
function show(el){
 modal.append(el.cloneNode(true))
 modal.showModal()
}
$('#zoom').onclick=()=>show($('#zoom img'))
modal.onclick=e=>{if(e.target===modal||e.target.tagName==='BUTTON')modal.close()}
modal.onclose=()=>modal.lastChild.remove()
tabs.forEach(tab=>tab.addEventListener('click',()=>{
 if(!still.matches)$('#zoom img').animate([{opacity:.25,translate:'38px 0'},{opacity:1,translate:'0 0'}],420)
}))
const still=matchMedia('(prefers-reduced-motion: reduce)')
const palettes=document.querySelectorAll('.palettes button')
palettes.forEach(btn=>btn.onclick=()=>{
 palettes.forEach(item=>item.setAttribute('aria-pressed',item===btn))
 const panel=$('.panel img')
 panel.src='palette'+btn.dataset.id+'.jpg'
 panel.alt='Настройки Spark — '+btn.textContent
 if(!still.matches)panel.animate([{opacity:.55},{opacity:1}],220)
})
const root=document.documentElement
function season(winter){
 root.classList.toggle('winter',winter)
 $('#season').textContent=winter?'Обычная тема':'Зимняя тема'
}
const month=new Date().getMonth()
season(month===11||month<2)
$('#season').onclick=()=>season(!root.classList.contains('winter'))

const canvas=$('canvas'),pin=$('.pin')
function createFlow(){
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,depth:false})
 if(!gl)return null
 const program=gl.createProgram()
 function shader(type,src){
  const part=gl.createShader(type)
  gl.shaderSource(part,'#version 300 es\n'+src)
  gl.compileShader(part)
  if(!gl.getShaderParameter(part,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(part))
  gl.attachShader(program,part)
 }
 shader(gl.VERTEX_SHADER,`
 uniform float t,p;
 uniform vec2 resolution;
 out float opacity;
 void main(){
   float j=float(gl_VertexID/110),k=float(gl_VertexID%110);
   float a=j*.019634954,b=k*.057119866+.12*t;
   float twist=2.*a+t,tilt=.72+.32*sin(t*.65);
   float r=.43+.11*cos(3.*b+twist)+.055*sin(6.*a-t);
   vec2 xy=(1.+r*cos(b))*vec2(cos(a),sin(a));
   float z=r*sin(b)+.35*sin(twist);
   float depth=xy.y*sin(tilt)+z*cos(tilt);
   xy.y=xy.y*cos(tilt)-z*sin(tilt);
   float line=(j/160.-1.)*2.7;
   float wave=.42*sin(3.*line+t+b*.55)+.18*cos(b)+.16*line;
   float angle=(-.43+.22*sin(t*.4))*(1.-p);
   mat2 rot=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
   float s=min(resolution.x*.298,resolution.y*.32);
   vec2 pos=rot*mix(xy,vec2(line,wave),p);
   gl_Position=vec4(pos*vec2(2.,-2.)*s/resolution+vec2(.01,.02),0.,1.);
   float size=s*(.006+.0045*(1.+sin(2.*b+twist))+.003*depth);
   gl_PointSize=max(1.,size+1.);
   opacity=clamp(.54+.39*depth+.18*cos(b+a),.09,1.)*min(1.,size);
 }`)
 shader(gl.FRAGMENT_SHADER,`
 precision mediump float;
 in float opacity;
 uniform vec3 tint;
 out vec4 color;
 void main(){
   float a=opacity*(1.-smoothstep(.19,.5,length(gl_PointCoord-.5)));
   color=vec4(tint*a,a);
 }`)
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program)
 gl.enable(gl.BLEND)
 gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
 const loc=name=>gl.getUniformLocation(program,name)
 const time=loc('t'),progress=loc('p'),res=loc('resolution'),tint=loc('tint')
 return (t,p)=>{
  gl.viewport(0,0,canvas.width,canvas.height)
  gl.clear(gl.COLOR_BUFFER_BIT)
  gl.uniform2f(res,canvas.width,canvas.height)
  gl.uniform1f(time,t)
  gl.uniform1f(progress,p)
  gl.uniform3f(tint,.25,1,root.classList.contains('winter')?.74:.56)
  gl.drawArrays(gl.POINTS,0,35200)
 }
}
let draw
try{draw=createFlow()}catch(error){console.warn(error)}
let visible=false,request=0,range=1,previous=-1
function frame(ms){
 request=0
 const p=still.matches?0:Math.min(1,Math.max(0,scrollY/range))
 if(previous!==p){pin.style.setProperty('--p',p);previous=p}
 if(draw)draw(ms*.00038,p)
 if(visible&&!still.matches&&draw)queue()
}
function queue(){
 if(!request)request=requestAnimationFrame(frame)
}
function resize(){
 const dpr=Math.min(devicePixelRatio,1.5)
 canvas.width=Math.round(canvas.clientWidth*dpr)
 canvas.height=Math.round(canvas.clientHeight*dpr)
 range=$('.opening').offsetHeight-pin.offsetHeight||innerHeight
 queue()
}
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)queue()}).observe(canvas)
addEventListener('resize',resize)
still.addEventListener('change',resize)
$('#season').addEventListener('click',queue)
canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();draw=null;canvas.classList.add('fallback')})
canvas.addEventListener('webglcontextrestored',()=>{draw=createFlow();canvas.classList.remove('fallback');resize()})
if(!draw)canvas.classList.add('fallback')
addEventListener('scroll',()=>{if(!draw&&!still.matches)queue()},{passive:true})
resize()
function skipSparkMetrics(){
 const url=new URL(location.href)
 const mode=url.searchParams.get('spark-stats')
 let skip=mode==='off'
 try{
  if(mode==='off')localStorage.setItem('spark:metrics-off','1')
  if(mode==='on')localStorage.removeItem('spark:metrics-off')
  skip=skip||localStorage.getItem('spark:metrics-off')==='1'
 }catch{}
 if(mode==='on'||mode==='off'){
  url.searchParams.delete('spark-stats')
  history.replaceState(history.state,'',url.href)
 }
 return skip
}
if(location.origin==='https://redegornn-a11y.github.io' && location.pathname.startsWith('/spark-vpn/') && !skipSparkMetrics() && navigator.doNotTrack!=='1' && !navigator.globalPrivacyControl){
 let current,visitor
 function count(action){
  const day=new Date(Date.now()+10800000).toISOString().slice(0,10)
  if(current!==day){
   current=day
   visitor=crypto.randomUUID().replaceAll('-','')
   try{
    const key='spark:daily'
    const [saved,id]=(localStorage.getItem(key)||'').split(':')
    if(saved===day&&/^[a-f0-9]{32}$/.test(id))visitor=id
    else localStorage.setItem(key,day+':'+visitor)
   }catch{}
  }
  fetch('https://spark-visit-events-19.cutekiwi3.chatgpt.site/event',{
   method:'POST',credentials:'omit',referrerPolicy:'no-referrer',keepalive:true,
   body:action+':'+visitor
  }).catch(()=>{})
 }
 let timer
 function watch(){
  clearTimeout(timer)
  if(!document.hidden)timer=setTimeout(()=>{
   count('engaged')
   document.removeEventListener('visibilitychange',watch)
  },15000)
 }
 count('view')
 watch()
 document.addEventListener('visibilitychange',watch)
 $('#download a').addEventListener('click',()=>count('download'))
 $('#support a').addEventListener('click',()=>count('support'))
}

