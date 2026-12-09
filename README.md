# Cámara de calorías

Página web que toma una foto de la comida y estima sus calorías con Google Gemini.

## Publicar
1. Crea tu API key gratis en https://aistudio.google.com/apikey
2. En GitHub crea un repositorio y sube estos archivos, manteniendo la carpeta `api`.
3. En https://vercel.com elige **Add New > Project** e importa el repositorio.
4. En **Environment Variables** agrega `GEMINI_API_KEY` con tu clave.
5. Pulsa **Deploy** y abre el enlace en el celular.

Nunca escribas la clave dentro del código ni la subas a GitHub.

## Cómo funciona
Cámara -> `index.html` reduce la foto -> `api/analyze.js` (Vercel) -> Gemini
-> alimentos, gramos y valores por 100 g -> la página calcula las calorías.

## Limitaciones
- El peso se estima desde una sola foto, así que el total puede tener un error importante.
- En el plan gratuito Google puede usar las fotos para mejorar sus productos.
