/* ================= OneDrive / Excel (Microsoft Graph) =================
   Se activa solo en campo.html y oficina.html cuando app/config.js trae clientId.
   Sin config.js (o vacío) las páginas funcionan como muestra con datos de ejemplo. */
const CFG=(FIJA&&window.SODIA_CONFIG&&window.SODIA_CONFIG.clientId)?window.SODIA_CONFIG:null;
const GRAPH_ON=!!CFG;
const GR='https://graph.microsoft.com/v1.0', SCOPES=['User.Read','Files.ReadWrite.All'];
let MSAL=null, CUENTA=null, LIBRO=null;
const IMG={}; // id de archivo en OneDrive → url de miniatura
// Tablas del Excel = tablas de datos/sql/schema.sql (mismo nombre y columnas). Rápidas: cada 30 s; catálogo e historial: cada 10 min.
const TB_RAP=['clientes','tecnicos','usuarios','proveedores','checklist_items','proyectos','proyecto_tecnicos','requerimientos','requerimiento_items','cotizaciones','despachos','recepciones','recepcion_faltantes','items_nuevos','visitas','cierres','cierre_checklist','cierre_breakers','evidencias','eventos'];
const TB_LEN=['categorias','materiales','tipos_trabajo','kit_lineas','historial_obras','historial_items'];
const APROB=['aprobado','despachado','incompleto','recibido'];
const RAW={}; // tabla → {H:[columnas], rows:[{i, o:{columna:valor}}]}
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
function tabla(values){ const H=(values[0]||[]).map(h=>String(h).trim());
  return {H,rows:values.slice(1).map((v,i)=>({i,o:Object.fromEntries(H.map((h,k)=>[h,v[k]]))}))}; }
const tx=v=>v==null?'':String(v).trim();
const bo=v=>v===true||/^(true|verdadero|s[ií]|1)$/i.test(tx(v));
const nu=v=>v===''||v==null?null:num(v);
function fe(v){ if(typeof v==='number'&&v>20000) return new Date(Math.round((v-25569)*864e5)+5*36e5).toISOString(); const s=tx(v); if(!s) return ''; const d=Date.parse(s); return isFinite(d)?new Date(d).toISOString():s; }
function feW(iso){ if(!iso) return ''; const t=Date.parse(iso); if(!isFinite(t)) return ''; return new Date(t-5*36e5).toISOString().slice(0,19)+'-05:00'; } // hora de Colombia
const R=t=>(RAW[t]?RAW[t].rows:[]).map(r=>r.o);
const llaveDe=(t,o)=>({proyecto_tecnicos:tx(o.proyecto_id)+'|'+tx(o.tecnico_id),cierre_checklist:tx(o.cierre_id)+'|'+tx(o.item_id),recepcion_faltantes:tx(o.recepcion_id)+'|'+tx(o.req_item_id),historial_items:tx(o.obra_id)+'|'+tx(o.material_id)+'|'+bo(o.fue_adicional)})[t]??tx(o[(RAW[t]&&RAW[t].H[0])||'']);

/* ---- de tablas a registros de la app ---- */
function armarConfig(){ const cats=Object.fromEntries(R('categorias').map(c=>[tx(c.categoria_id),tx(c.nombre)])), conf={}, at=nowISO();
  const cat=R('materiales').filter(m=>tx(m.material_id)&&tx(m.nombre)&&tx(m.estado)!=='inactivo').map(m=>({c:tx(m.material_id),n:tx(m.nombre),u:tx(m.unidad)||'und',cat:cats[tx(m.categoria_id)]||'',p:num(m.precio_ref)}));
  if(cat.length) conf.catalogo={items:cat,fuente:'Excel en OneDrive (tabla materiales)',at};
  const tipos=R('tipos_trabajo').filter(t=>tx(t.tipo_id)).map(t=>({t:tx(t.tipo_id),n:tx(t.nombre),u:tx(t.unidad_medida),tip:num(t.tamano_tipico)}));
  const kits=R('kit_lineas').filter(k=>tx(k.tipo_id)&&tx(k.material_id)).map(k=>({t:tx(k.tipo_id),c:tx(k.material_id),b:num(k.cant_fija),per:num(k.cant_por_unidad),desde:nu(k.tamano_desde),hasta:nu(k.tamano_hasta),olv:bo(k.se_suele_olvidar)}));
  if(kits.length) conf.kits={kits,tipos:tipos.length?tipos:TIPOS,at};
  const ob=Object.fromEntries(R('historial_obras').map(o=>[tx(o.obra_id),o]));
  const hist=R('historial_items').filter(h=>ob[tx(h.obra_id)]).map(h=>{const o=ob[tx(h.obra_id)];return {o:tx(o.obra_id),nom:tx(o.nombre),cli:tx(o.cliente_nombre),t:tx(o.tipo_id),tam:num(o.tamano),mes:tx(o.mes),c:tx(h.material_id),q:num(h.cantidad),ad:bo(h.fue_adicional)};});
  if(hist.length) conf.historial={rows:hist,at};
  return conf; }
const inactivo=v=>['false','falso','no'].includes(tx(v).toLowerCase());
function armarRapido(){
  const tecs=R('tecnicos').filter(t=>tx(t.tecnico_id)&&tx(t.nombre)&&!inactivo(t.activo)).map(t=>({id:tx(t.tecnico_id),n:tx(t.nombre),zona:tx(t.zona),cel:tx(t.celular),correo:tx(t.correo).toLowerCase()}));
  const ck=R('checklist_items').filter(c=>tx(c.item_id)&&!inactivo(c.activo)).sort((a,b)=>num(a.orden)-num(b.orden));
  if(ck.length){ Object.keys(CHECK).forEach(k=>delete CHECK[k]); ck.forEach(c=>{CHECK[tx(c.item_id)]=tx(c.texto);}); }
  const tn=id=>(tecs.find(t=>t.id===tx(id))||{n:tx(id)}).n, cli=Object.fromEntries(R('clientes').map(c=>[tx(c.cliente_id),tx(c.nombre)])), prov=Object.fromEntries(R('proveedores').map(p=>[tx(p.proveedor_id),tx(p.nombre)]));
  const by=(t,k)=>{ const m={}; R(t).forEach(o=>{ const v=tx(o[k]); if(v) (m[v]=m[v]||[]).push(o); }); return m; };
  const pt=by('proyecto_tecnicos','proyecto_id'), it=by('requerimiento_items','req_id'), ct=by('cotizaciones','req_id'), ds=by('despachos','req_id'), rc=by('recepciones','req_id'), rf=by('recepcion_faltantes','recepcion_id'), ev=by('eventos','entidad_id'), evi=by('evidencias','proyecto_id'), ckl=by('cierre_checklist','cierre_id'), brk=by('cierre_breakers','cierre_id');
  const ord=(a,k)=>(a||[]).slice().sort((x,y)=>tx(x[k]).localeCompare(tx(y[k]),'es',{numeric:true}));
  const foto=e=>({id:tx(e.archivo_id),n:tx(e.nombre_archivo),url:okUrl(tx(e.url))});
  const out={proyectos:{},reqs:{},visitas:{},cierres:{},nuevos:{}};
  R('proyectos').forEach(p=>{ const id=tx(p.proyecto_id); if(!id) return; const ts=(pt[id]||[]).slice().sort((a,b)=>(tx(a.rol)==='responsable'?0:1)-(tx(b.rol)==='responsable'?0:1));
    out.proyectos[id]={id,nombre:tx(p.nombre),cliente:cli[tx(p.cliente_id)]||tx(p.cliente_id),tipo:tx(p.tipo_id),tam:num(p.tamano),sitio:tx(p.sitio),restriccion:tx(p.restriccion),nTec:num(p.tecnicos_requeridos)||1,
      tecnicos:ts.map(t=>tx(t.tecnico_id)),estado:tx(p.estado)||'planeacion',creado:fe(p.creado_en),montadoPor:tn(p.montado_por)}; });
  const codItem=o=>tx(o.material_id)||tx(o.item_nuevo_id);
  R('requerimientos').forEach(r=>{ const id=tx(r.req_id); if(!id) return; const est=tx(r.estado)||'por_aprobar', ap=APROB.includes(est), rows=ord(it[id],'req_item_id');
    const items=rows.map(o=>({c:codItem(o),q:ap?num(nu(o.cantidad_aprobada)??o.cantidad_pedida):num(o.cantidad_pedida)})).filter(i=>i.c&&i.q>0);
    const ajustes=ap?rows.filter(o=>nu(o.cantidad_aprobada)!=null&&num(o.cantidad_aprobada)!==num(o.cantidad_pedida)).map(o=>{const m=mat({c:codItem(o)}),a=num(o.cantidad_aprobada),p=num(o.cantidad_pedida);
      return p===0?`+ ${m.n} (${a} ${m.u})`:a===0?`− ${m.n}`:`${m.n}: ${p} → ${a} ${m.u}`;}):[];
    const cots=ord(ct[id],'cotizacion_id').map(c=>({prov:prov[tx(c.proveedor_id)]||tx(c.proveedor_id),valor:num(c.valor),f:fe(c.registrada_en),el:bo(c.elegida)}));
    const el=cots.find(c=>c.el), recs=ord(rc[id],'recepcion_id'), ult=recs[recs.length-1];
    const falt=est==='incompleto'&&ult?(rf[tx(ult.recepcion_id)]||[]).map(f=>({c:tx(f.req_item_id).slice(id.length+1),q:num(f.cantidad_faltante)})):[];
    const d={id,proyecto:tx(r.proyecto_id),estado:est,items,creado:fe(r.creado_en),por:tn(r.pedido_por),cots:cots.map(({prov,valor,f})=>({prov,valor,f})),urgente:bo(r.urgente),nota:tx(r.nota_tecnico),
      adicional:bo(r.es_adicional),notaDev:tx(r.nota_devolucion),ajustes,faltantes:falt,notaRecibo:ult?tx(ult.nota):'',
      hist:ord(ev[id],'evento_id').map(e=>({f:fe(e.ocurrido_en),quien:tx(e.actor),txt:tx(e.accion)}))};
    if(el) d.compra={prov:el.prov,valor:el.valor}; out.reqs[id]=d; });
  R('visitas').forEach(v=>{ const id=tx(v.visita_id); if(!id) return;
    const inf=(evi[tx(v.proyecto_id)]||[]).find(e=>tx(e.visita_id)===id&&tx(e.tipo)==='informe_visita');
    out.visitas[id]={id,proyecto:tx(v.proyecto_id),tecnico:tn(v.tecnico_id),fecha:fe(v.fecha),avance:num(v.avance_pct),nota:tx(v.nota),pendientes:tx(v.pendientes),novedades:tx(v.novedades),informe:inf?foto(inf):null,fotos:ord((evi[tx(v.proyecto_id)]||[]).filter(e=>tx(e.visita_id)===id&&tx(e.tipo)==='foto_visita'),'evidencia_id').map(foto)}; });
  R('cierres').forEach(c=>{ const id=tx(c.cierre_id); if(!id) return; const es=(evi[tx(c.proyecto_id)]||[]).filter(e=>tx(e.cierre_id)===id), fi=es.find(e=>tx(e.tipo)==='firma');
    out.cierres[id]={id,proyecto:tx(c.proyecto_id),tecnico:tn(c.tecnico_id),fecha:fe(c.enviado_en),estado:tx(c.estado)||'por_revisar',checklist:Object.fromEntries((ckl[id]||[]).map(k=>[tx(k.item_id),bo(k.cumple)])),
      breakers:ord(brk[id],'breaker_id').filter(b=>tx(b.numero)||tx(b.alimenta)).map(b=>({n:tx(b.numero),d:tx(b.alimenta)})),recibe:{nombre:tx(c.recibe_nombre),cargo:tx(c.recibe_cargo)},nota:tx(c.observaciones),
      notaDev:tx(c.nota_devolucion),revisado:fe(c.revisado_en),firma:fi?foto(fi):null,fotos:ord(es.filter(e=>tx(e.tipo)==='foto_cierre'),'evidencia_id').map(foto)}; });
  R('items_nuevos').forEach(n=>{ const id=tx(n.item_nuevo_id); if(!id) return;
    out.nuevos[id]={id,n:tx(n.nombre_escrito),u:tx(n.unidad),cat:'',por:tn(n.pedido_por),fecha:fe(n.creado_en),estado:tx(n.estado)||'provisional',parecido:tx(n.material_parecido_id),proyecto:tx(n.proyecto_id),destino:tx(n.material_destino_id),revisado:fe(n.revisado_en)}; });
  return {tecs,out}; }

/* ---- lectura periódica ---- */
const GSUB={}; let GCONF_AT=0, gTimer=null, gLeyendo=false;
async function leerTablas(lista){
  for(let k=0;k<lista.length;k+=20){ const parte=lista.slice(k,k+20), rs=await gBatch(parte.map(t=>`${WB()}/tables/${t}/range`));
    const malas=parte.filter((t,i)=>!rs[i]||rs[i].status>=300);
    if(malas.length) throw {code:'graph',status:(rs.find(r=>r&&r.status>=300)||{}).status,message:'No pude leer estas tablas del Excel: '+malas.join(', ')+'. Revisa que sea SODIA_BaseDatos.xlsx sin cambios en los nombres de las tablas.'};
    parte.forEach((t,i)=>{ RAW[t]=tabla(rs[i].body.values||[]); }); } }
function publicar(){ const {tecs,out}=armarRapido(), conf=armarConfig(); if(tecs.length) conf.tecnicos={list:tecs,at:nowISO()};
  emitir('config',conf); Object.keys(out).forEach(c=>emitir(c,out[c])); }
async function gLeer(conConfig){
  if(gLeyendo) return; gLeyendo=true;
  try{ await leerTablas(conConfig?[...TB_RAP,...TB_LEN]:TB_RAP); if(conConfig) GCONF_AT=Date.now();
    publicar(); UI.leido=nowISO(); UI.dbErr=''; save('sodia-cache',{at:UI.leido,raw:RAW});
  }catch(e){ UI.dbErr=e&&e.code==='unavailable'?'Sin conexión: muestra lo último que se cargó.':(e&&e.message)||'No se pudo leer el Excel.'; Object.keys(GSUB).forEach(c=>loaded.add(c)); pintar(); }
  finally{ gLeyendo=false; }
}
function emitir(c,m){ (GSUB[c]||[]).forEach(cb=>cb({docs:Object.entries(m).map(([id,d])=>({id,data:()=>d})),metadata:{fromCache:false}})); }

/* ---- de registros de la app a filas: agrega o actualiza por llave; nada se borra ---- */
const tecId=n=>{ const t=TECS.find(x=>x.n===n||x.id===n); return t?t.id:(UI.tec||''); };
function usuarioPor(rol){ const c=String((CUENTA&&CUENTA.username)||'').toLowerCase(), us=R('usuarios');
  const u=us.find(x=>c&&tx(x.correo).toLowerCase()===c)||us.find(x=>tx(x.rol)===rol); return u?tx(u.usuario_id):''; }
function sigCod(t,col,pref,pad){ let m=0; R(t).forEach(o=>{ const r=new RegExp('^'+pref+'(\\d+)$').exec(tx(o[col])); if(r) m=Math.max(m,+r[1]); }); return pref+String(m+1).padStart(pad,'0'); }
const ORDEN_ESCRITURA=['clientes','proveedores','proyectos','proyecto_tecnicos','items_nuevos','requerimientos','requerimiento_items','cotizaciones','despachos','recepciones','recepcion_faltantes','visitas','cierres','cierre_checklist','cierre_breakers','evidencias','eventos','materiales'];
async function aplicar(cambios){ // {tabla:[{columna:valor}]}
  const ts=ORDEN_ESCRITURA.filter(t=>cambios[t]&&cambios[t].length); if(!ts.length) return;
  await leerTablas(ts); // lectura fresca: índices de fila al día
  for(const t of ts){ const {H,rows}=RAW[t], idx={}; rows.forEach(r=>{ const k=llaveDe(t,r.o); if(k&&!(k in idx)) idx[k]=r; });
    const nuevas=[];
    for(const o of cambios[t]){ const k=llaveDe(t,o), ya=idx[k];
      const val=(h,base)=>h in o?(o[h]==null?'':o[h]):base;
      if(ya&&ya.i>=0){ const fila=H.map(h=>val(h,ya.o[h]??'')), vieja=H.map(h=>ya.o[h]??'');
        if(fila.some((v,j)=>String(v)!==String(vieja[j]))){ await gfetch(`${WB()}/tables/${t}/rows/itemAt(index=${ya.i})/range`,{method:'PATCH',body:{values:[fila.map(celda)]}},'la tabla '+t); Object.assign(ya.o,o); } }
      else if(!ya){ nuevas.push(H.map(h=>celda(val(h,'')))); idx[k]={i:-1,o}; } }
    if(nuevas.length){ await gfetch(`${WB()}/tables/${t}/rows/add`,{method:'POST',body:{values:nuevas}},'la tabla '+t); } }
}
function filasDe(col,id,d,prev){ const C={}, P=(t,o)=>(C[t]=C[t]||[]).push(o), ahora=feW(nowISO());
  if(col==='proyectos'){ let cl=R('clientes').find(c=>tx(c.nombre).toLowerCase()===tx(d.cliente).toLowerCase());
    if(!cl&&d.cliente){ cl={cliente_id:sigCod('clientes','cliente_id','CL-',3),nombre:d.cliente,activo:true}; P('clientes',cl); }
    P('proyectos',{proyecto_id:id,nombre:d.nombre,cliente_id:cl?tx(cl.cliente_id):'',tipo_id:d.tipo,tamano:num(d.tam),sitio:d.sitio||'',restriccion:d.restriccion||'',tecnicos_requeridos:num(d.nTec)||1,estado:d.estado,montado_por:tecId(d.montadoPor),creado_en:feW(d.creado),actualizado_en:ahora});
    (d.tecnicos||[]).forEach((t,k)=>P('proyecto_tecnicos',{proyecto_id:id,tecnico_id:t,rol:k?'apoyo':'responsable'})); }
  if(col==='reqs'){ const ap=APROB.includes(d.estado), pe=prev&&prev.estado;
    const fila={req_id:id,proyecto_id:d.proyecto,estado:d.estado,es_adicional:!!d.adicional,urgente:!!d.urgente,nota_tecnico:d.nota||'',nota_devolucion:d.notaDev||'',pedido_por:tecId(d.por),creado_en:feW(d.creado)};
    if(ap&&!(pe&&APROB.includes(pe))){ fila.aprobado_por=usuarioPor('ingeniero'); fila.aprobado_en=ahora; }
    P('requerimientos',fila);
    const ya=R('requerimiento_items').filter(o=>tx(o.req_id)===id), enDoc=new Set();
    (d.items||[]).forEach(i=>{ const k=`${id}-${i.c}`; enDoc.add(k); const nuevo=/^N-/.test(i.c), existe=ya.find(o=>tx(o.req_item_id)===k);
      const o={req_item_id:k,req_id:id,material_id:nuevo?'':i.c,item_nuevo_id:nuevo?i.c:''};
      if(ap){ o.cantidad_aprobada=num(i.q); if(!existe) o.cantidad_pedida=0; } else { o.cantidad_pedida=num(i.q); o.cantidad_aprobada=''; }
      P('requerimiento_items',o); });
    ya.filter(o=>!enDoc.has(tx(o.req_item_id))).forEach(o=>P('requerimiento_items',ap?{req_item_id:tx(o.req_item_id),cantidad_aprobada:0}:{req_item_id:tx(o.req_item_id),cantidad_pedida:0}));
    const provs=R('proveedores').slice();
    (d.cots||[]).forEach((c,k)=>{ let pv=provs.find(p=>tx(p.nombre).toLowerCase()===tx(c.prov).toLowerCase());
      if(!pv){ pv={proveedor_id:sigCod('proveedores','proveedor_id','PR-',2),nombre:c.prov,activo:true}; P('proveedores',pv); provs.push(pv); RAW.proveedores.rows.push({i:-1,o:pv}); }
      P('cotizaciones',{cotizacion_id:`${id}-C${k+1}`,req_id:id,proveedor_id:tx(pv.proveedor_id),valor:num(c.valor),registrada_en:feW(c.f||nowISO()),elegida:!!(d.compra&&d.compra.prov===c.prov&&num(d.compra.valor)===num(c.valor))}); });
    const nD=R('despachos').filter(o=>tx(o.req_id)===id).length, nR=R('recepciones').filter(o=>tx(o.req_id)===id).length;
    if(d.estado==='despachado'&&pe&&pe!=='despachado') P('despachos',{despacho_id:`${id}-D${nD+1}`,req_id:id,tipo:pe==='incompleto'?'faltantes':'completo',despachado_en:ahora,despachado_por:usuarioPor('almacen')});
    if((d.estado==='recibido'||d.estado==='incompleto')&&pe==='despachado'){ const rid=`${id}-RC${nR+1}`;
      P('recepciones',{recepcion_id:rid,req_id:id,despacho_id:nD?`${id}-D${nD}`:'',recibido_en:ahora,recibido_por:UI.tec||tecId(d.por),completo:d.estado==='recibido',nota:d.notaRecibo||''});
      (d.faltantes||[]).forEach(f=>P('recepcion_faltantes',{recepcion_id:rid,req_item_id:`${id}-${f.c}`,cantidad_faltante:num(f.q)})); }
    const nE=R('eventos').filter(o=>tx(o.entidad_id)===id).length;
    (d.hist||[]).slice(nE).forEach((h,k)=>P('eventos',{evento_id:`${id}-E${nE+k+1}`,entidad:'requerimiento',entidad_id:id,accion:h.txt,actor:h.quien,ocurrido_en:feW(h.f)})); }
  if(col==='visitas'){ P('visitas',{visita_id:id,proyecto_id:d.proyecto,tecnico_id:tecId(d.tecnico),fecha:feW(d.fecha),avance_pct:Math.round(num(d.avance)),nota:d.nota||'',pendientes:d.pendientes||'',novedades:d.novedades||''});
    if(d.informe&&(d.informe.id||d.informe.n)) P('evidencias',{evidencia_id:`${id}-INFORME`,tipo:'informe_visita',proyecto_id:d.proyecto,visita_id:id,cierre_id:'',nombre_archivo:d.informe.n||'',archivo_id:d.informe.id||'',url:d.informe.url||'',subido_en:ahora});
    (d.fotos||[]).forEach((f,k)=>{ if(f&&(f.id||f.n)) P('evidencias',{evidencia_id:`${id}-F${k+1}`,tipo:'foto_visita',proyecto_id:d.proyecto,visita_id:id,cierre_id:'',nombre_archivo:f.n||'',archivo_id:f.id||'',url:f.url||'',subido_en:ahora}); }); }
  if(col==='cierres'){ const pr=d.proyecto||id;
    P('cierres',{cierre_id:id,proyecto_id:pr,tecnico_id:tecId(d.tecnico),enviado_en:feW(d.fecha),estado:d.estado,recibe_nombre:(d.recibe||{}).nombre||'',recibe_cargo:(d.recibe||{}).cargo||'',observaciones:d.nota||'',nota_devolucion:d.notaDev||'',revisado_en:d.revisado?feW(d.revisado):''});
    Object.entries(d.checklist||{}).forEach(([k,v])=>P('cierre_checklist',{cierre_id:id,item_id:k,cumple:!!v}));
    const nb=R('cierre_breakers').filter(o=>tx(o.cierre_id)===id).length, bs=d.breakers||[];
    for(let k=0;k<Math.max(nb,bs.length);k++){ const b=bs[k]||{n:'',d:''}; P('cierre_breakers',{breaker_id:`${id}-B${k+1}`,cierre_id:id,numero:b.n,alimenta:b.d}); }
    (d.fotos||[]).forEach((f,k)=>{ if(f&&(f.id||f.n)) P('evidencias',{evidencia_id:`${id}-F${k+1}`,tipo:'foto_cierre',proyecto_id:pr,visita_id:'',cierre_id:id,nombre_archivo:f.n||'',archivo_id:f.id||'',url:f.url||'',subido_en:ahora}); });
    if(d.firma&&(d.firma.id||d.firma.n)) P('evidencias',{evidencia_id:`${id}-FIRMA`,tipo:'firma',proyecto_id:pr,visita_id:'',cierre_id:id,nombre_archivo:d.firma.n||'',archivo_id:d.firma.id||'',url:d.firma.url||'',subido_en:ahora}); }
  if(col==='nuevos') P('items_nuevos',{item_nuevo_id:id,nombre_escrito:d.n,unidad:d.u||'und',pedido_por:tecId(d.por),proyecto_id:d.proyecto||'',creado_en:feW(d.fecha),estado:d.estado,material_parecido_id:d.parecido||'',material_destino_id:d.destino||'',revisado_en:d.revisado?feW(d.revisado):''});
  return C; }
async function gEscribir(col,id,data,t){
  if(col==='config'){ // la configuración vive en las tablas; desde la app solo se agregan materiales validados
    if(id==='catalogo'&&data&&Array.isArray(data.items)){ const ya=new Set(CATL.map(m=>m.c)), cats=R('categorias');
      await aplicar({materiales:data.items.filter(m=>!ya.has(m.c)).map(m=>({material_id:m.c,nombre:m.n,unidad:m.u,categoria_id:tx((cats.find(c=>tx(c.nombre)===m.cat)||{}).categoria_id),precio_ref:num(m.p),estado:'activo',creado_en:feW(nowISO())}))}); }
    return; }
  if(!['proyectos','reqs','visitas','cierres','nuevos'].includes(col)) return;
  const prev=ST[col][id], doc=t==='set'?clone(data):Object.assign({},prev||{},clone(data)); doc.id=id;
  await aplicar(filasDe(col,id,doc,prev));
}
const GDB={ collection:c=>({ doc:id=>({ set:d=>gEscribir(c,id,d,'set'), update:d=>gEscribir(c,id,d,'update'), delete:()=>Promise.reject({code:'graph',message:'Para borrar, hazlo directamente en el Excel.'}) }),
  onSnapshot:(cb)=>{ (GSUB[c]=GSUB[c]||[]).push(cb); } }) };
async function gCargarDemo(){ throw {code:'graph',message:'El Excel SODIA_BaseDatos.xlsx ya trae datos de ejemplo.'}; }

/* ---- fotos y firmas: archivos en la carpeta de evidencias ---- */
// Una carpeta por proyecto dentro de "Evidencias de obra": "P-2026-021 Tablero para aires – piso 3"
function carpetaProyecto(pid){ const p=get('proyectos')[pid]||{};
  return (pid+' '+(p.nombre||'')).replace(/[\\/:*?"<>|#%~&{}]+/g,'-').replace(/\s+/g,' ').trim().slice(0,70).replace(/[.\s]+$/,''); }
const rutaEnc=r=>r.split('/').map(encodeURIComponent).join('/');
async function gSubir(ruta,blob){ // ruta relativa a la carpeta de evidencias, p. ej. "P-2026-021 Tablero…/V-0106_foto1.jpg"
  const put=()=>gfetch(`/drives/${CFG.driveId}/items/${CFG.fotosId}:/${rutaEnc(ruta)}:/content?@microsoft.graph.conflictBehavior=rename`,{method:'PUT',body:blob,headers:{'Content-Type':blob.type}},'la carpeta de evidencias');
  let it; try{ it=await put(); }
  catch(e){ const dir=ruta.split('/').slice(0,-1).join('/'); if(!(e&&e.status===404&&dir)) throw e; // si la carpeta del proyecto no existe, se crea y se reintenta
    await gfetch(`/drives/${CFG.driveId}/items/${CFG.fotosId}/children`,{method:'POST',body:{name:dir,folder:{},'@microsoft.graph.conflictBehavior':'replace'}},'la carpeta de evidencias').catch(()=>{});
    it=await put(); }
  const dir=ruta.split('/').slice(0,-1).join('/');
  return {id:it.id,n:(dir?dir+'/':'')+it.name,url:okUrl(it.webUrl)}; }
async function subirAdjuntosGraph(op){ const d=op.data, pid=d.proyecto||op.id, dir=carpetaProyecto(pid), base=t=>String(t).replace(new RegExp('^'+pid.replace(/[-]/g,'\\-')+'_'),'');
  for(const f of (op.fotos||[])){ if(f.hecha||!f.full) continue;
    const it=await gSubir(dir+'/'+base(f.titulo),b64toBlob(f.full.split(',')[1],'image/jpeg')), prev=(d.fotos||[])[f.i];
    if(prev&&prev.thumb) IMG[it.id]=prev.thumb; if(d.fotos) d.fotos[f.i]=it; f.hecha=true; }
  if(op.col==='visitas'&&op.t==='set'&&!op.informeHecho){ // informe de visita en PDF, en la carpeta del proyecto
    try{ const blob=await informeVisita(Object.assign({},d,{id:op.id}),(op.fotos||[]).map(f=>f.full).filter(Boolean)); d.informe=await gSubir(`${dir}/Informe de visita ${op.id}.pdf`,blob); }
    catch(e){ if(e&&e.code==='unavailable') throw e; aviso('La visita se guardó, pero no se pudo crear el informe en PDF: '+((e&&e.message)||'error')); }
    op.informeHecho=true; }
  (op.fotos||[]).forEach(f=>{ delete f.full; });
  if(typeof d.firma==='string'&&d.firma.startsWith('data:image/png')){ const it=await gSubir(dir+'/cierre_firma.png',b64toBlob(d.firma.split(',')[1],'image/png')); IMG[it.id]=d.firma; d.firma=it; }
}
let gImgP=false;
async function cargarImgs(){
  if(!GRAPH_ON||gImgP) return; const ids=[...new Set([...document.querySelectorAll('img[data-gid]')].map(i=>i.dataset.gid))].filter(id=>!(id in IMG)).slice(0,20);
  if(!ids.length||!enLinea()) return; gImgP=true;
  try{ const rs=await gBatch(ids.map(id=>id.startsWith('n:')?`/drives/${CFG.driveId}/items/${CFG.fotosId}:/${rutaEnc(id.slice(2))}:/thumbnails`:`/drives/${CFG.driveId}/items/${id}/thumbnails`));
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
  const c=load('sodia-cache',null); if(c&&c.raw){ Object.assign(RAW,c.raw); try{ const {tecs,out}=armarRapido(), conf=armarConfig(); if(tecs.length) conf.tecnicos={list:tecs}; ST.config=conf; Object.assign(ST,out); applyConfig(); UI.leido=c.at; autoTec(); }catch(e){} }
  DB=GDB; return true;
}
function gArrancar(){
  gLeer(true).then(()=>{ autoTec(); pintar(); });
  clearInterval(gTimer); gTimer=setInterval(()=>{ if(document.visibilityState!=='hidden'&&enLinea()) gLeer(Date.now()-GCONF_AT>10*60e3); },30e3);
  document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='visible'&&enLinea()) gLeer(false); });
  try{ gfetch(`/drives/${CFG.driveId}/items/${CFG.workbookId}?$select=webUrl,name`).then(j=>{LIBRO=j;pintar();}).catch(()=>{}); }catch(e){}
}
