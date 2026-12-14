# MiTV Web
Prototipo estático de un reproductor HLS. Incluye una señal sintética de ocho segundos y un campo para introducir una URL HTTPS autorizada. No incluye canales de GeeSports ni servicios de terceros para sortear restricciones. El sitio no guarda enlaces.
 
## Publicar en GitHub Pages
Sube el contenido de esta carpeta a la raíz del nuevo repositorio. Abre Settings → Pages → Deploy from a branch → main → / (root) → Save. La URL aparece en Settings → Pages cuando termina el despliegue. En GitHub Free, el repositorio de Pages debe ser público; no subas datos privados ni enlaces con credenciales.
 
## Probar
Sirve el directorio por HTTP local (por ejemplo, con python3 -m http.server 8765) o HTTPS en GitHub Pages. Abre el sitio, pulsa **Reproducir prueba** y comprueba imagen y sonido. El botón de pantalla completa pertenece al reproductor nativo del navegador.
 
Safari usa su reproductor nativo cuando reconoce HLS. Otros navegadores compatibles cargan hls.js (ver licencia en vendor/). Para las emisiones propias, tanto la lista como los segmentos deben ser accesibles y, cuando se usa hls.js desde otro dominio, ofrecer los permisos CORS adecuados.
