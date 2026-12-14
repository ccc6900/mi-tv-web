'use strict';
const v=document.querySelector('#video'), status=document.querySelector('#status'), title=document.querySelector('#player-title');
let engine, expiry, attempt=0, failed=false;
const report=(message,error=false)=>{status.textContent=message; status.toggleAttribute('data-error',error)};
function stop(){if(engine){engine.destroy();engine=undefined}v.pause();v.removeAttribute('src');v.load()}
function play(url, demo=false, channel=null){
 const run=++attempt; clearTimeout(expiry); v.onerror=null; stop(); failed=false;
 title.textContent=channel?.name??(demo?'Señal de prueba':'Tu enlace HLS');
 document.querySelectorAll('[data-channel]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.channel===channel?.id)));
 const official=document.querySelector('#official');
 official.hidden=!channel;
 if(channel)official.href=channel.site;else official.removeAttribute('href');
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
const channels = {
 rtve:{id:'rtve',name:'Canal 24 Horas',url:'https://ztnr.rtve.es/ztnr/1694255.m3u8',site:'https://www.rtve.es/play/videos/directo/24h/'},
 congreso:{id:'congreso',name:'Canal Parlamento',url:'https://congresodirecto.akamaized.net/hls/live/2037973/canalparlamento/master.m3u8',site:'https://www.congreso.es/es/actualidad/canal-parlamento'},
 bondia:{id:'bondia',name:'Bon Dia TV',url:'https://directes-tv-int.3catdirectes.cat/live-content/bondia-hls/master.m3u8',site:'https://www.3cat.cat/bondiatv/'}
};
document.querySelectorAll('[data-channel]').forEach(button=>{
 const channel=channels[button.dataset.channel];
 if(channel)button.onclick=()=>play(channel.url,false,channel);
});
