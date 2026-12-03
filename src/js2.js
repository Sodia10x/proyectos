/* ================= CAMPO (celular del técnico) ================= */
const ICO={
  caja:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 7l9-4 9 4-9 4-9-4z"/><path d="M3 7v10l9 4 9-4V7"/><path d="M12 11v10"/></svg>',
  cam:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 7h3l2-3h6l2 3h3v13H4z"/><circle cx="12" cy="13" r="4"/></svg>',
  ok:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 12l5 5L20 6"/></svg>'};
const enLinea=()=>!UI.sinSenal&&navigator.onLine!==false;
const misObras=()=>all('proyectos').filter(p=>(p.tecnicos||[]).includes(UI.tec)).sort((a,b)=>(a.estado==='cerrado')-(b.estado==='cerrado')||(a.creado<b.creado?1:-1));
function stepsHtml(r){const i=paso(r);return `<div class="steps">${PASOS.map((_,k)=>`<i class="${k<i?'on':k===i?(r.estado==='recibido'?'on':'now'):''}"></i>`).join('')}</div><div class="stl">${PASOS.map(p=>`<span>${p}</span>`).join('')}</div>`;}

function vCampo(){
  return `<div class="campo"><section class="phone" aria-label="Pantalla del técnico">${phone()}</section>
  <aside class="explain"><h2>Lo que ve el técnico en su celular</h2>
  <p class="muted">Una sola pantalla por tarea y botones grandes. Funciona sin señal: lo que registra queda en cola y se envía cuando vuelve la conexión.</p>
  <div class="flow">
   <div><b class="n">1</b><span><b>Monta el proyecto en la visita.</b> La lista de materiales sale sugerida por tipo y tamaño, con buscador en todo el catálogo.</span></div>
   <div><b class="n">2</b><span><b>Revisa antes de enviar.</b> Se compara con obras parecidas y avisa lo que se suele olvidar. Tiene una hora para agregar ítems.</span></div>
   <div><b class="n o">3</b><span><b>La oficina aprueba, cotiza y despacha.</b> El técnico ve en qué va cada pedido.</span></div>
   <div><b class="n">4</b><span><b>Confirma que recibió, reporta avance con fotos y cierra la obra</b> con chequeo, breakers identificados, quién recibe y firma.</span></div></div>
  <p class="small muted">Prueba: entra como <b>Carlos P.</b> con el PIN <b>1234</b> y abre <b>Tablero para aires – piso 3</b>. Ábrelo también en otra pestaña en <b>Oficina</b> para ver cómo llega.</p>
  <p class="small"><a href="${URLS.sheet}" target="_blank" rel="noopener">Abrir el Google Sheet base</a> · <a href="${URLS.evid}" target="_blank" rel="noopener">Carpeta de fotos</a></p></aside></div>`;
}
function phone(){
  if(!UI.tec) return login();
  const t=TECS.find(x=>x.id===UI.tec)||{n:UI.tec}, nc=COLA.length;
  const head=`<div class="ph-h"><div class="row"><h2>${UI.cs==='home'?'Hola, '+esc(t.n.split(' ')[0]):'SODIA campo'}</h2><button data-a="salir">Salir</button></div>
    <div class="signal"><span class="pill" style="background:#ffffff26;color:#fff"><i class="dot ${enLinea()?'on':'off'}"></i>${enLinea()?'Con señal':'Sin señal'}${nc?` · ${nc} en cola`:''}</span>
    <button data-a="senal">${UI.sinSenal?'Simular que volvió la señal':'Simular sin señal'}</button></div></div>`;
  const body={home:cHome,obra:cObra,form:cForm,visita:cVisita,cierre:cCierre}[UI.cs]||cHome;
  return head+`<div class="ph-b">${nc&&enLinea()?`<div class="alert a">Hay ${nc} envío(s) en cola. <button class="btn sm" data-a="cola">Enviar ahora</button></div>`:''}${body()}</div>`;
}
function login(){
  const head=`<div class="ph-h"><h2>SODIA campo</h2><div class="small">Ingreso de técnicos</div></div>`;
  if(!UI.pinSel) return head+`<div class="ph-b"><p><b>¿Quién eres?</b></p>${TECS.map(t=>`<button class="who" data-a="who" data-id="${esc(t.id)}"><span class="av">${esc(iniciales(t.n))}</span><span><b>${esc(t.n)}</b><br><span class="small muted">${esc(t.zona||'')}</span></span></button>`).join('')}</div>`;
  const t=TECS.find(x=>x.id===UI.pinSel)||{n:''};
  return head+`<div class="ph-b" style="text-align:center"><p><b>${esc(t.n)}</b>, escribe tu PIN</p><div class="pins">${[0,1,2,3].map(i=>`<i class="${UI.pin.length>i?'on':''}"></i>`).join('')}</div>
  ${UI.pinErr?'<p class="small" style="color:var(--r)">PIN incorrecto. Intenta de nuevo.</p>':''}
  <div class="pad">${[1,2,3,4,5,6,7,8,9].map(n=>`<button data-a="pin" data-k="${n}">${n}</button>`).join('')}<button data-a="pin-back" aria-label="Volver">‹</button><button data-a="pin" data-k="0">0</button><button data-a="pin-del" aria-label="Borrar">⌫</button></div>
  <p class="small muted">PIN de prueba: 1234</p></div>`;
}
function cHome(){
  const ps=misObras().filter(p=>p.estado!=='cerrado');
  return `<button class="btn pri" style="width:100%;margin-bottom:14px" data-a="c-montar">+ Montar proyecto nuevo (visita)</button>
  <div class="sec">Mis obras</div>${ps.length?ps.map(p=>{const [nx,c]=siguiente(p);return `<button class="job" data-a="c-obra" data-id="${esc(p.id)}">
   <div style="display:flex;justify-content:space-between;gap:8px"><span class="t">${esc(p.nombre)}</span><span class="tag ${p.estado==='planeacion'?'b':p.estado==='entregado'?'a':'g'}">${ETAPA[p.estado]||esc(p.estado)}</span></div>
   <div class="small muted">${esc(p.cliente)} · ${esc(p.id)}${p._cola?' · <b>en cola</b>':''}</div><div class="nx ${c}">${esc(nx)}</div></button>`;}).join(''):'<div class="empty">No tienes obras asignadas.</div>'}`;
}
function cObra(){
  const p=get('proyectos')[UI.cObra]; if(!p){UI.cs='home';return cHome();}
  const rs=reqsDe(p.id), vs=visitasDe(p.id), ci=get('cierres')[p.id], cerr=['entregado','cerrado'].includes(p.estado);
  return `<button class="btn sm" data-a="c-home">‹ Mis obras</button>
  <h2 style="font-size:30px;margin-top:10px">${esc(p.nombre)}</h2>
  <div class="small muted">${esc(p.cliente)} · ${esc(p.sitio)}<br>${esc(tipoTxt(p))} · ${esc((p.tecnicos||[]).map(tecNom).join(', '))}</div>
  ${p.restriccion?`<div class="alert a">${esc(p.restriccion)}</div>`:''}
  ${ci&&ci.estado==='devuelto'?`<div class="alert r"><b>Coordinación devolvió el cierre:</b> ${esc(ci.notaDev||'')}</div>`:''}
  <div class="acts3"><button class="big" data-a="c-pedir" ${cerr?'disabled':''}>${ICO.caja}Pedir material</button><button class="big" data-a="c-visita" ${cerr?'disabled':''}>${ICO.cam}Reportar visita</button><button class="big" data-a="c-cierre" ${cerr?'disabled':''}>${ICO.ok}Cerrar obra</button></div>
  ${cerr?`<div class="alert ${p.estado==='cerrado'?'g':'a'}">${p.estado==='cerrado'?'Obra cerrada por coordinación.':'Cierre enviado. Coordinación lo está revisando.'}</div>`:''}
  <div class="sec">Requerimientos</div>${rs.length?rs.map(r=>{const [t,c]=estadoReq(r),v=ventana(r);return `<div class="req"><div style="display:flex;justify-content:space-between;gap:8px"><b>${esc(r.id)}</b><span class="tag ${c}">${esc(t)}</span></div>
   ${stepsHtml(r)}<div class="small muted">${r.adicional?'Adicional · ':''}${r.urgente?'<b style="color:var(--r)">Urgente</b> · ':''}${hace(r.creado)}${r._cola?' · en cola':''}</div>
   ${r.estado==='devuelto'?`<div class="alert r"><b>Nota del ingeniero:</b> ${esc(r.notaDev||'')}</div><button class="btn pri sm" data-a="c-fix" data-id="${esc(r.id)}">Corregir y reenviar</button>`:''}
   ${r.estado==='despachado'?`<button class="btn pri" style="width:100%;margin-top:8px" data-a="c-recibi" data-id="${esc(r.id)}">Sí, ya recibí el material</button>`:''}
   ${v&&!r._cola?`<button class="btn sm" style="margin-top:6px" data-a="c-agregar" data-id="${esc(r.id)}">Agregar ítems · hasta ${hora(v)}</button>`:''}
   <details><summary>${(r.items||[]).length} ítems</summary><ul>${(r.items||[]).map(i=>`<li>${esc(mat(i).n)} · ${esc(i.q)} ${esc(mat(i).u)}</li>`).join('')}</ul></details></div>`;}).join(''):'<div class="empty">Todavía no hay requerimientos.</div>'}
  <div class="sec">Visitas</div>${vs.length?vs.map(v=>`<div class="req"><b>${fecha(v.fecha)} · ${esc(v.avance)} %</b> <span class="small muted">${esc(v.tecnico)}${v._cola?' · en cola':''}</span><div class="small">${esc(v.nota)}</div>${fotosHtml(v.fotos)}</div>`).join(''):'<div class="empty">Sin visitas reportadas.</div>'}`;
}
function fotosHtml(f){ return (f&&f.length)?`<div class="thumbs">${f.map(x=>`<figure><img src="${esc(/^data:image\//.test(x.thumb||'')?x.thumb:'')}" alt="Foto de obra"></figure>`).join('')}</div>`:''; }

/* ---- formulario de montaje / pedido ---- */
function nuevoForm(modo,pid,rid){
  const f={modo,pid,rid,q:'',nuevo:null,urgente:false,nota:'',items:[],p:null,descartes:[]};
  if(modo==='montar'){ f.p={nombre:'',cliente:'',tipo:'tablero',tam:12,sitio:'',restriccion:'',nTec:1}; f.items=kitPara('tablero',12).map(k=>({c:k.c,q:k.q,on:true,olv:k.olv,kit:true})); }
  else if(modo==='pedir'){ const p=get('proyectos')[pid]; if(!reqsDe(pid).length) f.items=kitPara(p.tipo,p.tam).map(k=>({c:k.c,q:k.q,on:true,olv:k.olv,kit:true})); }
  else { const r=get('reqs')[rid]; f.items=clone(r.items||[]).map(i=>Object.assign(i,{on:true})); f.urgente=!!r.urgente; f.nota=r.nota||''; }
  return f;
}
function obraForm(f){ return f.modo==='montar'?{id:'(nuevo)',tipo:f.p.tipo,tam:+f.p.tam||1}:get('proyectos')[f.pid]; }
function cForm(){
  const f=UI.cf, o=obraForm(f), r=f.rid&&get('reqs')[f.rid];
  const tit={montar:'Montar proyecto nuevo',pedir:'Pedir material',fix:'Corregir '+(f.rid||''),agregar:'Agregar a '+(f.rid||'')}[f.modo];
  let h=`<button class="btn sm" data-a="${f.modo==='montar'?'c-home':'c-obra'}" data-id="${esc(f.pid||'')}">‹ Volver</button><h2 style="font-size:30px;margin-top:10px">${tit}</h2>`;
  if(f.modo!=='montar') h+=`<div class="small muted">${esc(get('proyectos')[f.pid].nombre)} · ${esc(tipoTxt(o))}</div>`;
  if(f.modo==='fix') h+=`<div class="alert r"><b>Nota del ingeniero:</b> ${esc(r.notaDev||'')}</div>`;
  if(f.modo==='agregar') h+=`<div class="alert b">El ingeniero todavía no lo revisa. Puedes ajustar la lista hasta las ${hora(ventana(r)||Date.now())}</div>`;
  if(f.modo==='montar'){ const p=f.p; h+=`<div class="sec">1 · Datos de la visita</div>
   <div class="fld"><label class="f" for="fp-nombre">Nombre del proyecto</label><input id="fp-nombre" data-fp="nombre" value="${esc(p.nombre)}" placeholder="Ej.: Tablero para cuarto de bombas"></div>
   <div class="fld"><label class="f" for="fp-cliente">Cliente</label><input id="fp-cliente" data-fp="cliente" value="${esc(p.cliente)}"></div>
   <div class="two"><div class="fld"><label class="f" for="fp-tipo">Tipo de trabajo</label><select id="fp-tipo" data-fp="tipo">${TIPOS.map(t=>`<option value="${esc(t.t)}" ${t.t===p.tipo?'selected':''}>${esc(t.n)}</option>`).join('')}</select></div>
   <div class="fld"><label class="f" for="fp-tam">Cantidad de ${esc(uni(p.tipo))}</label><input id="fp-tam" type="number" min="1" inputmode="numeric" data-fp="tam" value="${esc(p.tam)}"></div></div>
   <div class="fld"><label class="f" for="fp-sitio">Sitio o dirección</label><input id="fp-sitio" data-fp="sitio" value="${esc(p.sitio)}"></div>
   <div class="two"><div class="fld"><label class="f" for="fp-restr">Condiciones del sitio</label><input id="fp-restr" data-fp="restriccion" value="${esc(p.restriccion)}" placeholder="Ej.: solo sábados"></div>
   <div class="fld"><label class="f" for="fp-ntec">Técnicos necesarios</label><input id="fp-ntec" type="number" min="1" max="10" inputmode="numeric" data-fp="nTec" value="${esc(p.nTec)}"></div></div>`; }
  h+=`<div class="sec">${f.modo==='montar'?'2 · ':''}Materiales</div><div id="kitbox">${kitHtml()}</div>
  <div class="fld" style="margin-top:10px"><label class="f" for="f-q">Buscar en el catálogo (${CATL.length} referencias)</label><input id="f-q" data-ff="q" value="${esc(f.q)}" placeholder="Ej.: breaker 2x40, cable 10, cámara domo" autocomplete="off"><div id="resbox">${resHtml()}</div></div>
  <div id="nuevobox">${nuevoHtml()}</div>
  <div class="sec">${f.modo==='montar'?'3 · ':''}Antes de enviar</div><div id="prebox">${preHtml()}</div>
  <label class="chk"><input type="checkbox" data-ff="urgente" ${f.urgente?'checked':''}> Es urgente</label>
  <div class="fld"><label class="f" for="f-nota">Nota para el ingeniero</label><textarea id="f-nota" data-ff="nota" placeholder="Ej.: el tablero existente no sirve">${esc(f.nota)}</textarea></div>
  <button class="btn pri" style="width:100%" data-a="f-enviar">${f.modo==='montar'?'Montar proyecto y enviar':f.modo==='agregar'?'Guardar cambios':f.modo==='fix'?'Reenviar al ingeniero':'Enviar al ingeniero'}</button>`;
  return h;
}
function kitHtml(){ const it=UI.cf.items; if(!it.length) return '<div class="empty">Busca en el catálogo para agregar materiales.</div>';
  return it.map((m,i)=>`<div class="kit ${m.on?'':'off'}"><input type="checkbox" data-ki="${i}" ${m.on?'checked':''} aria-label="Incluir ${esc(mat(m).n)}">
   <span class="nm">${esc(mat(m).n)}${m.olv?' <span class="tag a">se suele olvidar</span>':''}${(m.nuevo||mat(m).nuevo)?' <span class="tag b">nuevo · almacén lo valida</span>':''}</span>
   <input type="number" min="0" step="any" data-kq="${i}" value="${esc(m.q)}" aria-label="Cantidad"><span class="small muted">${esc(mat(m).u)}</span>
   <button class="x" data-a="f-quitar" data-i="${i}" aria-label="Quitar">×</button></div>`).join(''); }
function resHtml(){ const f=UI.cf; if(!f.q.trim()) return ''; const r=buscar(f.q,8);
  return `<div class="res">${r.map(m=>`<button data-a="f-add" data-c="${esc(m.c)}"><span>${esc(m.n)}</span><span class="muted">${esc(m.u)} · Agregar</span></button>`).join('')}
  <button data-a="f-nuevo"><span><b>¿No está? Crear ítem nuevo</b></span><span class="muted">${r.length?'':'sin resultados'}</span></button></div>`; }
function nuevoHtml(){ const n=UI.cf.nuevo; if(!n) return '';
  return `<div class="alert b"><b>Ítem que no está en el catálogo</b>
  <div class="two" style="margin-top:8px"><div class="fld"><label class="f" for="n-n">Cómo se llama</label><input id="n-n" data-fn="n" value="${esc(n.n)}" placeholder="Ej.: banco de baterías 12 V 100 Ah"></div>
  <div class="fld"><label class="f" for="n-u">Unidad</label><select id="n-u" data-fn="u">${['und','m','rollo','bolsa','paq','kit','tramo'].map(u=>`<option ${u===n.u?'selected':''}>${u}</option>`).join('')}</select></div></div>
  ${n.sim?(n.sim.length?`<p class="small"><b>¿Es alguno de estos?</b> Así evitamos duplicados.</p>${n.sim.map(x=>`<div class="sug"><span>${esc(x.m.n)} <span class="muted">(${esc(x.m.c)})</span></span><button class="btn sm" data-a="f-add" data-c="${esc(x.m.c)}">Usar este</button></div>`).join('')}`:'<p class="small">No hay nada parecido en el catálogo.</p>')+`<div class="bar"><button class="btn sm pri" data-a="f-crear">No, es un ítem nuevo</button><button class="btn sm" data-a="f-nuevo-x">Cancelar</button></div>`
   :`<div class="bar"><button class="btn sm pri" data-a="f-revisar">Revisar duplicados</button><button class="btn sm" data-a="f-nuevo-x">Cancelar</button></div>`}</div>`; }
function analisisForm(f){ const prev=f.modo==='montar'?[]:reqsDe(f.pid).filter(r=>r.id!==f.rid&&r.estado!=='devuelto').flatMap(r=>r.items||[]);
  return comparar(obraForm(f),f.items.filter(i=>i.on&&num(i.q)>0),prev); }
function preHtml(){ const f=UI.cf;
  const a=analisisForm(f); const olv=f.items.filter(i=>i.olv&&!i.on);
  const s=a.sug.filter(x=>(x.k==='agregar'||x.k==='ajustar')&&!f.descartes.includes(sugKey(x))&&!olv.some(i=>i.c===x.c)).slice(0,5);
  if(!a.N) return '<div class="alert">No hay obras parecidas en el historial para comparar.</div>';
  if(!s.length&&!olv.length) return `<div class="alert g">${a.adic?'Junto con lo ya pedido, la obra':'La lista'} coincide con ${a.N} obras parecidas del historial.</div>`;
  return `<div class="alert a">Comparado con ${a.N} obras parecidas:${olv.map(i=>`<div class="sug"><span>Desmarcaste <b>${esc(mat(i).n)}</b>, que se suele olvidar.</span><button class="btn sm" data-a="f-olv" data-c="${esc(i.c)}">Incluir</button></div>`).join('')}
  ${s.map((x,k)=>`<div class="sug"><span><b>${esc(sugTxt(x))}</b><br><span class="muted">${esc(x.m)}</span></span><span style="display:flex;gap:4px;flex-wrap:wrap"><button class="btn sm" data-a="f-sug" data-k="${esc(sugKey(x))}">${x.k==='agregar'?'Agregar':'Ajustar'}</button><button class="btn sm" data-a="f-desc" data-k="${esc(sugKey(x))}">No</button></span></div>`).join('')}</div>`; }
function refrescarForm(){ ['kitbox','resbox','nuevobox','prebox'].forEach(id=>{const el=document.getElementById(id); if(el) el.innerHTML={kitbox:kitHtml,resbox:resHtml,nuevobox:nuevoHtml,prebox:preHtml}[id]();}); }

/* ---- visita y cierre ---- */
function cVisita(){ const f=UI.cf, p=get('proyectos')[f.pid];
  return `<button class="btn sm" data-a="c-obra" data-id="${esc(f.pid)}">‹ Volver</button><h2 style="font-size:30px;margin-top:10px">Reportar visita</h2><div class="small muted">${esc(p.nombre)}</div>
  <div class="fld" style="margin-top:12px"><label class="f" for="v-av">Avance de la obra: <b id="v-avt">${f.avance} %</b></label><input id="v-av" type="range" min="0" max="100" step="5" data-fv="avance" value="${f.avance}" style="padding:0"></div>
  <div class="fld"><label class="f" for="v-nota">Qué se hizo hoy</label><textarea id="v-nota" data-fv="nota" placeholder="Ej.: canaleta instalada en el 60 % del recorrido">${esc(f.nota)}</textarea></div>
  <div class="fld"><label class="f" for="v-fotos">Fotos</label><input id="v-fotos" type="file" accept="image/*" capture="environment" multiple data-ffoto="1"><div id="fotobox">${fotoPrev()}</div></div>
  <button class="btn pri" style="width:100%" data-a="v-enviar">Enviar reporte</button>`; }
function fotoPrev(){ const fs=UI.cf.fotos||[]; return fs.length?`<div class="thumbs">${fs.map((x,i)=>`<figure><img src="${esc(x.thumb)}" alt="Foto ${i+1}"><button data-a="foto-x" data-i="${i}" aria-label="Quitar foto">×</button></figure>`).join('')}</div>`:'<p class="small muted">Sin fotos todavía. Si no hay señal, quedan guardadas y se suben después.</p>'; }
function cCierre(){ const f=UI.cf, p=get('proyectos')[f.pid];
  return `<button class="btn sm" data-a="c-obra" data-id="${esc(f.pid)}">‹ Volver</button><h2 style="font-size:30px;margin-top:10px">Cerrar obra</h2><div class="small muted">${esc(p.nombre)} · ${esc(p.cliente)}</div>
  <div class="sec">1 · Fotos del trabajo terminado</div><input id="k-fotos" type="file" accept="image/*" capture="environment" multiple data-ffoto="1" aria-label="Fotos del trabajo terminado"><div id="fotobox">${fotoPrev()}</div>
  <div class="sec">2 · Chequeo</div>${Object.entries(CHECK).map(([k,t])=>`<label class="chk"><input type="checkbox" data-fk="${k}" ${f.check[k]?'checked':''}> ${t}</label>`).join('')}
  <div class="sec">3 · Breakers identificados</div><p class="small muted">Para que el turno del cliente sepa qué apaga cada uno.</p>
  <div id="brkbox">${brkHtml()}</div><button class="btn sm" data-a="k-brk">+ Otro breaker</button>
  <div class="sec">4 · Quién recibe</div><div class="two"><div class="fld"><label class="f" for="k-rn">Nombre</label><input id="k-rn" data-fr="nombre" value="${esc(f.recibe.nombre)}"></div><div class="fld"><label class="f" for="k-rc">Cargo</label><input id="k-rc" data-fr="cargo" value="${esc(f.recibe.cargo)}" placeholder="Ej.: vigilante, administradora"></div></div>
  <label class="f">Firma de quien recibe</label><canvas class="sig" id="sig" width="600" height="260" aria-label="Firma"></canvas><button class="btn sm" data-a="k-firma-x" style="margin-top:6px">Borrar firma</button>
  <div class="fld" style="margin-top:12px"><label class="f" for="k-nota">Observaciones</label><textarea id="k-nota" data-fv="nota">${esc(f.nota)}</textarea></div>
  <button class="btn pri" style="width:100%" data-a="k-enviar">Enviar cierre a coordinación</button>`; }
function brkHtml(){ return UI.cf.brk.map((b,i)=>`<div class="brk"><input aria-label="Breaker" data-fb="${i}" data-bk="n" value="${esc(b.n)}" placeholder="N.º"><input aria-label="Qué alimenta" data-fb="${i}" data-bk="d" value="${esc(b.d)}" placeholder="Qué alimenta"><button class="x btn sm" data-a="k-brk-x" data-i="${i}" aria-label="Quitar">×</button></div>`).join(''); }
function firmaInit(){ const c=document.getElementById('sig'); if(!c||!c.getContext) return; let ctx; try{ctx=c.getContext('2d');}catch(e){return;} if(!ctx) return;
  ctx.lineWidth=4;ctx.lineCap='round';ctx.strokeStyle='#14307a';
  if(UI.cf.firma){const im=new Image();im.onload=()=>ctx.drawImage(im,0,0);im.src=UI.cf.firma;}
  let dn=false; const pt=e=>{const r=c.getBoundingClientRect();return [(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height];};
  c.onpointerdown=e=>{dn=true;c.setPointerCapture&&c.setPointerCapture(e.pointerId);const [x,y]=pt(e);ctx.beginPath();ctx.moveTo(x,y);};
  c.onpointermove=e=>{if(!dn)return;const [x,y]=pt(e);ctx.lineTo(x,y);ctx.stroke();};
  c.onpointerup=c.onpointercancel=()=>{if(!dn)return;dn=false;try{UI.cf.firma=c.toDataURL('image/png');}catch(e){}}; }
async function procesarFoto(file){
  const url=URL.createObjectURL(file);
  try{ const img=await new Promise((ok,ko)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=ko;i.src=url;});
    const draw=(max,q)=>{const s=Math.min(1,max/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);c.getContext('2d').drawImage(img,0,0,c.width,c.height);return c.toDataURL('image/jpeg',q);};
    return {thumb:draw(360,.6),full:draw(1280,.72),name:file.name||'foto.jpg'}; }
  finally{ URL.revokeObjectURL(url); } }

/* ---- envíos de campo (con cola sin señal) ---- */
async function enviarCampo(ops,msg,wa){
  if(!enLinea()||!DB){ if(!DB&&enLinea()){ for(const op of ops) await escribir(op.col,op.id,op.data,op.t); aviso(msg,wa); return; }
    COLA.push(...ops); if(!save('sodia-cola',COLA)) aviso('Quedó en cola solo en esta pestaña (el navegador no dejó guardarla).');
    aviso('Sin señal: quedó en cola y se enviará cuando vuelva la conexión.'); return; }
  COLA.push(...ops); save('sodia-cola',COLA); await vaciarCola(); if(!COLA.length) aviso(msg,wa);
}
let vaciando=false;
async function vaciarCola(){
  if(vaciando||!enLinea()) return; vaciando=true; UI.busy='Enviando…'; pintar(true);
  try{ while(COLA.length){ const op=COLA[0];
      if(op.fotos&&op.fotos.length&&MCP){ for(const f of op.fotos){ if(f.drive||!f.full) continue;
          try{ const pl=await subirArchivo(f.titulo,DRIVE.evid,'image/jpeg',f.full.split(',')[1],false,'foto.jpg');
            f.drive={id:pl.id||'',url:okUrl(pl.viewUrl)}; }catch(e){ f.drive={err:driveErr(e)}; aviso('Fotos guardadas en la app, pero no en Drive: '+driveErr(e)); } }
        const arr=op.data.fotos||[]; op.fotos.forEach(f=>{ if(arr[f.i]) arr[f.i].drive=f.drive&&f.drive.url?{id:f.drive.id,url:f.drive.url}:null; }); }
      const data=Object.assign({},op.data); delete data._cola;
      await escribir(op.col,op.id,data,op.t); COLA.shift(); save('sodia-cola',COLA); }
  }catch(e){ aviso(errTxt(e)); }
  finally{ vaciando=false; UI.busy=''; pintar(true); }
}
const sinFull=fs=>(fs||[]).map(f=>({thumb:f.thumb}));
