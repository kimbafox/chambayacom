const $=s=>document.querySelector(s),main=$('main'),modal=$('dialog')
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const icon=i=>i?'<img class="ico" alt="" src="/icons/'+i+'.svg">':''
const btn=(label,act,i='',cls='btn green')=>`<button type="button" class="${cls}" data-act="${act}" aria-label="${label||i}">${icon(i)}${label}</button>`
const submit=t=>'<button class="btn green">'+t+'</button>'
let user,googleId,jobs=[],apps=[],slide=0,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,search='',cat='',hours='',tab=0,chatId,after,credential,timeout
const route=()=>location.hash.slice(1)||'Inicio'
const pages=['Inicio','Ofertas','Solicitudes','Perfil']
const posters=[25,24,26,27],titles=['Busca trabajo fácil','Explota tus habilidades','Busca empleo en tu zona','Encuentra oportunidades']
const poster=i=>`<img src="/promocion/IMG-20261027-WA00${posters[i]}.jpg" alt="${titles[i]}">`
const avatar=f=>f?'<img class="avatar" src="'+esc(f)+'" alt="">':''
function notify(msg){
 const el=modal.open?$('#error'):$('#notice')
 el.textContent=msg;clearTimeout(timeout);timeout=setTimeout(()=>el.textContent='',4500)
}
async function api(path,data,method=data?'POST':'GET'){
 const res=await fetch('/api/'+path,{method,headers:{'Content-Type':'application/json','X-Chamba':'1'},body:data?JSON.stringify(data):undefined})
 const value=await res.json()
 if(!res.ok){if(res.status===401&&user){user=null;apps=[];chatId=null;modal.close();head();home();auth()}throw Error(value.error)}
 return value
}
function show(html,cls=''){
 chatId=null
 modal.className=cls
 modal.innerHTML=btn('','close','x','close')+html+'<p id="error" role="alert"></p>'
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
modal.onclose=()=>{chatId=null}
function go(page){modal.close();if(route()===page)render();else location.hash=page}
function head(){
 $('header').innerHTML=`<div class="wrap row"><a class="brand" href="#Inicio"><img src="/logodentro.png" alt="">Chamba<span>Ya!</span></a><nav>${pages.map((p,i)=>`<a href="#${p}" class="${route()===p?'active':''}">${icon(['house','briefcase-business','clipboard-list','circle-user-round'][i])}${p}</a>`).join('')}</nav><div class="actions">${user?'':btn('Ingresar','login','log-in','login')}${btn('Publicar oferta','new','plus')}</div></div>`
}
function home(offersError=''){
 main.innerHTML=`<div class="hero"><div class="wrap hero-layout"><div class="hero-copy"><h1>¡Tu próxima<br><span>chamba</span> está aquí!</h1><p>Chamba Ya conecta a personas con oportunidades de trabajo en Bolivia. Encuentra una oferta o publica la tuya.</p><form id="search" class="search card">${icon('search')}<input aria-label="Buscar trabajo" name="q" placeholder="Puesto, empresa o categoría"><button class="btn">Buscar ${icon('arrow-right')}</button></form></div><div class="phone-column"><div class="phone" aria-label="Carrusel de imágenes"><div class="phone-camera"></div><div class="phone-screen"><div class="track"></div></div><div class="phone-home"></div></div><div class="carousel-controls"><button type="button" class="carousel-arrow" data-act="prev" aria-label="Imagen anterior">${icon('chevron-left')}</button><button type="button" class="carousel-arrow" data-act="next" aria-label="Siguiente imagen">${icon('chevron-right')}</button></div></div></div></div>
 <div class="wrap home-profiles"><aside class="profiles card"><h2>${icon('users')}Elige tu perfil</h2><div class="faces">${['Kimbin','Aby'].map(n=>`<button class="card" data-act="face:${n.toLowerCase()}"><img src="/perfil/${n.toLowerCase()}.png" alt=""><b>${n}</b></button>`).join('')}</div>${btn(user?'Mi perfil':'Crear mi perfil',user?'profile':'register','user-plus')}</aside></div>
 <section class="home-map-section"><div class="wrap"><div class="row"><h2>Ofertas en La Paz</h2>${btn('Mi ubicación','locate','locate-fixed')}</div><div id="home-map"></div></div></section>
 <section class="wrap home-offers"><div class="row"><h2>Últimas ofertas</h2><a href="#Ofertas">Ver todas ${icon('arrow-right')}</a></div><div id="results"></div></section>`
 carousel();if(offersError)$('#results').innerHTML='<p class="empty" role="alert">'+esc(offersError)+'</p>';else results(jobs.slice(0,4),true);mapView('home-map',jobs)
}
function carousel(step=0){
 slide=(slide+step+4)%4
 $('.track').innerHTML='<button class="poster card" data-act="poster:'+slide+'">'+poster(slide)+'</button>'
}
setInterval(()=>{if($('.track')&&!paused&&!modal.open&&!document.hidden&&!$('.phone-column').matches(':focus-within, :hover'))carousel(1)},4500)
const categories=['Cajero','Cocinero','Guardia','Supervisor','Diseñador','Profesional','Otros','Mesero','Secretario']
const schedules=['Tiempo completo','Medio tiempo','Temporal']
const select=(name,list,v,first)=>`<select aria-label="${first}" name="${name}"><option value="">${first}</option>${list.map(x=>'<option '+(x===v?'selected':'')+'>'+x+'</option>').join('')}</select>`
function results(list,showPhotos=false){
 $('#results').innerHTML=list.map(({id,data:d,owner})=>`<article class="card box">${showPhotos&&d.foto?'<img class="offer-photo" src="'+esc(d.foto)+'" alt="Imagen de la oferta: '+esc(d.puesto)+'" loading="lazy">':''}<div class="row"><div>${showPhotos?'':avatar(d.foto)}<h3>${esc(d.puesto)}</h3>${esc(d.empresa)} · ${esc(d.categoria)} · ${esc(d.jornada)} ${d.salario?' · Bs '+esc(d.salario):''}</div>${btn('Ver oferta','detail:'+id,'arrow-right')}</div><p>${esc(d.descripcion.slice(0,150))}</p>${icon('map-pin')} ${esc(d.direccion)} ${user&&owner===user.id?' · Tu oferta':''}</article>`).join('')||'<p class="empty">'+(jobs.length?'Sin resultados. Prueba otros filtros.':'Todavía no hay ofertas. Publica la primera oportunidad.')+'</p>'
}
function offers(){
 main.innerHTML=`<section class="wrap"><h2>${route()}</h2><form class="filters" id="filters"><input name="q" aria-label="Buscar" placeholder="Puesto o empresa" value="${esc(search)}">${select('cat',categories,cat,'Categoría')}${select('hours',schedules,hours,'Jornada')}${submit('Buscar')}${btn('Limpiar','clear','x','btn')}</form>${route()==='Mapa'?btn('Mi ubicación','locate','locate-fixed')+'<div id="map"></div>':''}<div id="results"></div></section>`
 const list=jobs.filter(({data:d})=>(!cat||d.categoria===cat)&&(!hours||hours===d.jornada)&&[d.puesto,d.empresa,d.descripcion,d.categoria].join(' ').toLowerCase().includes(search.toLowerCase()))
 results(list)
 if($('#map'))mapView('map',list)
}
const laPazBounds=L.latLngBounds([[-16.70,-68.30],[-16.35,-67.95]])
let map,marker,homeMap
function mapView(id,list=[],d={}){
 const point=[Number(d.lat??-16.5),Number(d.lng??-68.15)]
 map=L.map(id,id==='home-map'?{maxBoundsViscosity:1}:{}).setView(point,13)
 if(id==='home-map'){
 homeMap=map
 map.setMaxBounds(laPazBounds)
 map.setMinZoom(map.getBoundsZoom(laPazBounds))
 map.setView(laPazBounds.getCenter())
 const currentMap=map
 map.on('resize',()=>currentMap.setMinZoom(currentMap.getBoundsZoom(laPazBounds)))
 }
 L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(map)
 if(id==='pick'){
 marker=L.marker(point).addTo(map)
 map.on('click',e=>place(e.latlng))
 }else{
 const located=list.filter(j=>j.data.lat!==null&&j.data.lat!==''&&j.data.lng!==null&&j.data.lng!==''&&Number.isFinite(Number(j.data.lat))&&Number.isFinite(Number(j.data.lng))&&Math.abs(Number(j.data.lat))<=90&&Math.abs(Number(j.data.lng))<=180&&(id!=='home-map'||laPazBounds.contains([+j.data.lat,+j.data.lng])))
 located.forEach(j=>L.marker([+j.data.lat,+j.data.lng]).addTo(map).bindTooltip(esc(j.data.puesto)).on('click',()=>detail(j.id)))
 if(located.length)map.fitBounds(located.map(j=>[+j.data.lat,+j.data.lng]),{maxZoom:15,padding:[25,25]})
 }
}
function place(p){
 if($('#pick')){marker.setLatLng(p);$('#lat').value=p.lat;$('#lng').value=p.lng}
 else L.circleMarker(p).addTo(map)
}
function detail(id){
 const j=jobs.find(j=>j.id===id),d=j.data
 show(`<h2>${esc(d.puesto)}</h2>${d.foto?'<img class="cover" src="'+esc(d.foto)+'">':''}<h3>${esc(d.empresa)}</h3>${esc(d.categoria)} · ${esc(d.jornada)} ${d.salario?' · Bs '+esc(d.salario):''}<p>${esc(d.descripcion)}</p><b>Requisitos</b><p>${esc(d.requisitos)}</p>Publicó ${esc(j.nombre+' '+j.apellido)}<p>${esc(d.direccion)}</p><a class="btn" target="_blank" rel="noopener" href="https://www.openstreetmap.org/?mlat=${+d.lat}&mlon=${+d.lng}">Ver ubicación</a><br><div class="actions">${user&&j.owner===user.id?btn('Editar','edit:'+id):(d.whatsapp?btn('Escribir por WhatsApp','wa:'+id,'message-circle','btn'):'')+btn('Postularse por la aplicación','apply:'+id)}</div>${d.whatsapp&&!(user&&j.owner===user.id)?'<p>WhatsApp no registra una postulación en la aplicación.</p>':''}`)
}
const field=(key,label,d={},type='text',optional=false)=>`<label>${label}${type==='area'?'<textarea maxlength="2000" name="'+key+'" '+(optional?'':'required')+'>'+esc(d[key])+'</textarea>':`<input name="${key}" type="${type}" value="${esc(d[key])}" ${optional?'':'required'} ${type==='tel'?'pattern="[67][0-9]{7}"':''}>`}</label>`
const photo='<label>Foto opcional · requiere Cloudinary<input type="file" name="file" accept="image/png,image/jpeg,image/webp"></label>'
function edit(id){
 const d=jobs.find(j=>j.id===id)?.data||{}
 show(`<h2>${id?'Editar':'Publicar'} oferta</h2><form id="job" data-id="${id||''}">${field('empresa','Empresa',d)+field('puesto','Puesto',d)}<label>Categoría${select('categoria',categories,d.categoria,'Elige categoría')}</label><label>Jornada${select('jornada',schedules,d.jornada,'Elige jornada')}</label>${field('salario','Salario en Bs (opcional)',d,'number',true)+field('descripcion','Descripción',d,'area')+field('requisitos','Requisitos',d,'area')+field('direccion','Dirección',d)}<p>Toca el mapa para fijar la ubicación. Al guardar confirmas el punto.</p>${btn('Mi ubicación','locate','locate-fixed','btn')}<div id="pick"></div><input type="hidden" id="lat" name="lat" value="${d.lat??-16.5}"><input type="hidden" id="lng" name="lng" value="${d.lng??-68.15}"><fieldset class="whatsapp-fields"><legend>Mensaje directo de WhatsApp (opcional)</legend><label>Número de WhatsApp<div class="phone-input"><span>+591</span><input name="whatsapp" type="tel" inputmode="numeric" pattern="[67][0-9]{7}" maxlength="8" placeholder="71234567" value="${esc(d.whatsapp)}"></div></label><label>Mensaje inicial (opcional)<textarea name="saludo" maxlength="500">${esc(d.saludo)}</textarea></label><p>El número se comparte en la oferta. WhatsApp es independiente de las postulaciones de la aplicación.</p></fieldset>${id?'<p>Gestiona la galería desde la aplicación móvil.</p>':photo}${submit('Guardar oferta')}</form>`)
 mapView('pick',[],d)
}
const pass=field('password','Contraseña',{},'password')
function auth(reg=false,face='',email=''){
 if(!email)credential=null
 show(`<div class="auth-layout"><aside class="auth-brand"><img src="/logodentro.png" alt="Logo de Chamba Ya"><div><strong>CHAMBA <span>YA!</span></strong><p>Tu próxima oportunidad comienza aquí.</p></div></aside><div class="auth-content"><h2>${reg?'Crear mi perfil':'¡Bienvenido de nuevo!'}</h2><p class="auth-intro">${reg?'Completa tus datos para crear tu cuenta.':'Ingresa a tu cuenta para encontrar oportunidades.'}</p>${email?'<p class="google-complete">'+esc(email)+'</p>':''}<form id="${reg?'register':'login'}">${reg?personal({foto:face})+field('ci','Carnet de identidad'):''}${email?'':field('email','Correo electrónico',{},'email')+pass}${reg?(!email?'<p>Contraseña de 8 caracteres o más con mayúscula, minúscula y número.</p>':'')+'<details><summary>Términos y privacidad</summary>Usa datos verídicos y publica únicamente empleos legítimos. Guardamos tus datos para gestionar tu cuenta. Tu nombre y las ofertas son públicos al publicar. Al postularte compartes tu perfil y teléfono con el anunciante. Las fotos subidas se alojan en Cloudinary. Los mensajes duran cinco días.</details><label><input required type="checkbox" name="terms"> Acepto los términos y el tratamiento de datos</label>':''}${submit(reg?'Registrarme':'Ingresar')}</form>${!email?`<div class="auth-divider"><span>o continúa con</span></div><div id="google" class="google-button">${googleId?'Cargando Google…':'Acceso con Google no disponible.'}</div>`:''}<div class="auth-switch">${reg?'¿Ya tienes cuenta?':'¿Aún no tienes cuenta?'} ${btn(reg?'Inicia sesión':'Crea tu cuenta',reg?'login':'register','','auth-link')}</div></div></div>`,'auth-dialog')
 if(googleId&&!email){
 const googleBox=$('#google')
 const init=()=>{if(!googleBox.isConnected)return;googleBox.textContent='';window.google.accounts.id.initialize({client_id:googleId,callback:async x=>{try{credential=x.credential;const u=await api('auth/google',{credential});if(u.complete)auth(true,face,u.complete);else signed(u)}catch(e){credential=null;notify(e.message)}}});window.google.accounts.id.renderButton(googleBox,{locale:'es',theme:'outline',size:'large',text:reg?'signup_with':'continue_with'})}
 if(window.google?.accounts?.id)init();else{const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.onload=init;s.onerror=()=>{if(googleBox.isConnected)googleBox.textContent='No se pudo cargar Google. Inténtalo de nuevo.'};document.head.append(s)}
 }
}
function personal(d){
 return field('nombre','Nombre',d)+field('apellido','Apellido',d)+field('telefono','Teléfono +591',d,'tel')+'<div class="actions">'+['/perfil/kimbin.png','/perfil/aby.png',...(d.foto?.startsWith('https')?[d.foto]:[]),...(d.foto?.startsWith('https')?[]:[''])].map(f=>'<label><input type="radio" name="foto" value="'+esc(f)+'" '+((d.foto||'')===f?'checked':'')+'>'+(avatar(f)||'Sin foto')+'</label>').join('')+'</div>'+photo
}
const cvKeys={departamento:'Departamento',descripcion:'Sobre mí',experiencia:'Experiencia laboral',idiomas:'Idiomas',enlaces:'Enlaces'}
function cv(d){
 return avatar(d.foto)+'<h2>'+esc(d.nombre+' '+d.apellido)+'</h2><p>+591 '+esc(d.telefono)+' '+esc(d.email)+'</p>'+Object.entries(cvKeys).map(([k,t])=>d[k]?'<h3>'+t+'</h3><p>'+esc(d[k])+'</p>':'').join('')
}
function profile(){
 main.innerHTML='<section class="wrap">'+cv(user)+'<div class="actions">'+btn('Publicar oferta','new','plus')+btn('Editar perfil','profile')+btn('CV en PDF','cv','download','btn')+btn('Cambiar contraseña','password','','btn')+btn('Salir','logout','','btn')+'</div><br><h2>Mis ofertas</h2><div id="results"></div></section>'
 results(jobs.filter(j=>j.owner===user.id))
}
function requests(){
 const list=apps.filter(a=>tab===0?!a.recibida:a.recibida)
 main.innerHTML='<section class="wrap"><h2>Solicitudes</h2><div class="actions">'+['Enviadas','Recibidas'].map((t,i)=>btn(t,'tab:'+i,'',tab===i?'btn green':'btn')).join('')+'</div><br>'+ (list.map(a=>`<article class="card box"><h3>${esc(a.puesto)}</h3><p>${a.closed?'Finalizada · se eliminará en 24 horas':({accepted:'Aceptada',rejected:'Rechazada',pending:'Pendiente'})[a.status]}</p><div class="actions">${a.perfil?btn('Ver perfil de '+esc(a.perfil.nombre),'candidate:'+a.id,'','btn'):''}${a.status==='pending'&&a.recibida?btn('Aceptar entrevista','accepted:'+a.id)+btn('No continuar','rejected:'+a.id,'','btn'):a.status==='accepted'?btn('Chat','chat:'+a.id):!a.recibida&&a.status==='rejected'?btn('Eliminar','delete:'+a.id):''}</div></article>`).join('')||'<p class="empty">Sin solicitudes en esta sección.</p>')+'</section>'
}
function applicationOffer(a){
 return jobs.find(j=>j.id===a.ofertaId)?.data||{puesto:a.puesto,whatsapp:a.whatsapp,saludo:a.saludo}
}
async function chat(id){
 const a=apps.find(a=>a.id===id)
 const offer=applicationOffer(a)
 show('<h2>'+esc(a.puesto)+'</h2>Los mensajes se eliminan después de cinco días.<div id="history" aria-live="polite">Cargando…</div>'+(a.closed?'Entrevista finalizada. Se eliminará en 24 horas.':'<form id="send">'+field('body','Mensaje')+submit('Enviar')+'</form>'+(a.recibida?btn('Finalizar entrevista','end:'+id):''))+(!a.recibida&&offer.whatsapp?btn('Escribir por WhatsApp','wa-application:'+id,'message-circle','btn'):''))
 chatId=id
 if($('#send'))$('#send').elements.body.maxLength=1000
 await historyLoad()
}
async function historyLoad(){
 const id=chatId,m=await api('applications/'+id+'/messages')
 if(chatId!==id)return
 const h=$('#history')
 if(h.dataset.count!==String(m.at(-1)?.id)+m.length){
 h.innerHTML=m.map(x=>'<p>'+(x.author===user.id?'Tú':'Contacto')+' · '+new Date(x.created).toLocaleString('es-BO',{timeZone:'America/La_Paz'})+'<br>'+esc(x.body)+'</p>').join('')||'Sin mensajes'
 h.dataset.count=String(m.at(-1)?.id)+m.length;h.scrollTop=h.scrollHeight
 }
}
function signed(u){
 credential=null
 if(u.warning)setTimeout(()=>notify(u.warning),200)
 user=u;modal.close();head()
 if(after){const a=after;after=null;action(a)}else render()
}
async function action(value){
 const [op,arg]=value.split(':'),id=['tab','poster'].includes(op)?Number(arg):arg,path='applications/'+id
 if(['new','apply','wa','profile'].includes(op)&&!user){after=op==='new'?'new':'detail:'+id;return auth()}
 switch(op){
 case 'close':modal.close();after=null;break
 case 'prev':paused=true;carousel(-1);break
 case 'next':paused=true;carousel(1);break
 case 'poster':show(poster(id).replace('<img','<img class="large"'));break
 case 'face':if(!user)return auth(true,'/perfil/'+arg+'.png');return editProfile({...user,foto:'/perfil/'+arg+'.png'})
 case 'register':return auth(true)
 case 'login':return auth()
 case 'logout':await api('logout',{});user=null;apps=[];go('Inicio');break
 case 'profile':editProfile(user);break
 case 'cv':show(cv(user)+btn('Imprimir / guardar como PDF','print'));break
 case 'print':window.print();break
 case 'password':show('<h2>Cambiar contraseña</h2><form id="password">'+field('actual','Contraseña actual',{},'password')+pass+submit('Guardar')+'</form>');break
 case 'new':edit();break
 case 'edit':edit(id);break
 case 'clear':search=cat=hours='';offers();break
 case 'detail':detail(id);break
 case 'locate':navigator.geolocation.getCurrentPosition(p=>{const pos={lat:p.coords.latitude,lng:p.coords.longitude};if(!modal.open&&$('#home-map')){if(!laPazBounds.contains(pos))return notify('Tu ubicación está fuera de la zona de La Paz mostrada en el mapa.');map=homeMap}map.setView(pos,16);place(pos)},()=>notify('Sin acceso a ubicación. Puedes usar el mapa manualmente.'));break
 case 'apply':await api('offers/'+id+'/applications',{});tab=0;go('Solicitudes');notify('Postulación enviada');break
 case 'wa':case 'wa-application':{
 if(!user)throw Error('Inicia sesión para escribir por WhatsApp')
 const a=op==='wa-application'?apps.find(a=>a.id===id&&!a.recibida):null
 const d=op==='wa'?jobs.find(j=>j.id===id)?.data:a&&applicationOffer(a)
 if(!d||!/^[67]\d{7}$/.test(d.whatsapp||''))throw Error('El número de WhatsApp no está disponible')
 const msg='Hola, mi nombre es '+user.nombre+' '+user.apellido+'. Vi la oferta para '+d.puesto+' en CHAMBA YA y me interesa postularme. Agradecería recibir más información. Muchas gracias.'+(d.saludo?' '+d.saludo:'')
 const win=window.open('about:blank','_blank')
 if(win){win.opener=null;win.location='https://wa.me/591'+d.whatsapp+'?text='+encodeURIComponent(msg)}else notify('No se pudo abrir WhatsApp. Habilita ventanas emergentes.')
 break}
 case 'tab':tab=id;requests();break
 case 'candidate':show(cv(apps.find(a=>a.id===id).perfil));break
 case 'chat':await chat(id);break
 case 'end':case 'delete':case 'accepted':case 'rejected':
 if(!confirm('¿Confirmas esta acción?'))return
 if(op==='delete')await api(path,null,'DELETE')
 else if(op==='end')await api(path+'/close-interview',{})
 else await api(path+'/status',{status:op},'PATCH')
 modal.close();await render()
 }
}
function editProfile(p){
 show('<h2>Editar perfil</h2><form id="personal">'+personal(p)+Object.entries(cvKeys).map(([k,t])=>field(k,t,p,'area',true)).join('')+submit('Guardar cambios')+'</form>')
}
document.onclick=e=>{
 const b=e.target.closest('[data-act]')
 if(b)action(b.dataset.act).catch(e=>notify(e.message))
}
document.onsubmit=async e=>{
 e.preventDefault()
 const f=e.target,d=Object.fromEntries(new FormData(f)),id=f.dataset.id
 try{
 if(d.file?.size){
 if(d.file.size>3000000)throw Error('Máximo 3 MB')
 d.foto=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(d.file)})
 }
 delete d.file
 switch(f.id){
 case 'search':case 'filters':search=d.q.trim();cat=d.cat||'';hours=d.hours||'';go(f.id==='search'?'Ofertas':route());return
 case 'register':case 'login':return signed(await api('auth/'+(credential?'google/register':f.id),{...d,credential}))
 case 'password':await api('users/me/password',d);break
 case 'personal':user=await api('users/me',d,'PATCH');go('Perfil');notify('Perfil actualizado');return
 case 'job':
 if(d.saludo.trim()&&!d.whatsapp.trim())throw Error('Indica un número de WhatsApp para agregar un mensaje inicial')
 if(id&&!d.foto)d.foto=jobs.find(j=>j.id===id).data.foto
 const saved=await api('offers'+(id?'/'+id:''),d,id?'PATCH':'POST')
 search=cat=hours='';go('Ofertas');notify(saved.warning||'Oferta guardada');return
 case 'send':await api('applications/'+chatId+'/messages',d);f.reset();await historyLoad();return
 }
 modal.close();notify('Cambios guardados')
 }catch(e){notify(e.message)}
}
async function render(){
 head()
 const page=route()
 if(['Perfil','Solicitudes'].includes(page)&&!user){main.innerHTML='<section class="wrap"><p>Inicia sesión para ver '+(page==='Solicitudes'?'tus solicitudes':'tu perfil')+'.</p></section>';auth();return}
 try{
 jobs=await api('offers')
 if(page!==route())return
 if(page==='Perfil')profile()
 else if(page==='Solicitudes'){apps=await api('applications');if(route()===page)requests()}
 else if(page==='Ofertas')offers()
 else home()
 }catch(e){
 console.error('No se pudo cargar la información:',e)
 if(page!==route())return
 if(page==='Inicio'){jobs=[];home('No se pudieron cargar las ofertas. Intenta de nuevo más tarde.')}
 else main.innerHTML='<section class="wrap">No se pudo cargar la información. Recarga la página.</section>'
 }
}
window.onhashchange=()=>{modal.close();after=null;render();window.scrollTo(0,0)}
try{
 const state=await api('auth/me')
 user=state.user;googleId=state.google
 await render()
 if(user)apps=await api('applications')
}catch(e){console.error('No se pudo conectar con el servidor:',e);head();jobs=[];home('No se pudieron cargar las ofertas. Intenta de nuevo más tarde.');notify('No hay conexión con el servidor')}
setInterval(async()=>{
 if(!user||document.hidden)return
 try{
 const fresh=await api('applications')
 if(chatId&&fresh.some(a=>a.id===chatId))await historyLoad()
 if(JSON.stringify(fresh)!==JSON.stringify(apps)){
 apps=fresh
 if(route()==='Solicitudes')requests()
 if(chatId){
 if(!apps.some(a=>a.id===chatId))modal.close()
 else if(apps.find(a=>a.id===chatId).closed&&$('#send'))await chat(chatId)
 else await historyLoad()
 }else notify('Hay novedades en tus solicitudes o mensajes')
 }
 }catch(e){notify(e.message)}
},6000)


