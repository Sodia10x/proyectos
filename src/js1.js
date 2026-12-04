{
/* ================= Datos base (se reemplazan al sincronizar desde Google Sheets) ================= */
const FIJA=/*FIJA*/null; // 'campo' | 'oficina' en las versiones separadas
const BASE=/*BASE*/null;
const SEED=/*SEED*/null;
const SEED_REF=Date.parse('2026-12-01T19:00:00Z');
const LOGO_SRC=/*LOGO*/'';
{ const lg=document.getElementById('logo'); if(lg) lg.src=LOGO_SRC; }
const DRIVE={srv:'Google Drive',root:'1brtZGPXcnGxO4TNLJZVDALAb2kvl2fT7',evid:'1XvNGkuhYXnJjxdBxyMpFO1gvLqBLTLz7',rep:'1d-RcuVZrbELIeylGlZFI9ymO4JgSg6TV',sheet:'1fH8MvSzkOP_MxiGJ_KLqBkEL_6FC3V6fs1Q0CsTOp1k'};
const URLS={folder:'https://drive.google.com/drive/folders/'+DRIVE.root,sheet:'https://docs.google.com/spreadsheets/d/'+DRIVE.sheet+'/edit',evid:'https://drive.google.com/drive/folders/'+DRIVE.evid,rep:'https://drive.google.com/drive/folders/'+DRIVE.rep};
const GRUPO={E01:'tablero',E02:'tablero',U01:'ups',U02:'ups'};
const SING={circuitos:'circuito','cámaras':'cámara',puntos:'punto','tomas reguladas':'toma',puertas:'puerta'};
const CHECK={circuitos:'Breakers y circuitos marcados',pruebas:'Todo probado y funcionando',limpieza:'Área limpia y sobrantes retirados',epp:'El personal usó EPP',explicacion:'Se explicó el funcionamiento a quien recibe'};
const ETAPA={planeacion:'Planeación',en_ejecucion:'En ejecución',entregado:'Entregado',cerrado:'Cerrado'};
const PASOS=['Pedido','Aprobado','Cotizado','En camino','Recibido'];
const MIN=6e4,HORA=36e5,DIA=864e5;

let CATL=BASE.cat, KITS=BASE.kits, TIPOS=BASE.tipos, HROWS=BASE.hist, TECS=SEED.tecnicos;
let CAT={},TIPO={},HIST=[],FUENTE='copia incluida en la página';
function rebuild(){
  CAT=Object.fromEntries(CATL.map(m=>[m.c,m]));
  TIPO=Object.fromEntries(TIPOS.map(t=>[t.t,t]));
  const g={};
  HROWS.forEach(r=>{const h=g[r.o]||(g[r.o]={id:r.o,tipo:r.t,tam:+r.tam,items:[],adicional:[]}); (r.ad?h.adicional:h.items).push({c:r.c,q:+r.q});});
  HIST=Object.values(g);
}
rebuild();

/* ================= Utilidades ================= */
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>'$'+Math.round(n||0).toLocaleString('es-CO');
const nowISO=()=>new Date().toISOString();
const clone=o=>JSON.parse(JSON.stringify(o));
function hace(iso){const d=Date.now()-Date.parse(iso);if(!(d>=0))return 'ahora';if(d<MIN)return 'ahora';if(d<HORA)return `hace ${Math.round(d/MIN)} min`;if(d<DIA)return `hace ${Math.round(d/HORA)} h`;const n=Math.round(d/DIA);return n===1?'ayer':`hace ${n} días`;}
const hora=t=>new Date(t).toLocaleTimeString('es-CO',{hour:'numeric',minute:'2-digit'});
const fecha=t=>new Date(t).toLocaleDateString('es-CO',{day:'numeric',month:'short'});
const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9/".,x ]/g,' ').replace(/\s+/g,' ').trim();
const llave=s=>norm(s).replace(/\s/g,'').replace(/(.)\1+/g,'$1');
const okUrl=u=>typeof u==='string'&&/^https:\/\//.test(u)?u:'';
const iniciales=n=>String(n).split(/\s+/).map(x=>x[0]||'').join('').slice(0,2).toUpperCase();
const tecNom=id=>(TECS.find(t=>t.id===id)||{n:id}).n;
const uni=t=>(TIPO[t]||{u:'unidades'}).u;
const tipoTxt=p=>`${(TIPO[p.tipo]||{n:p.tipo}).n} · ${p.tam} ${uni(p.tipo)}`;
function load(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}}
function save(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}}

/* ================= Almacén de datos (db compartida o modo local) ================= */
const COLS=['proyectos','reqs','visitas','cierres','nuevos','config'];
const ST=Object.fromEntries(COLS.map(c=>[c,{}]));
let DB=null,MCP=null,MODO='cargando',FILEARGS=false;
const loaded=new Set();
let COLA=load('sodia-cola',[]);
const UI={vista:null,tec:null,pinSel:null,pin:'',cs:'home',cObra:null,cf:null,sinSenal:false,
  rol:'ingeniero',sel:{},ed:{},dev:null,cotF:{prov:'',valor:''},catQ:'',catC:'',val:null,reset:false,busy:'',aviso:null,dirty:false};

function shiftSeed(){ // mueve las fechas de ejemplo para que se vean recientes
  const off=Date.now()-SEED_REF, s=clone(SEED);
  const fix=o=>{ if(Array.isArray(o)) return o.forEach(fix); if(o&&typeof o==='object') for(const k in o){ const v=o[k];
    if(typeof v==='string'&&/^\d{4}-\d\d-\d\dT/.test(v)) o[k]=new Date(Date.parse(v)+off).toISOString(); else fix(v);} };
  fix(s); return s;
}
function seedDocs(){ const s=shiftSeed(); const out=[];
  s.proyectos.forEach(d=>out.push(['proyectos',d.id,d])); s.reqs.forEach(d=>out.push(['reqs',d.id,d]));
  s.visitas.forEach(d=>out.push(['visitas',d.id,d])); s.cierres.forEach(d=>out.push(['cierres',d.id,d]));
  s.nuevos.forEach(d=>out.push(['nuevos',d.id,d])); out.push(['config','tecnicos',{list:s.tecnicos}]); return out; }

function applyConfig(){
  const c=ST.config;
  if(c.catalogo&&Array.isArray(c.catalogo.items)&&c.catalogo.items.length){CATL=c.catalogo.items;FUENTE=c.catalogo.fuente||'Google Sheets';}
  if(c.kits&&Array.isArray(c.kits.kits)){KITS=c.kits.kits;if(Array.isArray(c.kits.tipos)&&c.kits.tipos.length)TIPOS=c.kits.tipos;}
  if(c.historial&&Array.isArray(c.historial.rows))HROWS=c.historial.rows;
  if(c.tecnicos&&Array.isArray(c.tecnicos.list)&&c.tecnicos.list.length)TECS=c.tecnicos.list;
  rebuild();
}
// Vista de una colección para Campo: lo del servidor + lo que está en cola sin enviar
function get(col){ const m=Object.assign({},ST[col]);
  COLA.forEach(op=>{ if(op.col!==col)return; m[op.id]=op.t==='set'?Object.assign({},op.data,{_cola:true}):Object.assign({},m[op.id]||{},op.data,{_cola:true}); });
  return m; }
const all=(col,src)=>Object.values(src==='srv'?ST[col]:get(col));

async function escribir(col,id,data,t){ // t: 'set' | 'update'
  if(!DB){ ST[col][id]=t==='set'?clone(data):Object.assign({},ST[col][id]||{},clone(data)); if(col==='config')applyConfig(); return; }
  const ref=DB.collection(col).doc(id);
  try{ await (t==='set'?ref.set(data):ref.update(data)); }
  catch(e){ if(e&&e.code==='unavailable'){ await new Promise(r=>setTimeout(r,600+Math.random()*800)); await (t==='set'?ref.set(data):ref.update(data)); } else throw e; }
  ST[col]=Object.assign({},ST[col],{[id]:t==='set'?clone(data):Object.assign({},ST[col][id]||{},clone(data))}); if(col==='config')applyConfig(); // se ve de inmediato; la base confirma después
}
function errTxt(e){ const c=e&&e.code;
  return ({quota_exceeded:'La base llegó a su límite de tamaño.',invalid_argument:'No tienes permiso para guardar en este prototipo (pide acceso de Colaborador o Editor).',revoked:'Se retiró el acceso a la base.',resource_exhausted:'Demasiadas operaciones seguidas; espera un momento.'})[c]||('No se pudo guardar: '+((e&&e.message)||c||'error'));}

/* ================= Google Drive (conector) ================= */
function driveErr(e){ const c=e&&e.code;
  return ({server_not_connected:'Conecta Google Drive en claude.ai → Configuración → Conectores.',needs_reauth:'Vuelve a conectar Google Drive en claude.ai → Configuración → Conectores.',
    approval_required:'Google Drive necesita tu aprobación: vuelve a intentarlo y acepta el permiso.',not_in_manifest:'No se permitió Google Drive para esta página.',
    blocked_by_policy:'Tu organización bloquea esta herramienta de Google Drive.',selection_required:'Elige cuál cuenta de Google Drive usar cuando claude.ai lo pregunte.',
    server_unavailable:'Google Drive no respondió; intenta de nuevo.'})[c]||('Google Drive respondió con error: '+((e&&e.message)||c||'desconocido'));}
async function subirArchivo(title,parentId,mime,b64,convertir,name){
  if(!MCP) throw {code:'capability_disabled',message:'Google Drive no está disponible en esta vista.'};
  const input={title,parentId,contentMimeType:mime};
  if(!convertir) input.disableConversionToGoogleType=true;
  input.base64Content=FILEARGS?{$file:{data:b64toBlob(b64,mime),name,type:mime}}:b64;
  const r=await MCP.callTool(DRIVE.srv,'create_file',input,{cache:false});
  const p=r&&r.payload; return (p&&typeof p==='object')?p:{};
}
function hallarB64(r){
  const ok=s=>typeof s==='string'&&s.length>100&&/^[A-Za-z0-9+/=\r\n]+$/.test(s.slice(0,400));
  for(const b of (r&&r.content)||[]){ if(b.resource&&ok(b.resource.blob))return b.resource.blob; if(ok(b.blob))return b.blob; if(ok(b.data))return b.data; }
  let found=null; const walk=o=>{ if(found||!o)return; if(typeof o==='string'){ if(ok(o)&&o.startsWith('UEsDB'))found=o; return;} if(typeof o==='object') for(const k in o) walk(o[k]); };
  walk(r&&r.payload); walk(r&&r.structuredContent); return found;
}
let XLSXP=null;
function xlsxLib(){ if(window.XLSX) return Promise.resolve(window.XLSX); if(XLSXP) return XLSXP;
  XLSXP=new Promise((ok,ko)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';s.onload=()=>ok(window.XLSX);s.onerror=()=>{XLSXP=null;ko({message:'No cargó la librería de Excel.'})};document.head.appendChild(s);}); return XLSXP; }
const b64toBlob=(b64,type)=>{const bin=atob(b64),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return new Blob([u],{type});};

/* ================= Reglas: catálogo, kits y revisión con historial ================= */
function mat(i){ if(i.c&&CAT[i.c])return CAT[i.c];
  const n=i.c&&get('nuevos')[i.c]; if(n){ if(n.destino&&CAT[n.destino])return CAT[n.destino]; return {c:n.id,n:n.n,u:n.u,cat:n.cat,p:0,nuevo:n.estado!=='validado'}; }
  return {c:i.c||'',n:i.n||'Material',u:i.u||'und',p:0,cat:''}; }
const costo=items=>items.reduce((s,i)=>s+(mat(i).p||0)*(+i.q||0),0);
const redondear=(q,u)=>u==='m'?Math.max(10,Math.round(q/10)*10):Math.max(1,Math.ceil(q-1e-9));
function kitPara(tipo,tam){ return KITS.filter(k=>k.t===tipo&&CAT[k.c]).filter(k=>!((k.desde!=null&&k.desde!==''&&tam<+k.desde)||(k.hasta!=null&&k.hasta!==''&&tam>+k.hasta)))
  .map(k=>({c:k.c,q:redondear((+k.b||0)+(+k.per||0)*tam,CAT[k.c].u),olv:!!k.olv})); }
const mediana=a=>{const s=a.slice().sort((x,y)=>x-y),m=Math.floor(s.length/2);return s.length%2?s[m]:(s[m-1]+s[m])/2;};
function similares(tipo,tam){ return HIST.filter(h=>h.tipo===tipo).map(h=>({h,d:Math.abs(h.tam-tam)})).sort((a,b)=>a.d-b.d).slice(0,5).map(x=>x.h); }
function analizar(o,items){
  const sim=similares(o.tipo,+o.tam), N=sim.length, sug=[]; if(!N) return {sim,sug,N};
  const st={};
  sim.forEach(h=>{ const tot={},ad={}; h.items.forEach(i=>tot[i.c]=(tot[i.c]||0)+i.q); h.adicional.forEach(i=>{tot[i.c]=(tot[i.c]||0)+i.q;ad[i.c]=1;});
    Object.entries(tot).forEach(([c,q])=>{const s=st[c]||(st[c]={n:0,ad:0,r:[]});s.n++;if(ad[c])s.ad++;s.r.push(q/h.tam);}); });
  const esperado=c=>st[c]&&CAT[c]?redondear(mediana(st[c].r)*o.tam,CAT[c].u):0;
  const tiene={}; items.forEach(i=>{if(i.c)tiene[i.c]=(tiene[i.c]||0)+(+i.q||0);});
  const hecho=new Set(), grupos=new Set(items.map(i=>GRUPO[i.c]).filter(Boolean));
  items.forEach(i=>{ const g=GRUPO[i.c]; if(!g)return; const propio=(st[i.c]||{}).n||0;
    const alt=Object.keys(st).find(c=>c!==i.c&&GRUPO[c]===g&&st[c].n>propio&&st[c].n/N>=0.6&&!tiene[c]);
    if(alt){hecho.add(i.c);hecho.add(alt);sug.push({k:'cambiar',de:i.c,c:alt,q:esperado(alt)||1,m:`Para ${o.tam} ${uni(o.tipo)} se usó ${CAT[alt].n.toLowerCase()} en ${st[alt].n} de ${N} obras parecidas.`});} });
  Object.entries(st).forEach(([c,s])=>{ if(hecho.has(c)||!CAT[c]||tiene[c]||(GRUPO[c]&&grupos.has(GRUPO[c])))return;
    if(s.n/N>=0.6) sug.push({k:'agregar',c,q:esperado(c),m:`Está en ${s.n} de ${N} obras parecidas${s.ad?`; en ${s.ad} se pidió después como adicional`:''}.`}); });
  items.forEach(i=>{ if(!i.c||!CAT[i.c]||hecho.has(i.c))return; const s=st[i.c],e=esperado(i.c);
    if(!s){ if(!GRUPO[i.c]) sug.push({k:'revisar',c:i.c,q:0,m:'No aparece en ninguna obra parecida. Confirma si se necesita.'}); return; }
    if(s.n/N<=0.2){sug.push({k:'revisar',c:i.c,q:0,m:`Solo se usó en ${s.n} de ${N} obras parecidas.`});return;}
    if(e&&(i.q<0.65*e||i.q>1.45*e)) sug.push({k:'ajustar',c:i.c,de:+i.q,q:e,m:`En obras parecidas se usan unos ${(mediana(s.r)).toFixed(mediana(s.r)<10?1:0).replace('.',',')} ${CAT[i.c].u} por ${SING[uni(o.tipo)]||'unidad'}: para ${o.tam} serían ${e} ${CAT[i.c].u}.`}); });
  const ord={cambiar:0,agregar:1,ajustar:2,revisar:3}; sug.sort((a,b)=>ord[a.k]-ord[b.k]);
  return {sim,sug,N};
}
const num=v=>{const n=parseFloat(String(v).replace(',','.'));return isFinite(n)?n:0;};
function comparar(o,items,prev){ if(!prev||!prev.length) return analizar(o,items.filter(i=>CAT[i.c]).map(i=>({c:i.c,q:num(i.q)})));
  const m={}; [...items,...prev].forEach(i=>{ if(CAT[i.c]) m[i.c]=(m[i.c]||0)+num(i.q); });
  const a=analizar(o,Object.entries(m).map(([c,q])=>({c,q}))); a.sug=a.sug.filter(s=>s.k==='agregar'); a.adic=true; return a; }
const sugKey=s=>`${s.k}:${s.c}:${s.de||''}`;
function sugTxt(s){const m=CAT[s.c]; if(s.k==='agregar')return `Agregar ${m.n} · ${s.q} ${m.u}`; if(s.k==='ajustar')return `Ajustar ${m.n}: ${s.de} → ${s.q} ${m.u}`; if(s.k==='cambiar')return `Cambiar ${CAT[s.de].n} por ${m.n}`; return `Revisar ${m.n}`;}
function aplicarSug(items,s){
  if(s.k==='agregar') items.push({c:s.c,q:s.q,on:true});
  else if(s.k==='ajustar'){const i=items.find(x=>x.c===s.c);if(i)i.q=s.q;}
  else if(s.k==='cambiar'){const k=items.findIndex(x=>x.c===s.de);if(k>=0)items.splice(k,1,{c:s.c,q:s.q,on:true});}
  else if(s.k==='revisar'){const k=items.findIndex(x=>x.c===s.c);if(k>=0)items.splice(k,1);}
}
function diferencias(antes,despues){ const A={},D={},out=[]; antes.forEach(i=>A[i.c]=i); despues.forEach(i=>D[i.c]=i);
  Object.values(D).forEach(i=>{ if(!A[i.c])out.push(`+ ${mat(i).n} (${i.q} ${mat(i).u})`); else if(+A[i.c].q!==+i.q)out.push(`${mat(i).n}: ${A[i.c].q} → ${i.q} ${mat(i).u}`); });
  Object.values(A).forEach(i=>{ if(!D[i.c])out.push(`− ${mat(i).n}`); }); return out; }
function buscar(q,lim){ const t=norm(q).split(' ').filter(Boolean); if(!t.length)return [];
  return CATL.filter(m=>{const h=norm(m.c+' '+m.n+' '+m.cat);return t.every(x=>h.includes(x));}).slice(0,lim||8); }
function parecidos(nombre){ const k=llave(nombre), A=new Set(norm(nombre).split(' '));
  return CATL.map(m=>{ if(llave(m.n)===k)return {m,s:1}; const B=new Set(norm(m.n).split(' ')); let i=0; A.forEach(x=>{if(B.has(x))i++;});
    return {m,s:i/(A.size+B.size-i||1)}; }).filter(x=>x.s>=0.45).sort((a,b)=>b.s-a.s).slice(0,3); }

/* ================= Reglas: estados ================= */
const reqsDe=(pid,src)=>all('reqs',src).filter(r=>r.proyecto===pid).sort((a,b)=>a.creado<b.creado?-1:1);
const visitasDe=(pid,src)=>all('visitas',src).filter(v=>v.proyecto===pid).sort((a,b)=>a.fecha<b.fecha?1:-1);
const desde=r=>(r.hist&&r.hist.length?r.hist[r.hist.length-1].f:r.creado);
const paso=r=>({por_aprobar:0,devuelto:0,aprobado:(r.cots||[]).length>=2?2:1,despachado:3,incompleto:3,recibido:4})[r.estado]??0;
function ventana(r){ if(r.estado!=='por_aprobar')return null; const fin=Date.parse(r.creado)+HORA; return Date.now()<fin?fin:null; }
function estadoReq(r){ const n=(r.cots||[]).length;
  return ({por_aprobar:['Esperando aprobación del ingeniero','b'],devuelto:['Devuelto: hay que corregirlo','r'],aprobado:[n>=2?'Aprobado · listo para comprar':`Aprobado · cotizando (${n} de 2)`,'g'],despachado:['Despachado · en camino','a'],incompleto:['Faltó material · almacén lo completa','r'],recibido:['Recibido en obra','']})[r.estado]||[r.estado,'']; }
function semaforo(p){
  if(p.estado==='cerrado')return {c:'',t:'Cerrada'}; if(p.estado==='entregado')return {c:'a',t:'Cierre por revisar'};
  const v=visitasDe(p.id,'srv')[0], rs=reqsDe(p.id,'srv').filter(r=>r.estado!=='recibido');
  if(p.estado==='en_ejecucion'){ const d=(Date.now()-Date.parse(v?v.fecha:p.creado))/DIA; if(d>=2)return {c:'r',t:`Sin reporte hace ${Math.floor(d)} días`}; }
  const det=rs.find(r=>Date.now()-Date.parse(desde(r))>2*DIA); if(det)return {c:'r',t:`${det.id} quieto ${hace(desde(det)).replace('hace ','')}`};
  const esp=rs.find(r=>Date.now()-Date.parse(desde(r))>DIA); if(esp)return {c:'a',t:`${esp.id} esperando ${hace(desde(esp)).replace('hace ','')}`};
  return {c:'g',t:'Al día'};
}
function siguiente(p){ // qué le toca al técnico
  const rs=reqsDe(p.id), ci=get('cierres')[p.id];
  if(p.estado==='cerrado')return ['Obra cerrada','']; if(p.estado==='entregado')return ['Coordinación está revisando tu cierre','a'];
  if(ci&&ci.estado==='devuelto')return ['Corrige el cierre de obra','r'];
  if(rs.some(r=>r.estado==='despachado'))return ['Confirma que recibiste el material','r'];
  if(rs.some(r=>r.estado==='devuelto'))return ['Corrige el requerimiento devuelto','r'];
  if(!rs.length)return ['Haz la visita y pide el material',''];
  if(rs.some(r=>r.estado==='por_aprobar'))return ['Esperando aprobación del ingeniero','a'];
  if(rs.some(r=>r.estado==='aprobado'||r.estado==='incompleto'))return ['Almacén está comprando el material','a'];
  return ['Reporta avance o cierra la obra',''];
}
function nextId(col,pref,pad){ let m=0; Object.keys(get(col)).forEach(id=>{const r=/(\d+)$/.exec(id);if(r&&id.startsWith(pref))m=Math.max(m,+r[1]);}); return pref+String(m+1).padStart(pad,'0'); }
const hist=(txt,quien)=>({f:nowISO(),quien,txt});
function aviso(txt,wa,undo){ UI.aviso={txt,wa,undo}; clearTimeout(aviso.t); aviso.t=setTimeout(()=>{UI.aviso=null;pintarToast();},undo?10000:9000); pintarToast(); }
function pintarToast(){ const a=UI.aviso, t=$('#toast'); if(!t) return; t.innerHTML=a?`<div class="toast" role="status"><span>${esc(a.txt)}</span>${a.undo?'<button class="btn sm" data-a="undo">Deshacer</button>':''}${a.wa?`<a href="https://wa.me/?text=${encodeURIComponent(a.wa)}" target="_blank" rel="noopener">Avisar por WhatsApp</a>`:''}<button data-a="aviso-x" aria-label="Cerrar">×</button></div>`:''; }
