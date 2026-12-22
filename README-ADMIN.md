# Panel de administración · Excess Móvil Disco

Agrega a tu sitio actual un panel en `/admin` para editar paquetes, fotos, hacer cotizaciones, llevar pagos y calendario.

## Archivos nuevos / cambiados
- `admin/index.html`, `admin/admin.css`, `admin/admin.js` → el panel
- `public.js` → el sitio público lee paquetes, fotos y WhatsApp desde Firestore
- `firebase-config.js` → tu configuración de Firebase (hay que llenarla)
- `firestore.rules` → reglas de seguridad
- `index.html`, `script.js` → ajustes pequeños (ids, precios del WhatsApp corregidos, un solo número, comilla sobrante)
- Si Firebase falla o no hay datos, el sitio muestra el contenido estático de siempre.

## Pasos (una sola vez, ~10 min)
1. https://console.firebase.google.com → proyecto nuevo (o el que ya usas).
2. **Authentication → Sign-in method → Google → Activar.**
3. **Authentication → Settings → Authorized domains:** agrega tu dominio de Vercel (ej. `excess-movil-disco.vercel.app`) y el dominio propio si tienes.
4. **Firestore Database → Crear base de datos** (modo producción).
5. **Firestore → Reglas:** pega el contenido de `firestore.rules` y publica. Si tu socio también va a entrar, agrega su correo en esa lista **y** en `ADMIN_EMAILS` de `firebase-config.js`.
6. **Configuración del proyecto → Tus apps → Web (</>)** → copia `firebaseConfig` en `firebase-config.js`.
7. Sube todo a GitHub; Vercel despliega solo.
8. Entra a `tu-sitio/admin`, inicia con Google y:
   - **Paquetes web → Importar los 4 paquetes actuales.**
   - **Galería → Importar las 5 fotos actuales** (o sube nuevas).
   - **Ajustes →** revisa el WhatsApp, emisores (Rodrigo / Alexia), artículos y condiciones.

## Precios y zona
- **Paquetes web → "Subir o bajar todos los precios"**: pones % o monto fijo, redondeo (Q50, Q25…), ves la vista previa y aplicas; luego **Publicar cambios**. Cada paquete también se puede editar uno por uno.
- **Ajustes → Aviso de zona**: texto que sale bajo los paquetes ("fuera de la capital el costo puede variar…"). Vacío = se oculta.
- El formulario del sitio pregunta la **zona del evento** y viaja en el mensaje de WhatsApp.
- En la cotización hay una casilla **"Evento fuera de la capital"** que agrega la nota de traslado al PDF.
- Si publicas desde otro equipo o editas `data/site.json` a mano, el panel detecta la versión más nueva al entrar y la carga (si no tienes cambios sin publicar).

## Notas
- **Fotos:** se reducen a ~1280 px y se guardan dentro de Firestore (no requieren Firebase Storage ni plan de pago). Sirve para decenas de fotos; si algún día son cientos, conviene migrar a Storage/Cloudinary.
- **Seguridad:** la clave de `firebaseConfig` es pública por diseño. Lo que protege los datos son las reglas: el público solo lee paquetes, galería y `config/sitio`; cotizaciones, pagos y ajustes internos son solo para los correos admin.
- **Número de WhatsApp:** el sitio usaba 4056-4500 en los botones y 5309-1066 en el formulario. Ahora todo usa el número de *Ajustes* (por defecto 4056-4500). Cámbialo ahí si el del formulario era el correcto.
- Cotizaciones: numeración `EXC-0001…`, estados borrador/enviada/confirmada/rechazada/cancelada, aviso si confirmas una fecha que ya está ocupada, PDF A4 con el nombre y teléfono de quien emite.
- El panel lleva `noindex`, pero no está enlazado desde el sitio; entra escribiendo la ruta.

## Diseño del sitio público (diciembre 2026)
- `escenario.js` arma el escenario 3D leyendo la lista "Incluye" de cada paquete. Pon la cantidad al inicio de la línea: `4 Bocinas JBL`, `2 Mini cabezas móviles`.
- Palabras que reconoce: bocina, sub/subwoofer, lámpara o luces, cabeza móvil, cristal/ball, trusa, stand, TV/pantalla, humo, micrófono. Lo demás sale en la lista y en la tabla, pero no se dibuja.
- `public.js` dibuja paquetes, tabla y galería desde `data/site.json`. `script.js` tiene el formulario, el visor de fotos y la música. `assets/` guarda tipografías, three.js, ícono y la imagen que sale al compartir el enlace.
- La música se genera en el navegador; no usa canciones de terceros.
- Si el equipo no soporta 3D, se muestra una foto real en la portada.
- Los precios se cambian solo en el panel.
