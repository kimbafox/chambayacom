# CHAMBA YA · Web conectada a la app móvil

El navegador usa /api en el mismo dominio. El servidor de backend/server.js adapta los formularios a la API de la app, que administra cuentas, ofertas, fotos, solicitudes y entrevistas. No ejecuta SQL ni crea tablas. No requiere DATABASE_URL, JWT_SECRET, credenciales de Cloudinary o secretos OAuth. No migra las cuentas locales del prototipo. Registrar, postularse o guardar desde la web afecta a la plataforma real.

## Railway

1. Descomprime el ZIP y conserva backend y frontend al mismo nivel. Usa un servicio web NUEVO en el proyecto Railway de la API. Conserva la API móvil existente. Sube ambos directorios a la raíz del repositorio del servicio web.
2. Deja Root Directory en la raíz. Antes del despliegue configura las variables en el servicio web. Usa el constructor Dockerfile con RAILWAY_DOCKERFILE_PATH=backend/Dockerfile y contexto raíz. El Dockerfile instala las dependencias y arranca Node. No se necesitan comandos de compilación ni inicio adicionales.
3. Añade API_BASE_URL=https://chamba-ya-production.up.railway.app o usa una referencia HTTPS al dominio público del servicio API. Ejemplo si se llama API
   API_BASE_URL=https://${{API.RAILWAY_PUBLIC_DOMAIN}}
4. Para Google, referencia el ID de cliente web aceptado por el servidor móvil. Si el servicio se llama API usa
   GOOGLE_CLIENT_ID=${{API.GOOGLE_CLIENT_ID}}
   Sustituye API por el nombre exacto del servicio. Si el ID está en una variable compartida, usa la referencia de Railway correspondiente. Se admite también GOOGLE_WEB_CLIENT_ID. Sin ID, las ventanas de ingreso y registro indican que Google no está disponible. El navegador necesita el ID público. Nunca uses el secreto OAuth en esa variable.
5. Genera un dominio HTTPS para la web. PORT y RAILWAY_PUBLIC_DOMAIN se leen del entorno. No fijes PORT manualmente en Railway. Para un dominio personalizado define ORIGIN con su URL HTTPS sin ruta. En Google Cloud añade el origen HTTPS de la web a los orígenes JavaScript autorizados del cliente web. Para pruebas locales de Google usa http://localhost:3146 como origen autorizado.
6. Despliega y revisa /health para comprobar el proceso. Abre /api/offers para verificar la conexión pública. Comprueba el acceso con una cuenta autorizada. Los cambios del móvil se ven al volver a la sección o recargar. Las solicitudes y el chat abierto se consultan cada seis segundos con la pestaña visible.

## Uso local

Instala Node 22.12 o posterior y Chrome para las pruebas. Abre una terminal dentro de backend y ejecuta

    npm ci
    npm run build
    npm test
    npm start

Abre http://127.0.0.1:3146/ y mantén la terminal abierta. Para personalizar variables copia .env.example a .env en backend. El servidor usa la URL pública predeterminada de lib/api_client.dart. La sesión dura hasta siete días en una cookie HttpOnly, Secure en producción. Cerrar sesión elimina la cookie del navegador. No compartas .env.

## Postulaciones y WhatsApp

Al publicar o editar una oferta se puede agregar un número boliviano de ocho dígitos y un mensaje opcional de hasta 500 caracteres. El número se comparte en la oferta. Para quitarlo, deja ambos campos vacíos. WhatsApp es independiente: abrirlo no crea una postulación ni desactiva las postulaciones en la aplicación.

Las solicitudes están en **Solicitudes → Enviadas** y **Recibidas**. Al aceptar una solicitud, ambas personas pueden abrir el chat desde su sección. La persona postulante también puede abrir el WhatsApp del anunciante desde el chat si la oferta lo proporciona. Los mensajes se eliminan después de cinco días mediante la limpieza de la API; el anunciante puede finalizar la entrevista y esta queda programada para eliminarse después de 24 horas.

## Alcance

Las pruebas usan un servidor temporal en memoria y Chrome. Comprueban protección de origen, sesión, inicio del registro de Google, traducción de ofertas con UUID, solicitudes, mensajes, detalle y carrusel móvil. Las escrituras en producción, subida a Cloudinary y acceso real con Google requieren validación con una cuenta autorizada. Se verificó la lectura de ofertas reales sin modificar registros. No se ha desplegado este servicio en Railway.

El CV usa los campos disponibles en la API y la impresión a PDF. Formación y habilidades independientes quedan pendientes de rutas móviles. Fotos nuevas se suben por la API. Para conservar galerías existentes, gestiona las fotos de ofertas ya publicadas desde el móvil. Se mantiene la foto del perfil al editar otros datos. Las sesiones de la aplicación y la web son independientes y comparten la misma cuenta.
