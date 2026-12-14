'use strict';
const v=document.querySelector('#video'), status=document.querySelector('#status'), title=document.querySelector('#player-title');
let engine, expiry, attempt=0, failed=false;
const report=(message,error=false)=>{status.textContent=message; status.toggleAttribute('data-error',error)};
function stop(){if(engine){engine.destroy();engine=undefined}v.pause();v.removeAttribute('src');v.load()}
function play(url, demo=false){
 const run=++attempt; clearTimeout(expiry); stop(); failed=false;
 title.textContent=demo?'Señal de prueba':'Tu enlace HLS';
 report('Cargando vídeo…');
 const fail=()=>{if(run!==attempt||failed)return;failed=true;clearTimeout(expiry);report(demo?'La prueba no pudo cargarse. Pulsa de nuevo para reintentar.':'No se pudo reproducir. Comprueba que el enlace siga activo y admita reproducción en este navegador.',true)};
 const start=()=>v.play().catch(e=>{if(run!==attempt||failed)return;if(e.name==='NotAllowedError'){clearTimeout(expiry);report('Pulsa ▶ dentro del vídeo para iniciar la reproducción.')}else if(e.name!=='AbortError')fail()});
 v.onplaying=()=>{if(run!==attempt||failed)return;clearTimeout(expiry);report('Reproduciendo.')};
 v.onended=()=>{if(run===attempt&&!failed)report('Vídeo terminado. Puedes volver a reproducirlo.')};
 v.onerror=fail;
 expiry=setTimeout(fail,18000);
 if(v.canPlayType('application/vnd.apple.mpegurl')){v.src=url;start()}
 else if(window.Hls?.isSupported()){
  engine=new Hls();
  engine.on(Hls.Events.MANIFEST_PARSED,start);
  engine.on(Hls.Events.ERROR,(_,data)=>{if(data.fatal)fail()});
  engine.loadSource(url);engine.attachMedia(v);
 }else{failed=true;clearTimeout(expiry);report('Este navegador no admite vídeo HLS.',true)}
}
document.querySelector('#demo').onclick=()=>play(new URL('prueba/index.m3u8',document.baseURI).href,true);
document.querySelector('#source-form').onsubmit=e=>{
 e.preventDefault();const field=document.querySelector('#stream');let url;
 try{url=new URL(field.value.trim());if(url.protocol!=='https:'||url.username||url.password)throw Error()}catch{field.focus();report('Introduce un enlace HTTPS válido, sin credenciales en la dirección.',true);return}
 play(url.href);
};
