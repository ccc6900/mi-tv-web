'use strict';
const MADRID='Europe/Madrid';
const GUIDE='https://raw.githubusercontent.com/ccc6900/ccc6900-programacion-deportiva/main/data/';
const LIVE_FILE='https://raw.githubusercontent.com/ccc6900/mi-tv-web/main/deportes-rtve.json';
const rtveGuide='https://www.rtve.es/play/videos/directo/deportes/';
const platforms=[
 [/dazn/i,'DAZN','https://www.dazn.com/es-ES/'],
 [/teledeporte|rtve play|\btdp\b/i,'Teledeporte','https://www.rtve.es/play/videos/directo/deportes/tdp/'],
 [/laliga tv|movistar/i,'Movistar Plus+','https://www.movistarplus.es/deportes'],
 [/esport\s*3/i,'Esport3','https://www.3cat.cat/3cat/directes/esport3/']
];
const sp=document.querySelector('#agenda');
const dayDisplay=new Intl.DateTimeFormat('es-ES',{timeZone:MADRID,weekday:'long',day:'numeric',month:'long'});
const timeDisplay=new Intl.DateTimeFormat('es-ES',{timeZone:MADRID,hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const dayParts=new Intl.DateTimeFormat('en-CA',{timeZone:MADRID,year:'numeric',month:'2-digit',day:'2-digit'});
function isoDate(d){const p=Object.fromEntries(dayParts.formatToParts(d).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day;}
function selectedDate(n){const [y,m,d]=isoDate(new Date()).split('-').map(Number);return new Date(Date.UTC(y,m-1,d+n,12));}
const add=(tag,cls,value)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(value)a.textContent=value;return a;};
function official(value){
 try{const u=new URL(value);return u.protocol==='https:'&&u.hostname==='www.rtve.es'&&!u.username&&!u.password&&u.pathname.startsWith('/play/videos/directo/')?u.href:null;}catch{return null;}
}
function link(text,url){const a=add('a','match-link',text);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;}
function row(event, links, label, channels){
 const li=add('li','match');const when=add('time','match-time',timeDisplay.format(new Date(event.start)));when.dateTime=event.start;
 const info=add('div','match-info');info.append(add('strong','match-name',event.title),add('span','match-meta',event.category));
 if(channels)info.append(add('span','match-meta',channels));
 li.append(when,info);
 const actions=add('div','match-actions');
 if(label)actions.append(add('span','match-state',label));
 for(const a of links)actions.append(a);
 if(actions.childElementCount)li.append(actions);return li;
}
async function json(url){
 const gate=new AbortController(), timer=setTimeout(()=>gate.abort(),10500);
 try{const r=await fetch(url,{cache:'no-cache',credentials:'omit',signal:gate.signal});
  if(!r.ok)throw Error('HTTP '+r.status);
  return await r.json();
 }finally{clearTimeout(timer);}
}
async function getRtve(){
 try{return await json(LIVE_FILE);}catch{return json('deportes-rtve.json');}
}
let day=0,es=false,sequence=0,rtvePromise;
const dateButtons=[...sp.querySelectorAll('[data-day-offset]')];
const filter=sp.querySelector('#only-spain'),rtve=sp.querySelector('#rtve-events'),guide=sp.querySelector('#guide-events');
const rtveStatus=sp.querySelector('#rtve-status'),guideStatus=sp.querySelector('#guide-status');
const cache=new Map();
function sourceDate(s){const t=Date.parse(s);return Number.isFinite(t)?isoDate(new Date(t)):null;}
async function loadDay(){
 const stamp=++sequence, date=selectedDate(day), iso=isoDate(date);
 sp.querySelector('#agenda-date').textContent=dayDisplay.format(date)+' · hora peninsular';
 for(const b of dateButtons)b.setAttribute('aria-pressed',String(Number(b.dataset.dayOffset)===day));
 rtve.replaceChildren();guide.replaceChildren();
 rtveStatus.textContent='Cargando emisiones…';guideStatus.textContent='Cargando programación…';
 rtvePromise??=getRtve().catch(e=>{rtvePromise=null;throw e;});
 if(!cache.has(iso))cache.set(iso,json(GUIDE+iso+'.json').catch(e=>{cache.delete(iso);throw e;}));
 const officialRender=rtvePromise.then(data=>{
  if(stamp!==sequence)return;
  const age=Date.now()-Date.parse(data.updated);
  if(!Number.isFinite(age)||age>24*3600000){rtveStatus.textContent='La agenda de RTVE no está actualizada. Consulta su web oficial.';return;}
  const rows=(Array.isArray(data.events)?data.events:[]).filter(x=>sourceDate(x.start)===iso&&official(x.url)).sort((a,b)=>a.start.localeCompare(b.start));
  for (const e of rows){
   const label=e.live&&age<30*60000?'En directo según RTVE':Date.parse(e.start)>Date.now()?'Programado':'Consultar emisión';
   const isChannel=new URL(e.url).pathname.endsWith('/tdp/');
   const display=isChannel?{...e,title:'Teledeporte en directo',category:'Señal del canal · La programación puede cambiar'}:e;
   rtve.append(row(display,[link('Ver en RTVE Play ↗',official(e.url))],isChannel?'Canal en directo':label,e.account?'Puede pedir iniciar sesión':''));
  }
  rtveStatus.textContent=rows.length?(age>4*3600000?'Listado de RTVE sin actualización reciente.':''):'No hay emisiones de RTVE en la agenda para este día.';
 }).catch(()=>{if(stamp===sequence)rtveStatus.textContent='No se pudo cargar la agenda de RTVE. Consulta su web oficial.';});
 const guideRender=cache.get(iso).then(data=>{
  if(stamp!==sequence)return;
  const valid=(Array.isArray(data.eventos)?data.eventos:[]).filter(e=>e&&typeof e.nombre==='string'&&e.nombre.trim()&&!/no (soccer )?events scheduled|try checking another day|no games scheduled/i.test(e.nombre)&&sourceDate(e.ts)===iso);
  for (const e of valid.sort((a,b)=>Date.parse(a.ts)-Date.parse(b.ts))){
   const station=(Array.isArray(e.canales)?e.canales:[]).filter(x=>typeof x.canal==='string');
   const spanish=station.filter(x=>x.pais==='ES');
   if(es&&!spanish.length)continue;
   const displayed=spanish.length?spanish:station;
   const channelNames=[...new Set(displayed.map(x=>x.canal.replace(/\s*\(ver (?:en directo|gratis)\)/gi,'').trim()))];
   const tx=channelNames.slice(0,4).join(' · ');
   const actions=[];
   for(const [re,name,url] of platforms){
    if(spanish.some(c=>re.test(c.canal)))actions.push(link('Abrir '+name+' ↗',url));
    if(actions.length===2)break;
   }
   guide.append(row({start:e.ts,title:e.nombre,category:[e.deporte,e.liga].filter(Boolean).join(' · ')},actions,actions.length?'Plataforma, no enlace del partido':'',tx?(spanish.length?'España: ':'Otros países: ')+tx:'Sin canal confirmado en España'));
  }
  guideStatus.textContent=guide.childElementCount?guide.childElementCount+' eventos en esta vista.':'No hay eventos con este filtro.';
 }).catch(()=>{if(stamp===sequence)guideStatus.textContent='La programación de ese día no está disponible.';});
 await Promise.allSettled([officialRender,guideRender]);
}
for(const b of dateButtons)b.addEventListener('click',()=>{day=Number(b.dataset.dayOffset);loadDay();});
filter.addEventListener('change',()=>{es=filter.checked;loadDay();});
loadDay();
