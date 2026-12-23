import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * Política de seguridad de contenido (CSP).
 *
 * GitHub Pages no deja configurar cabeceras HTTP, así que va como <meta> en el
 * HTML. Solo se añade al compilar: el servidor de desarrollo de Vite inyecta
 * scripts en línea (recarga en caliente) que esta política bloquearía.
 *
 * - script-src 'self': ningún script en línea ni de otro dominio. Por eso el
 *   título con la fecha se pone desde main.jsx y no desde un <script> en el HTML.
 * - style-src 'unsafe-inline': MUI (Emotion) inserta sus estilos en <style>.
 * - connect-src: solo las APIs que usa la app (luz de REE y carburantes del
 *   Ministerio, en su dirección nueva y en la antigua de reserva). Si algún día se colara un script, no podría
 *   mandar datos a ningún otro sitio.
 * - img-src data: y blob:: iconos embebidos, el favicon con el precio y la
 *   descarga del CSV. www.ign.es: las imágenes del mapa de gasolineras, del
 *   Instituto Geográfico Nacional.
 * - worker-src 'self': el service worker (sw.js) que deja instalar la app y
 *   abrirla sin conexión.
 * frame-ancestors no funciona en <meta>; el clickjacking no se puede cerrar
 * desde GitHub Pages, aunque aquí no hay acciones sensibles.
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://www.ign.es",
  "font-src 'self'",
  "connect-src 'self' https://apidatos.ree.es https://energia.serviciosmin.gob.es https://sedeaplicaciones.minetur.gob.es",
  "manifest-src 'self'",
  "worker-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join('; ')

const contentSecurityPolicy = () => ({
  name: 'content-security-policy',
  apply: 'build',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP },
      injectTo: 'head-prepend',
    },
    {
      tag: 'meta',
      attrs: { name: 'referrer', content: 'strict-origin-when-cross-origin' },
      injectTo: 'head-prepend',
    },
  ],
})

// https://vitejs.dev/config/
export default defineConfig({
  base: '/precioenergia/',
  plugins: [react(), contentSecurityPolicy()],
  build: {
    rollupOptions: {
      output: {
        // React y MUI apenas cambian entre versiones de la web: en su propio
        // archivo, quien vuelve tras un despliegue solo se baja el código nuevo.
        manualChunks: (id) =>
          /node_modules[\\/](react|react-dom|scheduler|@mui|@emotion)[\\/]/.test(id) ? 'vendor' : undefined,
      },
    },
  },
});
