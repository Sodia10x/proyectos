/* ================= OneDrive / Excel (Microsoft Graph) =================
   Se activa solo en campo.html y oficina.html cuando app/config.js trae clientId.
   Sin config.js (o vacío) las páginas funcionan como muestra con datos de ejemplo. */
const CFG=(FIJA&&window.SODIA_CONFIG&&window.SODIA_CONFIG.clientId)?window.SODIA_CONFIG:null;
const GRAPH_ON=!!CFG;
const GR='https://graph.microsoft.com/v1.0', SCOPES=['User.Read','Files.ReadWrite.All'];
let MSAL=null, CUENTA=null, LIBRO=null;
const IMG={}; // id de archivo en OneDrive → url de miniatura
const GT={proyectos:'tProyectos',reqs:'tRequerimientos',visitas:'tVisitas',cierres:'tCierres',nuevos:'tNuevos'};
const GCONF={catalogo:'tCatalogo',kits:'tKits',tipos:'tTipos',tecnicos:'tTecnicos',historial:'tHistorial'};
const fLarga=t=>t?new Date(t).toLocaleString('es-CO',{dateStyle:'short',timeStyle:'short'}):'';
// Columnas legibles de cada tabla (por nombre de encabezado normalizado). La columna "Datos (no editar)" guarda el registro completo.
const GFMT={
  proyectos:{'id':d=>d.id,'nombre':d=>d.nombre,'cliente':d=>d.cliente,'tipo':d=>(TIPO[d.tipo]||{n:d.tipo}).n,'tamano':d=>d.tam,'sitio':d=>d.sitio,
    'tecnicos':d=>(d.tecnicos||[]).map(tecNom).join(', '),'estado':d=>ETAPA[d.estado]||d.estado,'creado':d=>fLarga(d.creado)},
  reqs:{'id':d=>d.id,'proyecto':d=>d.proyecto,'estado':d=>estadoReq(d)[0],'pedido por':d=>d.por,'creado':d=>fLarga(d.creado),'urgente':d=>d.urgente?'Sí':'',
    'items':d=>(d.items||[]).length,'nota':d=>d.nota},
  visitas:{'id':d=>d.id,'proyecto':d=>d.proyecto,'tecnico':d=>d.tecnico,'fecha':d=>fLarga(d.fecha),'avance':d=>d.avance,'nota':d=>d.nota,'fotos':d=>(d.fotos||[]).length},
  cierres:{'id':d=>d.id,'proyecto':d=>d.proyecto,'tecnico':d=>d.tecnico,'fecha':d=>fLarga(d.fecha),'estado':d=>d.estado,'recibe':d=>d.recibe?`${d.recibe.nombre} – ${d.recibe.cargo}`:''},
  nuevos:{'id':d=>d.id,'nombre':d=>d.n,'unidad':d=>d.u,'pedido por':d=>d.por,'proyecto':d=>d.proyecto,'estado':d=>d.estado}};
const hnorm=s=>norm(s).replace(/[().]/g,'').trim();
const celda=v=>{ if(v==null) return ''; if(typeof v==='number'||typeof v==='boolean') return v; const s=String(v); return /^[=+\-@]/.test(s)?"'"+s:s; };

function cargarScript(src){ return new Promise((ok,ko)=>{ const s=document.createElement('script'); s.src=src; s.onload=ok; s.onerror=()=>ko({message:'No cargó '+src}); document.head.appendChild(s); }); }
async function msalInit(){
  if(!window.msal) await cargarScript('vendor/msal-browser.min.js');
  MSAL=new msal.PublicClientApplication({auth:{clientId:CFG.clientId,authority:'https://login.microsoftonline.com/'+(CFG.tenantId||'organizations'),
    redirectUri:location.origin+location.pathname,postLogoutRedirectUri:location.origin+location.pathname},cache:{cacheLocation:'localStorage'}});
  await MSAL.initialize();
  const r=await MSAL.handleRedirectPromise().catch(e=>{UI.authErr='No se pudo iniciar sesión: '+((e&&e.errorMessage)||(e&&e.message)||e); return null;});
  const acc=(r&&r.account)||MSAL.getActiveAccount()||MSAL.getAllAccounts()[0];
  if(acc){ MSAL.setActiveAccount(acc); CUENTA=acc; }
}
const loginMs=()=>MSAL.loginRedirect({scopes:SCOPES,prompt:'select_account'});
const logoutMs=()=>{ try{localStorage.removeItem('sodia-tec');localStorage.removeItem('sodia-cache');}catch(e){} return MSAL.logoutRedirect({account:CUENTA}); };
async function token(){
  try{ return (await MSAL.acquireTokenSilent({scopes:SCOPES,account:CUENTA})).accessToken; }
  catch(e){ if(e&&(e.name==='InteractionRequiredAuthError'||/interaction_required|login_required|consent_required/.test(e.errorCode||''))){ await MSAL.acquireTokenRedirect({scopes:SCOPES,account:CUENTA}); }
    throw {code:'unavailable',message:'No se pudo renovar la sesión de Microsoft (¿sin señal?).'}; }
}
function gErr(st,j,que){ const m=(j&&j.error&&(j.error.message||j.error.code))||'';
  if(st===401) return 'La sesión de Microsoft venció. Recarga la página.';
  if(st===403) return 'Tu cuenta no tiene permiso de edición sobre '+que+'. Pide que te compartan el archivo con permiso de edición.';
  if(st===404) return 'No encontré '+que+' en OneDrive. Revisa app/config.js (configurar.html).';
  if(st===409||st===423) return 'El Excel está ocupado o bloqueado; intenta de nuevo en un momento.';
  return 'OneDrive respondió '+st+(m?': '+m:''); }
async function gfetch(path,op,que){ op=op||{};
  for(let k=0;k<4;k++){
    let res; try{ res=await fetch(/^https:/.test(path)?path:GR+path,{method:op.method||'GET',headers:Object.assign({Authorization:'Bearer '+await token()},op.body&&!(op.body instanceof Blob)?{'Content-Type':'application/json'}:{},op.headers||{}),body:op.body instanceof Blob?op.body:op.body?JSON.stringify(op.body):undefined}); }
    catch(e){ if(e&&e.code) throw e; throw {code:'unavailable',message:'Sin conexión con OneDrive.'}; }
    if(res.status===429||res.status===503||res.status===504){ const ra=+res.headers.get('Retry-After')||2; await new Promise(r=>setTimeout(r,Math.min(ra,8)*1000)); continue; }
    const txt=await res.text(); let j=null; try{ j=txt?JSON.parse(txt):null; }catch(e){}
    if(!res.ok) throw {code:'graph',status:res.status,message:gErr(res.status,j,que||'el Excel')};
    return j; }
  throw {code:'unavailable',message:'OneDrive está ocupado; se reintenta después.'};
}
const WB=()=>`/drives/${CFG.driveId}/items/${CFG.workbookId}/workbook`;
async function gBatch(reqs){ // hasta 20 lecturas en una sola llamada
  const j=await gfetch('/$batch',{method:'POST',body:{requests:reqs.map((u,i)=>({id:String(i),method:'GET',url:u}))}});
  const out=[]; (j.responses||[]).forEach(r=>{out[+r.id]=r;}); return out; }
function filas(values){ // [[encabezados],...] → {H, rows:[{i, v}]}
  const H=(values[0]||[]).map(hnorm); return {H,rows:values.slice(1).map((v,i)=>({i,v}))}; }
function docsDe(values){ const {H,rows}=filas(values), ji=H.findIndex(h=>h.startsWith('datos')), ii=H.indexOf('id'), out={}, idx={};
  rows.forEach(({i,v})=>{ const id=String(v[ii]??'').trim(); if(!id) return; let d=null; try{ d=JSON.parse(v[ji]); }catch(e){} if(!d||typeof d!=='object') return; d.id=d.id||id; out[id]=d; idx[id]=i; });
  return {out,idx,H}; }
function configDe(nom,values){ const {H,rows}=filas(values), col=k=>H.findIndex(h=>h.startsWith(hnorm(k))), R=rows.map(r=>r.v).filter(v=>v.some(c=>String(c).trim()!==''));
  const S=(v,k)=>{const i=col(k);return i<0?'':String(v[i]??'').trim();}, N=(v,k)=>num(S(v,k)), si=x=>/^s/i.test(norm(x));
  if(nom==='catalogo') return R.filter(v=>S(v,'Código')&&S(v,'Material')&&norm(S(v,'Estado'))!=='inactivo').map(v=>({c:S(v,'Código'),n:S(v,'Material'),u:S(v,'Unidad')||'und',cat:S(v,'Categoría'),p:N(v,'Precio')}));
  if(nom==='kits') return R.filter(v=>S(v,'Tipo')&&S(v,'Código')).map(v=>({t:S(v,'Tipo'),c:S(v,'Código'),b:N(v,'Cant. fija'),per:N(v,'Cant. por'),desde:S(v,'Desde')===''?null:N(v,'Desde'),hasta:S(v,'Hasta')===''?null:N(v,'Hasta'),olv:si(S(v,'Se suele'))}));
  if(nom==='tipos') return R.filter(v=>S(v,'Código')).map(v=>({t:S(v,'Código'),n:S(v,'Tipo de trabajo'),u:S(v,'Unidad'),tip:N(v,'Tamaño')}));
  if(nom==='tecnicos') return R.filter(v=>S(v,'Código')&&S(v,'Nombre')&&norm(S(v,'Activo'))!=='no').map(v=>({id:S(v,'Código'),n:S(v,'Nombre'),zona:S(v,'Zona'),cel:S(v,'Celular'),correo:S(v,'Correo').toLowerCase()}));
  if(nom==='historial') return R.filter(v=>S(v,'Obra')&&S(v,'Código')).map(v=>({o:S(v,'Obra'),nom:S(v,'Nombre'),cli:S(v,'Cliente'),t:S(v,'Tipo'),tam:N(v,'Tamaño'),mes:S(v,'Mes'),c:S(v,'Código'),q:N(v,'Cantidad'),ad:si(S(v,'Pedido adicional'))}));
  return []; }

/* ---- adaptador con la misma forma que la base del artefacto: collection().doc().set/update y onSnapshot ---- */
const GSUB={}, GIDX={}; let GCONF_AT=0, gTimer=null, gLeyendo=false;
async function gLeer(conConfig){
  if(gLeyendo) return; gLeyendo=true;
  try{ const cols=Object.keys(GT), cn=conConfig?Object.keys(GCONF):[];
    const rs=await gBatch([...cols.map(c=>`${WB()}/tables/${GT[c]}/range`),...cn.map(c=>`${WB()}/tables/${GCONF[c]}/range`)]);
    const malas=rs.map((r,i)=>r&&r.status>=300?(cols[i]?GT[cols[i]]:GCONF[cn[i-cols.length]])+' ('+r.status+')':null).filter(Boolean);
    if(malas.length) throw {code:'graph',status:rs.find(r=>r&&r.status>=300).status,message:'No pude leer estas tablas del Excel: '+malas.join(', ')+'. Revisa que el archivo sea la plantilla Base_Proyectos.xlsx.'};
    cols.forEach((c,i)=>{ const {out,idx}=docsDe(rs[i].body.values||[]); GIDX[c]=idx; emitir(c,out); });
    if(conConfig){ const cf={at:nowISO()}; cn.forEach((c,k)=>{ cf[c]=configDe(c,rs[cols.length+k].body.values||[]); });
      const conf={}; if(cf.catalogo.length) conf.catalogo={items:cf.catalogo,fuente:'Excel en OneDrive',at:cf.at};
      if(cf.kits.length) conf.kits={kits:cf.kits,tipos:cf.tipos.length?cf.tipos:TIPOS,at:cf.at};
      if(cf.historial.length) conf.historial={rows:cf.historial,at:cf.at};
      if(cf.tecnicos.length) conf.tecnicos={list:cf.tecnicos,at:cf.at};
      GCONF_AT=Date.now(); emitir('config',conf); }
    UI.leido=nowISO(); UI.dbErr=''; save('sodia-cache',{at:UI.leido,st:ST});
  }catch(e){ UI.dbErr=e&&e.code==='unavailable'?'Sin conexión: muestra lo último que se cargó.':(e&&e.message)||'No se pudo leer el Excel.'; Object.keys(GSUB).forEach(c=>loaded.add(c)); pintar(); }
  finally{ gLeyendo=false; }
}
function emitir(c,m){ (GSUB[c]||[]).forEach(cb=>cb({docs:Object.entries(m).map(([id,d])=>({id,data:()=>d})),metadata:{fromCache:false}})); }
async function gEscribir(col,id,data,t){
  if(col==='config'){ // en OneDrive la configuración vive en las tablas del Excel; solo se agregan referencias nuevas al catálogo
    if(id==='catalogo'&&data&&Array.isArray(data.items)){ const ya=new Set(CATL.map(m=>m.c)), nuevos=data.items.filter(m=>!ya.has(m.c));
      if(nuevos.length) await gfetch(`${WB()}/tables/${GCONF.catalogo}/rows/add`,{method:'POST',body:{values:nuevos.map(m=>[m.c,m.n,m.u,m.cat,m.p||0,'Activo'])}},'la tabla del catálogo'); }
    return; }
  const tb=GT[col]; if(!tb) return;
  const j=await gfetch(`${WB()}/tables/${tb}/range`,null,'la tabla '+tb); // lectura fresca: el índice de fila puede haber cambiado
  const {out,idx,H}=docsDe(j.values||[]), prev=out[id];
  const doc=t==='set'?clone(data):Object.assign({},prev||ST[col][id]||{},clone(data)); doc.id=id;
  const js=JSON.stringify(doc); if(js.length>32000) throw {code:'graph',message:'El registro es demasiado grande para una celda de Excel.'};
  const f=GFMT[col], fila=H.map(h=>h.startsWith('datos')?js:celda(f[h]?f[h](doc):''));
  if(prev&&idx[id]!=null) await gfetch(`${WB()}/tables/${tb}/rows/itemAt(index=${idx[id]})/range`,{method:'PATCH',body:{values:[fila]}},'la tabla '+tb);
  else await gfetch(`${WB()}/tables/${tb}/rows/add`,{method:'POST',body:{values:[fila]}},'la tabla '+tb);
}
const GDB={ collection:c=>({ doc:id=>({ set:d=>gEscribir(c,id,d,'set'), update:d=>gEscribir(c,id,d,'update'), delete:()=>Promise.reject({code:'graph',message:'Para borrar, hazlo directamente en el Excel.'}) }),
  onSnapshot:(cb)=>{ (GSUB[c]=GSUB[c]||[]).push(cb); } }) };
async function gCargarDemo(){ // escribe los datos de ejemplo en bloque, una llamada por tabla
  const por={}; seedDocs().forEach(([c,id,d])=>{ if(GT[c]) (por[c]=por[c]||[]).push(d); });
  for(const c of Object.keys(por)){ const j=await gfetch(`${WB()}/tables/${GT[c]}/range`,null,'la tabla '+GT[c]); const {H}=docsDe(j.values||[]), f=GFMT[c];
    await gfetch(`${WB()}/tables/${GT[c]}/rows/add`,{method:'POST',body:{values:por[c].map(d=>H.map(h=>h.startsWith('datos')?JSON.stringify(d):celda(f[h]?f[h](d):'')))}},'la tabla '+GT[c]); }
  await gLeer(false);
}

/* ---- fotos y firmas: archivos en la carpeta de evidencias ---- */
async function gSubir(nombre,blob){
  const it=await gfetch(`/drives/${CFG.driveId}/items/${CFG.fotosId}:/${encodeURIComponent(nombre)}:/content?@microsoft.graph.conflictBehavior=rename`,{method:'PUT',body:blob,headers:{'Content-Type':blob.type}},'la carpeta de evidencias');
  return {id:it.id,n:it.name,url:okUrl(it.webUrl)}; }
async function subirAdjuntosGraph(op){ const d=op.data;
  for(const f of (op.fotos||[])){ if(f.hecha||!f.full) continue;
    const it=await gSubir(f.titulo,b64toBlob(f.full.split(',')[1],'image/jpeg')), prev=(d.fotos||[])[f.i];
    if(prev&&prev.thumb) IMG[it.id]=prev.thumb; if(d.fotos) d.fotos[f.i]=it; f.hecha=true; delete f.full; }
  if(typeof d.firma==='string'&&d.firma.startsWith('data:image/png')){ const it=await gSubir(`${op.id}_firma.png`,b64toBlob(d.firma.split(',')[1],'image/png')); IMG[it.id]=d.firma; d.firma=it; }
}
let gImgP=false;
async function cargarImgs(){
  if(!GRAPH_ON||gImgP) return; const ids=[...new Set([...document.querySelectorAll('img[data-gid]')].map(i=>i.dataset.gid))].filter(id=>!(id in IMG)).slice(0,20);
  if(!ids.length||!enLinea()) return; gImgP=true;
  try{ const rs=await gBatch(ids.map(id=>`/drives/${CFG.driveId}/items/${id}/thumbnails`));
    ids.forEach((id,k)=>{ const t=rs[k]&&rs[k].body&&rs[k].body.value&&rs[k].body.value[0]; IMG[id]=t?okUrl((t.large||t.medium||{}).url):''; }); }
  catch(e){ ids.forEach(id=>{ if(!(id in IMG)) IMG[id]=''; }); }
  finally{ gImgP=false; }
  document.querySelectorAll('img[data-gid]').forEach(i=>{ const u=IMG[i.dataset.gid]; if(u) i.src=u; });
}
function autoTec(){ if(!GRAPH_ON||UI.tec) return;
  const guardado=load('sodia-tec',null), correo=String((CUENTA&&CUENTA.username)||'').toLowerCase();
  const t=TECS.find(x=>x.correo&&x.correo===correo)||TECS.find(x=>x.id===guardado);
  if(t){ UI.tec=t.id; save('sodia-tec',t.id); } }
async function gBoot(){
  MODO='cargando'; pintar(true);
  try{ await msalInit(); }catch(e){ UI.authErr='No cargó el inicio de sesión de Microsoft: '+((e&&e.message)||e); }
  if(!CUENTA){ MODO='login'; pintar(true); return false; }
  const c=load('sodia-cache',null); if(c&&c.st){ COLS.forEach(k=>{ if(c.st[k]) ST[k]=c.st[k]; }); applyConfig(); UI.leido=c.at; autoTec(); }
  DB=GDB; return true;
}
function gArrancar(){
  gLeer(true).then(()=>{ autoTec(); pintar(); });
  clearInterval(gTimer); gTimer=setInterval(()=>{ if(document.visibilityState!=='hidden'&&enLinea()) gLeer(Date.now()-GCONF_AT>10*60e3); },30e3);
  document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='visible'&&enLinea()) gLeer(false); });
  try{ gfetch(`/drives/${CFG.driveId}/items/${CFG.workbookId}?$select=webUrl,name`).then(j=>{LIBRO=j;pintar();}).catch(()=>{}); }catch(e){}
}
