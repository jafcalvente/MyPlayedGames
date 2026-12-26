# MyPlayedGames

Registro personal y privado de juegos de **PlayStation** y **Switch**, pensado para usarse tanto desde el móvil (Google Pixel) como desde el Mac.

- **Repositorio:** https://github.com/jafcalvente/MyPlayedGames
- **App publicada (GitHub Pages):** https://jafcalvente.github.io/MyPlayedGames/

## Características

- **Solo lo necesario:** título, plataforma (`PlayStation` o `Switch`), estado (`Jugando`, `Terminado`, `En pausa`, `Abandonado`), fecha aproximada (año y mes opcional), puntuación (`1–5`), notas/recuerdos y **carátula opcional** (autocompletado de títulos y carátulas vía la API gratuita de Wikipedia, URL manual o subida de imagen con compresión automática a WebP ligero).
- **Privada con tu cuenta de Google (Firebase Spark gratuito):** sesión persistente en móvil y escritorio y sincronización en tiempo real en Cloud Firestore con reglas de seguridad restringidas **exclusivamente a tu Gmail**.
- **Modo local inmediato + copia JSON:** funciona sin configurar nada desde el primer minuto en el navegador y permite exportar/importar copias de seguridad en JSON.
- **Bilingüe (`ES | EN`):** arranca en español con selector en la cabecera persistido en `localStorage`.
- **Tema claro / oscuro / sistema:** sigue automáticamente la preferencia del sistema y permite fijarla desde **Ajustes → Apariencia**.
- **Instalable en el móvil (PWA):** desde Chrome en el Pixel puedes pulsar *Añadir a pantalla de inicio / Instalar*.

## Configuración gratuita de Firebase (5 minutos, sin tarjeta)

1. Crea un proyecto en [Firebase Console](https://console.firebase.google.com/) (plan **Spark** gratuito, no requiere tarjeta).
2. Ve a **Authentication → Sign-in method** y activa **Google**.
3. En **Authentication → Settings → Authorized domains**, añade:
   ```text
   jafcalvente.github.io
   ```
   *(El dominio `localhost` ya viene autorizado por defecto).*
4. Ve a **Firestore Database → Create database** (modo producción) y en la pestaña **Rules** pega estas reglas cambiando el correo por tu Gmail:
   ```javascript
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /users/{userId}/games/{gameId} {
         allow read, write: if request.auth != null
           && request.auth.uid == userId
           && request.auth.token.email == "tu-correo@gmail.com"
           && request.auth.token.email_verified == true;
       }
     }
   }
   ```
5. Ve a **Project settings → General → Tus apps (`</>`)**, registra una app web y copia el objeto `firebaseConfig`.
6. Elige una de las dos formas de conectarlo:
   - **Opción A (rápida):** en la propia web, abre **Ajustes → Cuenta y Firebase**, pega el `firebaseConfig` y pulsa **Guardar y conectar**.
   - **Opción B (automática en todos tus dispositivos):** en GitHub → **Settings → Secrets and variables → Actions → Variables**, añade:
     - `VITE_FIREBASE_API_KEY`
     - `VITE_FIREBASE_AUTH_DOMAIN`
     - `VITE_FIREBASE_PROJECT_ID`
     - `VITE_FIREBASE_APP_ID`
     - *(opcionales)* `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`

     Después vuelve a lanzar el workflow en la pestaña **Actions** y tanto el Mac como el Pixel cargarán la configuración de Firebase automáticamente.

*(Las credenciales web de Firebase son públicas por diseño; la privacidad real la garantizan las reglas de Firestore de tu Gmail).*

## Desarrollo local

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # Vitest unit & component tests
npm run build    # TypeScript check + production build in ./dist
```

---

## English summary

**MyPlayedGames** is a minimal, static, bilingual (`ES | EN`) web app for tracking **PlayStation** and **Switch** games with optional cover images (URL or client-side compressed WebP upload), ratings, dates, and notes. It runs out of the box in local mode with JSON backup/restore and connects to a free Firebase Spark project (persistent Google Sign-In + Firestore restricted to a single verified email) for private cross-device sync.
