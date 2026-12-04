/* ================= OFICINA ================= */
const ROLES=[['ingeniero','Ingeniero de proyecto','Revisa lo que montan los técnicos, ajusta con ayuda del historial y aprueba.'],
  ['almacen','Almacén y compras','Cotiza (mínimo 2), compra y despacha. Controla qué entra y qué sale.'],
  ['coordinacion','Coordinación SGI','Revisa los cierres de obra y vigila las obras sin reporte.'],
  ['gerencia','Gerencia','Dónde está cada proyecto y cuánto trabajo tiene cada técnico.'],
  ['catalogo','Catálogo','Referencias de materiales, ítems nuevos por validar y sincronización con Google Sheets.']];
const S=c=>Object.values(ST[c]);
function conteos(){ const r=S('reqs'),ps=S('proyectos');
  return {ingeniero:r.filter(x=>x.estado==='por_aprobar').length,almacen:r.filter(x=>x.estado==='aprobado'||x.estado==='incompleto').length,
    coordinacion:S('cierres').filter(c=>c.estado==='por_revisar').length+ps.filter(p=>p.estado==='en_ejecucion'&&semaforo(p).t.startsWith('Sin reporte')).length,
    gerencia:ps.filter(p=>semaforo(p).c==='r').length,catalogo:S('nuevos').filter(n=>n.estado==='provisional').length}; }
function vOficina(){ const k=conteos(), R=ROLES.find(r=>r[0]===UI.rol);
  return `<div class="ofi"><nav class="rail" aria-label="Roles de oficina">${ROLES.map(([id,n])=>`<button data-a="rol" data-r="${id}" aria-pressed="${UI.rol===id}"><span>${n}</span><span class="n ${k[id]?'':'z'}">${k[id]}</span></button>`).join('')}</nav>
  <section><div class="oh"><div><h2>${R[1]}</h2><div class="muted">${R[2]}</div></div></div>${({ingeniero:oIng,almacen:oAlm,coordinacion:oCoord,gerencia:oGer,catalogo:oCat})[UI.rol]()}</section></div>`; }
const proyDe=r=>ST.proyectos[r.proyecto]||{nombre:r.proyecto,cliente:'',tipo:'tablero',tam:1,tecnicos:[]};
function cardReq(r,rol,extra){ const p=proyDe(r);
  return `<button class="card" data-a="sel" data-r="${rol}" data-id="${esc(r.id)}" aria-current="${UI.sel[rol]===r.id}"><div style="display:flex;justify-content:space-between;gap:6px"><span class="t">${esc(r.id)}</span><span class="small muted">${hace(desde(r))}</span></div>
  <div class="small">${esc(p.nombre)}</div><div class="small muted">${esc(p.cliente)} · ${esc(r.por||'')}</div><div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:4px">${r.urgente?'<span class="tag r">Urgente</span>':''}${r.adicional?'<span class="tag">Adicional</span>':''}${extra||''}</div></button>`; }

/* ---- Ingeniero ---- */
function analisisReq(r,items){ const prev=reqsDe(r.proyecto,'srv').filter(x=>x.id!==r.id&&x.estado!=='devuelto').flatMap(x=>x.items||[]); return comparar(proyDe(r),items,prev); }
function edDe(r){ const base=JSON.stringify(r.items||[]); let e=UI.ed[r.id]; if(!e||e.base!==base) e=UI.ed[r.id]={base,items:clone(r.items||[]),desc:[],q:''}; return e; }
function oIng(){
  const pend=S('reqs').filter(r=>r.estado==='por_aprobar').sort((a,b)=>(b.urgente?1:0)-(a.urgente?1:0)||(a.creado<b.creado?-1:1));
  const dev=S('reqs').filter(r=>r.estado==='devuelto');
  if(!pend.find(r=>r.id===UI.sel.ingeniero)) UI.sel.ingeniero=pend[0]&&pend[0].id;
  const r=ST.reqs[UI.sel.ingeniero];
  return `<div class="split"><div class="list">${pend.length?pend.map(x=>{const n=analisisReq(x,x.items||[]).sug.length,v=ventana(x);return cardReq(x,'ingeniero',`${n?`<span class="tag b">${n} sugerencia${n>1?'s':''}</span>`:'<span class="tag g">Coincide con el historial</span>'}${v?`<span class="tag a">Técnico ajustando hasta ${hora(v)}</span>`:''}`);}).join(''):'<div class="empty">No hay requerimientos por aprobar.</div>'}
   ${dev.length?`<div class="sec">Devueltos al técnico</div>${dev.map(x=>`<div class="card" style="cursor:default"><b>${esc(x.id)}</b> <span class="small muted">${esc(proyDe(x).nombre)}</span><div class="small">${esc(x.notaDev)}</div></div>`).join('')}`:''}</div>
   <div>${r?ingDetalle(r):'<div class="empty">Elige un requerimiento.</div>'}</div></div>`;
}
function ingDetalle(r){
  const p=proyDe(r), e=edDe(r), a=analisisReq(r,e.items), sug=a.sug.filter(s=>!e.desc.includes(sugKey(s))), aj=diferencias(r.items,e.items.filter(i=>+i.q>0)), v=ventana(r);
  return `<div class="panel"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><div><h3>${esc(r.id)} · ${esc(p.nombre)}</h3><div class="muted small">${esc(p.cliente)} · ${esc(tipoTxt(p))} · montado por ${esc(r.por)} ${hace(r.creado)}</div></div>${r.urgente?'<span class="tag r">Urgente</span>':''}</div>
  ${p.restriccion?`<div class="alert a">${esc(p.restriccion)}</div>`:''}${r.nota?`<div class="alert">“${esc(r.nota)}” — ${esc(r.por)}</div>`:''}
  ${v?`<div class="alert b">El técnico todavía puede agregar ítems hasta las ${hora(v)}: puedes aprobar ya o esperar.</div>`:''}
  <div class="ia"><h3 class="h4">Revisión con el historial · ${a.N} obras parecidas${a.adic?' · se suma a lo ya pedido en la obra':''}</h3><div class="small muted">${a.sim.map(h=>`${esc(h.id)} (${h.tam} ${esc(uni(h.tipo))})`).join(' · ')||'Sin obras parecidas en el historial.'}</div>
   ${sug.length?sug.map(s=>`<div class="sug"><span><b>${esc(sugTxt(s))}</b><br><span class="small muted">${esc(s.m)}</span></span><span style="display:flex;gap:4px"><button class="btn sm pri" data-a="i-sug" data-k="${esc(sugKey(s))}">Aplicar</button><button class="btn sm" data-a="i-desc" data-k="${esc(sugKey(s))}">Descartar</button></span></div>`).join('')+(sug.length>1?`<div class="bar"><button class="btn sm" data-a="i-todas">Aplicar todas</button></div>`:''):'<p class="small" style="margin:6px 0 0">Sin observaciones: la lista coincide con lo usual.</p>'}</div>
  <div class="scroll"><table class="itab"><thead><tr><th>Material</th><th class="num">Cantidad</th><th>Und</th><th class="num">Precio ref.</th><th class="num">Subtotal</th><th>Quitar</th></tr></thead><tbody>
  ${e.items.map((i,k)=>{const m=mat(i), o=(r.items||[]).find(x=>x.c===i.c), cb=!o?'<span class="chg">agregado</span>':num(o.q)!==num(i.q)?`<span class="chg">antes ${esc(o.q)}</span>`:'';
    return `<tr><td class="nm">${esc(m.n)}${m.nuevo?' <span class="tag b">ítem nuevo</span>':''} ${cb}</td><td class="num"><input type="number" min="0" step="any" inputmode="decimal" data-eq="${k}" value="${esc(i.q)}" aria-label="Cantidad de ${esc(m.n)}"></td><td>${esc(m.u)}</td><td class="num pr">${m.p?money(m.p):'—'}</td><td class="num">${m.p?money(m.p*i.q):'—'}</td><td><button class="btn sm" data-a="i-quitar" data-i="${k}" aria-label="Quitar ${esc(m.n)}">×</button></td></tr>`;}).join('')}
  ${(r.items||[]).filter(o=>!e.items.some(i=>i.c===o.c)).map(o=>`<tr><td class="nm" style="color:var(--mut);text-decoration:line-through">${esc(mat(o).n)} <span class="chg">quitado</span></td><td class="num">0</td><td>${esc(mat(o).u)}</td><td class="pr"></td><td></td><td></td></tr>`).join('')}</tbody></table></div>
  <div class="fld" style="margin-top:10px"><label class="f" for="eq-q">Agregar del catálogo</label><input id="eq-q" data-eqq="1" value="${esc(e.q)}" placeholder="Buscar material" autocomplete="off"><div id="eqres">${eqRes(e)}</div></div>
  ${UI.dev===r.id?`<div class="fld"><label class="f" for="dev-nota">Qué debe corregir el técnico</label><textarea id="dev-nota" data-devnota="1">${esc(UI.devNota||'')}</textarea></div><div class="accbar"><span></span><span style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-a="i-devolver-x">Cancelar</button><button class="btn warn" data-a="i-devolver">Devolver al técnico</button></span></div>`
   :`<div class="accbar"><span class="tot">Estimado <b id="eq-total">${money(costo(e.items))}</b></span><span style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn warn" data-a="i-devolver-abrir">Devolver</button><button class="btn pri" data-a="i-aprobar" id="eq-ap">Aprobar${aj.length?` con ${aj.length} ajuste${aj.length>1?'s':''}`:''}</button></span></div>`}</div>`;
}
function eqRes(e){ if(!e.q.trim()) return ''; return `<div class="res">${buscar(e.q,8).map(m=>`<button data-a="i-add" data-c="${esc(m.c)}"><span>${esc(m.n)}</span><span class="muted">${esc(m.u)} · ${money(m.p)}</span></button>`).join('')||'<div class="small muted" style="padding:8px">Sin resultados</div>'}</div>`; }

/* ---- Almacén ---- */
function oAlm(){
  const r=S('reqs'), by=f=>r.filter(f).sort((a,b)=>desde(a)<desde(b)?-1:1);
  const cols=[['Por cotizar',by(x=>x.estado==='aprobado'&&(x.cots||[]).length<2)],['Listos para comprar',by(x=>x.estado==='aprobado'&&(x.cots||[]).length>=2)],['En camino',by(x=>x.estado==='despachado'||x.estado==='incompleto')],['Recibidos',by(x=>x.estado==='recibido').reverse().slice(0,4)]];
  const vis=cols.flatMap(c=>c[1]); if(!vis.find(x=>x.id===UI.sel.almacen)) UI.sel.almacen=(vis[0]||{}).id;
  const sel=ST.reqs[UI.sel.almacen];
  return `<div class="cols">${cols.map(([t,l])=>`<div class="col"><h3><span>${t}</span><span class="muted">${l.length}</span></h3><div class="list">${l.map(x=>cardReq(x,'almacen',`${x.estado==='incompleto'?'<span class="tag r">Faltó material</span>':''}<span class="tag">${money(costo(x.items))}</span><span class="tag ${(x.cots||[]).length>=2?'g':'a'}">${(x.cots||[]).length}/2 cotizaciones</span>`)).join('')||'<div class="small muted">Nada aquí.</div>'}</div></div>`).join('')}</div>
  ${sel?almDetalle(sel):''}`;
}
function almDetalle(r){ const p=proyDe(r), est=costo(r.items), cots=(r.cots||[]).slice().sort((a,b)=>a.valor-b.valor), mejor=cots[0];
  return `<div class="panel"><h3>${esc(r.id)} · ${esc(p.nombre)}</h3><div class="muted small">${esc(p.cliente)} · ${esc(p.sitio||'')} · técnico ${esc(r.por)}</div>
  ${(r.ajustes||[]).length?`<div class="alert b"><b>El ingeniero ajustó:</b> ${r.ajustes.map(esc).join(' · ')}</div>`:''}
  <div class="g2" style="margin-top:12px"><div class="scroll"><table><thead><tr><th>Material</th><th class="num">Cant.</th><th class="num">Subtotal ref.</th></tr></thead><tbody>${r.items.map(i=>{const m=mat(i);return `<tr><td>${esc(m.n)}${m.nuevo?' <span class="tag b">nuevo</span>':''}</td><td class="num">${esc(i.q)} ${esc(m.u)}</td><td class="num">${m.p?money(m.p*i.q):'—'}</td></tr>`;}).join('')}<tr><td colspan="2"><b>Estimado</b></td><td class="num"><b>${money(est)}</b></td></tr></tbody></table></div>
  <div><h3 class="h4" style="margin:0 0 6px">Cotizaciones</h3>${cots.length?`<table><tbody>${cots.map((c,i)=>`<tr><td>${esc(c.prov)}${i===0&&cots.length>1?' <span class="tag g">mejor</span>':''}</td><td class="num">${money(c.valor)}</td><td class="num small ${c.valor>est*1.15?'':'muted'}" style="${c.valor>est*1.15?'color:var(--r)':''}">${est?((c.valor/est-1)*100>0?'+':'')+Math.round((c.valor/est-1)*100)+' %':''}</td></tr>`).join('')}</tbody></table>`:'<p class="small muted">Todavía no hay cotizaciones.</p>'}
   ${mejor&&est&&mejor.valor>est*1.15?`<div class="alert r">La mejor cotización supera en ${Math.round((mejor.valor/est-1)*100)} % el valor de referencia. Decisión pendiente con SODIA: ¿vuelve al ingeniero?</div>`:''}
   ${r.estado==='aprobado'?`<div class="inline" style="margin-top:10px"><div class="fld"><label class="f" for="ct-p">Proveedor</label><input id="ct-p" data-cot="prov" value="${esc(UI.cotF.prov)}"></div><div class="fld"><label class="f" for="ct-v">Valor (COP)</label><input id="ct-v" data-cot="valor" type="number" min="0" inputmode="numeric" value="${esc(UI.cotF.valor)}"></div><button class="btn" data-a="a-cot">Agregar</button></div>
   <div class="bar"><button class="btn pri" data-a="a-desp" ${cots.length<2?'disabled':''}>Comprar y despachar</button>${cots.length<2?`<span class="small muted" style="align-self:center">Faltan ${2-cots.length} cotización(es) por política de compras.</span>`:''}</div>`
   :r.estado==='incompleto'?`<div class="alert r"><b>El técnico reportó que faltó:</b><ul style="margin:6px 0 0;padding-left:20px">${(r.faltantes||[]).map(i=>`<li>${esc(mat(i).n)} · ${esc(i.q)} ${esc(mat(i).u)}</li>`).join('')}</ul>${r.notaRecibo?`<div style="margin-top:6px">“${esc(r.notaRecibo)}”</div>`:''}</div><div class="bar"><button class="btn pri" data-a="a-falto">Despachar lo que faltó</button></div>`
   :r.estado==='despachado'?'<div class="alert a">Despachado. Falta que el técnico confirme que lo recibió.</div>':r.estado==='recibido'?'<div class="alert g">El técnico confirmó que lo recibió.</div>':''}</div></div></div>`; }

/* ---- Coordinación ---- */
function oCoord(){
  const cs=S('cierres').filter(c=>c.estado==='por_revisar').sort((a,b)=>a.fecha<b.fecha?-1:1);
  const alertas=S('proyectos').filter(p=>p.estado==='en_ejecucion').map(p=>({p,s:semaforo(p)})).filter(x=>x.s.c==='r');
  if(!cs.find(c=>c.id===UI.sel.coordinacion)) UI.sel.coordinacion=(cs[0]||{}).id;
  const c=ST.cierres[UI.sel.coordinacion];
  return `<div class="split"><div class="list"><div class="sec" style="margin-top:0">Cierres por revisar</div>${cs.length?cs.map(x=>{const p=ST.proyectos[x.proyecto]||{};return `<button class="card" data-a="sel" data-r="coordinacion" data-id="${esc(x.id)}" aria-current="${UI.sel.coordinacion===x.id}"><span class="t">${esc(p.nombre||x.proyecto)}</span><div class="small muted">${esc(p.cliente||'')} · ${esc(x.tecnico)} · ${hace(x.fecha)}</div></button>`;}).join(''):'<div class="empty">No hay cierres pendientes.</div>'}
   <div class="sec">Últimas visitas</div>${S('visitas').sort((a,b)=>a.fecha<b.fecha?1:-1).slice(0,6).map(v=>`<div class="card" style="cursor:default"><span class="t">${esc((ST.proyectos[v.proyecto]||{}).nombre||v.proyecto)}</span><div class="small muted">${esc(v.tecnico)} · ${hace(v.fecha)} · ${esc(v.avance)} %</div><div class="small">${esc(v.nota)}</div><button class="btn sm" style="margin-top:6px" data-a="v-informe" data-id="${esc(v.id)}">Ver informe</button></div>`).join('')||'<div class="small muted">Sin visitas.</div>'}
   <div class="sec">Obras con alerta</div>${alertas.length?alertas.map(x=>`<div class="card" style="cursor:default"><span class="t">${esc(x.p.nombre)}</span><div class="small" style="color:var(--r)">${esc(x.s.t)}</div><div class="small muted">${esc((x.p.tecnicos||[]).map(tecNom).join(', '))} · llamar al técnico</div></div>`).join(''):'<div class="small muted">Todas las obras reportan al día.</div>'}</div>
   <div>${c?coordDetalle(c):'<div class="empty">Elige un cierre.</div>'}</div></div>`;
}
function coordDetalle(c){ const p=ST.proyectos[c.proyecto]||{}, ok=Object.values(c.checklist||{}).every(Boolean);
  return `<div class="panel"><h3>Cierre · ${esc(p.nombre||c.proyecto)}</h3><div class="muted small">${esc(p.cliente||'')} · ${esc(p.sitio||'')} · ${esc(c.tecnico)} · ${fecha(c.fecha)} ${hora(c.fecha)}</div>
  <div class="sec">Fotos</div><div class="photos">${(c.fotos||[]).map((f,i)=>{const u=okUrl(f.url)||(f.drive&&okUrl(f.drive.url));return `<figure style="margin:0">${imgTag(f,'Foto '+(i+1)+' del cierre')}<figcaption>${u?`<a href="${esc(u)}" target="_blank" rel="noopener">Ver original</a>`:'Solo en la app'}</figcaption></figure>`;}).join('')||'<div class="small muted">Sin fotos.</div>'}</div>
  <div class="g2"><div><div class="sec">Chequeo ${ok?'<span class="tag g">completo</span>':'<span class="tag r">incompleto</span>'}</div>${Object.entries(CHECK).map(([k,t])=>`<div class="small">${c.checklist&&c.checklist[k]?'✓':'✗'} ${t}</div>`).join('')}
   <div class="sec">Quién recibe</div><div>${esc(c.recibe&&c.recibe.nombre)}<div class="small muted">${esc(c.recibe&&c.recibe.cargo)}</div></div>
   ${c.firma?`<div class="firma">${imgTag(c.firma,'Firma de quien recibe')}</div>`:''}</div>
   <div><div class="sec">Breakers identificados</div>${(c.breakers||[]).length?`<table><tbody>${c.breakers.map(b=>`<tr><td style="white-space:nowrap"><b>${esc(b.n)}</b></td><td>${esc(b.d)}</td></tr>`).join('')}</tbody></table>`:'<div class="small muted">No aplica.</div>'}
   ${c.nota?`<div class="sec">Observaciones</div><div class="small">${esc(c.nota)}</div>`:''}</div></div>
  ${UI.dev===c.id?`<div class="fld" style="margin-top:12px"><label class="f" for="co-nota">Qué debe corregir el técnico</label><textarea id="co-nota" data-devnota="1">${esc(UI.devNota||'')}</textarea></div><div class="accbar"><span></span><span style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-a="i-devolver-x">Cancelar</button><button class="btn warn" data-a="co-dev">Devolver al técnico</button></span></div>`
  :`<div class="accbar"><span class="tot">${ok?'Chequeo completo':'<b style="color:var(--r)">Chequeo incompleto</b>'}</span><span style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn warn" data-a="co-dev-abrir">Devolver</button><button class="btn pri" data-a="co-cerrar">Aprobar y cerrar la obra</button></span></div>`}</div>`; }

/* ---- Gerencia ---- */
function oGer(){
  const ps=S('proyectos'), rs=S('reqs'), act=ps.filter(p=>p.estado!=='cerrado');
  const et=Object.keys(ETAPA).map(k=>[ETAPA[k],ps.filter(p=>p.estado===k).length]);
  const rq=[['Por aprobar',rs.filter(r=>r.estado==='por_aprobar').length],['Devueltos',rs.filter(r=>r.estado==='devuelto').length],['Cotizando',rs.filter(r=>r.estado==='aprobado'&&(r.cots||[]).length<2).length],['Por comprar',rs.filter(r=>r.estado==='aprobado'&&(r.cots||[]).length>=2).length],['En camino',rs.filter(r=>r.estado==='despachado'||r.estado==='incompleto').length],['Recibidos',rs.filter(r=>r.estado==='recibido').length]];
  const carga=TECS.map(t=>{const mis=act.filter(p=>(p.tecnicos||[]).includes(t.id)),v=S('visitas').filter(x=>x.tecnico===t.n).sort((a,b)=>a.fecha<b.fecha?1:-1)[0],ab=rs.filter(r=>mis.some(p=>p.id===r.proyecto)&&r.estado!=='recibido').length,al=mis.some(p=>semaforo(p).c==='r');return {t,n:mis.length,ab,v,al};});
  const mx=Math.max(1,...et.map(x=>x[1]),...rq.map(x=>x[1])), mc=Math.max(1,...carga.map(c=>c.n));
  const alertas=act.filter(p=>semaforo(p).c==='r').length;
  return `<div class="kpis"><div class="kpi b"><b>${act.length}</b>proyectos activos</div><div class="kpi"><b>${rq[0][1]}</b>esperando al ingeniero</div><div class="kpi"><b>${rq[2][1]+rq[3][1]}</b>en compras</div><div class="kpi ${alertas?'r':'g'}"><b>${alertas}</b>obras con alerta</div></div>
  <div class="g2"><div class="panel"><h3>Dónde están los proyectos</h3>${et.map(([n,v])=>`<div class="hrow"><span>${n}</span><span class="tr"><i class="b" style="width:${v/mx*100}%"></i></span><b>${v}</b></div>`).join('')}
   <h3 style="margin-top:14px">Requerimientos por etapa</h3>${rq.map(([n,v])=>`<div class="hrow"><span>${n}</span><span class="tr"><i style="width:${v/mx*100}%"></i></span><b>${v}</b></div>`).join('')}</div>
   <div class="panel"><h3>Carga por técnico</h3><div class="scroll"><table><thead><tr><th>Técnico</th><th>Obras activas</th><th class="num">Pedidos abiertos</th><th>Último reporte</th></tr></thead><tbody>${carga.map(c=>`<tr><td><b>${esc(c.t.n)}</b></td><td><div class="hrow" style="grid-template-columns:minmax(0,1fr) 24px;margin:0"><span class="tr"><i class="b" style="width:${c.n/mc*100}%"></i></span><b>${c.n}</b></div></td><td class="num">${c.ab}</td><td>${c.v?hace(c.v.fecha):'—'}${c.al?' <span class="tag r">alerta</span>':''}</td></tr>`).join('')}</tbody></table></div>
   <h3 style="margin-top:14px">Actividad de las últimas 6 semanas</h3><div class="fig" id="curva"></div><div class="small"><span style="color:var(--b)">━</span> requerimientos montados · <span style="color:var(--g2)">━</span> obras entregadas</div></div></div>
  ${GRAPH_ON?`<div class="panel" style="margin-top:18px"><h3>Excel en OneDrive</h3><p class="small muted">Todo lo que registran Campo y Oficina queda en el Excel. Ábrelo para filtrar, hacer tablas dinámicas o sacar reportes.</p>
   <div class="bar">${LIBRO&&okUrl(LIBRO.webUrl)?`<a class="btn blue" href="${esc(okUrl(LIBRO.webUrl))}" target="_blank" rel="noopener">Abrir el Excel</a>`:''}<button class="btn" data-a="refrescar">Actualizar datos</button></div></div>`
  :FIJA?'':`<div class="panel" style="margin-top:18px"><h3>Google Sheets</h3><p class="small muted">Crea un Sheet nuevo en la carpeta "03 Reportes" con las mismas hojas CAMPO y OFICINA del Sheet base, con los datos de hoy.</p>
   <div class="bar"><button class="btn blue" data-a="g-export" ${UI.busy?'disabled':''}>Exportar corte a Google Sheets</button><a class="btn" href="${URLS.rep}" target="_blank" rel="noopener">Abrir carpeta de reportes</a><a class="btn" href="${URLS.sheet}" target="_blank" rel="noopener">Abrir Sheet base</a></div>
   ${UI.exp?`<div class="alert ${UI.exp.ok?'g':'r'}">${esc(UI.exp.txt)}${UI.exp.url?` <a href="${esc(UI.exp.url)}" target="_blank" rel="noopener">Abrir el corte</a>`:''}</div>`:''}
   ${MODO==='vivo'?(UI.reset?`<div class="alert r">Se borran todos los datos del prototipo y se cargan de nuevo los de ejemplo. <div class="bar"><button class="btn warn" data-a="g-reset">Sí, reiniciar</button><button class="btn" data-a="g-reset-x">Cancelar</button></div></div>`:`<div class="bar"><button class="btn warn sm" data-a="g-reset-abrir">Reiniciar datos de ejemplo</button></div>`):''}</div>`}</div>`;
}
function curva(){ const box=document.getElementById('curva'); if(!box) return;
  const draw=()=>{ const W=box.clientWidth||520,H=box.clientHeight||230,L=28,R=12,T=14,B=26, now=Date.now(), wk=7*DIA;
    const sem=[5,4,3,2,1,0].map(i=>now-i*wk), cnt=(arr,f)=>sem.map(s=>arr.filter(x=>{const t=Date.parse(f(x));return t>s-wk&&t<=s;}).length);
    const a=cnt(S('reqs'),r=>r.creado), b=cnt(S('cierres'),c=>c.fecha), mx=Math.max(2,...a,...b);
    const x=i=>L+i*(W-L-R)/5, y=v=>H-B-(v/mx)*(H-T-B);
    const path=(v)=>v.map((n,i)=>`${i?'L':'M'}${x(i).toFixed(1)},${y(n).toFixed(1)}`).join('');
    box.innerHTML=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Requerimientos montados y obras entregadas por semana"><line x1="${L}" x2="${W-R}" y1="${H-B}" y2="${H-B}" stroke="var(--line)"/>
     ${[0,Math.round(mx/2),mx].map(v=>`<text x="${L-6}" y="${y(v)+4}" text-anchor="end">${v}</text><line x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)" stroke-dasharray="2 4"/>`).join('')}
     <path d="${path(a)}" fill="none" stroke="var(--b)" stroke-width="3"/><path d="${path(b)}" fill="none" stroke="var(--g2)" stroke-width="3"/>
     ${a.map((n,i)=>`<circle cx="${x(i)}" cy="${y(n)}" r="4" fill="var(--b)"/>`).join('')}${b.map((n,i)=>`<circle cx="${x(i)}" cy="${y(n)}" r="4" fill="var(--g2)"/>`).join('')}
     ${sem.map((s,i)=>(W<420&&i%2)?'':`<text x="${x(i)}" y="${H-6}" text-anchor="${i===5?'end':i===0?'start':'middle'}">${i===5?'esta sem.':fecha(s-wk+DIA)}</text>`).join('')}</svg>`; };
  draw(); if(window.ResizeObserver){ if(curva.ro) curva.ro.disconnect(); curva.ro=new ResizeObserver(draw); curva.ro.observe(box); } }

/* ---- Catálogo ---- */
const PREF={'Eléctrico':'E','Canalización':'E','Consumibles':'E','Redes':'R','CCTV':'C','Energía regulada':'U','Control de acceso':'A','Alarmas':'A'};
function sigCodigo(cat){ const p=PREF[cat]||'X'; let m=0; CATL.forEach(x=>{const r=new RegExp('^'+p+'(\\d+)$').exec(x.c); if(r) m=Math.max(m,+r[1]);}); return p+String(m+1).padStart(2,'0'); }
function oCat(){
  const nv=S('nuevos').filter(n=>n.estado==='provisional'), cats=[...new Set(CATL.map(m=>m.cat))];
  return `<div class="panel"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center"><div><h3>${CATL.length} referencias</h3><div class="small muted">Fuente: ${esc(FUENTE)}${ST.config.catalogo&&ST.config.catalogo.at?' · '+hace(ST.config.catalogo.at):''}</div></div>
   <div class="bar" style="margin:0">${GRAPH_ON?`<button class="btn blue" data-a="refrescar">Recargar desde el Excel</button>${LIBRO&&okUrl(LIBRO.webUrl)?`<a class="btn" href="${esc(okUrl(LIBRO.webUrl))}" target="_blank" rel="noopener">Abrir Excel</a>`:''}`
     :FIJA?'':`<button class="btn blue" data-a="cat-sync" ${UI.busy?'disabled':''}>Sincronizar desde Google Sheets</button><a class="btn" href="${URLS.sheet}" target="_blank" rel="noopener">Abrir Sheet</a>`}</div></div>
   ${UI.sync?`<div class="alert ${UI.sync.ok?'g':'r'}">${esc(UI.sync.txt)}</div>`:''}
   <p class="small muted">${GRAPH_ON?'El catálogo, los kits por tipo de trabajo, los técnicos (con su correo) y el historial se editan en las hojas Catálogo, Kits, Tipos, Técnicos e Historial del Excel. Se recargan solos cada 10 minutos.':FIJA?'En producción el catálogo, los kits, los técnicos y el historial se editan en el Excel de OneDrive.':'SODIA mantiene el catálogo, los kits por tipo de trabajo, los técnicos y el historial en el Sheet base (hojas CONFIG e HISTORIAL). Este botón los trae al prototipo.'}</p></div>
  <div class="sec">Ítems nuevos por validar (${nv.length})</div>${nv.length?nv.map(n=>{const pr=parecidos(n.n),v=UI.val&&UI.val.id===n.id?UI.val:null;return `<div class="panel" style="margin-bottom:10px"><b>“${esc(n.n)}”</b> <span class="small muted">${esc(n.u)} · pedido por ${esc(n.por)} para ${esc(n.proyecto)} · ${hace(n.fecha)}</span>
   ${pr.length?`<div class="small" style="margin-top:6px">Parecidos en el catálogo:</div>${pr.map(x=>`<div class="sug"><span>${esc(x.m.n)} <span class="muted">(${esc(x.m.c)})${x.s===1?' · <b>es el mismo escrito distinto</b>':''}</span></span><button class="btn sm" data-a="n-unir" data-id="${esc(n.id)}" data-c="${esc(x.m.c)}">Unir con este</button></div>`).join('')}`:'<div class="small muted" style="margin-top:6px">Nada parecido en el catálogo.</div>'}
   ${v?`<div class="inline" style="margin-top:10px"><div class="fld" style="flex:2 1 220px"><label class="f" for="vf-n">Nombre corregido</label><input id="vf-n" data-vf="n" value="${esc(v.n)}"></div><div class="fld"><label class="f" for="vf-cat">Categoría</label><select id="vf-cat" data-vf="cat">${cats.map(c=>`<option ${c===v.cat?'selected':''}>${esc(c)}</option>`).join('')}</select></div>
     <div class="fld" style="flex:0 1 110px"><label class="f" for="vf-u">Unidad</label><input id="vf-u" data-vf="u" value="${esc(v.u)}"></div><div class="fld" style="flex:0 1 150px"><label class="f" for="vf-p">Precio ref.</label><input id="vf-p" type="number" min="0" data-vf="p" value="${esc(v.p)}"></div></div>
     <div class="bar"><button class="btn pri" data-a="n-validar">Agregar al catálogo como ${esc(sigCodigo(v.cat))}</button><button class="btn" data-a="n-val-x">Cancelar</button></div>`
    :`<div class="bar"><button class="btn sm" data-a="n-val-abrir" data-id="${esc(n.id)}">Validar como ítem nuevo</button></div>`}</div>`;}).join(''):'<div class="empty">No hay ítems nuevos pendientes.</div>'}
  <div class="sec">Buscar referencias</div><div class="fld"><label class="f" for="cat-q">Buscar por nombre, código o categoría</label><input id="cat-q" data-catq="1" value="${esc(UI.catQ)}" autocomplete="off"></div>
  <div class="chips">${['',...cats].map(c=>`<button data-a="cat-c" data-c="${esc(c)}" aria-pressed="${UI.catC===c}">${c?esc(c):'Todas'}</button>`).join('')}</div><div id="cattab">${catTabla()}</div>`;
}
function catTabla(){ let l=UI.catQ.trim()?buscar(UI.catQ,2000):CATL; if(UI.catC) l=l.filter(m=>m.cat===UI.catC);
  return `<div class="scroll"><table><thead><tr><th>Código</th><th>Material</th><th>Und</th><th>Categoría</th><th class="num">Precio ref.</th></tr></thead><tbody>${l.slice(0,60).map(m=>`<tr><td>${esc(m.c)}</td><td>${esc(m.n)}</td><td>${esc(m.u)}</td><td>${esc(m.cat)}</td><td class="num">${money(m.p)}</td></tr>`).join('')}</tbody></table></div><p class="small muted">Mostrando ${Math.min(60,l.length)} de ${l.length}.</p>`; }
