"""Modelo de datos de SODIA: una sola definición que genera
  sql/schema.sql        estructura relacional (PostgreSQL)
  sql/seed.sql          datos de ejemplo
  SODIA_BaseDatos.xlsx  la misma estructura como tablas de Excel (para OneDrive)
  ../docs/MODELO_DATOS.md  diccionario de datos y diagrama
Uso (desde datos/):  python generadores/modelo_datos.py
Regla: cada hoja de Excel = una tabla SQL, mismo nombre y mismas columnas, en el mismo orden.
Las fechas se guardan como texto ISO 8601 con zona de Colombia (2026-12-03T14:00:00-05:00)."""
import json, os, re, datetime as dt
from collections import OrderedDict

B = json.load(open('base.json', encoding='utf8'))
S = json.load(open('seed.json', encoding='utf8'))

# ---------------------------------------------------------------- MODELO
# columna: (nombre, tipo, opciones, descripción)  opciones: pk, nn, uq, fk=tabla.col, chk=[...], def=valor
M = OrderedDict()
G = OrderedDict()  # grupo de cada tabla
def T(nombre, grupo, desc, cols, extra=None):
    M[nombre] = dict(desc=desc, cols=cols, extra=extra or []); G[nombre] = grupo

EST_PROY = ['planeacion', 'en_ejecucion', 'entregado', 'cerrado']
EST_REQ = ['por_aprobar', 'devuelto', 'aprobado', 'despachado', 'incompleto', 'recibido']

T('clientes', 'Maestros', 'Clientes de SODIA.', [
  ('cliente_id', 'text', 'pk', 'Código del cliente (CL-001).'),
  ('nombre', 'text', 'nn uq', 'Razón social o nombre.'),
  ('nit', 'text', '', 'NIT.'),
  ('contacto', 'text', '', 'Persona de contacto.'),
  ('telefono', 'text', '', 'Teléfono.'),
  ('correo', 'text', '', 'Correo.'),
  ('ciudad', 'text', '', 'Ciudad.'),
  ('activo', 'boolean', 'nn def=true', 'Si se puede usar en proyectos nuevos.')])
T('tecnicos', 'Maestros', 'Técnicos que usan SODIA Campo.', [
  ('tecnico_id', 'text', 'pk', 'Código (T01).'),
  ('nombre', 'text', 'nn', 'Nombre como se muestra en la app.'),
  ('zona', 'text', '', 'Zona habitual.'),
  ('celular', 'text', '', 'Celular (para avisos por WhatsApp).'),
  ('correo', 'text', 'uq', 'Correo con el que entra a la app (cuenta Microsoft).'),
  ('activo', 'boolean', 'nn def=true', 'Si aparece en la app.')])
T('usuarios', 'Maestros', 'Personas de oficina y su rol.', [
  ('usuario_id', 'text', 'pk', 'Código (U-01).'),
  ('nombre', 'text', 'nn', 'Nombre.'),
  ('correo', 'text', 'uq', 'Correo con el que entra a la app.'),
  ('rol', 'text', 'nn chk=ingeniero,almacen,coordinacion,gerencia,administrador', 'Rol en Oficina.'),
  ('activo', 'boolean', 'nn def=true', 'Si puede entrar.')])
T('categorias', 'Catálogo', 'Categorías del catálogo de materiales.', [
  ('categoria_id', 'text', 'pk', 'Código (CAT-01).'),
  ('nombre', 'text', 'nn uq', 'Nombre de la categoría.'),
  ('prefijo_codigo', 'text', 'nn', 'Letra con la que empiezan los códigos de material (E, R, C, U, A).')])
T('materiales', 'Catálogo', 'Catálogo de materiales (referencias).', [
  ('material_id', 'text', 'pk', 'Código del material (E01).'),
  ('nombre', 'text', 'nn', 'Descripción.'),
  ('unidad', 'text', 'nn', 'Unidad (und, m, rollo, paq…).'),
  ('categoria_id', 'text', 'nn fk=categorias.categoria_id', 'Categoría.'),
  ('precio_ref', 'numeric(14,2)', 'nn def=0', 'Precio de referencia en COP, sin IVA.'),
  ('estado', 'text', 'nn def=activo chk=activo,inactivo', 'Inactivo = no aparece en el buscador.'),
  ('creado_en', 'timestamptz', '', 'Cuándo se agregó.')])
T('tipos_trabajo', 'Catálogo', 'Tipos de trabajo y cómo se mide su tamaño.', [
  ('tipo_id', 'text', 'pk', 'Código (tablero, cctv, red, ups, acceso).'),
  ('nombre', 'text', 'nn', 'Nombre.'),
  ('unidad_medida', 'text', 'nn', 'Cómo se mide el tamaño (circuitos, cámaras, puntos…).'),
  ('tamano_tipico', 'integer', '', 'Tamaño que se propone por defecto.')])
T('kit_lineas', 'Catálogo', 'Lista de materiales sugerida por tipo de trabajo. Cantidad = cant_fija + cant_por_unidad × tamaño.', [
  ('kit_linea_id', 'text', 'pk', 'Código (K-001).'),
  ('tipo_id', 'text', 'nn fk=tipos_trabajo.tipo_id', 'Tipo de trabajo.'),
  ('material_id', 'text', 'nn fk=materiales.material_id', 'Material sugerido.'),
  ('cant_fija', 'numeric(12,2)', 'nn def=0', 'Cantidad fija.'),
  ('cant_por_unidad', 'numeric(12,3)', 'nn def=0', 'Cantidad por cada unidad de tamaño.'),
  ('tamano_desde', 'integer', '', 'Aplica desde este tamaño (vacío = sin límite).'),
  ('tamano_hasta', 'integer', '', 'Aplica hasta este tamaño (vacío = sin límite).'),
  ('se_suele_olvidar', 'boolean', 'nn def=false', 'Se avisa al técnico si lo quita.')])
T('proveedores', 'Maestros', 'Proveedores para cotizar.', [
  ('proveedor_id', 'text', 'pk', 'Código (PR-01).'),
  ('nombre', 'text', 'nn uq', 'Nombre.'),
  ('nit', 'text', '', 'NIT.'),
  ('contacto', 'text', '', 'Contacto.'),
  ('telefono', 'text', '', 'Teléfono.'),
  ('activo', 'boolean', 'nn def=true', 'Si se usa.')])
T('checklist_items', 'Maestros', 'Puntos del chequeo de cierre de obra.', [
  ('item_id', 'text', 'pk', 'Código (circuitos, pruebas…).'),
  ('texto', 'text', 'nn', 'Lo que ve el técnico.'),
  ('obligatorio', 'boolean', 'nn def=true', 'Si es obligatorio para enviar el cierre.'),
  ('orden', 'integer', 'nn def=1', 'Orden en pantalla.'),
  ('activo', 'boolean', 'nn def=true', 'Si aparece.')])

T('proyectos', 'Operación', 'Proyectos (obras) montados desde Campo.', [
  ('proyecto_id', 'text', 'pk', 'Código (P-2026-021).'),
  ('nombre', 'text', 'nn', 'Nombre del proyecto.'),
  ('cliente_id', 'text', 'nn fk=clientes.cliente_id', 'Cliente.'),
  ('tipo_id', 'text', 'nn fk=tipos_trabajo.tipo_id', 'Tipo de trabajo.'),
  ('tamano', 'numeric(10,2)', 'nn', 'Tamaño (en la unidad del tipo de trabajo).'),
  ('sitio', 'text', '', 'Dirección o sitio.'),
  ('restriccion', 'text', '', 'Condiciones del sitio (horario, permisos…).'),
  ('tecnicos_requeridos', 'integer', 'nn def=1', 'Cuántos técnicos necesita.'),
  ('estado', 'text', 'nn def=planeacion chk=' + ','.join(EST_PROY), 'Etapa del proyecto.'),
  ('montado_por', 'text', 'fk=tecnicos.tecnico_id', 'Técnico que lo montó.'),
  ('creado_en', 'timestamptz', 'nn', 'Cuándo se montó.'),
  ('actualizado_en', 'timestamptz', '', 'Último cambio.')])
T('proyecto_tecnicos', 'Operación', 'Técnicos asignados a cada proyecto.', [
  ('proyecto_id', 'text', 'pk fk=proyectos.proyecto_id', 'Proyecto.'),
  ('tecnico_id', 'text', 'pk fk=tecnicos.tecnico_id', 'Técnico.'),
  ('rol', 'text', 'nn def=responsable chk=responsable,apoyo', 'Responsable o apoyo.')])
T('requerimientos', 'Operación', 'Pedidos de material de una obra.', [
  ('req_id', 'text', 'pk', 'Código (R-2026-0061).'),
  ('proyecto_id', 'text', 'nn fk=proyectos.proyecto_id', 'Proyecto.'),
  ('estado', 'text', 'nn def=por_aprobar chk=' + ','.join(EST_REQ), 'Estado del pedido.'),
  ('es_adicional', 'boolean', 'nn def=false', 'Pedido después del primero de la obra.'),
  ('urgente', 'boolean', 'nn def=false', 'Marcado como urgente por el técnico.'),
  ('nota_tecnico', 'text', '', 'Nota del técnico para el ingeniero.'),
  ('nota_devolucion', 'text', '', 'Qué debe corregir (si el ingeniero lo devolvió).'),
  ('pedido_por', 'text', 'nn fk=tecnicos.tecnico_id', 'Técnico que lo pidió.'),
  ('creado_en', 'timestamptz', 'nn', 'Cuándo se pidió.'),
  ('aprobado_por', 'text', 'fk=usuarios.usuario_id', 'Ingeniero que aprobó.'),
  ('aprobado_en', 'timestamptz', '', 'Cuándo se aprobó.')])
T('requerimiento_items', 'Operación', 'Materiales de cada pedido: lo que pidió el técnico y lo que aprobó el ingeniero.', [
  ('req_item_id', 'text', 'pk', 'Código: req_id + material (R-2026-0061-E01).'),
  ('req_id', 'text', 'nn fk=requerimientos.req_id', 'Pedido.'),
  ('material_id', 'text', 'fk=materiales.material_id', 'Material del catálogo (o vacío si es ítem nuevo).'),
  ('item_nuevo_id', 'text', 'fk=items_nuevos.item_nuevo_id', 'Ítem que no estaba en el catálogo.'),
  ('cantidad_pedida', 'numeric(12,2)', 'nn def=0', 'Lo que pidió el técnico (0 = lo agregó el ingeniero).'),
  ('cantidad_aprobada', 'numeric(12,2)', '', 'Lo que aprobó el ingeniero (vacío = sin aprobar; 0 = lo quitó).')],
  extra=['CHECK (material_id IS NOT NULL OR item_nuevo_id IS NOT NULL)'])
T('cotizaciones', 'Operación', 'Cotizaciones de almacén (mínimo 2 por pedido).', [
  ('cotizacion_id', 'text', 'pk', 'Código: req_id + C + n (R-2026-0058-C1).'),
  ('req_id', 'text', 'nn fk=requerimientos.req_id', 'Pedido.'),
  ('proveedor_id', 'text', 'nn fk=proveedores.proveedor_id', 'Proveedor.'),
  ('valor', 'numeric(14,2)', 'nn', 'Valor total cotizado en COP.'),
  ('registrada_en', 'timestamptz', 'nn', 'Cuándo se registró.'),
  ('elegida', 'boolean', 'nn def=false', 'La que se compró.')],
  extra=['CHECK (valor > 0)'])
T('despachos', 'Operación', 'Salidas de material hacia la obra.', [
  ('despacho_id', 'text', 'pk', 'Código: req_id + D + n.'),
  ('req_id', 'text', 'nn fk=requerimientos.req_id', 'Pedido.'),
  ('tipo', 'text', 'nn chk=completo,faltantes', 'Despacho del pedido o de lo que faltó.'),
  ('despachado_en', 'timestamptz', 'nn', 'Cuándo salió.'),
  ('despachado_por', 'text', 'fk=usuarios.usuario_id', 'Quién despachó.')])
T('recepciones', 'Operación', 'Confirmaciones del técnico de lo que llegó a obra.', [
  ('recepcion_id', 'text', 'pk', 'Código: req_id + RC + n.'),
  ('req_id', 'text', 'nn fk=requerimientos.req_id', 'Pedido.'),
  ('despacho_id', 'text', 'fk=despachos.despacho_id', 'Despacho que se recibe.'),
  ('recibido_en', 'timestamptz', 'nn', 'Cuándo confirmó.'),
  ('recibido_por', 'text', 'fk=tecnicos.tecnico_id', 'Técnico.'),
  ('completo', 'boolean', 'nn', 'Llegó todo.'),
  ('nota', 'text', '', 'Nota para almacén.')])
T('recepcion_faltantes', 'Operación', 'Lo que no llegó en una recepción incompleta.', [
  ('recepcion_id', 'text', 'pk fk=recepciones.recepcion_id', 'Recepción.'),
  ('req_item_id', 'text', 'pk fk=requerimiento_items.req_item_id', 'Ítem del pedido.'),
  ('cantidad_faltante', 'numeric(12,2)', 'nn', 'Cuánto faltó.')],
  extra=['CHECK (cantidad_faltante > 0)'])
T('items_nuevos', 'Operación', 'Materiales que el técnico pidió y no estaban en el catálogo (almacén los valida).', [
  ('item_nuevo_id', 'text', 'pk', 'Código (N-001).'),
  ('nombre_escrito', 'text', 'nn', 'Como lo escribió el técnico.'),
  ('unidad', 'text', 'nn', 'Unidad.'),
  ('pedido_por', 'text', 'fk=tecnicos.tecnico_id', 'Técnico.'),
  ('proyecto_id', 'text', 'fk=proyectos.proyecto_id', 'Proyecto donde se pidió.'),
  ('creado_en', 'timestamptz', 'nn', 'Cuándo.'),
  ('estado', 'text', 'nn def=provisional chk=provisional,validado,fusionado', 'Provisional, validado (nuevo en catálogo) o fusionado (era uno existente).'),
  ('material_parecido_id', 'text', 'fk=materiales.material_id', 'Material del catálogo más parecido.'),
  ('material_destino_id', 'text', 'fk=materiales.material_id', 'Material en que quedó.'),
  ('revisado_en', 'timestamptz', '', 'Cuándo lo revisó almacén.')])
T('visitas', 'Operación', 'Reportes de avance desde Campo.', [
  ('visita_id', 'text', 'pk', 'Código (V-0101).'),
  ('proyecto_id', 'text', 'nn fk=proyectos.proyecto_id', 'Proyecto.'),
  ('tecnico_id', 'text', 'nn fk=tecnicos.tecnico_id', 'Técnico.'),
  ('fecha', 'timestamptz', 'nn', 'Cuándo se reportó.'),
  ('avance_pct', 'integer', 'nn', 'Avance de la obra (0–100).'),
  ('nota', 'text', '', 'Qué se hizo.'),
  ('pendientes', 'text', '', 'Pendientes y próximos pasos.'),
  ('novedades', 'text', '', 'Novedades o problemas encontrados.')],
  extra=['CHECK (avance_pct BETWEEN 0 AND 100)'])
T('cierres', 'Operación', 'Cierre de obra enviado por el técnico y revisado por coordinación.', [
  ('cierre_id', 'text', 'pk', 'Igual al proyecto (un cierre por obra).'),
  ('proyecto_id', 'text', 'nn uq fk=proyectos.proyecto_id', 'Proyecto.'),
  ('tecnico_id', 'text', 'nn fk=tecnicos.tecnico_id', 'Técnico.'),
  ('enviado_en', 'timestamptz', 'nn', 'Cuándo lo envió.'),
  ('estado', 'text', 'nn def=por_revisar chk=por_revisar,devuelto,cerrado', 'Estado.'),
  ('recibe_nombre', 'text', 'nn', 'Quién recibe la obra.'),
  ('recibe_cargo', 'text', '', 'Cargo de quien recibe.'),
  ('observaciones', 'text', '', 'Observaciones del técnico.'),
  ('nota_devolucion', 'text', '', 'Qué debe corregir (si coordinación lo devolvió).'),
  ('revisado_en', 'timestamptz', '', 'Cuándo lo revisó coordinación.')])
T('cierre_checklist', 'Operación', 'Respuesta a cada punto del chequeo en un cierre.', [
  ('cierre_id', 'text', 'pk fk=cierres.cierre_id', 'Cierre.'),
  ('item_id', 'text', 'pk fk=checklist_items.item_id', 'Punto del chequeo.'),
  ('cumple', 'boolean', 'nn', 'Marcado.')])
T('cierre_breakers', 'Operación', 'Breakers identificados en el cierre.', [
  ('breaker_id', 'text', 'pk', 'Código: cierre + B + n.'),
  ('cierre_id', 'text', 'nn fk=cierres.cierre_id', 'Cierre.'),
  ('numero', 'text', 'nn', 'Número o rango del breaker.'),
  ('alimenta', 'text', '', 'Qué alimenta.')])
T('evidencias', 'Operación', 'Fotos, informes de visita y firmas: el archivo queda en la carpeta del proyecto dentro de "Evidencias de obra".', [
  ('evidencia_id', 'text', 'pk', 'Código: visita o cierre + F/FIRMA + n.'),
  ('tipo', 'text', 'nn chk=foto_visita,informe_visita,foto_cierre,firma', 'Qué es (fotos, informe de visita en PDF o firma).'),
  ('proyecto_id', 'text', 'nn fk=proyectos.proyecto_id', 'Proyecto.'),
  ('visita_id', 'text', 'fk=visitas.visita_id', 'Visita (si es foto de visita).'),
  ('cierre_id', 'text', 'fk=cierres.cierre_id', 'Cierre (si es foto de cierre o firma).'),
  ('nombre_archivo', 'text', 'nn', 'Ruta del archivo dentro de "Evidencias de obra": carpeta del proyecto / archivo.'),
  ('archivo_id', 'text', '', 'Id del archivo en OneDrive (lo llena la app).'),
  ('url', 'text', '', 'Enlace para abrirlo.'),
  ('subido_en', 'timestamptz', 'nn', 'Cuándo se subió.')],
  extra=["CHECK ((tipo IN ('foto_visita','informe_visita') AND visita_id IS NOT NULL) OR (tipo IN ('foto_cierre','firma') AND cierre_id IS NOT NULL))"])
T('eventos', 'Operación', 'Bitácora: quién hizo qué y cuándo (no se edita).', [
  ('evento_id', 'text', 'pk', 'Código: entidad + E + n.'),
  ('entidad', 'text', 'nn chk=proyecto,requerimiento,cierre,item_nuevo', 'Sobre qué.'),
  ('entidad_id', 'text', 'nn', 'Código del proyecto, pedido, cierre o ítem.'),
  ('accion', 'text', 'nn', 'Qué pasó.'),
  ('actor', 'text', 'nn', 'Quién (nombre o rol).'),
  ('ocurrido_en', 'timestamptz', 'nn', 'Cuándo.')])
T('historial_obras', 'Historial', 'Obras pasadas que sirven para comparar pedidos nuevos.', [
  ('obra_id', 'text', 'pk', 'Código (H-2025-01).'),
  ('nombre', 'text', 'nn', 'Nombre.'),
  ('cliente_nombre', 'text', '', 'Cliente (texto).'),
  ('tipo_id', 'text', 'nn fk=tipos_trabajo.tipo_id', 'Tipo de trabajo.'),
  ('tamano', 'numeric(10,2)', 'nn', 'Tamaño.'),
  ('mes', 'text', '', 'Mes (AAAA-MM).')])
T('historial_items', 'Historial', 'Materiales usados en cada obra pasada.', [
  ('obra_id', 'text', 'pk fk=historial_obras.obra_id', 'Obra.'),
  ('material_id', 'text', 'pk fk=materiales.material_id', 'Material.'),
  ('fue_adicional', 'boolean', 'pk', 'Se pidió después, como adicional.'),
  ('cantidad', 'numeric(12,2)', 'nn', 'Cantidad.')])

def opts(o):
    d = {}
    for t in o.split():
        if '=' in t: k, v = t.split('=', 1); d[k] = v
        else: d[t] = True
    return d

# ---------------------------------------------------------------- DATOS DE EJEMPLO
TZ = dt.timezone(dt.timedelta(hours=-5))
def ts(iso):
    if not iso: return None
    return dt.datetime.fromisoformat(iso.replace('Z', '+00:00')).astimezone(TZ).isoformat(timespec='seconds')
def mas(iso, h): return ts((dt.datetime.fromisoformat(iso.replace('Z', '+00:00')) + dt.timedelta(hours=h)).isoformat())

D = {t: [] for t in M}
def add(t, **kw):
    cols = [c[0] for c in M[t]['cols']]
    bad = set(kw) - set(cols); assert not bad, (t, bad)
    D[t].append([kw.get(c) for c in cols])

TECN = {x['n']: x['id'] for x in S['tecnicos']}
NOMP = {p['id']: p['nombre'] for p in S['proyectos']}
def carpeta(pid):  # igual que carpetaProyecto() en src/jsG.js
    s = re.sub(r'[\\/:*?"<>|#%~&{}]+', '-', pid + ' ' + NOMP.get(pid, ''))
    return re.sub(r'[.\s]+$', '', re.sub(r'\s+', ' ', s).strip()[:70])
for x in S['tecnicos']: add('tecnicos', tecnico_id=x['id'], nombre=x['n'], zona=x.get('zona'), celular=x.get('cel'), correo=None, activo=True)
USR = {'ingeniero': 'U-01', 'almacen': 'U-02', 'coordinacion': 'U-03', 'gerencia': 'U-04'}
for rol, n in [('ingeniero', 'Ingeniero de proyecto (ejemplo)'), ('almacen', 'Almacén y compras (ejemplo)'), ('coordinacion', 'Coordinación SGI (ejemplo)'), ('gerencia', 'Gerencia (ejemplo)')]:
    add('usuarios', usuario_id=USR[rol], nombre=n, correo=None, rol=rol, activo=True)
PREF = {'Eléctrico': 'E', 'Canalización': 'E', 'Consumibles': 'E', 'Redes': 'R', 'CCTV': 'C', 'Energía regulada': 'U', 'Control de acceso': 'A', 'Alarmas': 'A'}
CATID = {}
for i, c in enumerate(sorted({m['cat'] for m in B['cat']}), 1):
    CATID[c] = f'CAT-{i:02d}'; add('categorias', categoria_id=CATID[c], nombre=c, prefijo_codigo=PREF.get(c, 'X'))
for m in B['cat']:
    add('materiales', material_id=m['c'], nombre=m['n'], unidad=m['u'], categoria_id=CATID[m['cat']], precio_ref=m['p'], estado='activo', creado_en=ts('2025-01-01T13:00:00Z'))
for t in B['tipos']: add('tipos_trabajo', tipo_id=t['t'], nombre=t['n'], unidad_medida=t['u'], tamano_tipico=t['tip'])
for i, k in enumerate(B['kits'], 1):
    add('kit_lineas', kit_linea_id=f'K-{i:03d}', tipo_id=k['t'], material_id=k['c'], cant_fija=k['b'], cant_por_unidad=k['per'], tamano_desde=k['desde'], tamano_hasta=k['hasta'], se_suele_olvidar=bool(k['olv']))
PROV = {}
for r in S['reqs']:
    for c in r['cots']:
        if c['prov'] not in PROV:
            PROV[c['prov']] = f'PR-{len(PROV)+1:02d}'; add('proveedores', proveedor_id=PROV[c['prov']], nombre=c['prov'], activo=True)
CHECK = [('circuitos', 'Breakers y circuitos marcados'), ('pruebas', 'Todo probado y funcionando'), ('limpieza', 'Área limpia y sobrantes retirados'), ('epp', 'El personal usó EPP'), ('explicacion', 'Se explicó el funcionamiento a quien recibe')]
for i, (k, t) in enumerate(CHECK, 1): add('checklist_items', item_id=k, texto=t, obligatorio=True, orden=i, activo=True)
CLI = {}
for p in S['proyectos']:
    if p['cliente'] not in CLI:
        CLI[p['cliente']] = f'CL-{len(CLI)+1:03d}'; add('clientes', cliente_id=CLI[p['cliente']], nombre=p['cliente'], ciudad='Barranquilla', activo=True)
for p in S['proyectos']:
    add('proyectos', proyecto_id=p['id'], nombre=p['nombre'], cliente_id=CLI[p['cliente']], tipo_id=p['tipo'], tamano=p['tam'], sitio=p['sitio'], restriccion=p.get('restriccion') or None,
        tecnicos_requeridos=max(1, len(p['tecnicos'])), estado=p['estado'], montado_por=TECN.get(p.get('montadoPor')), creado_en=ts(p['creado']), actualizado_en=None)
    for j, t in enumerate(p['tecnicos']): add('proyecto_tecnicos', proyecto_id=p['id'], tecnico_id=t, rol='responsable' if j == 0 else 'apoyo')
NUEVOS = {n['id'] for n in S['nuevos']}
for n in S['nuevos']:
    add('items_nuevos', item_nuevo_id=n['id'], nombre_escrito=n['n'], unidad=n['u'], pedido_por=TECN.get(n['por']), proyecto_id=n['proyecto'], creado_en=ts(n['fecha']),
        estado=n['estado'], material_parecido_id=n.get('parecido') or None, material_destino_id=n.get('destino') or None, revisado_en=ts(n.get('revisado')))
for r in S['reqs']:
    h = r.get('hist') or []
    ap = next((x for x in h if x['quien'] == 'Ingeniero' and x['txt'].startswith('Aprob')), None)
    aprobado = r['estado'] in ('aprobado', 'despachado', 'incompleto', 'recibido')
    add('requerimientos', req_id=r['id'], proyecto_id=r['proyecto'], estado=r['estado'], es_adicional=bool(r.get('adicional')), urgente=bool(r.get('urgente')),
        nota_tecnico=r.get('nota') or None, nota_devolucion=r.get('notaDev') or None, pedido_por=TECN[r['por']], creado_en=ts(r['creado']),
        aprobado_por=USR['ingeniero'] if aprobado else None, aprobado_en=(ts(ap['f']) if ap else mas(r['creado'], 20)) if aprobado else None)
    for it in r['items']:
        nuevo = it['c'] in NUEVOS
        add('requerimiento_items', req_item_id=f"{r['id']}-{it['c']}", req_id=r['id'], material_id=None if nuevo else it['c'], item_nuevo_id=it['c'] if nuevo else None,
            cantidad_pedida=it['q'], cantidad_aprobada=it['q'] if aprobado else None)
    cots = r.get('cots') or []; mejor = min(cots, key=lambda c: c['valor']) if cots else None
    for k, c in enumerate(cots, 1):
        add('cotizaciones', cotizacion_id=f"{r['id']}-C{k}", req_id=r['id'], proveedor_id=PROV[c['prov']], valor=c['valor'], registrada_en=mas(r['creado'], 26 + k),
            elegida=bool(r['estado'] in ('despachado', 'incompleto', 'recibido') and c is mejor))
    if r['estado'] in ('despachado', 'incompleto', 'recibido'):
        add('despachos', despacho_id=f"{r['id']}-D1", req_id=r['id'], tipo='completo', despachado_en=mas(r['creado'], 48), despachado_por=USR['almacen'])
    if r['estado'] == 'recibido':
        add('recepciones', recepcion_id=f"{r['id']}-RC1", req_id=r['id'], despacho_id=f"{r['id']}-D1", recibido_en=mas(r['creado'], 60), recibido_por=TECN[r['por']], completo=True)
    for k, x in enumerate(h, 1):
        add('eventos', evento_id=f"{r['id']}-E{k}", entidad='requerimiento', entidad_id=r['id'], accion=x['txt'], actor=x['quien'], ocurrido_en=ts(x['f']))
for v in S['visitas']:
    add('visitas', visita_id=v['id'], proyecto_id=v['proyecto'], tecnico_id=TECN[v['tecnico']], fecha=ts(v['fecha']), avance_pct=int(v['avance']), nota=v.get('nota') or None)
    for k, _ in enumerate(v.get('fotos') or [], 1):
        add('evidencias', evidencia_id=f"{v['id']}-F{k}", tipo='foto_visita', proyecto_id=v['proyecto'], visita_id=v['id'], nombre_archivo=f"{carpeta(v['proyecto'])}/{v['id']}_foto{k}.jpg", subido_en=ts(v['fecha']))
for c in S['cierres']:
    add('cierres', cierre_id=c['id'], proyecto_id=c['proyecto'], tecnico_id=TECN[c['tecnico']], enviado_en=ts(c['fecha']), estado=c['estado'],
        recibe_nombre=c['recibe']['nombre'], recibe_cargo=c['recibe'].get('cargo'), observaciones=c.get('nota') or None)
    for k, _ in CHECK: add('cierre_checklist', cierre_id=c['id'], item_id=k, cumple=bool(c['checklist'].get(k)))
    for k, b in enumerate(c.get('breakers') or [], 1): add('cierre_breakers', breaker_id=f"{c['id']}-B{k}", cierre_id=c['id'], numero=b['n'], alimenta=b['d'])
    for k, _ in enumerate(c.get('fotos') or [], 1):
        add('evidencias', evidencia_id=f"{c['id']}-F{k}", tipo='foto_cierre', proyecto_id=c['proyecto'], cierre_id=c['id'], nombre_archivo=f"{carpeta(c['proyecto'])}/cierre_foto{k}.jpg", subido_en=ts(c['fecha']))
    if c.get('firma'):
        add('evidencias', evidencia_id=f"{c['id']}-FIRMA", tipo='firma', proyecto_id=c['proyecto'], cierre_id=c['id'], nombre_archivo=f"{carpeta(c['proyecto'])}/cierre_firma.png", subido_en=ts(c['fecha']))
obras = OrderedDict()
for h in B['hist']:
    obras.setdefault(h['o'], h)
    key = (h['o'], h['c'], bool(h['ad']))
    prev = next((r for r in D['historial_items'] if (r[0], r[1], r[2]) == key), None)
    if prev: prev[3] += h['q']
    else: add('historial_items', obra_id=h['o'], material_id=h['c'], fue_adicional=bool(h['ad']), cantidad=h['q'])
for o, h in obras.items(): add('historial_obras', obra_id=o, nombre=h['nom'], cliente_nombre=h['cli'], tipo_id=h['t'], tamano=h['tam'], mes=h['mes'])

# imágenes de ejemplo para la carpeta de evidencias
os.makedirs('ejemplo_evidencias', exist_ok=True)
import base64
def guardar(nombre, data_url):
    os.makedirs(os.path.join('ejemplo_evidencias', os.path.dirname(nombre)), exist_ok=True)
    open(os.path.join('ejemplo_evidencias', nombre), 'wb').write(base64.b64decode(data_url.split(',', 1)[1]))
for v in S['visitas']:
    for k, f in enumerate(v.get('fotos') or [], 1): guardar(f"{carpeta(v['proyecto'])}/{v['id']}_foto{k}.jpg", f['thumb'])
for c in S['cierres']:
    for k, f in enumerate(c.get('fotos') or [], 1): guardar(f"{carpeta(c['proyecto'])}/cierre_foto{k}.jpg", f['thumb'])
    if c.get('firma'): guardar(f"{carpeta(c['proyecto'])}/cierre_firma.png", c['firma'])

# ---------------------------------------------------------------- SQL
os.makedirs('sql', exist_ok=True)
def ddl():
    out = ['-- SODIA · Control de proyectos · modelo relacional (PostgreSQL 14+)',
           '-- Generado por datos/generadores/modelo_datos.py. Mismo modelo que SODIA_BaseDatos.xlsx (una hoja por tabla).',
           '-- No se ha ejecutado en ninguna base de producción.', '', 'BEGIN;', '']
    grupo = None
    for t, d in M.items():
        if G[t] != grupo: grupo = G[t]; out += [f'-- ===================== {grupo.upper()} =====================', '']
        out.append(f'-- {d["desc"]}'); lines = []; pks = []; fks = []
        for n, tipo, o, desc in d['cols']:
            o = opts(o); s = f'  {n} {tipo}'
            if o.get('nn') or o.get('pk'): s += ' NOT NULL'
            if 'def' in o: s += ' DEFAULT ' + (o['def'] if o['def'] in ('true', 'false') or re.match(r'^\d', o['def']) else f"'{o['def']}'")
            if o.get('uq'): s += ' UNIQUE'
            if 'chk' in o: s += ' CHECK (' + n + ' IN (' + ', '.join(f"'{v}'" for v in o['chk'].split(',')) + '))'
            lines.append(s)
            if o.get('pk'): pks.append(n)
            if 'fk' in o: fks.append((n, o['fk']))
        lines.append(f'  CONSTRAINT {t}_pk PRIMARY KEY ({", ".join(pks)})')
        for n, f in fks:
            rt, rc = f.split('.'); lines.append(f'  CONSTRAINT {t}_{n}_fk FOREIGN KEY ({n}) REFERENCES {rt} ({rc})')
        for e in d['extra']: lines.append('  ' + e)
        out.append(f'CREATE TABLE {t} (\n' + ',\n'.join(lines) + '\n);')
        for n, desc, in [(c[0], c[3]) for c in d['cols']]:
            pass
        out.append(f"COMMENT ON TABLE {t} IS '{d['desc'].replace(chr(39), chr(39)*2)}';")
        for c in d['cols']: out.append(f"COMMENT ON COLUMN {t}.{c[0]} IS '{c[3].replace(chr(39), chr(39)*2)}';")
        for n, f in fks: out.append(f'CREATE INDEX {t}_{n}_ix ON {t} ({n});')
        out.append('')
    return out
# las tablas se crean en orden de dependencias
def orden():
    dep = {t: {opts(c[2])['fk'].split('.')[0] for c in d['cols'] if 'fk' in opts(c[2])} - {t} for t, d in M.items()}
    hecho, res = set(), []
    while len(res) < len(M):
        for t in M:
            if t not in hecho and dep[t] <= hecho: hecho.add(t); res.append(t); break
        else: raise SystemExit('ciclo en FKs')
    return res
ORD = orden()
M = OrderedDict((t, M[t]) for t in ORD)
VISTAS = '''-- ===================== VISTAS (lo que calcula la app) =====================

-- Estado de cada pedido con valor estimado y cotizaciones
CREATE VIEW v_requerimientos AS
SELECT r.req_id, r.proyecto_id, p.nombre AS proyecto, r.estado, r.urgente, r.es_adicional, t.nombre AS pedido_por, r.creado_en,
       COUNT(DISTINCT i.req_item_id) FILTER (WHERE COALESCE(i.cantidad_aprobada, i.cantidad_pedida) > 0) AS items,
       SUM(COALESCE(i.cantidad_aprobada, i.cantidad_pedida) * COALESCE(m.precio_ref, 0)) AS valor_referencia,
       (SELECT COUNT(*) FROM cotizaciones c WHERE c.req_id = r.req_id) AS cotizaciones,
       (SELECT MIN(valor) FROM cotizaciones c WHERE c.req_id = r.req_id) AS mejor_cotizacion
FROM requerimientos r
JOIN proyectos p ON p.proyecto_id = r.proyecto_id
JOIN tecnicos t ON t.tecnico_id = r.pedido_por
LEFT JOIN requerimiento_items i ON i.req_id = r.req_id
LEFT JOIN materiales m ON m.material_id = i.material_id
GROUP BY r.req_id, p.nombre, t.nombre;

-- Ajustes del ingeniero: diferencia entre lo pedido y lo aprobado
CREATE VIEW v_ajustes_ingeniero AS
SELECT i.req_id, i.req_item_id, COALESCE(m.nombre, n.nombre_escrito) AS material, i.cantidad_pedida, i.cantidad_aprobada
FROM requerimiento_items i
LEFT JOIN materiales m ON m.material_id = i.material_id
LEFT JOIN items_nuevos n ON n.item_nuevo_id = i.item_nuevo_id
WHERE i.cantidad_aprobada IS NOT NULL AND i.cantidad_aprobada <> i.cantidad_pedida;

-- Obras activas por técnico y último reporte (carga por técnico en Gerencia)
CREATE VIEW v_carga_tecnico AS
SELECT t.tecnico_id, t.nombre,
       COUNT(DISTINCT p.proyecto_id) FILTER (WHERE p.estado <> 'cerrado') AS obras_activas,
       MAX(v.fecha) AS ultimo_reporte
FROM tecnicos t
LEFT JOIN proyecto_tecnicos pt ON pt.tecnico_id = t.tecnico_id
LEFT JOIN proyectos p ON p.proyecto_id = pt.proyecto_id
LEFT JOIN visitas v ON v.tecnico_id = t.tecnico_id
WHERE t.activo
GROUP BY t.tecnico_id, t.nombre;

-- Semáforo de obras en ejecución: días sin reporte (alerta roja desde 2 días)
CREATE VIEW v_obras_sin_reporte AS
SELECT p.proyecto_id, p.nombre, p.estado,
       COALESCE(MAX(v.fecha), p.creado_en) AS ultimo_reporte,
       EXTRACT(DAY FROM now() - COALESCE(MAX(v.fecha), p.creado_en))::int AS dias_sin_reporte
FROM proyectos p LEFT JOIN visitas v ON v.proyecto_id = p.proyecto_id
WHERE p.estado = 'en_ejecucion'
GROUP BY p.proyecto_id;

COMMIT;
'''
open('sql/schema.sql', 'w', encoding='utf8').write('\n'.join(ddl()) + '\n' + VISTAS)

def lit(v, tipo):
    if v is None or v == '': return 'NULL'
    if tipo == 'boolean': return 'TRUE' if v else 'FALSE'
    if tipo.startswith(('numeric', 'integer')): return str(v)
    return "'" + str(v).replace("'", "''") + "'"
seed = ['-- SODIA · datos de ejemplo (mismos que trae SODIA_BaseDatos.xlsx)', 'BEGIN;', '']
for t, d in M.items():
    if not D[t]: continue
    tipos = [c[1] for c in d['cols']]; cols = ', '.join(c[0] for c in d['cols'])
    seed.append(f'INSERT INTO {t} ({cols}) VALUES')
    seed.append(',\n'.join('  (' + ', '.join(lit(v, tp) for v, tp in zip(r, tipos)) + ')' for r in D[t]) + ';\n')
seed.append('COMMIT;')
open('sql/seed.sql', 'w', encoding='utf8').write('\n'.join(seed) + '\n')

# ---------------------------------------------------------------- EXCEL
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.worksheet.table import Table, TableStyleInfo
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.utils import get_column_letter
from openpyxl.comments import Comment
FILAS = 3000
wb = Workbook(); ws = wb.active; ws.title = 'LEAME'
verde, azul, oro, gris = (PatternFill('solid', fgColor=c) for c in ('2F7A22', '11539C', 'B07D00', '5B6168'))
lineas = [
 ('SODIA · Base de datos de Control de proyectos', 'h'),
 ('Este Excel funciona como una base de datos: cada hoja es una tabla, con el mismo nombre y las mismas columnas que sql/schema.sql.', ''),
 ('Así, cuando SODIA pase a una base SQL, los datos se copian tal cual.', ''),
 ('', ''),
 ('Reglas', 'b'),
 ('1. No cambies nombres de hojas, de tablas ni de columnas. La app SODIA Campo / Oficina los usa.', ''),
 ('2. Encabezado DORADO = llave primaria (no se repite). AZUL = referencia a otra tabla (debe existir allá). VERDE = dato normal.', ''),
 ('3. Las listas desplegables muestran los valores permitidos (estados, roles, códigos de otras tablas).', ''),
 ('4. Fechas: texto ISO con hora de Colombia, por ejemplo 2026-12-03T14:00:00-05:00.', ''),
 ('5. Verdadero / falso: VERDADERO o FALSO.', ''),
 ('6. La hoja "eventos" es la bitácora: no se edita.', ''),
 ('', ''),
 ('Tablas', 'b')]
for t, d in M.items(): lineas.append((f'  {G[t]} · {t}: {d["desc"]}', ''))
lineas += [('', ''), ('Las fotos y firmas son archivos en "Evidencias de obra", en una carpeta por proyecto (por ejemplo "P-2026-021 Tablero para aires – piso 3"). La tabla evidencias guarda la ruta de cada archivo.', '')]
for i, (t, s) in enumerate(lineas, 1):
    c = ws.cell(row=i, column=1, value=t); c.font = Font(bold=bool(s), size=15 if s == 'h' else 11, color='2F7A22' if s == 'h' else '1F242C')
ws.column_dimensions['A'].width = 150
# diccionario
dic = wb.create_sheet('diccionario'); dic.append(['tabla', 'columna', 'tipo SQL', 'llave', 'obligatorio', 'valores permitidos', 'referencia', 'descripción'])
for t, d in M.items():
    for n, tipo, o, desc in d['cols']:
        o = opts(o); dic.append([t, n, tipo, 'PK' if o.get('pk') else ('FK' if 'fk' in o else ''), 'sí' if o.get('nn') or o.get('pk') else '', (o.get('chk') or '').replace(',', ', '), o.get('fk', ''), desc])
for c in dic[1]: c.font = Font(bold=True, color='FFFFFF'); c.fill = verde
for col, w in zip('ABCDEFGH', (20, 22, 14, 7, 11, 40, 30, 70)): dic.column_dimensions[col].width = w
dic.freeze_panes = 'A2'
# una hoja por tabla
HOJA = {}
for t, d in M.items():
    sh = wb.create_sheet(t); HOJA[t] = sh; cols = d['cols']
    sh.append([c[0] for c in cols])
    rows = D[t] or [[None] * len(cols)]
    for r in rows: sh.append(r)
    for j, (n, tipo, o, desc) in enumerate(cols, 1):
        o = opts(o); L = get_column_letter(j); h = sh.cell(row=1, column=j)
        h.font = Font(bold=True, color='FFFFFF'); h.fill = oro if o.get('pk') else azul if 'fk' in o else verde
        h.comment = Comment(f'{tipo}{" · obligatorio" if o.get("nn") or o.get("pk") else ""}\n{desc}', 'SODIA')
        ancho = max([len(n) + 3] + [len(str(r[j-1])) + 2 for r in rows[:300] if r[j-1] is not None])
        sh.column_dimensions[L].width = min(46, max(10, ancho))
        if tipo in ('text', 'timestamptz'):
            for i in range(2, FILAS + 2): sh.cell(row=i, column=j).number_format = '@'
        if 'chk' in o:
            dv = DataValidation(type='list', formula1='"' + o['chk'] + '"', allow_blank=not o.get('nn'), showErrorMessage=True, errorTitle='Valor no permitido', error='Usa uno de: ' + o['chk'])
            sh.add_data_validation(dv); dv.add(f'{L}2:{L}{FILAS+1}')
        elif tipo == 'boolean':
            dv = DataValidation(type='list', formula1='"VERDADERO,FALSO"', allow_blank=True); sh.add_data_validation(dv); dv.add(f'{L}2:{L}{FILAS+1}')
    sh.freeze_panes = 'A2'
# listas de llaves foráneas (después de crear todas las hojas)
for t, d in M.items():
    sh = HOJA[t]
    for j, (n, tipo, o, desc) in enumerate(d['cols'], 1):
        o = opts(o)
        if 'fk' in o:
            rt, rc = o['fk'].split('.'); rj = [c[0] for c in M[rt]['cols']].index(rc) + 1; RL = get_column_letter(rj); L = get_column_letter(j)
            dv = DataValidation(type='list', formula1=f"='{rt}'!${RL}$2:${RL}${FILAS+1}", allow_blank=not (o.get('nn') or o.get('pk')), showErrorMessage=True, errorTitle='No existe', error=f'El código debe existir en la hoja {rt}.')
            sh.add_data_validation(dv); dv.add(f'{L}2:{L}{FILAS+1}')
    ref = f'A1:{get_column_letter(len(d["cols"]))}{max(2, len(D[t]) + 1)}'
    tb = Table(displayName=t, ref=ref); tb.tableStyleInfo = TableStyleInfo(name='TableStyleLight1', showRowStripes=True); sh.add_table(tb)
wb.save('SODIA_BaseDatos.xlsx')
json.dump({t: [c[0] for c in d['cols']] for t, d in M.items()}, open('modelo_tablas.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)

# ---------------------------------------------------------------- DOCUMENTO
md = ['# Modelo de datos de SODIA · Control de proyectos', '',
      'Una sola estructura con dos formas: **`datos/sql/schema.sql`** (base SQL, PostgreSQL) y **`datos/SODIA_BaseDatos.xlsx`** (las mismas tablas en Excel, para el piloto en OneDrive). Cada hoja del Excel es una tabla: mismo nombre, mismas columnas, mismo orden. Pasar a SQL es copiar filas.', '',
      'Lo genera `datos/generadores/modelo_datos.py` (también `sql/seed.sql` con los datos de ejemplo y `modelo_tablas.json`).', '',
      '## Diagrama', '', '```mermaid', 'erDiagram']
for t, d in M.items():
    for n, tipo, o, desc in d['cols']:
        o = opts(o)
        if 'fk' in o:
            rt = o['fk'].split('.')[0]; md.append(f'  {rt} ||--o{{ {t} : "{n}"')
md += ['```', '', '## Cómo se usa en la app', '',
       '| Momento | Tablas que se escriben |', '|---|---|',
       '| El técnico monta un proyecto | clientes (si es nuevo), proyectos, proyecto_tecnicos, requerimientos, requerimiento_items, items_nuevos, eventos |',
       '| El ingeniero aprueba o devuelve | requerimientos (estado, aprobado_por), requerimiento_items.cantidad_aprobada, eventos |',
       '| Almacén cotiza, compra y despacha | cotizaciones, despachos, requerimientos.estado, eventos |',
       '| El técnico recibe (todo o incompleto) | recepciones, recepcion_faltantes, requerimientos.estado |',
       '| El técnico reporta una visita | visitas (qué se hizo, pendientes, novedades), evidencias (fotos + informe PDF en la carpeta del proyecto), proyectos.estado |',
       '| El técnico cierra la obra | cierres, cierre_checklist, cierre_breakers, evidencias (fotos y firma) |',
       '| Coordinación cierra o devuelve | cierres.estado, proyectos.estado |',
       '| Almacén valida un ítem nuevo | materiales (nuevo) o items_nuevos.material_destino_id |', '',
       '## Diccionario', '']
for t, d in M.items():
    md += [f'### {t}', '', d['desc'], '', '| Columna | Tipo | Llave | Obligatoria | Valores / referencia | Descripción |', '|---|---|---|---|---|---|']
    for n, tipo, o, desc in d['cols']:
        o = opts(o)
        md.append(f'| `{n}` | {tipo} | {"PK" if o.get("pk") else ""}{" FK" if "fk" in o else ""} | {"sí" if o.get("nn") or o.get("pk") else ""} | {(o.get("chk") or "").replace(",", ", ") or ("→ " + o["fk"] if "fk" in o else "")} | {desc} |')
    for e in d['extra']: md.append(f'\nRegla: `{e}`')
    md.append('')
md += ['## Vistas (en SQL)', '', '- `v_requerimientos`: estado de cada pedido con valor estimado y cotizaciones.', '- `v_ajustes_ingeniero`: lo que cambió el ingeniero frente a lo pedido.', '- `v_carga_tecnico`: obras activas y último reporte por técnico.', '- `v_obras_sin_reporte`: días sin reporte de cada obra en ejecución.', '',
       '## Decisiones', '',
       '- **Códigos de negocio como llave** (P-2026-021, R-2026-0061, T01): son los que la gente ve y usa en WhatsApp; Excel no tiene autonumérico.',
       '- **Llaves de detalle derivadas** (R-2026-0061-E01, R-2026-0058-C1): se arman con el código del padre, así la app puede escribir sin consultar un contador.',
       '- **Lo pedido y lo aprobado en la misma fila** (`cantidad_pedida`, `cantidad_aprobada`): los ajustes del ingeniero salen de comparar las dos, sin texto suelto.',
       '- **Nada se borra:** quitar un material = cantidad 0; la bitácora (`eventos`) solo crece.',
       '- **Fotos fuera de las celdas:** Excel admite máx. 32.767 caracteres por celda; las imágenes van como archivos y la tabla guarda el nombre.',
       '- **Fechas como texto ISO con zona** (2026-12-03T14:00:00-05:00): Excel no las cambia de formato y SQL las lee directo como `timestamptz`.']
open('../docs/MODELO_DATOS.md', 'w', encoding='utf8').write('\n'.join(md) + '\n')
print('ok', {t: len(v) for t, v in D.items()})
