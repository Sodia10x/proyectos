/* ================= Pintar ================= */
function escribiendo(){ const a=document.activeElement; return !!(a&&a.closest&&a.closest('#app')&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)&&!['checkbox','range','file','radio'].includes(a.type)); }
function pintar(force){
  if(!force&&escribiendo()){ UI.dirty=true; return; } UI.dirty=false;
  document.querySelectorAll('.sw button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===UI.vista)));
  const vacio=MODO==='vivo'&&loaded.has('proyectos')&&!Object.keys(ST.proyectos).length;
  $('#note').innerHTML=`<span class="pill"><i class="dot ${MODO==='vivo'?'on':MODO==='local'?'off':'wait'}"></i>${MODO==='vivo'?'Base compartida en vivo':MODO==='local'?(FIJA?'Muestra':'Vista previa: sin base compartida'):'Conectando…'}</span>
   <span>${MODO==='vivo'?'Lo que registra <b>Campo</b> aparece en <b>Oficina</b> al instante (ábrelos en dos pestañas o dos equipos).':MODO==='local'?(FIJA?'Versión de muestra con datos de ejemplo: los cambios no se guardan. En producción se guardan en OneDrive.':'Los cambios se pierden al recargar. Ábrelo desde claude.ai para guardar.'):''}</span>
   ${FIJA?'':`<span class="pill"><i class="dot ${MCP?'on':'off'}"></i>${MCP?'Google Drive para fotos y Sheets':'Google Drive no disponible aquí'}</span>`}
   ${UI.lento?'<span class="pill"><i class="dot wait"></i>La base tarda en responder; lo que ves puede estar desactualizado</span>':''}${UI.dbErr?`<span class="pill"><i class="dot off"></i>${esc(UI.dbErr)}</span>`:''}${UI.busy?`<span class="pill"><i class="dot wait"></i>${esc(UI.busy)}</span>`:''}
   ${vacio?'<button class="btn sm pri" data-a="demo">Cargar datos de ejemplo</button>':''}`;
  if(MODO==='cargando'){ $('#app').innerHTML='<div class="empty">Conectando con la base del prototipo…</div>'; return; }
  if(vacio){ $('#app').innerHTML='<div class="panel" style="max-width:620px;margin:30px auto;text-align:center"><h3>La base del prototipo está vacía</h3><p class="muted">Carga los datos de ejemplo de SODIA (8 proyectos, 9 requerimientos, visitas con fotos y un cierre por revisar) para probar Campo y Oficina.</p><button class="btn pri" data-a="demo">Cargar datos de ejemplo</button></div>'; return; }
  $('#app').innerHTML=UI.vista==='campo'?vCampo():vOficina();
  if(UI.vista==='campo'&&UI.cs==='cierre') firmaInit();
  if(UI.vista==='oficina'&&UI.rol==='gerencia') curva();
}
document.addEventListener('focusout',()=>setTimeout(()=>{ if(UI.dirty&&!escribiendo()) pintar(); },60));

/* ================= Acciones ================= */
function idsSeguidos(col,pref,pad,n){ const out=[]; let m=0; Object.keys(get(col)).forEach(id=>{const r=/(\d+)$/.exec(id);if(r&&id.startsWith(pref))m=Math.max(m,+r[1]);}); for(let i=1;i<=n;i++) out.push(pref+String(m+i).padStart(pad,'0')); return out; }
const tecN=()=>tecNom(UI.tec);
async function hecho(fn){ try{ await fn(); }catch(e){ aviso(errTxt(e)); } pintar(true); }

async function enviarForm(){
  const f=UI.cf, it=f.items.filter(i=>i.on&&num(i.q)>0);
  if(f.modo==='montar'){ const p=f.p; if(!p.nombre.trim()||!p.cliente.trim()) return aviso('Escribe el nombre del proyecto y el cliente.'); if(!(num(p.tam)>0)) return aviso('Escribe la cantidad de '+uni(p.tipo)+'.'); }
  if(!it.length) return aviso('Marca al menos un material.');
  const ops=[], pid=f.modo==='montar'?nextId('proyectos','P-2026-',3):f.pid, t=nowISO();
  if(f.modo==='montar'){ const p=f.p; ops.push({t:'set',col:'proyectos',id:pid,data:{id:pid,nombre:p.nombre.trim(),cliente:p.cliente.trim(),tipo:p.tipo,tam:num(p.tam),sitio:p.sitio.trim()||'Por definir',restriccion:p.restriccion.trim(),nTec:Math.max(1,num(p.nTec)),tecnicos:[UI.tec],estado:'planeacion',creado:t,montadoPor:tecN()}}); }
  const tmp=it.filter(i=>String(i.c).startsWith('TMP:')), nids=idsSeguidos('nuevos','N-',3,tmp.length);
  tmp.forEach((i,k)=>{ const pr=parecidos(i.n)[0]; ops.push({t:'set',col:'nuevos',id:nids[k],data:{id:nids[k],n:i.n,u:i.u,cat:'Por definir',por:tecN(),fecha:t,estado:'provisional',parecido:pr?pr.m.c:'',proyecto:pid}}); i.c=nids[k]; });
  const items=it.map(i=>({c:i.c,q:num(i.q)}));
  if(f.modo==='montar'||f.modo==='pedir'){ const rid=nextId('reqs','R-2026-',4);
    ops.push({t:'set',col:'reqs',id:rid,data:{id:rid,proyecto:pid,estado:'por_aprobar',items,creado:t,por:tecN(),cots:[],urgente:!!f.urgente,nota:f.nota.trim(),adicional:f.modo==='pedir'&&reqsDe(pid).length>0,notaDev:'',ajustes:[],hist:[hist(f.modo==='montar'?'Montó el proyecto y el requerimiento':'Pidió material',tecN())]}});
    UI.cs='obra'; UI.cObra=pid; UI.cf=null;
    await enviarCampo(ops,`Listo: ${rid} enviado al ingeniero.`,`SODIA · ${(get('proyectos')[pid]||ops[0].data).nombre}\nNuevo requerimiento ${rid} (${items.length} ítems) de ${tecN()} para aprobar.`);
  } else { const r=get('reqs')[f.rid];
    const data=f.modo==='fix'?{items,estado:'por_aprobar',urgente:!!f.urgente,nota:f.nota.trim(),notaDev:'',hist:[...(r.hist||[]),hist('Corrigió y reenvió',tecN())]}:{items,urgente:!!f.urgente,nota:f.nota.trim(),hist:[...(r.hist||[]),hist('Ajustó la lista dentro de la hora',tecN())]};
    ops.push({t:'update',col:'reqs',id:f.rid,data}); UI.cs='obra'; UI.cf=null;
    await enviarCampo(ops,f.modo==='fix'?`${f.rid} reenviado al ingeniero.`:`${f.rid} actualizado.`,f.modo==='fix'?`SODIA · ${f.rid} corregido por ${tecN()}, listo para revisar.`:''); }
  pintar(true);
}
async function enviarVisita(){ const f=UI.cf; if(!f.nota.trim()&&!(f.fotos||[]).length) return aviso('Escribe qué se hizo o agrega una foto.');
  const vid=nextId('visitas','V-',4), p=get('proyectos')[f.pid], ops=[];
  ops.push({t:'set',col:'visitas',id:vid,data:{id:vid,proyecto:f.pid,tecnico:tecN(),fecha:nowISO(),avance:num(f.avance),nota:f.nota.trim(),fotos:sinFull(f.fotos)},fotos:(f.fotos||[]).map((x,i)=>({i,full:x.full,titulo:`${f.pid}_${vid}_foto${i+1}.jpg`}))});
  if(p.estado==='planeacion') ops.push({t:'update',col:'proyectos',id:f.pid,data:{estado:'en_ejecucion'}});
  UI.cs='obra'; UI.cf=null; await enviarCampo(ops,'Reporte de visita enviado.',`SODIA · ${p.nombre}: ${tecN()} reportó ${num(f.avance)} % de avance.`); pintar(true); }
async function enviarCierre(){ const f=UI.cf, p=get('proyectos')[f.pid];
  if(!(f.fotos||[]).length) return aviso('Agrega al menos una foto del trabajo terminado.');
  const falta=Object.keys(CHECK).filter(k=>!f.check[k]); if(falta.length) return aviso('Falta marcar el chequeo: '+CHECK[falta[0]].toLowerCase()+'.');
  const brk=f.brk.filter(b=>b.n.trim()||b.d.trim()); if(['tablero','ups'].includes(p.tipo)&&!brk.length) return aviso('Identifica al menos un breaker y qué alimenta.');
  if(!f.recibe.nombre.trim()) return aviso('Escribe quién recibe la obra.'); if(!f.firma) return aviso('Falta la firma de quien recibe.');
  const ops=[{t:'set',col:'cierres',id:f.pid,data:{id:f.pid,proyecto:f.pid,tecnico:tecN(),fecha:nowISO(),estado:'por_revisar',checklist:Object.assign({},f.check),breakers:brk,recibe:{nombre:f.recibe.nombre.trim(),cargo:f.recibe.cargo.trim()},nota:f.nota.trim(),firma:f.firma,fotos:sinFull(f.fotos)},fotos:f.fotos.map((x,i)=>({i,full:x.full,titulo:`${f.pid}_cierre_foto${i+1}.jpg`}))},
    {t:'update',col:'proyectos',id:f.pid,data:{estado:'entregado'}}];
  UI.cs='obra'; UI.cf=null; await enviarCampo(ops,'Cierre enviado a coordinación.',`SODIA · ${p.nombre} (${p.cliente}): ${tecN()} envió el cierre de obra para revisar.`); pintar(true); }

async function exportar(){ UI.busy='Exportando a Google Sheets…'; UI.exp=null; pintar(true);
  try{ const X=await xlsxLib(), wb=X.utils.book_new(), add=(n,rows)=>{const ws=X.utils.aoa_to_sheet(rows); ws['!cols']=rows[0].map((_,j)=>({wch:Math.min(48,Math.max(10,...rows.map(r=>String(r[j]??'').length)))})); X.utils.book_append_sheet(wb,ws,n);};
    const ps=S('proyectos'),rs=S('reqs'),T=(id)=>tecNom(id);
    add('LEAME',[['Corte del prototipo SODIA · '+new Date().toLocaleString('es-CO')],['CAMPO = lo que registró el técnico. OFICINA = lo que registró la oficina. Datos de ejemplo.']]);
    add('CAMPO · Proyectos montados',[['Proyecto','Nombre','Cliente','Tipo y tamaño','Sitio','Técnicos','Montado por','Fecha','Condiciones','Estado'],...ps.map(p=>[p.id,p.nombre,p.cliente,tipoTxt(p),p.sitio,(p.tecnicos||[]).map(T).join(', '),p.montadoPor,fecha(p.creado),p.restriccion,ETAPA[p.estado]||p.estado])]);
    add('CAMPO · Requerimientos',[['Requerimiento','Proyecto','Pedido por','Fecha','Urgente','Adicional','N.º ítems','Nota del técnico','Estado actual'],...rs.map(r=>[r.id,r.proyecto,r.por,fecha(r.creado),r.urgente?'Sí':'',r.adicional?'Sí':'',(r.items||[]).length,r.nota,estadoReq(r)[0]])]);
    add('CAMPO · Ítems pedidos',[['Requerimiento','Código','Material','Cantidad','Unidad','Precio ref.'],...rs.flatMap(r=>(r.items||[]).map(i=>[r.id,i.c,mat(i).n,i.q,mat(i).u,mat(i).p||0]))]);
    add('CAMPO · Visitas y fotos',[['Visita','Proyecto','Técnico','Fecha','Avance %','Nota','Fotos','Fotos en Drive'],...S('visitas').map(v=>[v.id,v.proyecto,v.tecnico,new Date(v.fecha).toLocaleString('es-CO'),v.avance,v.nota,(v.fotos||[]).length,(v.fotos||[]).map(f=>f.drive&&f.drive.url||'').filter(Boolean).join(' ')])]);
    add('CAMPO · Cierres de obra',[['Proyecto','Técnico','Fecha','Quién recibe','Breakers identificados','Chequeo completo','Fotos','Estado'],...S('cierres').map(c=>[c.proyecto,c.tecnico,fecha(c.fecha),(c.recibe||{}).nombre+' – '+(c.recibe||{}).cargo,(c.breakers||[]).map(b=>b.n+': '+b.d).join('; '),Object.values(c.checklist||{}).every(Boolean)?'Sí':'No',(c.fotos||[]).length,c.estado])]);
    add('CAMPO · Ítems nuevos',[['ID','Como lo escribió el técnico','Unidad','Pedido por','Proyecto','Estado','Quedó como'],...S('nuevos').map(n=>[n.id,n.n,n.u,n.por,n.proyecto,n.estado,n.destino||n.codigo||''])]);
    add('OFICINA · Aprobaciones',[['Requerimiento','Proyecto','Fecha','Decisión','Ajustes','Nota de devolución'],...rs.flatMap(r=>(r.hist||[]).filter(h=>h.quien==='Ingeniero').map(h=>[r.id,r.proyecto,fecha(h.f),h.txt,(r.ajustes||[]).join('; '),r.notaDev||'']))]);
    add('OFICINA · Compras y despachos',[['Requerimiento','Proyecto','Proveedor','Valor cotizado','Valor de referencia','Estado'],...rs.flatMap(r=>(r.cots||[]).map(c=>[r.id,r.proyecto,c.prov,c.valor,Math.round(costo(r.items)),estadoReq(r)[0]]))]);
    add('OFICINA · Carga por técnico',[['Técnico','Proyectos activos','Cuáles','Último reporte'],...TECS.map(t=>{const m=ps.filter(p=>p.estado!=='cerrado'&&(p.tecnicos||[]).includes(t.id)),v=S('visitas').filter(x=>x.tecnico===t.n).sort((a,b)=>a.fecha<b.fecha?1:-1)[0];return [t.n,m.length,m.map(p=>p.id).join(', '),v?fecha(v.fecha):'—'];})]);
    const b64=X.write(wb,{bookType:'xlsx',type:'base64'}), titulo='Corte SODIA '+new Date().toLocaleString('es-CO',{dateStyle:'short',timeStyle:'short'}).replace(/\//g,'-');
    const pl=await subirArchivo(titulo,DRIVE.rep,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',b64,true,'corte.xlsx');
    UI.exp={ok:true,txt:`Listo: “${titulo}” quedó en la carpeta 03 Reportes.`,url:okUrl(pl.viewUrl)};
  }catch(e){ UI.exp={ok:false,txt:(e&&e.code&&e.code!=='capability_disabled')?driveErr(e):(e&&e.message)||'No se pudo exportar.'}; }
  UI.busy=''; pintar(true); }

function hoja(X,wb,clave){ const n=wb.SheetNames.find(s=>norm(s).includes(norm(clave))); if(!n) return null;
  const rows=X.utils.sheet_to_json(wb.Sheets[n],{header:1,defval:''}); const hi=rows.findIndex(r=>r.some(c=>/^(codigo|tipo|obra)$/.test(norm(c)))); if(hi<0) return null;
  const H=rows[hi].map(norm), col=k=>H.findIndex(h=>h.startsWith(norm(k)));
  return {rows:rows.slice(hi+1).filter(r=>r.some(c=>String(c).trim()!=='')),col}; }
async function sincronizar(){ UI.busy='Leyendo el Sheet base…'; UI.sync=null; pintar(true);
  try{ if(!MCP) throw {message:'Google Drive no está disponible en esta vista. Ábrelo desde claude.ai.'};
    const [X,r]=await Promise.all([xlsxLib(),MCP.callTool(DRIVE.srv,'download_file_content',{fileId:DRIVE.sheet,exportMimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'},{cache:false})]);
    const b64=hallarB64(r); if(!b64) throw {message:'Google Drive respondió, pero no llegó el archivo del Sheet.'};
    const wb=X.read(b64,{type:'base64'}), out={};
    const c=hoja(X,wb,'Catálogo'); if(c){ const k=['Código','Material','Unidad','Categoría','Precio','Estado'].map(c.col);
      out.cat=c.rows.filter(r=>r[k[0]]&&r[k[1]]&&norm(r[k[5]])!=='inactivo').map(r=>({c:String(r[k[0]]).trim(),n:String(r[k[1]]).trim(),u:String(r[k[2]]||'und').trim(),cat:String(r[k[3]]||'').trim(),p:num(r[k[4]])})); }
    const kt=hoja(X,wb,'Kits'); if(kt){ const k=['Tipo','Código','Cant. fija','Cant. por','Desde','Hasta','Se suele'].map(kt.col);
      out.kits=kt.rows.filter(r=>r[k[0]]&&r[k[1]]).map(r=>({t:String(r[k[0]]).trim(),c:String(r[k[1]]).trim(),b:num(r[k[2]]),per:num(r[k[3]]),desde:r[k[4]]===''?null:num(r[k[4]]),hasta:r[k[5]]===''?null:num(r[k[5]]),olv:/^s/i.test(norm(r[k[6]]))})); }
    const tp=hoja(X,wb,'Tipos'); if(tp){ const k=['Código','Tipo de trabajo','Unidad','Tamaño'].map(tp.col); out.tipos=tp.rows.filter(r=>r[k[0]]).map(r=>({t:String(r[k[0]]).trim(),n:String(r[k[1]]).trim(),u:String(r[k[2]]).trim(),tip:num(r[k[3]])})); }
    const tc=hoja(X,wb,'Técnicos'); if(tc){ const k=['Código','Nombre','Zona','Celular','Activo'].map(tc.col); out.tecs=tc.rows.filter(r=>r[k[0]]&&r[k[1]]&&norm(r[k[4]])!=='no').map(r=>({id:String(r[k[0]]).trim(),n:String(r[k[1]]).trim(),zona:String(r[k[2]]||'').trim(),cel:String(r[k[3]]||'').trim()})); }
    const hs=hoja(X,wb,'Obras pasadas'); if(hs){ const k=['Obra','Nombre','Cliente','Tipo','Tamaño','Mes','Código','Material','Cantidad','Pedido'].map(hs.col);
      out.hist=hs.rows.filter(r=>r[k[0]]&&r[k[6]]).map(r=>({o:String(r[k[0]]),nom:String(r[k[1]]),cli:String(r[k[2]]),t:String(r[k[3]]),tam:num(r[k[4]]),mes:String(r[k[5]]),c:String(r[k[6]]).trim(),q:num(r[k[8]]),ad:/^s/i.test(norm(r[k[9]]))})); }
    if(!out.cat||!out.cat.length) throw {message:'No encontré la hoja de catálogo en el Sheet.'};
    const at=nowISO();
    await escribir('config','catalogo',{items:out.cat,fuente:'Google Sheets · 01 SODIA_Base_Proyectos',at},'set');
    if(out.kits) await escribir('config','kits',{kits:out.kits,tipos:out.tipos||TIPOS,at},'set');
    if(out.hist) await escribir('config','historial',{rows:out.hist,at},'set');
    if(out.tecs&&out.tecs.length) await escribir('config','tecnicos',{list:out.tecs,at},'set');
    if(!DB){ CATL=out.cat; if(out.kits)KITS=out.kits; if(out.tipos)TIPOS=out.tipos; if(out.hist)HROWS=out.hist; if(out.tecs&&out.tecs.length)TECS=out.tecs; FUENTE='Google Sheets'; rebuild(); }
    UI.sync={ok:true,txt:`Sincronizado: ${out.cat.length} referencias, ${(out.kits||[]).length} líneas de kits, ${(out.tecs||[]).length} técnicos y ${(out.hist||[]).length} líneas de historial.`};
  }catch(e){ UI.sync={ok:false,txt:e&&e.code?driveErr(e):(e&&e.message)||'No se pudo sincronizar.'}; }
  UI.busy=''; pintar(true); }

async function cargarDemo(borrar){ UI.busy='Cargando datos de ejemplo…'; pintar(true);
  try{ if(borrar&&DB){ for(const c of COLS) for(const id of Object.keys(ST[c])) await DB.collection(c).doc(id).delete(); }
    for(const [c,id,d] of seedDocs()) await escribir(c,id,d,'set');
    COLA=[]; save('sodia-cola',COLA); UI.ed={}; UI.sel={}; aviso('Datos de ejemplo cargados.'); }
  catch(e){ aviso(errTxt(e)); } UI.busy=''; UI.reset=false; pintar(true); }

const ACC={
  vista:d=>{UI.vista=d.v; try{history.replaceState(null,'','#'+d.v);}catch(e){} pintar(true);},
  'aviso-x':()=>{UI.aviso=null;pintarToast();},
  demo:()=>cargarDemo(false),
  // campo
  who:d=>{UI.pinSel=d.id;UI.pin='';UI.pinErr=false;pintar(true);},
  pin:d=>{ if(UI.pin.length>=4)return; UI.pin+=d.k; UI.pinErr=false; if(UI.pin.length===4){ if(UI.pin==='1234'){UI.tec=UI.pinSel;UI.pinSel=null;UI.cs='home';} else {UI.pinErr=true;} UI.pin=''; } pintar(true);},
  'pin-del':()=>{UI.pin=UI.pin.slice(0,-1);pintar(true);}, 'pin-back':()=>{UI.pinSel=null;UI.pin='';pintar(true);},
  salir:()=>{UI.tec=null;UI.cs='home';UI.cf=null;pintar(true);},
  senal:()=>{UI.sinSenal=!UI.sinSenal; pintar(true); if(!UI.sinSenal) vaciarCola();},
  cola:()=>vaciarCola(),
  'c-home':()=>{UI.cs='home';UI.cf=null;pintar(true);},
  'c-obra':d=>{UI.cs='obra';UI.cObra=d.id||UI.cObra;UI.cf=null;pintar(true);},
  'c-montar':()=>{UI.cf=nuevoForm('montar');UI.cs='form';pintar(true);},
  'c-pedir':()=>{UI.cf=nuevoForm('pedir',UI.cObra);UI.cs='form';pintar(true);},
  'c-fix':d=>{UI.cf=nuevoForm('fix',UI.cObra,d.id);UI.cs='form';pintar(true);},
  'c-agregar':d=>{UI.cf=nuevoForm('agregar',UI.cObra,d.id);UI.cs='form';pintar(true);},
  'c-visita':()=>{const v=visitasDe(UI.cObra)[0];UI.cf={pid:UI.cObra,avance:Math.min(100,(v?num(v.avance):0)+10),nota:'',fotos:[]};UI.cs='visita';pintar(true);},
  'c-cierre':()=>{const old=get('cierres')[UI.cObra];UI.cf={pid:UI.cObra,fotos:[],check:{},brk:old&&old.breakers&&old.breakers.length?clone(old.breakers):[{n:'',d:''},{n:'',d:''},{n:'',d:''}],recibe:{nombre:'',cargo:''},firma:null,nota:''};UI.cs='cierre';pintar(true);},
  'c-recibi':d=>hecho(async()=>{ const r=get('reqs')[d.id], p=get('proyectos')[r.proyecto], ops=[{t:'update',col:'reqs',id:d.id,data:{estado:'recibido',hist:[...(r.hist||[]),hist('Confirmó que recibió el material',tecN())]}}];
    if(p.estado==='planeacion') ops.push({t:'update',col:'proyectos',id:p.id,data:{estado:'en_ejecucion'}}); await enviarCampo(ops,`${d.id}: material recibido.`,''); }),
  'f-add':d=>{ const f=UI.cf, ya=f.items.find(i=>i.c===d.c); if(ya){ya.on=true;ya.q=num(ya.q)+1;} else f.items.push({c:d.c,q:1,on:true}); f.q=''; f.nuevo=null; pintar(true); const el=document.querySelector(`[data-kq="${f.items.findIndex(i=>i.c===d.c)}"]`); if(el){el.focus();el.select&&el.select();} },
  'f-quitar':d=>{UI.cf.items.splice(+d.i,1);refrescarForm();},
  'f-nuevo':()=>{UI.cf.nuevo={n:UI.cf.q,u:'und',sim:null};UI.cf.q='';pintar(true);},
  'f-nuevo-x':()=>{UI.cf.nuevo=null;refrescarForm();},
  'f-revisar':()=>{const n=UI.cf.nuevo; if(!n.n.trim()) return aviso('Escribe cómo se llama el ítem.'); n.sim=parecidos(n.n); refrescarForm();},
  'f-crear':()=>{const n=UI.cf.nuevo; UI.cf.items.push({c:'TMP:'+Date.now(),n:n.n.trim(),u:n.u,q:1,on:true,nuevo:true}); UI.cf.nuevo=null; refrescarForm(); aviso('Ítem nuevo agregado. Almacén lo valida para que no quede duplicado.');},
  'f-olv':d=>{const i=UI.cf.items.find(x=>x.c===d.c); if(i)i.on=true; refrescarForm();},
  'f-sug':d=>{const f=UI.cf,s=analisisForm(f).sug.find(x=>sugKey(x)===d.k); if(s){ if(s.k==='ajustar'){const i=f.items.find(x=>x.c===s.c);if(i)i.q=s.q;} else aplicarSug(f.items,s);} refrescarForm();},
  'f-desc':d=>{UI.cf.descartes.push(d.k);refrescarForm();},
  'f-enviar':()=>hecho(enviarForm),
  'foto-x':d=>{UI.cf.fotos.splice(+d.i,1);const b=$('#fotobox');if(b)b.innerHTML=fotoPrev();},
  'v-enviar':()=>hecho(enviarVisita),
  'k-brk':()=>{UI.cf.brk.push({n:'',d:''});$('#brkbox').innerHTML=brkHtml();},
  'k-brk-x':d=>{UI.cf.brk.splice(+d.i,1);$('#brkbox').innerHTML=brkHtml();},
  'k-firma-x':()=>{UI.cf.firma=null;const c=$('#sig');if(c&&c.getContext){try{c.getContext('2d').clearRect(0,0,c.width,c.height);}catch(e){}}},
  'k-enviar':()=>hecho(enviarCierre),
  // oficina
  rol:d=>{UI.rol=d.r;UI.dev=null;pintar(true);},
  sel:d=>{UI.sel[d.r]=d.id;UI.dev=null;UI.cotF={prov:'',valor:''};pintar(true);},
  'i-sug':d=>{const r=ST.reqs[UI.sel.ingeniero],e=edDe(r),s=analisisReq(r,e.items).sug.find(x=>sugKey(x)===d.k); if(s)aplicarSug(e.items,s); pintar(true);},
  'i-desc':d=>{edDe(ST.reqs[UI.sel.ingeniero]).desc.push(d.k);pintar(true);},
  'i-todas':()=>{const r=ST.reqs[UI.sel.ingeniero],e=edDe(r); analisisReq(r,e.items).sug.filter(s=>!e.desc.includes(sugKey(s))).forEach(s=>aplicarSug(e.items,s)); pintar(true);},
  'i-quitar':d=>{edDe(ST.reqs[UI.sel.ingeniero]).items.splice(+d.i,1);pintar(true);},
  'i-add':d=>{const e=edDe(ST.reqs[UI.sel.ingeniero]),ya=e.items.find(i=>i.c===d.c); if(ya)ya.q=num(ya.q)+1; else e.items.push({c:d.c,q:1}); e.q=''; pintar(true);},
  'i-aprobar':()=>hecho(async()=>{ const r=ST.reqs[UI.sel.ingeniero],e=edDe(r),items=e.items.filter(i=>num(i.q)>0).map(i=>({c:i.c,q:num(i.q)})),aj=diferencias(r.items,items),p=proyDe(r);
    await escribir('reqs',r.id,{estado:'aprobado',items,ajustes:aj,hist:[...(r.hist||[]),hist(aj.length?`Aprobó con ${aj.length} ajuste(s)`:'Aprobó','Ingeniero')]},'update'); delete UI.ed[r.id];
    aviso(`${r.id} aprobado${aj.length?` con ${aj.length} ajuste(s)`:''}. Pasa a almacén.`,`SODIA · ${p.nombre}\n${r.id} aprobado${aj.length?' con ajustes: '+aj.join('; '):''}. Almacén ya puede cotizar.`); }),
  'i-devolver-abrir':()=>{UI.dev=UI.sel.ingeniero;UI.devNota='';pintar(true);},
  'i-devolver-x':()=>{UI.dev=null;pintar(true);},
  'i-devolver':()=>hecho(async()=>{ if(!(UI.devNota||'').trim()) return aviso('Escribe qué debe corregir.'); const r=ST.reqs[UI.dev],p=proyDe(r);
    await escribir('reqs',r.id,{estado:'devuelto',notaDev:UI.devNota.trim(),hist:[...(r.hist||[]),hist('Devolvió con nota','Ingeniero')]},'update'); UI.dev=null;
    aviso(`${r.id} devuelto a ${r.por}.`,`SODIA · ${p.nombre}\n${r.por}: el ${r.id} volvió con una nota del ingeniero: ${UI.devNota.trim()}`); }),
  'a-cot':()=>hecho(async()=>{ const r=ST.reqs[UI.sel.almacen],c=UI.cotF; if(!c.prov.trim()||!(num(c.valor)>0)) return aviso('Escribe el proveedor y el valor.');
    await escribir('reqs',r.id,{cots:[...(r.cots||[]),{prov:c.prov.trim(),valor:num(c.valor),f:nowISO()}],hist:[...(r.hist||[]),hist('Registró cotización de '+c.prov.trim(),'Almacén')]},'update'); UI.cotF={prov:'',valor:''}; }),
  'a-desp':()=>hecho(async()=>{ const r=ST.reqs[UI.sel.almacen],m=(r.cots||[]).slice().sort((a,b)=>a.valor-b.valor)[0],p=proyDe(r);
    await escribir('reqs',r.id,{estado:'despachado',compra:{prov:m.prov,valor:m.valor},hist:[...(r.hist||[]),hist(`Compró a ${m.prov} y despachó`,'Almacén')]},'update');
    aviso(`${r.id} despachado.`,`SODIA · ${p.nombre}\n${r.por}: el material del ${r.id} va en camino. Confírmalo en la app cuando llegue.`); }),
  'co-cerrar':()=>hecho(async()=>{ const c=ST.cierres[UI.sel.coordinacion],p=ST.proyectos[c.proyecto]||{};
    await escribir('cierres',c.id,{estado:'cerrado',revisado:nowISO()},'update'); await escribir('proyectos',c.proyecto,{estado:'cerrado'},'update'); aviso(`${p.nombre||c.proyecto}: obra cerrada.`,`SODIA · ${p.nombre} (${p.cliente}) quedó cerrada con fotos, chequeo, breakers y firma.`); }),
  'co-dev-abrir':()=>{UI.dev=UI.sel.coordinacion;UI.devNota='';pintar(true);},
  'co-dev':()=>hecho(async()=>{ if(!(UI.devNota||'').trim()) return aviso('Escribe qué debe corregir.'); const c=ST.cierres[UI.dev],p=ST.proyectos[c.proyecto]||{};
    await escribir('cierres',c.id,{estado:'devuelto',notaDev:UI.devNota.trim()},'update'); await escribir('proyectos',c.proyecto,{estado:'en_ejecucion'},'update'); UI.dev=null;
    aviso('Cierre devuelto al técnico.',`SODIA · ${p.nombre}\n${c.tecnico}: coordinación devolvió el cierre: ${UI.devNota.trim()}`); }),
  'g-export':()=>exportar(),
  'g-reset-abrir':()=>{UI.reset=true;pintar(true);}, 'g-reset-x':()=>{UI.reset=false;pintar(true);}, 'g-reset':()=>cargarDemo(true),
  'cat-sync':()=>sincronizar(),
  'cat-c':d=>{UI.catC=d.c;pintar(true);},
  'n-unir':d=>hecho(async()=>{ await escribir('nuevos',d.id,{estado:'fusionado',destino:d.c,revisado:nowISO()},'update'); aviso(`Unido con ${d.c}: no queda duplicado.`); }),
  'n-val-abrir':d=>{const n=ST.nuevos[d.id];const pr=parecidos(n.n)[0];UI.val={id:d.id,n:n.n.replace(/\s+/g,' ').trim(),u:n.u,cat:pr?pr.m.cat:(CATL[0]||{}).cat,p:''};pintar(true);},
  'n-val-x':()=>{UI.val=null;pintar(true);},
  'n-validar':()=>hecho(async()=>{ const v=UI.val; if(!v.n.trim()) return aviso('Escribe el nombre.'); const c=sigCodigo(v.cat), items=[...CATL,{c,n:v.n.trim(),u:v.u.trim()||'und',cat:v.cat,p:num(v.p)}];
    await escribir('config','catalogo',{items,fuente:FUENTE,at:nowISO()},'set'); await escribir('nuevos',v.id,{estado:'validado',destino:c,revisado:nowISO()},'update'); if(!DB){CATL=items;rebuild();} UI.val=null; aviso(`Agregado al catálogo como ${c}. Recuerda pasarlo también al Sheet base.`); })
};
document.addEventListener('click',e=>{ const b=e.target.closest('[data-a]'); if(!b||b.disabled) return; const f=ACC[b.dataset.a]; if(f){ e.preventDefault(); f(b.dataset); } });
document.addEventListener('input',e=>{ const t=e.target, d=t.dataset, f=UI.cf;
  if(d.fp!==undefined&&f){ f.p[d.fp]=t.value; if(d.fp==='tam'){ const extra=f.items.filter(i=>!i.kit); f.items=kitPara(f.p.tipo,num(t.value)||1).map(k=>({c:k.c,q:k.q,on:true,olv:k.olv,kit:true})).concat(extra); refrescarForm(); } }
  else if(d.ff==='q'&&f){ f.q=t.value; const b=$('#resbox'); if(b) b.innerHTML=resHtml(); }
  else if(d.ff==='nota'&&f) f.nota=t.value;
  else if(d.fn!==undefined&&f&&f.nuevo) f.nuevo[d.fn]=t.value;
  else if(d.kq!==undefined&&f){ f.items[+d.kq].q=t.value; const b=$('#prebox'); if(b) b.innerHTML=preHtml(); }
  else if(d.fv!==undefined&&f){ f[d.fv]=t.value; if(d.fv==='avance'){const l=$('#v-avt');if(l)l.textContent=t.value+' %';} }
  else if(d.fr!==undefined&&f) f.recibe[d.fr]=t.value;
  else if(d.fb!==undefined&&f) f.brk[+d.fb][d.bk]=t.value;
  else if(d.eq!==undefined){ const e2=edDe(ST.reqs[UI.sel.ingeniero]); e2.items[+d.eq].q=t.value; const tt=$('#eq-total'); if(tt) tt.innerHTML='<b>'+money(costo(e2.items))+'</b>'; const ap=$('#eq-ap'); if(ap){const n=diferencias(ST.reqs[UI.sel.ingeniero].items,e2.items.filter(i=>num(i.q)>0)).length; ap.textContent='Aprobar'+(n?` con ${n} ajuste${n>1?'s':''}`:'');} }
  else if(d.eqq){ const e2=edDe(ST.reqs[UI.sel.ingeniero]); e2.q=t.value; const b=$('#eqres'); if(b) b.innerHTML=eqRes(e2); }
  else if(d.devnota) UI.devNota=t.value;
  else if(d.cot) UI.cotF[d.cot]=t.value;
  else if(d.catq){ UI.catQ=t.value; const b=$('#cattab'); if(b) b.innerHTML=catTabla(); }
  else if(d.vf&&UI.val){ UI.val[d.vf]=t.value; }
});
document.addEventListener('change',async e=>{ const t=e.target, d=t.dataset, f=UI.cf;
  if(d.fp==='tipo'&&f){ f.p.tipo=t.value; f.p.tam=(TIPO[t.value]||{}).tip||f.p.tam; const extra=f.items.filter(i=>!i.kit); f.items=kitPara(f.p.tipo,num(f.p.tam)||1).map(k=>({c:k.c,q:k.q,on:true,olv:k.olv,kit:true})).concat(extra); pintar(true); }
  else if(d.ki!==undefined&&f){ f.items[+d.ki].on=t.checked; refrescarForm(); }
  else if(d.ff==='urgente'&&f) f.urgente=t.checked;
  else if(d.fn==='n'&&f&&f.nuevo&&f.nuevo.sim){ f.nuevo.sim=null; refrescarForm(); }
  else if(d.fk!==undefined&&f) f.check[d.fk]=t.checked;
  else if(d.vf==='cat'&&UI.val){ UI.val.cat=t.value; pintar(true); }
  else if(d.ffoto&&f){ const files=[...(t.files||[])].slice(0,6); for(const file of files){ try{ f.fotos.push(await procesarFoto(file)); }catch(err){ aviso('No se pudo leer una foto.'); } } t.value=''; const b=$('#fotobox'); if(b) b.innerHTML=fotoPrev(); }
});
window.addEventListener('hashchange',()=>{ const h=location.hash.slice(1); if((h==='campo'||h==='oficina')&&h!==UI.vista){UI.vista=h;pintar(true);} });

/* ================= Arranque ================= */
async function boot(){
  const h=location.hash.slice(1); UI.vista=FIJA||((h==='campo'||h==='oficina')?h:(window.innerWidth<760?'campo':'oficina'));
  if(FIJA){ const otra=FIJA==='campo'?'oficina':'campo'; document.title='SODIA '+(FIJA==='campo'?'Campo':'Oficina');
    $('.sw').innerHTML=`<a class="btn sm" style="background:#2e353f;color:#fff;border-color:#2e353f;display:inline-flex;align-items:center" href="${otra}.html">Ir a ${otra==='campo'?'Campo · técnico':'Oficina'}</a>`;
    $('.top h1').textContent=FIJA==='campo'?'Campo · técnico':'Oficina · control de proyectos'; }
  pintar(true);
  const cl=window.claude;
  if(cl&&typeof cl.use==='function'){
    try{ DB=await cl.use('db'); }catch(e){ DB=null; }
    try{ MCP=await cl.use('mcp'); if(MCP){ try{ const lt=await MCP.listTools(); FILEARGS=!!(lt&&lt.fileArgs); }catch(e){} } }catch(e){ MCP=null; }
  }
  if(!DB){ MODO='local'; seedDocs().forEach(([c,id,d])=>{ST[c][id]=d;}); applyConfig(); pintar(true); return; }
  MODO='vivo'; const tm=setTimeout(()=>{ if(loaded.size<COLS.length){UI.lento=true;pintar();} },10000);
  COLS.forEach(c=>DB.collection(c).onSnapshot(s=>{ const m={}; s.docs.forEach(x=>{m[x.id]=x.data();}); ST[c]=m; if(!s.metadata||!s.metadata.fromCache) loaded.add(c);
      if(c==='config') applyConfig(); if(loaded.size===COLS.length){clearTimeout(tm);UI.lento=false;} pintar(); },
    err=>{ UI.dbErr=errTxt(err); loaded.add(c); pintar(); }));
  window.addEventListener('online',()=>{pintar(true);vaciarCola();}); window.addEventListener('offline',()=>pintar(true));
  if(COLA.length) setTimeout(vaciarCola,2000);
}
boot();
}
