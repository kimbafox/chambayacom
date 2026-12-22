const $=s=>document.querySelector(s),main=$('main'),modal=$('dialog')
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const icon=i=>i?'<img class="ico" alt="" src="/icons/'+i+'.svg">':''
const btn=(label,act,i='',cls='btn green')=>`<button type="button" class="${cls}" data-act="${act}" aria-label="${label||i}">${icon(i)}${label}</button>`
const submit=t=>'<button class="btn green">'+t+'</button>'
let user,googleId,jobs=[],apps=[],slide=0,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,search='',cat='',hours='',tab=0,chatId,after,credential,timeout,registrationFace='',googleCompletion='',profileFace=''
const route=()=>location.hash.slice(1)||'Inicio'
const pages=['Inicio','Ofertas','Solicitudes','Perfil']
const posters=[25,24,26,27],titles=['Busca trabajo fácil','Explota tus habilidades','Busca empleo en tu zona','Encuentra oportunidades']
const poster=i=>`<img src="/promocion/IMG-20261027-WA00${posters[i]}.jpg" alt="${titles[i]}">`
const avatar=f=>f?'<img class="avatar" src="'+esc(f)+'" alt="">':''
function notify(msg,global=false){
 const el=global?$('#notice'):modal.open?modal.querySelector('#error'):$('#page-error')||$('#notice')
 el.textContent=msg;clearTimeout(timeout);timeout=setTimeout(()=>el.textContent='',4500)
}
async function api(path,data,method=data?'POST':'GET'){
 const res=await fetch('/api/'+path,{method,headers:{'Content-Type':'application/json','X-Chamba':'1'},body:data?JSON.stringify(data):undefined})
 const value=await res.json()
 if(!res.ok){if(res.status===401&&user){user=null;apps=[];chatId=null;after='route:'+route();go('Ingresar')}throw Error(value.error)}
 return value
}
function showPage(html,back='Inicio',cls=''){
 if(modal.open)modal.close()
 main.innerHTML=`<section class="wrap workspace-page ${cls}"><a class="back-link" href="#${esc(back)}">${icon('arrow-left')} Volver</a>${html}<p id="page-error" role="alert"></p></section>`
}
function go(page){if(modal.open)modal.close();if(route()===page)render();else location.hash=page}
function head(){
 const active={Oferta:'Ofertas',Publicar:'Ofertas',EditarOferta:'Perfil',EditarPerfil:'Perfil',Contrasena:'Perfil',CV:'Perfil',Chat:'Solicitudes',Candidato:'Solicitudes'}[route().split('/')[0]]||route()
 $('header').innerHTML=`<div class="wrap row"><a class="brand" href="#Inicio"><img src="/logodentro.png" alt="">Chamba<span>Ya!</span></a><nav>${pages.map((p,i)=>`<a href="#${p}" class="${active===p?'active':''}">${icon(['house','briefcase-business','clipboard-list','circle-user-round'][i])}${p}</a>`).join('')}</nav><div class="actions">${user?'':btn('Ingresar','login','log-in','login')}${btn('Publicar oferta','new','plus')}</div></div>`
}
function home(offersError=''){
 main.innerHTML=`<div class="hero"><div class="wrap hero-layout"><div class="hero-copy"><span class="hero-kicker">${icon('sparkles')} Conectamos talento y oportunidades</span><h1>¡Tu próxima<br><span>chamba</span> está aquí!</h1><p>Encuentra oportunidades cerca de ti o comparte una oferta para encontrar a la persona indicada.</p><form id="search" class="search card">${icon('search')}<input aria-label="Buscar trabajo" name="q" placeholder="Puesto, empresa o categoría"><button class="btn">Buscar ${icon('arrow-right')}</button></form><div class="hero-links"><a href="#Ofertas">${icon('briefcase-business')} Explorar ofertas</a>${btn('Publicar trabajo','new','plus','hero-publish')}</div><div class="hero-benefits"><span>${icon('map-pin')} Ofertas en tu zona</span><span>${icon('users')} Conecta con personas</span></div></div><div class="phone-column"><div class="phone" aria-label="Carrusel de imágenes"><div class="phone-camera"></div><div class="phone-screen"><div class="track"></div></div><div class="phone-home"></div></div><div class="carousel-controls"><button type="button" class="carousel-arrow" data-act="prev" aria-label="Imagen anterior">${icon('chevron-left')}</button><span>Conoce Chamba Ya</span><button type="button" class="carousel-arrow" data-act="next" aria-label="Siguiente imagen">${icon('chevron-right')}</button></div></div></div></div>
 ${user?'':`<div class="wrap home-profiles"><aside class="profiles card"><h2>${icon('users')}Elige tu perfil</h2><div class="faces">${['Kimbin','Aby'].map(n=>`<button class="card" data-act="face:${n.toLowerCase()}"><img src="/perfil/${n.toLowerCase()}.png" alt=""><b>${n}</b></button>`).join('')}</div>${btn('Crear mi perfil','register','user-plus')}</aside></div>`}
 <section class="home-map-section"><div class="wrap"><div class="row"><div><span class="eyebrow">Descubre oportunidades cerca de ti</span><h2>Ofertas en La Paz</h2><p class="map-intro">Selecciona un maletín para conocer más sobre el trabajo.</p></div>${btn('Mi ubicación','locate','locate-fixed')}</div><div id="home-map" aria-label="Mapa de ofertas de trabajo en La Paz"></div></div></section>
 <section class="wrap home-offers"><div class="row"><h2>Últimas ofertas</h2><a href="#Ofertas">Ver todas ${icon('arrow-right')}</a></div><div id="results"></div></section>`
 carousel();if(offersError)$('#results').innerHTML='<p class="empty" role="alert">'+esc(offersError)+'</p>';else results(jobs.slice(0,4));mapView('home-map',jobs)
}
function carousel(step=0){
 slide=(slide+step+4)%4
 $('.track').innerHTML='<div class="poster">'+poster(slide)+'</div>'
}
setInterval(()=>{if($('.track')&&!paused&&!modal.open&&!document.hidden&&!$('.phone-column').matches(':focus-within, :hover'))carousel(1)},4500)
const categories=['Cajero','Cocinero','Guardia','Supervisor','Diseñador','Profesional','Otros','Mesero','Secretario']
const schedules=['Tiempo completo','Medio tiempo','Temporal']
const select=(name,list,v,first)=>`<select aria-label="${first}" name="${name}"><option value="">${first}</option>${list.map(x=>'<option '+(x===v?'selected':'')+'>'+x+'</option>').join('')}</select>`
const offerImage=(d,cls)=>`<img class="${cls}" src="${esc(d.foto||'/offer-placeholder.svg')}" alt="${d.foto?'Imagen de la oferta: '+esc(d.puesto):'Imagen predeterminada de oferta'}" loading="lazy">`
function results(list){
 $('#results').innerHTML=list.map(({id,data:d,owner})=>`<article class="card offer-card">${offerImage(d,'offer-photo')}<div class="offer-content"><div class="offer-heading"><div><span class="eyebrow">${esc(d.empresa)}</span><h3>${esc(d.puesto)}</h3></div>${user&&owner===user.id?'<span class="tag">Tu oferta</span>':''}</div><div class="tags"><span class="tag">${esc(d.categoria)}</span><span class="tag">${esc(d.jornada)}</span>${d.salario?'<span class="tag">Bs '+esc(d.salario)+'</span>':''}</div><p>${esc((d.descripcion||'').slice(0,150))}</p><p class="muted location">${icon('map-pin')} ${esc(d.direccion)}</p><div class="actions">${btn('Ver oferta','detail:'+id,'arrow-right','btn')}${user&&owner===user.id?btn('Editar','edit:'+id,'pencil','btn')+btn('Eliminar','retire:'+id,'trash-2','btn danger'):''}</div></div></article>`).join('')||'<p class="empty">'+(jobs.length?'Sin resultados. Prueba otros filtros.':'Todavía no hay ofertas. Publica la primera oportunidad.')+'</p>'
}
function offers(){
 main.innerHTML=`<section class="wrap workspace-page"><div class="page-heading"><span class="eyebrow">Encuentra tu próxima oportunidad</span><h2>Ofertas de trabajo</h2><p>Explora las vacantes y encuentra una que se ajuste a ti.</p></div><form class="filters card box" id="filters"><input name="q" aria-label="Buscar" placeholder="Puesto o empresa" value="${esc(search)}">${select('cat',categories,cat,'Categoría')}${select('hours',schedules,hours,'Jornada')}${submit('Buscar')}${btn('Limpiar','clear','x','btn')}</form><div id="results"></div></section>`
 const list=jobs.filter(({data:d})=>(!cat||d.categoria===cat)&&(!hours||hours===d.jornada)&&[d.puesto,d.empresa,d.descripcion,d.categoria].join(' ').toLowerCase().includes(search.toLowerCase()))
 results(list)
}
const laPazBounds=L.latLngBounds([[-16.70,-68.30],[-16.35,-67.95]])
let map,marker,homeMap
function mapOfferCard({id,data:d}){
 const card=document.createElement('article')
 card.className='map-offer-card'
 card.innerHTML=`<div class="map-offer-summary">${offerImage(d,'map-offer-image')}<div><span class="map-offer-label">Oferta de trabajo</span><h3>${esc(d.puesto)}</h3><p class="map-offer-company">${esc(d.empresa)}</p></div></div><div class="map-offer-body"><div class="map-offer-tags">${d.jornada?'<span>'+esc(d.jornada)+'</span>':''}${d.salario?'<span>Bs '+esc(d.salario)+'</span>':''}</div>${d.descripcion?'<p class="map-offer-description">'+esc(d.descripcion)+'</p>':''}${d.direccion?'<p class="map-offer-location">'+icon('map-pin')+'<span>'+esc(d.direccion)+'</span></p>':''}<button type="button" class="map-offer-button">Ver oferta ${icon('arrow-right')}</button></div>`
 card.querySelector('button').addEventListener('click',()=>go('Oferta/'+id))
 return card
}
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
 const jobIcon=L.divIcon({className:'job-map-marker',html:icon('briefcase-business'),iconSize:[44,44],iconAnchor:[22,22],popupAnchor:[0,-25]})
 located.forEach(j=>{
  const jobMarker=L.marker([+j.data.lat,+j.data.lng],{icon:jobIcon,title:'Ver oferta: '+j.data.puesto})
  jobMarker.on('add',()=>jobMarker.getElement().setAttribute('aria-label','Ver oferta: '+j.data.puesto))
  jobMarker.bindPopup(()=>mapOfferCard(j),{className:'job-map-popup',maxWidth:260,autoPanPadding:[18,18]}).addTo(map)
 })
 if(located.length)map.fitBounds(located.map(j=>[+j.data.lat,+j.data.lng]),{maxZoom:15,padding:[25,25]})
 }
}
function place(p){
 if($('#pick')){marker.setLatLng(p);$('#lat').value=p.lat;$('#lng').value=p.lng}
 else L.circleMarker(p).addTo(map)
}
function detail(id){
 const j=jobs.find(j=>j.id===id),d=j.data
 const own=user&&j.owner===user.id
 showPage(`<article class="card detail-card"><div class="detail-header"><span class="eyebrow">${esc(d.empresa)}</span><h2>${esc(d.puesto)}</h2><div class="tags"><span class="tag">${esc(d.categoria)}</span><span class="tag">${esc(d.jornada)}</span>${d.salario?'<span class="tag">Bs '+esc(d.salario)+'</span>':''}</div></div>${offerImage(d,'detail-photo')}<div class="detail-body"><h3>Sobre el trabajo</h3><p>${esc(d.descripcion)}</p><h3>Requisitos</h3><p>${esc(d.requisitos)}</p><h3>Ubicación</h3><p>${esc(d.direccion)}</p><a class="text-link" target="_blank" rel="noopener" href="https://www.openstreetmap.org/?mlat=${+d.lat}&mlon=${+d.lng}">${icon('map-pin')} Ver ubicación</a><p class="muted">Publicó ${esc(j.nombre+' '+j.apellido)}</p><div class="actions">${own?btn('Editar','edit:'+id,'pencil','btn')+btn('Eliminar publicación','retire:'+id,'trash-2','btn danger'):(d.whatsapp?btn('Escribir por WhatsApp','wa:'+id,'message-circle','btn'):'')+btn('Postularse por la aplicación','apply:'+id)}</div>${d.whatsapp&&!own?'<p class="muted">WhatsApp no registra una postulación en la aplicación.</p>':''}</div></article>`,'Ofertas','detail-page')
}
const field=(key,label,d={},type='text',optional=false)=>`<label>${label}${type==='area'?'<textarea maxlength="2000" name="'+key+'" '+(optional?'':'required')+'>'+esc(d[key])+'</textarea>':`<input name="${key}" type="${type}" value="${esc(d[key])}" ${optional?'':'required'} ${type==='tel'?'pattern="[67][0-9]{7}"':''}>`}</label>`
const photo='<label>Foto opcional · requiere Cloudinary<input type="file" name="file" accept="image/png,image/jpeg,image/webp"></label>'
function edit(id){
 const d=jobs.find(j=>j.id===id)?.data||{}
 showPage(`<div class="page-heading"><span class="eyebrow">Conecta con talento</span><h2>${id?'Editar oferta':'Publicar una oferta'}</h2><p>Cuéntanos sobre el trabajo y conecta con la persona indicada.</p></div><div class="job-form-layout"><form class="card form-panel job-form" id="job" data-id="${id||''}"><section class="job-form-section"><div class="job-section-heading"><span>01</span><div><h3>Información del trabajo</h3><p>Describe la oportunidad de forma clara.</p></div></div><div class="form-grid">${field('empresa','Empresa o negocio',d)+field('puesto','Puesto',d)}<label>Categoría${select('categoria',categories,d.categoria,'Elige categoría')}</label><label>Jornada${select('jornada',schedules,d.jornada,'Elige jornada')}</label>${field('salario','Salario en Bs (opcional)',d,'number',true)}</div>${field('descripcion','Descripción',d,'area')+field('requisitos','Requisitos',d,'area')}</section><section class="job-form-section"><div class="job-section-heading"><span>02</span><div><h3>Ubicación</h3><p>Ayuda a las personas a encontrar tu oferta en el mapa.</p></div></div>${field('direccion','Dirección',d)}<p class="muted">Toca el mapa para fijar la ubicación.</p>${btn('Mi ubicación','locate','locate-fixed','btn')}<div id="pick"></div><input type="hidden" id="lat" name="lat" value="${d.lat??-16.5}"><input type="hidden" id="lng" name="lng" value="${d.lng??-68.15}"></section><section class="job-form-section"><div class="job-section-heading"><span>03</span><div><h3>Contacto e imagen</h3><p>Agrega información opcional para tu publicación.</p></div></div><fieldset class="whatsapp-fields"><legend>WhatsApp (opcional)</legend><label>Número de WhatsApp<div class="phone-input"><span>+591</span><input name="whatsapp" type="tel" inputmode="numeric" pattern="[67][0-9]{7}" maxlength="8" placeholder="71234567" value="${esc(d.whatsapp)}"></div></label><label>Mensaje inicial (opcional)<textarea name="saludo" maxlength="500">${esc(d.saludo)}</textarea></label><p>El número se comparte en la oferta. WhatsApp es independiente de las postulaciones de la aplicación.</p></fieldset>${id?'<p>Gestiona la galería desde la aplicación móvil.</p>':photo}</section><div class="form-actions"><a class="btn" href="#${id?'Oferta/'+id:'Perfil'}">Cancelar</a>${submit('Guardar oferta')}</div></form><aside class="job-tips card"><img src="/kimbinlogo.png" alt=""><span class="eyebrow">Un buen comienzo</span><h3>¡Encuentra a tu equipo!</h3><p>Comparte los detalles que ayudarán a las personas a conocer mejor tu oferta.</p><ul><li>Indica las tareas y requisitos.</li><li>Marca la ubicación en el mapa.</li><li>Revisa tus datos antes de guardar.</li></ul></aside></div>`,id?'Oferta/'+id:'Perfil','form-page')
 mapView('pick',[],d)
}
const pass=field('password','Contraseña',{},'password')
function auth(reg=false,face='',email=''){
 if(!email)credential=null
 showPage(`<div class="auth-layout card"><aside class="auth-brand"><img src="/logodentro.png" alt="Logo de Chamba Ya"><div><strong>CHAMBA <span>YA!</span></strong><p>Tu próxima oportunidad comienza aquí.</p></div></aside><div class="auth-content"><h2>${reg?'Crear mi perfil':'¡Bienvenido de nuevo!'}</h2><p class="auth-intro">${reg?'Completa tus datos para crear tu cuenta.':'Ingresa a tu cuenta para encontrar oportunidades.'}</p>${email?'<p class="google-complete">'+esc(email)+'</p>':''}<form id="${reg?'register':'login'}">${reg?personal({foto:face})+field('ci','Carnet de identidad'):''}${email?'':field('email','Correo electrónico',{},'email')+pass}${reg?(!email?'<p>Contraseña de 8 caracteres o más con mayúscula, minúscula y número.</p>':'')+'<details><summary>Términos y privacidad</summary>Usa datos verídicos y publica únicamente empleos legítimos. Guardamos tus datos para gestionar tu cuenta. Tu nombre y las ofertas son públicos al publicar. Al postularte compartes tu perfil y teléfono con el anunciante. Las fotos subidas se alojan en Cloudinary. Los mensajes duran cinco días.</details><label><input required type="checkbox" name="terms"> Acepto los términos y el tratamiento de datos</label>':''}${submit(reg?'Registrarme':'Ingresar')}</form>${!email?`<div class="auth-divider"><span>o continúa con</span></div><div id="google" class="google-button">${googleId?'Cargando Google…':'Acceso con Google no disponible.'}</div>`:''}<div class="auth-switch">${reg?'¿Ya tienes cuenta?':'¿Aún no tienes cuenta?'} ${btn(reg?'Inicia sesión':'Crea tu cuenta',reg?'login':'register','','auth-link')}</div></div></div>`,'Inicio','auth-page')
 if(googleId&&!email){
 const googleBox=$('#google')
 const init=()=>{if(!googleBox.isConnected)return;googleBox.textContent='';window.google.accounts.id.initialize({client_id:googleId,callback:async x=>{try{credential=x.credential;const u=await api('auth/google',{credential});if(u.complete){googleCompletion=u.complete;go('RegistroGoogle')}else signed(u)}catch(e){credential=null;notify(e.message)}}});window.google.accounts.id.renderButton(googleBox,{locale:'es',theme:'outline',size:'large',text:reg?'signup_with':'continue_with'})}
 if(window.google?.accounts?.id)init();else{const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.onload=init;s.onerror=()=>{if(googleBox.isConnected)googleBox.textContent='No se pudo cargar Google. Inténtalo de nuevo.'};document.head.append(s)}
 }
}
function personal(d){
 return field('nombre','Nombre',d)+field('apellido','Apellido',d)+field('telefono','Teléfono +591',d,'tel')+'<div class="actions">'+['/perfil/kimbin.png','/perfil/aby.png',...(d.foto?.startsWith('https')?[d.foto]:[]),...(d.foto?.startsWith('https')?[]:[''])].map(f=>'<label><input type="radio" name="foto" value="'+esc(f)+'" '+((d.foto||'')===f?'checked':'')+'>'+(avatar(f)||'Sin foto')+'</label>').join('')+'</div>'+photo
}
const cvKeys={departamento:'Departamento',descripcion:'Sobre mí',experiencia:'Experiencia laboral',idiomas:'Idiomas',enlaces:'Enlaces'}
function cv(d){
 const contact=[d.telefono?'+591 '+d.telefono:'',d.email,d.departamento].filter(Boolean)
 return `<article class="cv-document"><div class="cv-header"><div class="cv-identity">${d.foto?'<img class="cv-photo" src="'+esc(d.foto)+'" alt="">':icon('circle-user-round')}<div><span class="cv-kicker">Perfil profesional</span><h2>${esc(d.nombre+' '+d.apellido)}</h2><p>${contact.map(esc).join(' · ')}</p></div></div></div><div class="cv-body">${Object.entries(cvKeys).filter(([k])=>k!=='departamento'&&d[k]).map(([k,t])=>'<section class="cv-section"><h3>'+t+'</h3><p>'+esc(d[k])+'</p></section>').join('')||'<p class="muted">Agrega información a tu perfil para completar tu CV.</p>'}</div></article>`
}
function profile(){
 main.innerHTML='<section class="wrap workspace-page"><div class="page-heading"><span class="eyebrow">Tu espacio en Chamba Ya</span><h2>Mi perfil</h2><p>Actualiza tu información y administra tus publicaciones.</p></div><div class="profile-layout"><div>'+cv(user)+'</div><aside class="card profile-actions"><h3>Tu cuenta</h3>'+btn('Editar mi perfil','profile','pencil','btn')+btn('Ver mi CV','cv','file-text','btn')+btn('Publicar oferta','new','plus')+btn('Cambiar contraseña','password','','btn')+btn('Cerrar sesión','logout','','btn')+'</aside></div><div class="section-heading"><div><span class="eyebrow">Administra tus publicaciones</span><h2>Mis ofertas</h2></div>'+btn('Publicar oferta','new','plus')+'</div><div id="results"></div></section>'
 results(jobs.filter(j=>j.owner===user.id))
}
function requests(){
 const list=apps.filter(a=>tab===0?!a.recibida:a.recibida)
 main.innerHTML='<section class="wrap workspace-page"><div class="page-heading"><span class="eyebrow">Mantente al día</span><h2>Mis solicitudes</h2><p>Revisa tus postulaciones y conversaciones de entrevista.</p></div><div class="request-tabs">'+['Enviadas','Recibidas'].map((t,i)=>btn(t,'tab:'+i,'',tab===i?'btn green':'btn')).join('')+'</div><div class="request-list">'+ (list.map(a=>`<article class="card request-card"><div class="request-info"><span class="eyebrow">${a.recibida?'Postulación recibida':'Postulación enviada'}</span><h3>${esc(a.puesto)}</h3>${a.perfil?'<p>'+esc((a.perfil.nombre||'')+' '+(a.perfil.apellido||''))+'</p>':''}<span class="status status-${esc(a.status)}">${a.closed?'Finalizada · se eliminará en 24 horas':({accepted:'Aceptada',rejected:'Rechazada',pending:'Pendiente'})[a.status]||'Estado desconocido'}</span></div><div class="actions">${a.perfil?btn('Ver perfil','candidate:'+a.id,'','btn'):''}${a.status==='pending'&&a.recibida?btn('Aceptar entrevista','accepted:'+a.id)+btn('No continuar','rejected:'+a.id,'','btn'):a.status==='accepted'?btn('Abrir chat','chat:'+a.id,'message-circle'):!a.recibida&&a.status==='pending'?btn('Cancelar postulación','cancel:'+a.id,'x','btn danger'):!a.recibida&&a.status==='rejected'?btn('Eliminar','delete:'+a.id,'','btn'):''}</div></article>`).join('')||'<p class="empty">Sin solicitudes en esta sección.</p>')+'</div></section>'
}
function applicationOffer(a){
 return jobs.find(j=>j.id===a.ofertaId)?.data||{puesto:a.puesto,whatsapp:a.whatsapp,saludo:a.saludo}
}
async function chat(id){
 const a=apps.find(a=>a.id===id)
 const offer=applicationOffer(a)
 showPage('<div class="page-heading"><span class="eyebrow">Entrevista</span><h2>'+esc(a.puesto)+'</h2><p>Los mensajes se eliminan después de cinco días.</p></div><div class="card form-panel chat-panel"><div id="history" aria-live="polite">Cargando…</div>'+(a.closed?'<p>Entrevista finalizada. Se eliminará en 24 horas.</p>':'<form id="send">'+field('body','Mensaje')+submit('Enviar')+'</form>'+(a.recibida?btn('Finalizar entrevista','end:'+id,'','btn'):''))+(!a.recibida&&offer.whatsapp?btn('Escribir por WhatsApp','wa-application:'+id,'message-circle','btn'):'')+'</div>','Solicitudes','chat-page')
 chatId=id
 if($('#send'))$('#send').elements.body.maxLength=1000
 await historyLoad()
}
async function historyLoad(){
 const id=chatId,m=await api('applications/'+id+'/messages')
 if(chatId!==id||route()!=='Chat/'+id)return
 const h=$('#history')
 if(h.dataset.count!==String(m.at(-1)?.id)+m.length){
 h.innerHTML=m.map(x=>'<p>'+(x.author===user.id?'Tú':'Contacto')+' · '+new Date(x.created).toLocaleString('es-BO',{timeZone:'America/La_Paz'})+'<br>'+esc(x.body)+'</p>').join('')||'Sin mensajes'
 h.dataset.count=String(m.at(-1)?.id)+m.length;h.scrollTop=h.scrollHeight
 }
}
function signed(u){
 credential=null
 if(u.warning)setTimeout(()=>notify(u.warning),200)
 user=u;head()
 if(after){const a=after;after=null;if(a.startsWith('route:'))go(a.slice(6));else action(a)}else go('Perfil')
}
async function action(value){
 const [op,arg]=value.split(':'),id=op==='tab'?Number(arg):arg,path='applications/'+id
 if(['new','apply','wa','profile'].includes(op)&&!user){after=op==='new'?'new':op==='profile'?'route:Perfil':'detail:'+id;return go('Ingresar')}
 switch(op){
 case 'close':modal.close();after=null;break
 case 'prev':paused=true;carousel(-1);break
 case 'next':paused=true;carousel(1);break
 case 'face':if(!user){registrationFace='/perfil/'+arg+'.png';return go('Registro')}profileFace='/perfil/'+arg+'.png';return go('EditarPerfil')
 case 'register':return go('Registro')
 case 'login':return go('Ingresar')
 case 'logout':await api('logout',{});user=null;apps=[];go('Inicio');break
 case 'profile':profileFace='';go('EditarPerfil');break
 case 'cv':go('CV');break
 case 'print':window.print();break
 case 'password':go('Contrasena');break
 case 'new':go('Publicar');break
 case 'edit':go('EditarOferta/'+id);break
 case 'retire':
 if(!confirm('¿Eliminar esta publicación definitivamente? También se eliminarán sus postulaciones, chats e imágenes asociadas. Esta acción no se puede deshacer.'))return
 await api('offers/'+id,null,'DELETE');go('Perfil');notify('Publicación eliminada.',true);break
 case 'clear':search=cat=hours='';offers();break
 case 'detail':go('Oferta/'+id);break
 case 'locate':navigator.geolocation.getCurrentPosition(p=>{const pos={lat:p.coords.latitude,lng:p.coords.longitude};if(!modal.open&&$('#home-map')){if(!laPazBounds.contains(pos))return notify('Tu ubicación está fuera de la zona de La Paz mostrada en el mapa.');map=homeMap}map.setView(pos,16);place(pos)},()=>notify('Sin acceso a ubicación. Puedes usar el mapa manualmente.'));break
 case 'apply':await api('offers/'+id+'/applications',{});tab=0;go('Solicitudes');notify('Postulación enviada',true);break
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
 case 'candidate':go('Candidato/'+id);break
 case 'chat':go('Chat/'+id);break
 case 'end':case 'delete':case 'cancel':case 'accepted':case 'rejected':
 if(!confirm(op==='cancel'?'¿Cancelar esta postulación pendiente? Podrás postularte nuevamente más adelante.':'¿Confirmas esta acción?'))return
 if(op==='delete'||op==='cancel')await api(path,null,'DELETE')
 else if(op==='end')await api(path+'/close-interview',{})
 else await api(path+'/status',{status:op},'PATCH')
 go('Solicitudes')
 if(op==='cancel')notify('Postulación cancelada.',true)
 }
}
function editProfile(p){
 showPage(`<div class="page-heading"><span class="eyebrow">Tu información profesional</span><h2>Editar perfil y CV</h2><p>Estos datos aparecerán en tu perfil y en tu CV.</p></div><form class="card form-panel" id="personal"><h3>Datos personales</h3>${personal(p)}<h3>Información para tu CV</h3><label>Departamento<input name="departamento" maxlength="80" placeholder="Ej. La Paz" value="${esc(p.departamento)}"></label><label>Sobre mí<textarea name="descripcion" maxlength="1500" placeholder="Cuenta quién eres y qué tipo de trabajo buscas.">${esc(p.descripcion)}</textarea></label><label>Experiencia laboral<textarea name="experiencia" maxlength="1000" placeholder="Incluye tus puestos, empresas, fechas y responsabilidades.">${esc(p.experiencia)}</textarea></label><label>Idiomas<input name="idiomas" maxlength="255" placeholder="Ej. Español, inglés básico" value="${esc(p.idiomas)}"></label><label>Enlaces<input name="enlaces" maxlength="255" placeholder="Ej. portafolio o perfil profesional" value="${esc(p.enlaces)}"></label><div class="form-actions"><a class="btn" href="#Perfil">Cancelar</a>${submit('Guardar cambios')}</div></form>`,'Perfil','form-page')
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
 case 'personal':user=await api('users/me',d,'PATCH');go('Perfil');notify('Perfil actualizado',true);return
 case 'job':
 if(d.saludo.trim()&&!d.whatsapp.trim())throw Error('Indica un número de WhatsApp para agregar un mensaje inicial')
 if(id&&!d.foto)d.foto=jobs.find(j=>j.id===id).data.foto
 const saved=await api('offers'+(id?'/'+id:''),d,id?'PATCH':'POST')
 search=cat=hours='';go(id?'Perfil':'Ofertas');notify(saved.warning||'Oferta guardada',true);return
 case 'send':await api('applications/'+chatId+'/messages',d);f.reset();await historyLoad();return
 }
 go('Perfil');notify('Cambios guardados',true)
 }catch(e){notify(e.message)}
}
async function render(){
 head()
 const page=route()
 const [kind,id]=page.split('/')
 if(['Perfil','Solicitudes','Publicar','EditarOferta','EditarPerfil','Contrasena','CV','Chat','Candidato'].includes(kind)&&!user){after='route:'+page;go('Ingresar');return}
 if(kind==='Ingresar'||kind==='Registro'){auth(kind==='Registro',registrationFace);return}
 if(kind==='RegistroGoogle'){
 if(!credential||!googleCompletion){go('Registro');notify('Vuelve a iniciar el registro con Google.',true);return}
 auth(true,registrationFace,googleCompletion);return
 }
 if(kind==='EditarPerfil'){editProfile({...user,foto:profileFace||user.foto});return}
 if(kind==='Contrasena'){showPage('<div class="page-heading"><span class="eyebrow">Seguridad</span><h2>Cambiar contraseña</h2></div><form class="card form-panel" id="password">'+field('actual','Contraseña actual',{},'password')+pass+'<div class="form-actions"><a class="btn" href="#Perfil">Cancelar</a>'+submit('Guardar')+'</div></form>','Perfil','form-page');return}
 if(kind==='CV'){showPage('<div class="page-heading print-controls"><span class="eyebrow">Tu presentación profesional</span><h2>Mi CV</h2><p>Revisa tu información y guárdala como PDF desde la opción de impresión.</p><div class="actions">'+btn('Editar información','profile','pencil','btn')+btn('Imprimir / guardar como PDF','print','download')+'</div></div>'+cv(user),'Perfil','cv-page');return}
 try{
 jobs=await api('offers')
 if(page!==route())return
 if(['Solicitudes','Chat','Candidato'].includes(kind)){apps=await api('applications');if(page!==route())return}
 if(kind==='Perfil')profile()
 else if(kind==='Solicitudes')requests()
 else if(kind==='Ofertas')offers()
 else if(kind==='Publicar')edit()
 else if(kind==='Oferta'||kind==='EditarOferta'){
 const job=jobs.find(j=>j.id===id)
 if(!job){showPage('<p class="empty">Esta oferta no está disponible.</p>','Ofertas');return}
 if(kind==='EditarOferta'&&job.owner!==user.id){showPage('<p class="empty">No puedes editar esta oferta.</p>','Ofertas');return}
 if(kind==='Oferta')detail(id);else edit(id)
 }
 else if(kind==='Candidato'||kind==='Chat'){
 const a=apps.find(a=>a.id===id)
 if(!a||(kind==='Candidato'&&!a.perfil)||(kind==='Chat'&&a.status!=='accepted')){showPage('<p class="empty">Esta información no está disponible.</p>','Solicitudes');return}
 if(kind==='Candidato')showPage('<div class="page-heading"><span class="eyebrow">Persona postulante</span><h2>Perfil profesional</h2></div>'+cv(a.perfil),'Solicitudes')
 else await chat(id)
 }
 else home()
 }catch(e){
 console.error('No se pudo cargar la información:',e)
 if(page!==route())return
 if(page==='Inicio'){jobs=[];home('No se pudieron cargar las ofertas. Intenta de nuevo más tarde.')}
 else main.innerHTML='<section class="wrap">No se pudo cargar la información. Recarga la página.</section>'
 }
}
window.onhashchange=()=>{
 if(modal.open)modal.close()
 const page=route()
 if(!page.startsWith('Chat/'))chatId=null
 if(!['Ingresar','Registro','RegistroGoogle'].includes(page)){after=null;registrationFace='';googleCompletion='';credential=null}
 else if(page!=='RegistroGoogle'){googleCompletion='';credential=null}
 if(page!=='EditarPerfil')profileFace=''
 render();window.scrollTo(0,0)
}
try{
 const state=await api('auth/me')
 user=state.user;googleId=state.google
 await render()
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
 if(!apps.some(a=>a.id===chatId)){chatId=null;go('Solicitudes');notify('La entrevista ya no está disponible.',true)}
 else if(apps.find(a=>a.id===chatId).closed&&$('#send'))await chat(chatId)
 else await historyLoad()
 }else notify('Hay novedades en tus solicitudes o mensajes')
 }
 }catch(e){notify(e.message)}
},6000)


