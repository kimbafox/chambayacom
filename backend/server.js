import express from 'express'
import cookies from 'cookie-parser'
import {rateLimit} from 'express-rate-limit'
import sharp from 'sharp'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'
import path from 'node:path'
const env=process.env, port=Number(env.PORT||3146)
const base=new URL(env.API_BASE_URL||'https://chamba-ya-production.up.railway.app')
if(base.protocol!=='https:'&&!(env.NODE_ENV==='test'&&base.hostname==='127.0.0.1'))throw Error('Se requiere HTTPS')
const railway=!!env.RAILWAY_ENVIRONMENT_ID||!!env.RAILWAY_PUBLIC_DOMAIN
const secure=railway||env.NODE_ENV==='production'
const google=env.GOOGLE_CLIENT_ID||env.GOOGLE_WEB_CLIENT_ID||''
const web=fileURLToPath(new URL('../frontend/',import.meta.url))
const root=path.resolve(path.dirname(createRequire(import.meta.url).resolve('express')),'..')
const app=express()
if(railway)app.set('trust proxy',1)
app.get('/health',(_q,r)=>r.json({ok:true}))
const cookie={secure,httpOnly:true,sameSite:'lax',path:'/api'}
const fail=(status,message)=>{throw Object.assign(Error(message),{publicMessage:message,status})}
const id=s=>{if(!/^[a-f\d-]{36}$/i.test(s))fail(400,'Identificador incorrecto');return s}
const profile=u=>({id:id(u.id),nombre:u.firstName,apellido:u.lastName,email:u.email,telefono:u.phone,
 descripcion:u.description||'',experiencia:u.experience||'',departamento:u.department||'',idiomas:u.languages||'',enlaces:u.webLink||'',foto:u.photoUrls?.[0]||u.profilePhotoUrl||''})
const categories={CAJERO:'Cajero',COCINERO:'Cocinero',GUARDIA:'Guardia',SUPERVISOR:'Supervisor',DISENADOR:'Diseñador',PROFESIONAL:'Profesional',OTROS:'Otros',MESERO:'Mesero',SECRETARIO:'Secretario'}
const hours={TIEMPO_COMPLETO:'Tiempo completo',MEDIO_TIEMPO:'Medio tiempo',TEMPORAL:'Temporal'}
const key=(obj,v)=>Object.keys(obj).find(k=>obj[k]===v)
function offer(o){
 return {id:id(o.id),owner:o.publisher?.id,nombre:o.publisher?.firstName||'',apellido:o.publisher?.lastName||'',data:{
 empresa:o.company,puesto:o.position,categoria:categories[o.category]||o.category,jornada:hours[o.jobType]||o.jobType,salario:o.salary??'',descripcion:o.description,requisitos:o.requirements,direccion:o.address,lat:Number(o.latitude),lng:Number(o.longitude),foto:o.imageUrl||'',whatsapp:o.whatsappNumber||'',saludo:o.whatsappMessage||''}}
}
app.disable('x-powered-by')
app.use((q,r,next)=>{r.set('X-Content-Type-Options','nosniff').set('X-Frame-Options','DENY');next()})
app.use(express.static(web))
for(const [name,dir] of Object.entries({leaflet:'leaflet/dist',icons:'lucide-static/icons',fonts:'@fontsource'}))app.use('/'+name,express.static(path.join(root,dir)))
const api=express.Router()
app.use('/api',api)
api.use(rateLimit({windowMs:60000,limit:120,message:{error:'Espera un minuto'}}),cookies(),(q,r,next)=>{
 r.set('Cache-Control','no-store')
 const origins=secure||env.ORIGIN?[env.ORIGIN?.replace(/\/$/,''),env.RAILWAY_PUBLIC_DOMAIN&&'https://'+env.RAILWAY_PUBLIC_DOMAIN].filter(Boolean):['http://127.0.0.1:'+port,'http://localhost:'+port]
 if(q.method!=='GET'&&(q.get('X-Chamba')!=='1'||!origins.includes(q.get('origin'))))fail(403,'Origen no permitido')
 let token=q.cookies.chamba
 q.setToken=t=>{token=t;r.cookie('chamba',t,{...cookie,maxAge:604800000})}
 q.call=async(route,method='GET',body)=>{
 const multipart=body instanceof FormData
 const headers= multipart?{}:{'Content-Type':'application/json'}
 if(token&&!route.startsWith('/auth/login')&&!route.startsWith('/auth/google')&&route!='/auth/register')headers.Authorization='Bearer '+token
 const res=await fetch(new URL(route,base),{method,headers,redirect:'error',signal:AbortSignal.timeout(25000),body:multipart?body:JSON.stringify(body)})
 const result=await res.json().catch(()=>null)
 if(!res.ok){
 if(res.status===401&&!route.startsWith('/auth/login'))r.clearCookie('chamba',cookie)
 fail(res.status,result?.message||(res.status===404&&method==='DELETE'&&/^\/offers\/[^/]+$/.test(route)?'La API no admite eliminar ofertas. Actualiza y despliega la API.':'La API no pudo completar la solicitud'))
 }
 if(!result&&res.status!==204)fail(502,'Respuesta inesperada del servidor móvil')
 return result
 }
 next()
},express.json({limit:'5mb'}))
api.get('/auth/me',async(q,r)=>{
 let user=null
 if(q.cookies.chamba)try{user=profile((await q.call('/auth/me')).user)}catch(e){if(e.status!==401)throw e}
 r.json({user,google})
})
api.post('/logout',(q,r)=>r.clearCookie('chamba',cookie).json(true))
async function upload(q,src){
 if(!src||src.startsWith('https://'))return
 let bytes
 if(['/perfil/aby.png','/perfil/kimbin.png'].includes(src))bytes=await readFile(path.join(web,src))
 else if(/^data:image\/(png|jpeg|webp);base64,/.test(src))bytes=Buffer.from(src.split(',')[1],'base64')
 if(!bytes||bytes.length>3000000)fail(400,'Foto inválida o mayor a 3 MB')
 const jpg=await sharp(bytes,{limitInputPixels:20000000}).rotate().resize(1080,1080,{fit:'inside'}).jpeg().toBuffer().catch(()=>fail(400,'No se pudo leer la imagen'))
 const form=new FormData()
 form.append('image',new Blob([jpg],{type:'image/jpeg'}),'foto.jpg')
 return (await q.call('/uploads/images','POST',form)).imageUrl
}
async function savePhoto(q,u){
 const image=await upload(q,q.body.foto)
 if(!image)return u
 const imageUrls=[image,...(u.photoUrls||[]).slice(1)]
 return (await q.call('/users/me/photos','PUT',{imageUrls})).user
}
api.post(['/auth/login','/auth/register','/auth/google','/auth/google/register'],rateLimit({windowMs:60000,limit:10,message:{error:'Espera un minuto'}}),async(q,r)=>{
 const b=q.body,reg=q.path.endsWith('register'),isGoogle=q.path.includes('google')
 if(reg&&b.terms!=='on')fail(400,'Acepta los términos')
 const data=isGoogle?{idToken:b.credential}:{email:b.email,password:b.password}
 if(reg)Object.assign(data,{firstName:b.nombre,lastName:b.apellido,identityCard:b.ci,phone:b.telefono})
 let session
 try{session=await q.call(q.path,'POST',data)}catch(e){
 if(q.path==='/auth/google'&&e.status===404&&/registro/i.test(e.message))return r.json({complete:'Completa tu cuenta de Google'})
 throw e
 }
 if(!session.accessToken||!session.user)fail(502,'No se recibió una sesión válida')
 q.setToken(session.accessToken)
 let u=session.user
 if(reg&&b.foto)try{u=await savePhoto(q,u)}catch{return r.json({...profile(u),warning:'Cuenta creada. No se guardó la foto, vuelve a intentarlo en Perfil.'})}
 r.json(profile(u))
})
api.patch('/users/me',async(q,r)=>{
 const b=q.body,u=(await q.call('/auth/me')).user
 const data={firstName:b.nombre,lastName:b.apellido,phone:b.telefono,email:u.email,bio:u.bio||'',age:u.age,gender:u.gender,cellNumber:u.cellNumber,reference:u.reference,profilePhotoUrl:u.profilePhotoUrl,description:b.descripcion,experience:b.experiencia,department:b.departamento,languages:b.idiomas,webLink:b.enlaces}
 await q.call('/users/me','PATCH',data)
 try{await savePhoto(q,u)}catch{fail(422,'Perfil actualizado, pero no se guardó la foto.')}
 r.json(profile((await q.call('/auth/me')).user))
})
api.post('/users/me/password',async(q,r)=>r.json(await q.call(q.path,'POST',{currentPassword:q.body.actual,newPassword:q.body.password})))
api.get('/offers',async(q,r)=>r.json((await q.call('/offers')).offers.map(offer)))
async function publish(q,r){
 const b=q.body,category=key(categories,b.categoria),jobType=key(hours,b.jornada)
 if(!category||!jobType)fail(400,'Selecciona categoría y jornada')
 if((b.whatsapp!=null&&typeof b.whatsapp!=='string')||(b.saludo!=null&&typeof b.saludo!=='string'))fail(400,'Datos de WhatsApp inválidos')
 const whatsapp=(b.whatsapp||'').trim(),saludo=(b.saludo||'').trim()
 if(whatsapp&&!/^[67]\d{7}$/.test(whatsapp))fail(400,'El número de WhatsApp debe tener ocho dígitos y comenzar con 6 o 7')
 if(saludo.length>500)fail(400,'El mensaje inicial de WhatsApp no puede superar 500 caracteres')
 if(saludo&&!whatsapp)fail(400,'Indica un número de WhatsApp para agregar un mensaje inicial')
 const route=q.params.id?'/offers/'+id(q.params.id):'/offers'
 if(q.params.id&&b.foto?.startsWith('data:'))fail(400,'Edita las fotos existentes desde la app para conservar la galería.')
 const image=await upload(q,b.foto)
 const {offer:o}=await q.call(route,q.method,{company:b.empresa,position:b.puesto,category,jobType,salary:b.salario||null,description:b.descripcion,requirements:b.requisitos,address:b.direccion,latitude:Number(b.lat),longitude:Number(b.lng),whatsappNumber:whatsapp,whatsappMessage:saludo})
 let warning
 if(image)try{await q.call('/offers/'+id(o.id)+'/images','PUT',{imageUrls:[image]})}catch{warning='Oferta publicada sin foto. Puedes agregarla desde la app.'}
 r.json({id:o.id,warning})
}
api.post('/offers',publish)
api.patch('/offers/:id',publish)
api.delete('/offers/:id',async(q,r)=>{await q.call('/offers/'+id(q.params.id),'DELETE');r.json(true)})
api.post('/offers/:id/applications',async(q,r)=>{await q.call('/offers/'+id(q.params.id)+'/applications','POST',{});r.json(true)})
api.get('/applications',async(q,r)=>{
 const [sent,received]=await Promise.all(['sent','received'].map(scope=>q.call('/applications?scope='+scope)))
 r.json([{list:sent.applications,recibida:false},{list:received.applications,recibida:true}].flatMap(({list,recibida})=>list.map(a=>({id:id(a.id),recibida,perfil:recibida&&a.applicant?profile(a.applicant):null,status:a.status,closed:a.interviewClosedAt,puesto:a.offer.position,ofertaId:a.offer.id,whatsapp:a.offer.whatsappNumber||'',saludo:a.offer.whatsappMessage||''}))))
})
api.get('/applications/:id/messages',async(q,r)=>{
 const {messages}=await q.call('/applications/'+id(q.params.id)+'/messages')
 r.json(messages.map(m=>({author:m.senderId,created:m.createdAt,body:m.body,id:m.id})))
})
for(const [method,suffix] of [['patch','/status'],['post','/messages'],['post','/close-interview'],['delete','']]){
 api[method]('/applications/:id'+suffix,async(q,r)=>{
 await q.call('/applications/'+id(q.params.id)+suffix,q.method,q.body)
 r.json(true)
 })
}
app.use((e,q,r,next)=>r.status(e.status||502).json({error:e.publicMessage||'No se pudo conectar con CHAMBA YA. Intenta de nuevo.'}))
export const server=app.listen(port,secure?'0.0.0.0':'127.0.0.1',()=>console.log('CHAMBA YA · puerto '+server.address().port))


