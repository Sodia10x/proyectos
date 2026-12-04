/* ================= CAMPO (app del técnico) ================= */
const ICO={
  caja:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 7l9-4 9 4-9 4-9-4z"/><path d="M3 7v10l9 4 9-4V7"/><path d="M12 11v10"/></svg>',
  cam:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 7h3l2-3h6l2 3h3v13H4z"/><circle cx="12" cy="13" r="4"/></svg>',
  img:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 17l-5-5-9 8"/></svg>',
  ok:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 12l5 5L20 6"/></svg>',
  casa:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/></svg>',
  mas:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg>',
  camp:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/></svg>',
  atras:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M15 5l-7 7 7 7"/></svg>'};
const enLinea=()=>!UI.sinSenal&&navigator.onLine!==false;
const misObras=()=>all('proyectos').filter(p=>(p.tecnicos||[]).includes(UI.tec)).sort((a,b)=>(a.estado==='cerrado')-(b.estado==='cerrado')||(a.creado<b.creado?1:-1));
function stepsHtml(r){const i=paso(r);return `<div class="steps">${PASOS.map((_,k)=>`<i class="${k<i?'on':k===i?(r.estado==='recibido'?'on':'now'):''}"></i>`).join('')}</div><div class="stl">${PASOS.map(p=>`<span>${p}</span>`).join('')}</div>`;}
const PRUEBA_IMG='data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
function imgTag(x,alt,cls){ if(!x) return ''; if(typeof x==='string') x={thumb:x};
  if(/^data:image\//.test(x.thumb||'')) return `<img src="${esc(x.thumb)}" alt="${esc(alt)}"${cls?` class="${cls}"`:''}>`;
  const gid=x.id||(x.n?'n:'+x.n:''); if(gid) return `<img src="${IMG[gid]?esc(IMG[gid]):PRUEBA_IMG}" data-gid="${esc(gid)}" alt="${esc(alt)}"${cls?` class="${cls}"`:''} style="background:var(--surf2)">`;
  return ''; }
function fotosHtml(f){ return (f&&f.length)?`<div class="thumbs">${f.map((x,i)=>`<figure>${imgTag(x,'Foto '+(i+1)+' de la obra')}</figure>`).join('')}</div>`:''; }

/* ---- armazón: encabezado, contenido y barra inferior ---- */
function vCampo(){ return campoShell(); } // misma app en el artefacto y en campo.html: sin celular dibujado
const colaReal=()=>COLA.filter(o=>!(o.espera>Date.now()));
function hdr(titulo,atras){ const nc=colaReal().length, on=enLinea();
  return `<header class="ch"><div class="chr">${atras?`<button class="ib" data-a="${atras}" aria-label="Volver">${ICO.atras}</button>`:`<span class="lg"><img src="${LOGO_SRC}" alt="SODIA"></span>`}
  <h1>${esc(titulo)}</h1>${(!on||nc)?`<span class="net ${on?'':'off'}">${on?'':'Sin señal'}${!on&&nc?' · ':''}${nc?`${nc} por enviar`:''}</span>`:''}
  ${UI.tec||CUENTA?`<button class="ib" data-a="salir">Salir</button>`:''}</div></header>`; }
function nav(){ const np=pendientes().length;
  const b=(a,ico,t,cur,bd)=>`<button data-a="${a}" ${cur?'aria-current="page"':''}>${ico}<span>${t}</span>${bd?`<b class="bd">${bd}</b>`:''}</button>`;
  return `<nav class="cn" aria-label="Menú">${b('c-home',ICO.casa,'Obras',UI.cs==='home'||UI.cs==='obra')}${b('c-montar',ICO.mas,'Nuevo',false)}${b('c-pend',ICO.camp,'Pendientes',UI.cs==='pend',np)}</nav>`; }
function barra(cancel,accion,txt){ return `<div class="cact"><button class="btn" data-a="${cancel}">Cancelar</button><button class="btn pri" data-a="${accion}">${esc(txt)}</button></div>`; }
function campoShell(){
  if(MODO==='login') return `<div class="cshell">${hdr('SODIA Campo')}<div class="cb">${loginMS('Campo')}</div></div>`;
  if(!UI.tec) return `<div class="cshell">${hdr('SODIA Campo')}<div class="cb">${login()}</div></div>`;
  const f=UI.cf, s=UI.cs;
  const tit={home:'Mis obras',obra:'Obra',pend:'Pendientes',visita:'Reportar visita',cierre:'Cerrar obra',recibir:'Recibir material',
    form:f&&({montar:'Nuevo proyecto',pedir:'Pedir material',fix:'Corregir pedido',agregar:'Agregar al pedido'})[f.modo]}[s]||'Mis obras';
  const atras={obra:'c-home',visita:'c-obra',cierre:'c-obra',recibir:'c-obra',form:f&&f.modo==='montar'?'c-home':'c-obra'}[s]||'';
  const body={home:cHome,obra:cObra,pend:cPend,form:cForm,visita:cVisita,cierre:cCierre,recibir:cRecibir}[s]||cHome;
  const pie=s==='form'?barra(atras,'f-enviar',{montar:'Montar y enviar',pedir:'Enviar al ingeniero',fix:'Reenviar al ingeniero',agregar:'Guardar cambios'}[f.modo])
    :s==='visita'?barra('c-obra','v-enviar','Enviar reporte'):s==='cierre'?barra('c-obra','k-enviar','Enviar cierre'):s==='recibir'?barra('c-obra','r-enviar','Reportar lo que llegó'):nav();
  const conBarra=['form','visita','cierre','recibir'].includes(s);
  return `<div class="cshell ${conBarra?'con-barra':''}">${hdr(tit,atras)}${nav()}<div class="cb cb-${s}">${body()}</div>${conBarra?pie:''}</div>`;
}
function loginMS(parte){ return `<div class="login"><div class="marca"><img src="${LOGO_SRC}" alt="SODIA"><div class="titulo">SODIA ${esc(parte)}</div><p class="muted" style="margin:0">Entra con tu cuenta de Microsoft. La primera vez puede pedirte un código que llega a tu correo.</p></div>
  <button class="btn pri" style="width:100%;min-height:56px;font-size:18px" data-a="login-ms">Entrar con Microsoft</button>${UI.authErr?`<div class="alert r">${esc(UI.authErr)}</div>`:''}</div>`; }
function login(){
  const demo=!GRAPH_ON;
  if(!UI.pinSel||!demo) return `<div class="login"><div class="marca"><img src="${LOGO_SRC}" alt="SODIA"><div class="titulo">¿Quién eres?</div></div>
   ${TECS.map(t=>`<button class="who" data-a="who" data-id="${esc(t.id)}"><span class="av">${esc(iniciales(t.n))}</span><span><b>${esc(t.n)}</b><br><span class="small muted">${esc(t.zona||'')}</span></span></button>`).join('')}
   ${demo?'<p class="small muted" style="text-align:center">Versión de prueba con datos de ejemplo · PIN 1234</p>':''}</div>`;
  const t=TECS.find(x=>x.id===UI.pinSel)||{n:''};
  return `<div class="login" style="text-align:center"><p style="font-size:18px"><b>${esc(t.n)}</b>, escribe tu PIN</p><div class="pins">${[0,1,2,3].map(i=>`<i class="${UI.pin.length>i?'on':''}"></i>`).join('')}</div>
  ${UI.pinErr?'<p style="color:var(--r)">PIN incorrecto. Intenta de nuevo.</p>':''}
  <div class="pad">${[1,2,3,4,5,6,7,8,9].map(n=>`<button data-a="pin" data-k="${n}">${n}</button>`).join('')}<button data-a="pin-back" aria-label="Volver">‹</button><button data-a="pin" data-k="0">0</button><button data-a="pin-del" aria-label="Borrar">⌫</button></div></div>`;
}

/* ---- pantallas ---- */
function bannerCola(){ const nc=colaReal().length; if(!nc) return '';
  const nf=COLA.reduce((s,o)=>s+((o.fotos||[]).filter(f=>!f.hecha).length),0);
  return `<div class="alert ${enLinea()?'a':'r'}">${nc} envío${nc>1?'s':''}${nf?` y ${nf} foto${nf>1?'s':''}`:''} por subir.${enLinea()?' <button class="btn sm" data-a="cola">Enviar ahora</button>':' Se envían solos cuando vuelva la señal.'}</div>`; }
function cHome(){
  const t=TECS.find(x=>x.id===UI.tec)||{n:''}, ps=misObras().filter(p=>p.estado!=='cerrado');
  return `<p class="hola">Hola, ${esc(t.n.split(' ')[0])}</p>${bannerCola()}
  ${ps.length?'<div class="jobs">'+ps.map(p=>{const [nx,c]=siguiente(p);return `<button class="job" data-a="c-obra" data-id="${esc(p.id)}">
   <div class="rh"><span class="t">${esc(p.nombre)}</span><span class="tag ${p.estado==='planeacion'?'b':p.estado==='entregado'?'a':'g'}">${ETAPA[p.estado]||esc(p.estado)}</span></div>
   <div class="small muted">${esc(p.cliente)}${p._cola?' · <b>por enviar</b>':''}</div><div class="nx ${c}">${esc(nx)}</div></button>`;}).join('')+'</div>'
  :`<div class="empty">No tienes obras asignadas.<div class="bar" style="justify-content:center"><button class="btn pri" data-a="c-montar">Montar un proyecto</button></div></div>`}`;
}
function pendientes(){ if(!UI.tec) return []; const out=[];
  misObras().forEach(p=>{ reqsDe(p.id).forEach(r=>{
      if(r.estado==='despachado') out.push({p,r,t:'Confirma el material que llegó',c:'r'});
      if(r.estado==='devuelto') out.push({p,r,t:'Corrige el pedido que devolvió el ingeniero',c:'r'}); });
    const ci=get('cierres')[p.id]; if(ci&&ci.estado==='devuelto') out.push({p,t:'Corrige el cierre de obra',c:'r'}); });
  return out; }
function cPend(){ const ps=pendientes();
  return `${bannerCola()}${ps.length?ps.map(x=>`<div class="task ${x.c}"><div><b>${esc(x.t)}</b><div class="small muted">${esc(x.p.nombre)}${x.r?' · '+esc(x.r.id):''}</div></div><button class="btn pri" data-a="c-obra" data-id="${esc(x.p.id)}">Abrir</button></div>`).join('')
   :'<div class="empty">No tienes nada pendiente.</div>'}
  <div class="estado">${GRAPH_ON?`Actualizado ${UI.leido?hace(UI.leido):'—'} <button class="btn sm" data-a="refrescar">Actualizar ahora</button>`:'Versión de prueba con datos de ejemplo.'}</div>`; }
function reqCampo(r){ const [t,c]=estadoReq(r), v=ventana(r), n=(r.items||[]).length;
  return `<div class="req"><div class="rh"><div><b>${r.adicional?'Pedido adicional':'Pedido de material'} · ${fecha(r.creado)}</b><div class="small muted">${esc(r.id)} · ${n} ítem${n===1?'':'s'}${r.urgente?' · <b style="color:var(--r)">urgente</b>':''}${r._cola?' · por enviar':''}</div></div><span class="tag ${c}">${esc(t)}</span></div>
   ${stepsHtml(r)}
   ${r.estado==='devuelto'?`<div class="alert r"><b>Nota del ingeniero:</b> ${esc(r.notaDev||'')}</div><button class="btn pri" data-a="c-fix" data-id="${esc(r.id)}">Corregir y reenviar</button>`:''}
   ${r.estado==='despachado'?`<div class="two-btn"><button class="btn pri" data-a="c-recibi" data-id="${esc(r.id)}">Recibí todo</button><button class="btn warn" data-a="c-falta" data-id="${esc(r.id)}">Falta algo</button></div>`:''}
   ${r.estado==='incompleto'?`<div class="alert r"><b>Reportaste que faltó:</b> ${(r.faltantes||[]).map(i=>`${esc(mat(i).n)} (${esc(i.q)} ${esc(mat(i).u)})`).join(', ')}. Almacén lo está enviando.</div>`:''}
   ${v&&!r._cola?`<button class="btn" style="margin-top:8px" data-a="c-agregar" data-id="${esc(r.id)}">Agregar ítems · hasta ${hora(v)}</button>`:''}
   <details><summary>Ver los ${n} ítems</summary><ul>${(r.items||[]).map(i=>`<li>${esc(mat(i).n)} · ${esc(i.q)} ${esc(mat(i).u)}</li>`).join('')}</ul></details></div>`; }
function cObra(){
  const p=get('proyectos')[UI.cObra]; if(!p) return cHome();
  const rs=reqsDe(p.id), vs=visitasDe(p.id), ci=get('cierres')[p.id], cerr=['entregado','cerrado'].includes(p.estado);
  return `<div class="titulo">${esc(p.nombre)}</div>
  <div class="small muted">${esc(p.cliente)} · ${esc(p.sitio)}<br>${esc(tipoTxt(p))} · ${esc((p.tecnicos||[]).map(tecNom).join(', '))}</div>
  ${p.restriccion?`<div class="alert a">${esc(p.restriccion)}</div>`:''}
  ${ci&&ci.estado==='devuelto'?`<div class="alert r"><b>Coordinación devolvió el cierre:</b> ${esc(ci.notaDev||'')}</div>`:''}
  <div class="acts3"><button class="big" data-a="c-pedir" ${cerr?'disabled':''}>${ICO.caja}Pedir material</button><button class="big" data-a="c-visita" ${cerr?'disabled':''}>${ICO.cam}Reportar visita</button><button class="big" data-a="c-cierre" ${cerr?'disabled':''}>${ICO.ok}Cerrar obra</button></div>
  ${cerr?`<div class="alert ${p.estado==='cerrado'?'g':'a'}">${p.estado==='cerrado'?'Obra cerrada por coordinación.':'Cierre enviado. Coordinación lo está revisando.'}</div>`:''}
  <div class="obra-cols"><section><div class="sec">Pedidos de material</div>${rs.length?rs.map(reqCampo).join(''):'<div class="empty">Todavía no hay pedidos.</div>'}</section>
  <section><div class="sec">Visitas</div>${vs.length?vs.map(v=>`<div class="req"><b>${fecha(v.fecha)} · ${esc(v.avance)} %</b> <span class="small muted">${esc(v.tecnico)}${v._cola?' · por enviar':''}</span><div>${esc(v.nota)}</div>${v.pendientes?`<div class="small"><b>Pendiente:</b> ${esc(v.pendientes)}</div>`:''}${v.novedades?`<div class="small"><b>Novedades:</b> ${esc(v.novedades)}</div>`:''}${fotosHtml(v.fotos)}${v._cola?'':`<button class="btn sm" style="margin-top:8px" data-a="v-informe" data-id="${esc(v.id)}">Ver informe</button>`}</div>`).join(''):'<div class="empty">Sin visitas reportadas.</div>'}</section></div>`;
}

/* ---- formulario de montaje / pedido ---- */
function nuevoForm(modo,pid,rid){
  const f={modo,pid,rid,q:'',nuevo:null,urgente:false,nota:'',items:[],p:null,descartes:[]};
  if(modo==='montar'){ const t0=(TIPOS[0]||{t:'tablero',tip:12}); f.p={nombre:'',cliente:'',tipo:t0.t,tam:t0.tip||12,sitio:'',restriccion:'',nTec:1}; f.items=kitPara(f.p.tipo,f.p.tam).map(k=>({c:k.c,q:k.q,on:true,olv:k.olv,kit:true})); }
  else if(modo==='pedir'){ const p=get('proyectos')[pid]; if(!reqsDe(pid).length) f.items=kitPara(p.tipo,p.tam).map(k=>({c:k.c,q:k.q,on:true,olv:k.olv,kit:true})); }
  else { const r=get('reqs')[rid]; f.items=clone(r.items||[]).map(i=>Object.assign(i,{on:true})); f.urgente=!!r.urgente; f.nota=r.nota||''; }
  return f;
}
function obraForm(f){ return f.modo==='montar'?{id:'(nuevo)',tipo:f.p.tipo,tam:+f.p.tam||1}:get('proyectos')[f.pid]; }
function cForm(){
  const f=UI.cf, o=obraForm(f), r=f.rid&&get('reqs')[f.rid]; let h='';
  if(f.modo!=='montar') h+=`<div class="titulo" style="font-size:26px">${esc(get('proyectos')[f.pid].nombre)}</div><div class="small muted">${esc(tipoTxt(o))}</div>`;
  if(f.modo==='fix') h+=`<div class="alert r"><b>Nota del ingeniero:</b> ${esc(r.notaDev||'')}</div>`;
  if(f.modo==='agregar') h+=`<div class="alert b">El ingeniero todavía no lo revisa. Puedes ajustar la lista hasta las ${hora(ventana(r)||Date.now())}</div>`;
  if(f.modo==='montar'){ const p=f.p; h+=`<div class="sec" style="margin-top:0">1 · Datos de la visita</div>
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
  <div id="faltas">${faltasHtml()}</div>`;
  return h;
}
function kitHtml(){ const it=UI.cf.items; if(!it.length) return '<div class="empty">Busca en el catálogo para agregar materiales.</div>';
  return it.map((m,i)=>`<div class="kit ${m.on?'':'off'}"><label class="kl"><input type="checkbox" data-ki="${i}" ${m.on?'checked':''}>
   <span class="nm">${esc(mat(m).n)}${m.olv?' <span class="tag a">se suele olvidar</span>':''}${(m.nuevo||mat(m).nuevo)?' <span class="tag b">nuevo · almacén lo valida</span>':''}</span></label>
   <input type="number" min="0" step="any" inputmode="decimal" data-kq="${i}" value="${esc(m.q)}" aria-label="Cantidad de ${esc(mat(m).n)}"><span class="small muted">${esc(mat(m).u)}</span>
   <button class="x" data-a="f-quitar" data-i="${i}" aria-label="Quitar ${esc(mat(m).n)}">×</button></div>`).join(''); }
function resHtml(){ const f=UI.cf; if(!f.q.trim()) return ''; const r=buscar(f.q,8);
  return `<div class="res">${r.map(m=>`<button data-a="f-add" data-c="${esc(m.c)}"><span>${esc(m.n)}</span><span class="muted">${esc(m.u)} · Agregar</span></button>`).join('')}
  <button data-a="f-nuevo"><span><b>¿No está? Crear ítem nuevo</b></span><span class="muted">${r.length?'':'sin resultados'}</span></button></div>`; }
function nuevoHtml(){ const n=UI.cf.nuevo; if(!n) return '';
  return `<div class="alert b"><b>Ítem que no está en el catálogo</b>
  <div class="two" style="margin-top:8px"><div class="fld"><label class="f" for="n-n">Cómo se llama</label><input id="n-n" data-fn="n" value="${esc(n.n)}" placeholder="Ej.: banco de baterías 12 V 100 Ah"></div>
  <div class="fld"><label class="f" for="n-u">Unidad</label><select id="n-u" data-fn="u">${['und','m','rollo','bolsa','paq','kit','tramo'].map(u=>`<option ${u===n.u?'selected':''}>${u}</option>`).join('')}</select></div></div>
  ${n.sim?(n.sim.length?`<p class="small"><b>¿Es alguno de estos?</b> Así evitamos duplicados.</p>${n.sim.map(x=>`<div class="sug"><span>${esc(x.m.n)} <span class="muted">(${esc(x.m.c)})</span></span><button class="btn sm" data-a="f-add" data-c="${esc(x.m.c)}">Usar este</button></div>`).join('')}`:'<p class="small">No hay nada parecido en el catálogo.</p>')+`<div class="bar"><button class="btn pri" data-a="f-crear">No, es un ítem nuevo</button><button class="btn" data-a="f-nuevo-x">Cancelar</button></div>`
   :`<div class="bar"><button class="btn pri" data-a="f-revisar">Revisar duplicados</button><button class="btn" data-a="f-nuevo-x">Cancelar</button></div>`}</div>`; }
function analisisForm(f){ const prev=f.modo==='montar'?[]:reqsDe(f.pid).filter(r=>r.id!==f.rid&&r.estado!=='devuelto').flatMap(r=>r.items||[]);
  return comparar(obraForm(f),f.items.filter(i=>i.on&&num(i.q)>0),prev); }
function preHtml(){ const f=UI.cf;
  const a=analisisForm(f); const olv=f.items.filter(i=>i.olv&&!i.on);
  const s=a.sug.filter(x=>(x.k==='agregar'||x.k==='ajustar')&&!f.descartes.includes(sugKey(x))&&!olv.some(i=>i.c===x.c)).slice(0,5);
  if(!a.N) return '<div class="alert">No hay obras parecidas en el historial para comparar.</div>';
  if(!s.length&&!olv.length) return `<div class="alert g">${a.adic?'Junto con lo ya pedido, la obra':'La lista'} coincide con ${a.N} obras parecidas del historial.</div>`;
  return `<div class="alert a">Comparado con ${a.N} obras parecidas:${olv.map(i=>`<div class="sug"><span>Desmarcaste <b>${esc(mat(i).n)}</b>, que se suele olvidar.</span><button class="btn sm" data-a="f-olv" data-c="${esc(i.c)}">Incluir</button></div>`).join('')}
  ${s.map(x=>`<div class="sug"><span><b>${esc(sugTxt(x))}</b><br><span class="muted">${esc(x.m)}</span></span><span style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn sm" data-a="f-sug" data-k="${esc(sugKey(x))}">${x.k==='agregar'?'Agregar':'Ajustar'}</button><button class="btn sm" data-a="f-desc" data-k="${esc(sugKey(x))}">No</button></span></div>`).join('')}</div>`; }
function refrescarForm(){ ['kitbox','resbox','nuevobox','prebox'].forEach(id=>{const el=document.getElementById(id); if(el) el.innerHTML={kitbox:kitHtml,resbox:resHtml,nuevobox:nuevoHtml,prebox:preHtml}[id]();}); refrescarFaltas(); }

/* ---- lo que falta para poder enviar ---- */
function faltas(){ const f=UI.cf, s=UI.cs, out=[]; if(!f) return out;
  if(s==='form'){ if(f.modo==='montar'){ if(!f.p.nombre.trim()) out.push('Nombre del proyecto'); if(!f.p.cliente.trim()) out.push('Cliente'); if(!(num(f.p.tam)>0)) out.push('Cantidad de '+uni(f.p.tipo)); }
    if(!f.items.some(i=>i.on&&num(i.q)>0)) out.push('Al menos un material marcado con cantidad'); }
  if(s==='visita'&&!f.nota.trim()&&!(f.fotos||[]).length) out.push('Qué se hizo hoy, o una foto');
  if(s==='cierre'){ const p=get('proyectos')[f.pid]||{};
    if(!(f.fotos||[]).length) out.push('Al menos una foto del trabajo terminado');
    Object.keys(CHECK).filter(k=>!f.check[k]).forEach(k=>out.push('Chequeo: '+CHECK[k].toLowerCase()));
    if(['tablero','ups'].includes(p.tipo)&&!f.brk.some(b=>b.n.trim()||b.d.trim())) out.push('Al menos un breaker y qué alimenta');
    if(!f.recibe.nombre.trim()) out.push('Nombre de quien recibe'); if(!f.firma) out.push('Firma de quien recibe'); }
  return out; }
function faltasHtml(){ const l=faltas(); if(!l.length) return '<div class="faltas ok">Listo para enviar.</div>';
  return `<div class="faltas ${UI.cf&&UI.cf.mostrar?'r':''}" role="status"><b>Falta para enviar (${l.length})</b><ul>${l.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`; }
function refrescarFaltas(){ const el=document.getElementById('faltas'); if(el) el.innerHTML=faltasHtml(); }
function bloqueaFaltas(){ if(!faltas().length) return false; UI.cf.mostrar=true; refrescarFaltas(); const el=document.getElementById('faltas'); if(el&&el.scrollIntoView) el.scrollIntoView({block:'center',behavior:'smooth'}); return true; }

/* ---- visita, cierre y recepción ---- */
function fotoBtns(){ return `<div class="fotobtns"><label class="btn pri fb">${ICO.cam}<span>Tomar foto</span><input class="vh" type="file" accept="image/*" capture="environment" multiple data-ffoto="1"></label>
  <label class="btn fb">${ICO.img}<span>Galería</span><input class="vh" type="file" accept="image/*" multiple data-ffoto="1"></label></div><div id="fotobox">${fotoPrev()}</div>`; }
function fotoPrev(){ const fs=UI.cf.fotos||[]; return fs.length?`<p class="small" style="margin:10px 0 0"><b>${fs.length} foto${fs.length>1?'s':''}</b></p><div class="thumbs">${fs.map((x,i)=>`<figure><img src="${esc(x.thumb)}" alt="Foto ${i+1}"><button data-a="foto-x" data-i="${i}" aria-label="Quitar foto ${i+1}">×</button></figure>`).join('')}</div>`:'<p class="small muted" style="margin:8px 0 0">Sin fotos todavía. Sin señal también funcionan: se suben después.</p>'; }
function cVisita(){ const f=UI.cf, p=get('proyectos')[f.pid];
  return `<div class="titulo" style="font-size:26px">${esc(p.nombre)}</div>
  <div class="fld" style="margin-top:12px"><label class="f" for="v-av">Avance de la obra: <b id="v-avt">${f.avance} %</b></label><input id="v-av" type="range" min="0" max="100" step="5" data-fv="avance" value="${f.avance}" style="padding:0"></div>
  <div class="fld"><label class="f" for="v-nota">Qué se hizo hoy</label><textarea id="v-nota" data-fv="nota" placeholder="Ej.: canaleta instalada en el 60 % del recorrido">${esc(f.nota)}</textarea></div>
  <div class="fld"><label class="f" for="v-pend">Pendientes y próximos pasos</label><textarea id="v-pend" data-fv="pendientes" placeholder="Ej.: falta cablear el piso 2; volver el lunes">${esc(f.pendientes||'')}</textarea></div>
  <div class="fld"><label class="f" for="v-nov">Novedades o problemas <span class="muted">(opcional)</span></label><textarea id="v-nov" data-fv="novedades" placeholder="Ej.: el cliente pidió mover un punto">${esc(f.novedades||'')}</textarea></div>
  <p class="small muted" style="margin:0 0 4px">Al enviar se crea el <b>informe de visita en PDF</b> con estos datos y las fotos.</p>
  <div class="sec">Fotos</div>${fotoBtns()}<div id="faltas">${faltasHtml()}</div>`; }
function cCierre(){ const f=UI.cf, p=get('proyectos')[f.pid];
  return `<div class="titulo" style="font-size:26px">${esc(p.nombre)}</div><div class="small muted">${esc(p.cliente)}</div>
  <div class="sec">1 · Fotos del trabajo terminado</div>${fotoBtns()}
  <div class="sec">2 · Chequeo</div>${Object.entries(CHECK).map(([k,t])=>`<label class="chk"><input type="checkbox" data-fk="${k}" ${f.check[k]?'checked':''}> ${t}</label>`).join('')}
  <div class="sec">3 · Breakers identificados</div><p class="small muted" style="margin-top:0">Para que el turno del cliente sepa qué apaga cada uno.</p>
  <div id="brkbox">${brkHtml()}</div><button class="btn" data-a="k-brk">+ Otro breaker</button>
  <div class="sec">4 · Quién recibe</div><div class="two"><div class="fld"><label class="f" for="k-rn">Nombre</label><input id="k-rn" data-fr="nombre" value="${esc(f.recibe.nombre)}"></div><div class="fld"><label class="f" for="k-rc">Cargo</label><input id="k-rc" data-fr="cargo" value="${esc(f.recibe.cargo)}" placeholder="Ej.: vigilante, administradora"></div></div>
  <label class="f" for="sig">Firma de quien recibe</label><div class="sigw ${f.firma?'on':''}" id="sigw"><canvas class="sig" id="sig" width="600" height="260" aria-label="Espacio para la firma"></canvas><span class="sigh">Firme aquí con el dedo</span></div><button class="btn" data-a="k-firma-x" style="margin-top:6px">Borrar firma</button>
  <div class="fld" style="margin-top:12px"><label class="f" for="k-nota">Observaciones</label><textarea id="k-nota" data-fv="nota">${esc(f.nota)}</textarea></div>
  <div id="faltas">${faltasHtml()}</div>`; }
function brkHtml(){ return UI.cf.brk.map((b,i)=>`<div class="brk"><input aria-label="Breaker ${i+1}" data-fb="${i}" data-bk="n" value="${esc(b.n)}" placeholder="N.º"><input aria-label="Qué alimenta el breaker ${i+1}" data-fb="${i}" data-bk="d" value="${esc(b.d)}" placeholder="Qué alimenta"><button class="x btn" data-a="k-brk-x" data-i="${i}" aria-label="Quitar breaker ${i+1}">×</button></div>`).join(''); }
function cRecibir(){ const f=UI.cf, r=get('reqs')[f.rid];
  return `<div class="titulo" style="font-size:26px">¿Qué llegó?</div><p class="small muted" style="margin-top:0">${esc(r.id)} · desmarca lo que no llegó o corrige la cantidad.</p>
  ${f.items.map((i,k)=>`<div class="rrow"><label class="kl"><input type="checkbox" data-rk="${k}" ${i.ok?'checked':''}><span>${esc(mat(i).n)}</span></label><input type="number" min="0" step="any" inputmode="decimal" data-rq="${k}" value="${esc(i.qr)}" aria-label="Cantidad recibida de ${esc(mat(i).n)}"><span class="small muted">de ${esc(i.q)}</span></div>`).join('')}
  <div class="fld" style="margin-top:12px"><label class="f" for="r-nota">Nota para almacén</label><textarea id="r-nota" data-rn="1" placeholder="Ej.: llegaron 2 breakers dañados">${esc(f.nota)}</textarea></div>`; }
function firmaInit(){ const c=document.getElementById('sig'); if(!c||!c.getContext) return; let ctx; try{ctx=c.getContext('2d');}catch(e){return;} if(!ctx) return;
  ctx.lineWidth=4;ctx.lineCap='round';ctx.strokeStyle='#14307a';
  if(UI.cf.firma){const im=new Image();im.onload=()=>ctx.drawImage(im,0,0);im.src=UI.cf.firma;}
  let dn=false; const pt=e=>{const r=c.getBoundingClientRect();return [(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height];};
  c.onpointerdown=e=>{dn=true;c.setPointerCapture&&c.setPointerCapture(e.pointerId);const w=document.getElementById('sigw');if(w)w.classList.add('on');const [x,y]=pt(e);ctx.beginPath();ctx.moveTo(x,y);};
  c.onpointermove=e=>{if(!dn)return;const [x,y]=pt(e);ctx.lineTo(x,y);ctx.stroke();};
  c.onpointerup=c.onpointercancel=()=>{if(!dn)return;dn=false;try{UI.cf.firma=c.toDataURL('image/png');}catch(e){} refrescarFaltas();}; }
async function procesarFoto(file){
  const url=URL.createObjectURL(file);
  try{ const img=await new Promise((ok,ko)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=ko;i.src=url;});
    const draw=(max,q)=>{const s=Math.min(1,max/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);c.getContext('2d').drawImage(img,0,0,c.width,c.height);return c.toDataURL('image/jpeg',q);};
    return {thumb:draw(360,.6),full:draw(1280,.72),name:file.name||'foto.jpg'}; }
  finally{ URL.revokeObjectURL(url); } }

/* ---- envíos de campo (con cola sin señal) ---- */
async function enviarCampo(ops,msg,wa,undo){
  if(!enLinea()||!DB){ if(!DB&&enLinea()){ for(const op of ops) await escribir(op.col,op.id,op.data,op.t); aviso(msg,wa,undo); return; }
    COLA.push(...ops); if(!save('sodia-cola',COLA)) aviso('Quedó guardado solo en esta pestaña (el navegador no dejó guardarlo).');
    else aviso('Sin señal: quedó guardado y se enviará solo cuando vuelva la conexión.',null,undo); return; }
  COLA.push(...ops); save('sodia-cola',COLA); await vaciarCola(); if(!COLA.length) aviso(msg,wa,undo);
}
let vaciando=false;
async function vaciarCola(){
  if(vaciando||!enLinea()) return; vaciando=true; UI.busy='Enviando…'; pintar(true);
  try{ while(COLA.length){ const op=COLA[0];
      if(op.espera>Date.now()){ setTimeout(vaciarCola,op.espera-Date.now()+50); break; }
      if(GRAPH_ON){ await subirAdjuntosGraph(op); save('sodia-cola',COLA); }
      else if(op.fotos&&op.fotos.length&&MCP){ for(const f of op.fotos){ if(f.drive||!f.full) continue;
          try{ const pl=await subirArchivo(f.titulo,DRIVE.evid,'image/jpeg',f.full.split(',')[1],false,'foto.jpg');
            f.drive={id:pl.id||'',url:okUrl(pl.viewUrl)}; }catch(e){ f.drive={err:driveErr(e)}; aviso('Fotos guardadas en la app, pero no en Drive: '+driveErr(e)); } }
        const arr=op.data.fotos||[]; op.fotos.forEach(f=>{ if(arr[f.i]) arr[f.i].drive=f.drive&&f.drive.url?{id:f.drive.id,url:f.drive.url}:null; }); }
      const data=Object.assign({},op.data); delete data._cola;
      await escribir(op.col,op.id,data,op.t); COLA.shift(); save('sodia-cola',COLA); }
  }catch(e){ aviso(errTxt(e)); }
  finally{ vaciando=false; UI.busy=''; pintar(true); }
}
const sinFull=fs=>(fs||[]).map(f=>({thumb:f.thumb}));

/* ---- informe de visita en PDF ---- */
let JSPDFP=null;
function pdfLib(){ if(window.jspdf) return Promise.resolve(window.jspdf.jsPDF); if(JSPDFP) return JSPDFP;
  JSPDFP=new Promise((ok,ko)=>{const fallo=()=>{JSPDFP=null;ko({message:'No cargó el generador de PDF (revisa la conexión).'});}, t=setTimeout(fallo,20000);
    const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';s.onload=()=>{clearTimeout(t);ok(window.jspdf.jsPDF);};s.onerror=()=>{clearTimeout(t);fallo();};document.head.appendChild(s);}); return JSPDFP; }
async function informeVisita(v,imgs){
  const J=await pdfLib(), d=new J({unit:'mm',format:'a4'}), p=get('proyectos')[v.proyecto]||{}, W=210, M=16, A=W-2*M, verde=[47,122,34];
  const f=new Date(v.fecha||Date.now()), cuando=f.toLocaleDateString('es-CO',{weekday:'long',day:'numeric',month:'long',year:'numeric'})+' · '+f.toLocaleTimeString('es-CO',{hour:'numeric',minute:'2-digit'});
  d.setFillColor(...verde); d.rect(0,0,W,30,'F');
  try{ d.setFillColor(255,255,255); d.roundedRect(M,7,46,16,2,2,'F'); d.addImage(LOGO_SRC,'PNG',M+2,8.5,42,13); }catch(e){}
  d.setTextColor(255,255,255); d.setFont('helvetica','bold'); d.setFontSize(18); d.text('INFORME DE VISITA',W-M,16,{align:'right'});
  d.setFont('helvetica','normal'); d.setFontSize(10); d.text(v.id+' · '+cuando,W-M,23,{align:'right'});
  let y=40; d.setTextColor(31,36,44);
  const fila=(k,val)=>{ d.setFont('helvetica','bold'); d.setFontSize(9.5); d.setTextColor(91,97,104); d.text(k,M,y); d.setFont('helvetica','normal'); d.setTextColor(31,36,44); d.setFontSize(10.5);
    const l=d.splitTextToSize(String(val||'—'),A-38); d.text(l,M+38,y); y+=Math.max(6,l.length*5); };
  fila('Proyecto',`${v.proyecto} · ${p.nombre||''}`); fila('Cliente',p.cliente); fila('Sitio',p.sitio); fila('Tipo de trabajo',p.tipo?tipoTxt(p):'');
  fila('Técnico',v.tecnico); fila('Avance de la obra',`${num(v.avance)} %`);
  d.setFillColor(230,243,223); d.rect(M+38,y-3,A-38,4,'F'); d.setFillColor(...verde); d.rect(M+38,y-3,(A-38)*Math.min(100,num(v.avance))/100,4,'F'); y+=8;
  const nueva=h=>{ if(y+h>282){ d.addPage(); y=20; } };
  const sec=(t,txt)=>{ if(!String(txt||'').trim()) return; nueva(16); d.setDrawColor(219,226,214); d.line(M,y,W-M,y); y+=7; d.setFont('helvetica','bold'); d.setFontSize(12); d.setTextColor(...verde); d.text(t,M,y); y+=6;
    d.setFont('helvetica','normal'); d.setFontSize(10.5); d.setTextColor(31,36,44); d.splitTextToSize(String(txt),A).forEach(l=>{ nueva(6); d.text(l,M,y); y+=5.2; }); y+=3; };
  sec('Qué se hizo',v.nota); sec('Pendientes y próximos pasos',v.pendientes); sec('Novedades o problemas',v.novedades);
  const fotos=(imgs||[]).filter(Boolean);
  if(fotos.length){ nueva(20); d.setDrawColor(219,226,214); d.line(M,y,W-M,y); y+=7; d.setFont('helvetica','bold'); d.setFontSize(12); d.setTextColor(...verde); d.text(`Fotos (${fotos.length})`,M,y); y+=5;
    const cw=(A-6)/2; let col=0, alto=0;
    for(const src of fotos){ let pr; try{ pr=d.getImageProperties(src); }catch(e){ continue; }
      const h=Math.min(cw*pr.height/pr.width,95); if(col===0){ nueva(h+4); alto=0; }
      const x=M+col*(cw+6), w=h*pr.width/pr.height; try{ d.addImage(src,src.startsWith('data:image/png')?'PNG':'JPEG',x+(cw-w)/2,y,w,h); }catch(e){}
      alto=Math.max(alto,h); col++; if(col===2){ col=0; y+=alto+6; } }
    if(col) y+=alto+6; }
  else if((v.fotos||[]).length) sec('Fotos',`${v.fotos.length} foto(s) en la carpeta del proyecto en OneDrive.`);
  const n=d.getNumberOfPages(); for(let i=1;i<=n;i++){ d.setPage(i); d.setFont('helvetica','normal'); d.setFontSize(8.5); d.setTextColor(138,143,150);
    d.text(`SODIA · Soluciones de Ingeniería Aplicada · informe generado desde SODIA Campo`,M,290); d.text(`Página ${i} de ${n}`,W-M,290,{align:'right'}); }
  return d.output('blob'); }
async function verInforme(id){ const v=get('visitas')[id]; if(!v) return;
  if(v.informe&&okUrl(v.informe.url)){ window.open(v.informe.url,'_blank','noopener'); return; }
  UI.busy='Generando informe…'; pintar(true);
  try{ const imgs=(v.fotos||[]).map(f=>f&&/^data:image\//.test(f.thumb||'')?f.thumb:(f&&IMG[f.id]&&/^data:image\//.test(IMG[f.id])?IMG[f.id]:null));
    const blob=await informeVisita(v,imgs), a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=`Informe de visita ${id}.pdf`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),60000); }
  catch(e){ aviso((e&&e.message)||'No se pudo generar el informe.'); }
  UI.busy=''; pintar(true); }
