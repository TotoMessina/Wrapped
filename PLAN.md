# Wrapped: plan de la primera versión

App para puntuar y reseñar cualquier cosa en categorías propias, seguir gente y ver resúmenes mensuales y anuales.

## Tecnología
- **Web:** Next.js + TypeScript + Tailwind, instalable en el celu, publicada en Vercel (plan gratuito).
- **Datos, usuarios e imágenes:** Supabase (plan gratuito).
- **Apps nativas:** segunda etapa, con Expo. Reusan la base de datos, los usuarios y las reglas de privacidad; las pantallas se hacen de nuevo.
- **Idioma:** español, con todos los textos en archivos de traducción para sumar inglés.

## Reglas del producto

### Categorías
- Sugeridas: Películas, Series, Juegos, Libros, Música, Restaurantes, Viajes, Recetas. También se crean desde cero.
- Campos propios opcionales, de tipo texto, número, fecha u opciones (ej.: "precio" en Restaurantes).
- Privacidad: **privada**, **solo amigos** (se siguen mutuamente) o **pública**.
- Tres formas de compartir:
  - **Link para ver:** en una categoría privada o de amigos, el dueño puede generar un link secreto y anularlo cuando quiera.
  - **Colaborativa:** el dueño invita a otros a cargar reseñas. Cada uno edita solo las suyas.
  - **Plantilla:** otro copia el nombre y los campos, nunca las reseñas.

### Reseñas
- Obligatorio: nombre, puntaje (de media a 5 estrellas, con medias) y fecha.
- Opcional: texto, hasta 4 imágenes y los campos de la categoría.
- Lo mismo se puede cargar varias veces y cada vez cuenta.
- La privacidad es la de su categoría.
- Las imágenes se comprimen antes de subirse, para cuidar el espacio gratuito.

### Muro
- **Sin sesión:** reseñas públicas recientes, solo lectura. Para dar like, comentar o seguir hay que registrarse.
- **Con sesión:** primero lo de la gente que seguís, en orden cronológico. Al terminar, "Ya estás al día" y siguen reseñas públicas de gente parecida.
- **Gente parecida:** quienes publican en los mismos temas que vos. Cada categoría guarda un tema (el sugerido o el nombre normalizado) para poder compararlas.

### Social
- Seguir libremente, likes, comentarios y notificaciones dentro de la app.
- Reportar contenido y bloquear usuarios: necesario al ser pública, y lo exigen las tiendas de apps.

### Wrapped
- Uno por categoría y uno con todas tus categorías juntas.
- Mensual: el del mes que cerró se abre el día 1. Anual: el 1 de enero. Los anteriores quedan disponibles siempre.
- Cuenta la fecha de la reseña, no la de carga.
- Contenido: cantidad de reseñas, top 5, peor puntaje, promedio, categoría y día más activos, y comparación con el período anterior.
- Formato: historias animadas a pantalla completa, con imagen final vertical para compartir.
- Es personal: solo lo ves vos, salvo que compartas la imagen.

### Cuenta
- Registro con email, contraseña y nombre de usuario; recuperación de contraseña; eliminar cuenta.

## Diseño
- Estructura tipo Instagram: barra inferior (Inicio, Explorar, +, Wrapped, Perfil), tarjetas con foto y perfil con grilla.
- Color: cada categoría tiene el suyo. Las reseñas sin foto usan una tarjeta de color con el nombre y las estrellas.
- Los Wrapped llevan los colores al máximo; el resto usa fondo neutro.

## Etapas
1. **Base:** proyecto, diseño, registro e inicio de sesión, perfil.
2. **Categorías y reseñas:** crear, editar, campos propios, imágenes, privacidad.
3. **Social:** seguir, muro con y sin sesión, likes, comentarios, notificaciones, reportar y bloquear.
4. **Compartir:** links, colaborativas y plantillas.
5. **Wrapped:** cálculos, historias e imagen final.
6. **Publicación:** pruebas de privacidad, instalación en el celu y salida online.

Después de la primera versión: apps nativas, notificaciones push, inglés y buscador que autocompleta.

## Límites de arrancar gratis
- El plan gratuito de Supabase tiene poco espacio para imágenes y pausa los proyectos sin actividad.
- Su envío de emails incluido es solo para pruebas. Para confirmar cuentas y recuperar contraseñas con usuarios reales hace falta un servicio de email, que suele pedir un dominio propio.
- El plan gratuito de Vercel es para uso no comercial.
- Publicar en App Store y Google Play se paga aparte.
- Conviene verificar límites y precios vigentes antes de lanzar.
