# Publicar Wrapped

Hacelo en este orden. Los pasos 1 y 2 dejan la app online; el 3 hace falta para que otras personas puedan registrarse.

## 1. Importar el repo en Vercel

El plan gratuito de Vercel es para uso no comercial.

1. En https://vercel.com/new, elegí el repo de GitHub e importalo. Vercel detecta Next.js solo: no cambies la configuración de compilación.
2. Antes de publicar, en **Environment Variables**, cargá estos dos datos. Los valores están en tu `.env.local`, que no se sube a GitHub:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (la clave *publishable*, nunca la *secret*)

   No copies `NEXT_PUBLIC_SITE_URL` de ahí: apunta a tu compu.
3. Tocá **Deploy**. Al terminar vas a tener una dirección, por ejemplo `https://mi-wrapped.vercel.app`.
4. En **Settings > Environment Variables**, agregá `NEXT_PUBLIC_SITE_URL` con esa dirección, con `https://` y sin barra al final. Se usa en los emails y en los links para compartir.
5. En **Deployments**, abrí el menú del último y elegí **Redeploy** para que tome el cambio.

Después, cada cambio que se sube a la rama `main` se publica solo.

## 2. Avisarle la dirección a Supabase

En **Authentication > URL Configuration**:

- **Site URL:** la dirección de Vercel.
- **Redirect URLs:** agregá `https://TU-DIRECCION/auth/confirm**`. Dejá también la de `localhost` para seguir probando en la compu.

## 3. Emails

El servicio de email incluido en Supabase solo les escribe a las personas de tu equipo de Supabase y permite muy pocos envíos por hora. Hasta cambiarlo, nadie más puede confirmar su cuenta.

1. Creá una cuenta en un servicio de envío, como Brevo o Resend. Lo habitual es usar un dominio propio.
2. En Supabase, **Authentication > SMTP Settings**, activá el SMTP propio y cargá los datos que te da ese servicio.
3. En **Authentication > Email Templates**, reemplazá el contenido de dos plantillas:
   - **Confirm signup:** `supabase/emails/confirmar-cuenta.html`. Asunto: `Confirmá tu cuenta`.
   - **Reset password:** `supabase/emails/cambiar-contrasena.html`. Asunto: `Cambiá tu contraseña`.

   Así los links funcionan aunque el email se abra en otro navegador o en otro dispositivo.
4. En **Authentication > Rate Limits**, revisá los límites. La app ingresa a las personas desde el servidor, así que Supabase puede contar juntos los intentos de todos.

## 4. Antes de invitar gente

- [ ] `npm run privacidad` termina con "Todo bien".
- [ ] Creaste una segunda cuenta y no ve tus categorías privadas.
- [ ] Un link secreto abre en una ventana de incógnito y deja de abrir cuando lo anulás.
- [ ] Recuperar la contraseña funciona.
- [ ] La instalaste en el celu.
- [ ] Leíste `/privacidad`, la completaste con un contacto y te parece correcta. Es una descripción de lo que hace la app, no asesoramiento legal.

## Instalar en el celu

- **Android (Chrome):** menú ⋮ > **Instalar app** o **Agregar a la pantalla principal**.
- **iPhone (Safari):** botón **Compartir** > **Agregar a inicio**.

También se explica en la app, en **Perfil > Editar perfil**.

## Después

- Los reportes se revisan en Supabase, en **Table Editor > reports**. No llega aviso: conviene mirar seguido.
- El plan gratuito de Supabase pausa los proyectos sin actividad y tiene poco espacio para fotos.
