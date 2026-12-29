# Wrapped

App para puntuar y reseñar todo lo que hacés. El plan completo está en [PLAN.md](PLAN.md).

## Correr en la compu

```
npm install
npm run dev
```

Abrir http://localhost:3000. Sin Supabase se puede recorrer la app, pero no crear cuentas.

## Conectar Supabase

1. Crear un proyecto en https://supabase.com.
2. En **SQL Editor**, pegar y ejecutar los archivos de `supabase/migrations`, uno por vez y en orden: `0001_perfiles.sql`, `0002_categorias_y_resenas.sql`, `0003_social.sql`, `0004_compartir.sql` y `0005_wrapped.sql`.
3. En **Authentication > URL Configuration**, poner `http://localhost:3000` como Site URL y agregar `http://localhost:3000/auth/confirm**` en Redirect URLs.
4. En **Authentication > Providers > Email**, poner 8 como largo mínimo de contraseña.
5. Copiar `.env.example` como `.env.local` y completar la URL y la clave *publishable* del proyecto. Nunca usar la clave *secret*.
6. Reiniciar `npm run dev`.

## Publicar

Los pasos están en [PUBLICAR.md](PUBLICAR.md). `npm run privacidad` revisa que nadie sin sesión pueda leer ni cambiar datos ajenos en el Supabase configurado.

## Moderación

Los reportes se revisan en Supabase, en **Table Editor > reports**. `target_id` es el id de la reseña, el comentario o el perfil reportado.

## Dónde está cada cosa

- Nombre de la app: `src/config/site.ts`
- Colores: `src/app/globals.css` y `src/config/categories.ts`
- Textos: `messages/es.json`
