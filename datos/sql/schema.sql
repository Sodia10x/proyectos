-- SODIA · Control de proyectos · modelo relacional (PostgreSQL 14+)
-- Generado por datos/generadores/modelo_datos.py. Mismo modelo que SODIA_BaseDatos.xlsx (una hoja por tabla).
-- No se ha ejecutado en ninguna base de producción.

BEGIN;

-- ===================== MAESTROS =====================

-- Clientes de SODIA.
CREATE TABLE clientes (
  cliente_id text NOT NULL,
  nombre text NOT NULL UNIQUE,
  nit text,
  contacto text,
  telefono text,
  correo text,
  ciudad text,
  activo boolean NOT NULL DEFAULT true,
  CONSTRAINT clientes_pk PRIMARY KEY (cliente_id)
);
COMMENT ON TABLE clientes IS 'Clientes de SODIA.';
COMMENT ON COLUMN clientes.cliente_id IS 'Código del cliente (CL-001).';
COMMENT ON COLUMN clientes.nombre IS 'Razón social o nombre.';
COMMENT ON COLUMN clientes.nit IS 'NIT.';
COMMENT ON COLUMN clientes.contacto IS 'Persona de contacto.';
COMMENT ON COLUMN clientes.telefono IS 'Teléfono.';
COMMENT ON COLUMN clientes.correo IS 'Correo.';
COMMENT ON COLUMN clientes.ciudad IS 'Ciudad.';
COMMENT ON COLUMN clientes.activo IS 'Si se puede usar en proyectos nuevos.';

-- Técnicos que usan SODIA Campo.
CREATE TABLE tecnicos (
  tecnico_id text NOT NULL,
  nombre text NOT NULL,
  zona text,
  celular text,
  correo text UNIQUE,
  activo boolean NOT NULL DEFAULT true,
  CONSTRAINT tecnicos_pk PRIMARY KEY (tecnico_id)
);
COMMENT ON TABLE tecnicos IS 'Técnicos que usan SODIA Campo.';
COMMENT ON COLUMN tecnicos.tecnico_id IS 'Código (T01).';
COMMENT ON COLUMN tecnicos.nombre IS 'Nombre como se muestra en la app.';
COMMENT ON COLUMN tecnicos.zona IS 'Zona habitual.';
COMMENT ON COLUMN tecnicos.celular IS 'Celular (para avisos por WhatsApp).';
COMMENT ON COLUMN tecnicos.correo IS 'Correo con el que entra a la app (cuenta Microsoft).';
COMMENT ON COLUMN tecnicos.activo IS 'Si aparece en la app.';

-- Personas de oficina y su rol.
CREATE TABLE usuarios (
  usuario_id text NOT NULL,
  nombre text NOT NULL,
  correo text UNIQUE,
  rol text NOT NULL CHECK (rol IN ('ingeniero', 'almacen', 'coordinacion', 'gerencia', 'administrador')),
  activo boolean NOT NULL DEFAULT true,
  CONSTRAINT usuarios_pk PRIMARY KEY (usuario_id)
);
COMMENT ON TABLE usuarios IS 'Personas de oficina y su rol.';
COMMENT ON COLUMN usuarios.usuario_id IS 'Código (U-01).';
COMMENT ON COLUMN usuarios.nombre IS 'Nombre.';
COMMENT ON COLUMN usuarios.correo IS 'Correo con el que entra a la app.';
COMMENT ON COLUMN usuarios.rol IS 'Rol en Oficina.';
COMMENT ON COLUMN usuarios.activo IS 'Si puede entrar.';

-- ===================== CATÁLOGO =====================

-- Categorías del catálogo de materiales.
CREATE TABLE categorias (
  categoria_id text NOT NULL,
  nombre text NOT NULL UNIQUE,
  prefijo_codigo text NOT NULL,
  CONSTRAINT categorias_pk PRIMARY KEY (categoria_id)
);
COMMENT ON TABLE categorias IS 'Categorías del catálogo de materiales.';
COMMENT ON COLUMN categorias.categoria_id IS 'Código (CAT-01).';
COMMENT ON COLUMN categorias.nombre IS 'Nombre de la categoría.';
COMMENT ON COLUMN categorias.prefijo_codigo IS 'Letra con la que empiezan los códigos de material (E, R, C, U, A).';

-- Catálogo de materiales (referencias).
CREATE TABLE materiales (
  material_id text NOT NULL,
  nombre text NOT NULL,
  unidad text NOT NULL,
  categoria_id text NOT NULL,
  precio_ref numeric(14,2) NOT NULL DEFAULT 0,
  estado text NOT NULL DEFAULT 'activo' CHECK (estado IN ('activo', 'inactivo')),
  creado_en timestamptz,
  CONSTRAINT materiales_pk PRIMARY KEY (material_id),
  CONSTRAINT materiales_categoria_id_fk FOREIGN KEY (categoria_id) REFERENCES categorias (categoria_id)
);
COMMENT ON TABLE materiales IS 'Catálogo de materiales (referencias).';
COMMENT ON COLUMN materiales.material_id IS 'Código del material (E01).';
COMMENT ON COLUMN materiales.nombre IS 'Descripción.';
COMMENT ON COLUMN materiales.unidad IS 'Unidad (und, m, rollo, paq…).';
COMMENT ON COLUMN materiales.categoria_id IS 'Categoría.';
COMMENT ON COLUMN materiales.precio_ref IS 'Precio de referencia en COP, sin IVA.';
COMMENT ON COLUMN materiales.estado IS 'Inactivo = no aparece en el buscador.';
COMMENT ON COLUMN materiales.creado_en IS 'Cuándo se agregó.';
CREATE INDEX materiales_categoria_id_ix ON materiales (categoria_id);

-- Tipos de trabajo y cómo se mide su tamaño.
CREATE TABLE tipos_trabajo (
  tipo_id text NOT NULL,
  nombre text NOT NULL,
  unidad_medida text NOT NULL,
  tamano_tipico integer,
  CONSTRAINT tipos_trabajo_pk PRIMARY KEY (tipo_id)
);
COMMENT ON TABLE tipos_trabajo IS 'Tipos de trabajo y cómo se mide su tamaño.';
COMMENT ON COLUMN tipos_trabajo.tipo_id IS 'Código (tablero, cctv, red, ups, acceso).';
COMMENT ON COLUMN tipos_trabajo.nombre IS 'Nombre.';
COMMENT ON COLUMN tipos_trabajo.unidad_medida IS 'Cómo se mide el tamaño (circuitos, cámaras, puntos…).';
COMMENT ON COLUMN tipos_trabajo.tamano_tipico IS 'Tamaño que se propone por defecto.';

-- Lista de materiales sugerida por tipo de trabajo. Cantidad = cant_fija + cant_por_unidad × tamaño.
CREATE TABLE kit_lineas (
  kit_linea_id text NOT NULL,
  tipo_id text NOT NULL,
  material_id text NOT NULL,
  cant_fija numeric(12,2) NOT NULL DEFAULT 0,
  cant_por_unidad numeric(12,3) NOT NULL DEFAULT 0,
  tamano_desde integer,
  tamano_hasta integer,
  se_suele_olvidar boolean NOT NULL DEFAULT false,
  CONSTRAINT kit_lineas_pk PRIMARY KEY (kit_linea_id),
  CONSTRAINT kit_lineas_tipo_id_fk FOREIGN KEY (tipo_id) REFERENCES tipos_trabajo (tipo_id),
  CONSTRAINT kit_lineas_material_id_fk FOREIGN KEY (material_id) REFERENCES materiales (material_id)
);
COMMENT ON TABLE kit_lineas IS 'Lista de materiales sugerida por tipo de trabajo. Cantidad = cant_fija + cant_por_unidad × tamaño.';
COMMENT ON COLUMN kit_lineas.kit_linea_id IS 'Código (K-001).';
COMMENT ON COLUMN kit_lineas.tipo_id IS 'Tipo de trabajo.';
COMMENT ON COLUMN kit_lineas.material_id IS 'Material sugerido.';
COMMENT ON COLUMN kit_lineas.cant_fija IS 'Cantidad fija.';
COMMENT ON COLUMN kit_lineas.cant_por_unidad IS 'Cantidad por cada unidad de tamaño.';
COMMENT ON COLUMN kit_lineas.tamano_desde IS 'Aplica desde este tamaño (vacío = sin límite).';
COMMENT ON COLUMN kit_lineas.tamano_hasta IS 'Aplica hasta este tamaño (vacío = sin límite).';
COMMENT ON COLUMN kit_lineas.se_suele_olvidar IS 'Se avisa al técnico si lo quita.';
CREATE INDEX kit_lineas_tipo_id_ix ON kit_lineas (tipo_id);
CREATE INDEX kit_lineas_material_id_ix ON kit_lineas (material_id);

-- ===================== MAESTROS =====================

-- Proveedores para cotizar.
CREATE TABLE proveedores (
  proveedor_id text NOT NULL,
  nombre text NOT NULL UNIQUE,
  nit text,
  contacto text,
  telefono text,
  activo boolean NOT NULL DEFAULT true,
  CONSTRAINT proveedores_pk PRIMARY KEY (proveedor_id)
);
COMMENT ON TABLE proveedores IS 'Proveedores para cotizar.';
COMMENT ON COLUMN proveedores.proveedor_id IS 'Código (PR-01).';
COMMENT ON COLUMN proveedores.nombre IS 'Nombre.';
COMMENT ON COLUMN proveedores.nit IS 'NIT.';
COMMENT ON COLUMN proveedores.contacto IS 'Contacto.';
COMMENT ON COLUMN proveedores.telefono IS 'Teléfono.';
COMMENT ON COLUMN proveedores.activo IS 'Si se usa.';

-- Puntos del chequeo de cierre de obra.
CREATE TABLE checklist_items (
  item_id text NOT NULL,
  texto text NOT NULL,
  obligatorio boolean NOT NULL DEFAULT true,
  orden integer NOT NULL DEFAULT 1,
  activo boolean NOT NULL DEFAULT true,
  CONSTRAINT checklist_items_pk PRIMARY KEY (item_id)
);
COMMENT ON TABLE checklist_items IS 'Puntos del chequeo de cierre de obra.';
COMMENT ON COLUMN checklist_items.item_id IS 'Código (circuitos, pruebas…).';
COMMENT ON COLUMN checklist_items.texto IS 'Lo que ve el técnico.';
COMMENT ON COLUMN checklist_items.obligatorio IS 'Si es obligatorio para enviar el cierre.';
COMMENT ON COLUMN checklist_items.orden IS 'Orden en pantalla.';
COMMENT ON COLUMN checklist_items.activo IS 'Si aparece.';

-- ===================== OPERACIÓN =====================

-- Proyectos (obras) montados desde Campo.
CREATE TABLE proyectos (
  proyecto_id text NOT NULL,
  nombre text NOT NULL,
  cliente_id text NOT NULL,
  tipo_id text NOT NULL,
  tamano numeric(10,2) NOT NULL,
  sitio text,
  restriccion text,
  tecnicos_requeridos integer NOT NULL DEFAULT 1,
  estado text NOT NULL DEFAULT 'planeacion' CHECK (estado IN ('planeacion', 'en_ejecucion', 'entregado', 'cerrado')),
  montado_por text,
  creado_en timestamptz NOT NULL,
  actualizado_en timestamptz,
  CONSTRAINT proyectos_pk PRIMARY KEY (proyecto_id),
  CONSTRAINT proyectos_cliente_id_fk FOREIGN KEY (cliente_id) REFERENCES clientes (cliente_id),
  CONSTRAINT proyectos_tipo_id_fk FOREIGN KEY (tipo_id) REFERENCES tipos_trabajo (tipo_id),
  CONSTRAINT proyectos_montado_por_fk FOREIGN KEY (montado_por) REFERENCES tecnicos (tecnico_id)
);
COMMENT ON TABLE proyectos IS 'Proyectos (obras) montados desde Campo.';
COMMENT ON COLUMN proyectos.proyecto_id IS 'Código (P-2026-021).';
COMMENT ON COLUMN proyectos.nombre IS 'Nombre del proyecto.';
COMMENT ON COLUMN proyectos.cliente_id IS 'Cliente.';
COMMENT ON COLUMN proyectos.tipo_id IS 'Tipo de trabajo.';
COMMENT ON COLUMN proyectos.tamano IS 'Tamaño (en la unidad del tipo de trabajo).';
COMMENT ON COLUMN proyectos.sitio IS 'Dirección o sitio.';
COMMENT ON COLUMN proyectos.restriccion IS 'Condiciones del sitio (horario, permisos…).';
COMMENT ON COLUMN proyectos.tecnicos_requeridos IS 'Cuántos técnicos necesita.';
COMMENT ON COLUMN proyectos.estado IS 'Etapa del proyecto.';
COMMENT ON COLUMN proyectos.montado_por IS 'Técnico que lo montó.';
COMMENT ON COLUMN proyectos.creado_en IS 'Cuándo se montó.';
COMMENT ON COLUMN proyectos.actualizado_en IS 'Último cambio.';
CREATE INDEX proyectos_cliente_id_ix ON proyectos (cliente_id);
CREATE INDEX proyectos_tipo_id_ix ON proyectos (tipo_id);
CREATE INDEX proyectos_montado_por_ix ON proyectos (montado_por);

-- Técnicos asignados a cada proyecto.
CREATE TABLE proyecto_tecnicos (
  proyecto_id text NOT NULL,
  tecnico_id text NOT NULL,
  rol text NOT NULL DEFAULT 'responsable' CHECK (rol IN ('responsable', 'apoyo')),
  CONSTRAINT proyecto_tecnicos_pk PRIMARY KEY (proyecto_id, tecnico_id),
  CONSTRAINT proyecto_tecnicos_proyecto_id_fk FOREIGN KEY (proyecto_id) REFERENCES proyectos (proyecto_id),
  CONSTRAINT proyecto_tecnicos_tecnico_id_fk FOREIGN KEY (tecnico_id) REFERENCES tecnicos (tecnico_id)
);
COMMENT ON TABLE proyecto_tecnicos IS 'Técnicos asignados a cada proyecto.';
COMMENT ON COLUMN proyecto_tecnicos.proyecto_id IS 'Proyecto.';
COMMENT ON COLUMN proyecto_tecnicos.tecnico_id IS 'Técnico.';
COMMENT ON COLUMN proyecto_tecnicos.rol IS 'Responsable o apoyo.';
CREATE INDEX proyecto_tecnicos_proyecto_id_ix ON proyecto_tecnicos (proyecto_id);
CREATE INDEX proyecto_tecnicos_tecnico_id_ix ON proyecto_tecnicos (tecnico_id);

-- Pedidos de material de una obra.
CREATE TABLE requerimientos (
  req_id text NOT NULL,
  proyecto_id text NOT NULL,
  estado text NOT NULL DEFAULT 'por_aprobar' CHECK (estado IN ('por_aprobar', 'devuelto', 'aprobado', 'despachado', 'incompleto', 'recibido')),
  es_adicional boolean NOT NULL DEFAULT false,
  urgente boolean NOT NULL DEFAULT false,
  nota_tecnico text,
  nota_devolucion text,
  pedido_por text NOT NULL,
  creado_en timestamptz NOT NULL,
  aprobado_por text,
  aprobado_en timestamptz,
  CONSTRAINT requerimientos_pk PRIMARY KEY (req_id),
  CONSTRAINT requerimientos_proyecto_id_fk FOREIGN KEY (proyecto_id) REFERENCES proyectos (proyecto_id),
  CONSTRAINT requerimientos_pedido_por_fk FOREIGN KEY (pedido_por) REFERENCES tecnicos (tecnico_id),
  CONSTRAINT requerimientos_aprobado_por_fk FOREIGN KEY (aprobado_por) REFERENCES usuarios (usuario_id)
);
COMMENT ON TABLE requerimientos IS 'Pedidos de material de una obra.';
COMMENT ON COLUMN requerimientos.req_id IS 'Código (R-2026-0061).';
COMMENT ON COLUMN requerimientos.proyecto_id IS 'Proyecto.';
COMMENT ON COLUMN requerimientos.estado IS 'Estado del pedido.';
COMMENT ON COLUMN requerimientos.es_adicional IS 'Pedido después del primero de la obra.';
COMMENT ON COLUMN requerimientos.urgente IS 'Marcado como urgente por el técnico.';
COMMENT ON COLUMN requerimientos.nota_tecnico IS 'Nota del técnico para el ingeniero.';
COMMENT ON COLUMN requerimientos.nota_devolucion IS 'Qué debe corregir (si el ingeniero lo devolvió).';
COMMENT ON COLUMN requerimientos.pedido_por IS 'Técnico que lo pidió.';
COMMENT ON COLUMN requerimientos.creado_en IS 'Cuándo se pidió.';
COMMENT ON COLUMN requerimientos.aprobado_por IS 'Ingeniero que aprobó.';
COMMENT ON COLUMN requerimientos.aprobado_en IS 'Cuándo se aprobó.';
CREATE INDEX requerimientos_proyecto_id_ix ON requerimientos (proyecto_id);
CREATE INDEX requerimientos_pedido_por_ix ON requerimientos (pedido_por);
CREATE INDEX requerimientos_aprobado_por_ix ON requerimientos (aprobado_por);

-- Cotizaciones de almacén (mínimo 2 por pedido).
CREATE TABLE cotizaciones (
  cotizacion_id text NOT NULL,
  req_id text NOT NULL,
  proveedor_id text NOT NULL,
  valor numeric(14,2) NOT NULL,
  registrada_en timestamptz NOT NULL,
  elegida boolean NOT NULL DEFAULT false,
  CONSTRAINT cotizaciones_pk PRIMARY KEY (cotizacion_id),
  CONSTRAINT cotizaciones_req_id_fk FOREIGN KEY (req_id) REFERENCES requerimientos (req_id),
  CONSTRAINT cotizaciones_proveedor_id_fk FOREIGN KEY (proveedor_id) REFERENCES proveedores (proveedor_id),
  CHECK (valor > 0)
);
COMMENT ON TABLE cotizaciones IS 'Cotizaciones de almacén (mínimo 2 por pedido).';
COMMENT ON COLUMN cotizaciones.cotizacion_id IS 'Código: req_id + C + n (R-2026-0058-C1).';
COMMENT ON COLUMN cotizaciones.req_id IS 'Pedido.';
COMMENT ON COLUMN cotizaciones.proveedor_id IS 'Proveedor.';
COMMENT ON COLUMN cotizaciones.valor IS 'Valor total cotizado en COP.';
COMMENT ON COLUMN cotizaciones.registrada_en IS 'Cuándo se registró.';
COMMENT ON COLUMN cotizaciones.elegida IS 'La que se compró.';
CREATE INDEX cotizaciones_req_id_ix ON cotizaciones (req_id);
CREATE INDEX cotizaciones_proveedor_id_ix ON cotizaciones (proveedor_id);

-- Salidas de material hacia la obra.
CREATE TABLE despachos (
  despacho_id text NOT NULL,
  req_id text NOT NULL,
  tipo text NOT NULL CHECK (tipo IN ('completo', 'faltantes')),
  despachado_en timestamptz NOT NULL,
  despachado_por text,
  CONSTRAINT despachos_pk PRIMARY KEY (despacho_id),
  CONSTRAINT despachos_req_id_fk FOREIGN KEY (req_id) REFERENCES requerimientos (req_id),
  CONSTRAINT despachos_despachado_por_fk FOREIGN KEY (despachado_por) REFERENCES usuarios (usuario_id)
);
COMMENT ON TABLE despachos IS 'Salidas de material hacia la obra.';
COMMENT ON COLUMN despachos.despacho_id IS 'Código: req_id + D + n.';
COMMENT ON COLUMN despachos.req_id IS 'Pedido.';
COMMENT ON COLUMN despachos.tipo IS 'Despacho del pedido o de lo que faltó.';
COMMENT ON COLUMN despachos.despachado_en IS 'Cuándo salió.';
COMMENT ON COLUMN despachos.despachado_por IS 'Quién despachó.';
CREATE INDEX despachos_req_id_ix ON despachos (req_id);
CREATE INDEX despachos_despachado_por_ix ON despachos (despachado_por);

-- Confirmaciones del técnico de lo que llegó a obra.
CREATE TABLE recepciones (
  recepcion_id text NOT NULL,
  req_id text NOT NULL,
  despacho_id text,
  recibido_en timestamptz NOT NULL,
  recibido_por text,
  completo boolean NOT NULL,
  nota text,
  CONSTRAINT recepciones_pk PRIMARY KEY (recepcion_id),
  CONSTRAINT recepciones_req_id_fk FOREIGN KEY (req_id) REFERENCES requerimientos (req_id),
  CONSTRAINT recepciones_despacho_id_fk FOREIGN KEY (despacho_id) REFERENCES despachos (despacho_id),
  CONSTRAINT recepciones_recibido_por_fk FOREIGN KEY (recibido_por) REFERENCES tecnicos (tecnico_id)
);
COMMENT ON TABLE recepciones IS 'Confirmaciones del técnico de lo que llegó a obra.';
COMMENT ON COLUMN recepciones.recepcion_id IS 'Código: req_id + RC + n.';
COMMENT ON COLUMN recepciones.req_id IS 'Pedido.';
COMMENT ON COLUMN recepciones.despacho_id IS 'Despacho que se recibe.';
COMMENT ON COLUMN recepciones.recibido_en IS 'Cuándo confirmó.';
COMMENT ON COLUMN recepciones.recibido_por IS 'Técnico.';
COMMENT ON COLUMN recepciones.completo IS 'Llegó todo.';
COMMENT ON COLUMN recepciones.nota IS 'Nota para almacén.';
CREATE INDEX recepciones_req_id_ix ON recepciones (req_id);
CREATE INDEX recepciones_despacho_id_ix ON recepciones (despacho_id);
CREATE INDEX recepciones_recibido_por_ix ON recepciones (recibido_por);

-- Materiales que el técnico pidió y no estaban en el catálogo (almacén los valida).
CREATE TABLE items_nuevos (
  item_nuevo_id text NOT NULL,
  nombre_escrito text NOT NULL,
  unidad text NOT NULL,
  pedido_por text,
  proyecto_id text,
  creado_en timestamptz NOT NULL,
  estado text NOT NULL DEFAULT 'provisional' CHECK (estado IN ('provisional', 'validado', 'fusionado')),
  material_parecido_id text,
  material_destino_id text,
  revisado_en timestamptz,
  CONSTRAINT items_nuevos_pk PRIMARY KEY (item_nuevo_id),
  CONSTRAINT items_nuevos_pedido_por_fk FOREIGN KEY (pedido_por) REFERENCES tecnicos (tecnico_id),
  CONSTRAINT items_nuevos_proyecto_id_fk FOREIGN KEY (proyecto_id) REFERENCES proyectos (proyecto_id),
  CONSTRAINT items_nuevos_material_parecido_id_fk FOREIGN KEY (material_parecido_id) REFERENCES materiales (material_id),
  CONSTRAINT items_nuevos_material_destino_id_fk FOREIGN KEY (material_destino_id) REFERENCES materiales (material_id)
);
COMMENT ON TABLE items_nuevos IS 'Materiales que el técnico pidió y no estaban en el catálogo (almacén los valida).';
COMMENT ON COLUMN items_nuevos.item_nuevo_id IS 'Código (N-001).';
COMMENT ON COLUMN items_nuevos.nombre_escrito IS 'Como lo escribió el técnico.';
COMMENT ON COLUMN items_nuevos.unidad IS 'Unidad.';
COMMENT ON COLUMN items_nuevos.pedido_por IS 'Técnico.';
COMMENT ON COLUMN items_nuevos.proyecto_id IS 'Proyecto donde se pidió.';
COMMENT ON COLUMN items_nuevos.creado_en IS 'Cuándo.';
COMMENT ON COLUMN items_nuevos.estado IS 'Provisional, validado (nuevo en catálogo) o fusionado (era uno existente).';
COMMENT ON COLUMN items_nuevos.material_parecido_id IS 'Material del catálogo más parecido.';
COMMENT ON COLUMN items_nuevos.material_destino_id IS 'Material en que quedó.';
COMMENT ON COLUMN items_nuevos.revisado_en IS 'Cuándo lo revisó almacén.';
CREATE INDEX items_nuevos_pedido_por_ix ON items_nuevos (pedido_por);
CREATE INDEX items_nuevos_proyecto_id_ix ON items_nuevos (proyecto_id);
CREATE INDEX items_nuevos_material_parecido_id_ix ON items_nuevos (material_parecido_id);
CREATE INDEX items_nuevos_material_destino_id_ix ON items_nuevos (material_destino_id);

-- Materiales de cada pedido: lo que pidió el técnico y lo que aprobó el ingeniero.
CREATE TABLE requerimiento_items (
  req_item_id text NOT NULL,
  req_id text NOT NULL,
  material_id text,
  item_nuevo_id text,
  cantidad_pedida numeric(12,2) NOT NULL DEFAULT 0,
  cantidad_aprobada numeric(12,2),
  CONSTRAINT requerimiento_items_pk PRIMARY KEY (req_item_id),
  CONSTRAINT requerimiento_items_req_id_fk FOREIGN KEY (req_id) REFERENCES requerimientos (req_id),
  CONSTRAINT requerimiento_items_material_id_fk FOREIGN KEY (material_id) REFERENCES materiales (material_id),
  CONSTRAINT requerimiento_items_item_nuevo_id_fk FOREIGN KEY (item_nuevo_id) REFERENCES items_nuevos (item_nuevo_id),
  CHECK (material_id IS NOT NULL OR item_nuevo_id IS NOT NULL)
);
COMMENT ON TABLE requerimiento_items IS 'Materiales de cada pedido: lo que pidió el técnico y lo que aprobó el ingeniero.';
COMMENT ON COLUMN requerimiento_items.req_item_id IS 'Código: req_id + material (R-2026-0061-E01).';
COMMENT ON COLUMN requerimiento_items.req_id IS 'Pedido.';
COMMENT ON COLUMN requerimiento_items.material_id IS 'Material del catálogo (o vacío si es ítem nuevo).';
COMMENT ON COLUMN requerimiento_items.item_nuevo_id IS 'Ítem que no estaba en el catálogo.';
COMMENT ON COLUMN requerimiento_items.cantidad_pedida IS 'Lo que pidió el técnico (0 = lo agregó el ingeniero).';
COMMENT ON COLUMN requerimiento_items.cantidad_aprobada IS 'Lo que aprobó el ingeniero (vacío = sin aprobar; 0 = lo quitó).';
CREATE INDEX requerimiento_items_req_id_ix ON requerimiento_items (req_id);
CREATE INDEX requerimiento_items_material_id_ix ON requerimiento_items (material_id);
CREATE INDEX requerimiento_items_item_nuevo_id_ix ON requerimiento_items (item_nuevo_id);

-- Lo que no llegó en una recepción incompleta.
CREATE TABLE recepcion_faltantes (
  recepcion_id text NOT NULL,
  req_item_id text NOT NULL,
  cantidad_faltante numeric(12,2) NOT NULL,
  CONSTRAINT recepcion_faltantes_pk PRIMARY KEY (recepcion_id, req_item_id),
  CONSTRAINT recepcion_faltantes_recepcion_id_fk FOREIGN KEY (recepcion_id) REFERENCES recepciones (recepcion_id),
  CONSTRAINT recepcion_faltantes_req_item_id_fk FOREIGN KEY (req_item_id) REFERENCES requerimiento_items (req_item_id),
  CHECK (cantidad_faltante > 0)
);
COMMENT ON TABLE recepcion_faltantes IS 'Lo que no llegó en una recepción incompleta.';
COMMENT ON COLUMN recepcion_faltantes.recepcion_id IS 'Recepción.';
COMMENT ON COLUMN recepcion_faltantes.req_item_id IS 'Ítem del pedido.';
COMMENT ON COLUMN recepcion_faltantes.cantidad_faltante IS 'Cuánto faltó.';
CREATE INDEX recepcion_faltantes_recepcion_id_ix ON recepcion_faltantes (recepcion_id);
CREATE INDEX recepcion_faltantes_req_item_id_ix ON recepcion_faltantes (req_item_id);

-- Reportes de avance desde Campo.
CREATE TABLE visitas (
  visita_id text NOT NULL,
  proyecto_id text NOT NULL,
  tecnico_id text NOT NULL,
  fecha timestamptz NOT NULL,
  avance_pct integer NOT NULL,
  nota text,
  pendientes text,
  novedades text,
  CONSTRAINT visitas_pk PRIMARY KEY (visita_id),
  CONSTRAINT visitas_proyecto_id_fk FOREIGN KEY (proyecto_id) REFERENCES proyectos (proyecto_id),
  CONSTRAINT visitas_tecnico_id_fk FOREIGN KEY (tecnico_id) REFERENCES tecnicos (tecnico_id),
  CHECK (avance_pct BETWEEN 0 AND 100)
);
COMMENT ON TABLE visitas IS 'Reportes de avance desde Campo.';
COMMENT ON COLUMN visitas.visita_id IS 'Código (V-0101).';
COMMENT ON COLUMN visitas.proyecto_id IS 'Proyecto.';
COMMENT ON COLUMN visitas.tecnico_id IS 'Técnico.';
COMMENT ON COLUMN visitas.fecha IS 'Cuándo se reportó.';
COMMENT ON COLUMN visitas.avance_pct IS 'Avance de la obra (0–100).';
COMMENT ON COLUMN visitas.nota IS 'Qué se hizo.';
COMMENT ON COLUMN visitas.pendientes IS 'Pendientes y próximos pasos.';
COMMENT ON COLUMN visitas.novedades IS 'Novedades o problemas encontrados.';
CREATE INDEX visitas_proyecto_id_ix ON visitas (proyecto_id);
CREATE INDEX visitas_tecnico_id_ix ON visitas (tecnico_id);

-- Cierre de obra enviado por el técnico y revisado por coordinación.
CREATE TABLE cierres (
  cierre_id text NOT NULL,
  proyecto_id text NOT NULL UNIQUE,
  tecnico_id text NOT NULL,
  enviado_en timestamptz NOT NULL,
  estado text NOT NULL DEFAULT 'por_revisar' CHECK (estado IN ('por_revisar', 'devuelto', 'cerrado')),
  recibe_nombre text NOT NULL,
  recibe_cargo text,
  observaciones text,
  nota_devolucion text,
  revisado_en timestamptz,
  CONSTRAINT cierres_pk PRIMARY KEY (cierre_id),
  CONSTRAINT cierres_proyecto_id_fk FOREIGN KEY (proyecto_id) REFERENCES proyectos (proyecto_id),
  CONSTRAINT cierres_tecnico_id_fk FOREIGN KEY (tecnico_id) REFERENCES tecnicos (tecnico_id)
);
COMMENT ON TABLE cierres IS 'Cierre de obra enviado por el técnico y revisado por coordinación.';
COMMENT ON COLUMN cierres.cierre_id IS 'Igual al proyecto (un cierre por obra).';
COMMENT ON COLUMN cierres.proyecto_id IS 'Proyecto.';
COMMENT ON COLUMN cierres.tecnico_id IS 'Técnico.';
COMMENT ON COLUMN cierres.enviado_en IS 'Cuándo lo envió.';
COMMENT ON COLUMN cierres.estado IS 'Estado.';
COMMENT ON COLUMN cierres.recibe_nombre IS 'Quién recibe la obra.';
COMMENT ON COLUMN cierres.recibe_cargo IS 'Cargo de quien recibe.';
COMMENT ON COLUMN cierres.observaciones IS 'Observaciones del técnico.';
COMMENT ON COLUMN cierres.nota_devolucion IS 'Qué debe corregir (si coordinación lo devolvió).';
COMMENT ON COLUMN cierres.revisado_en IS 'Cuándo lo revisó coordinación.';
CREATE INDEX cierres_proyecto_id_ix ON cierres (proyecto_id);
CREATE INDEX cierres_tecnico_id_ix ON cierres (tecnico_id);

-- Respuesta a cada punto del chequeo en un cierre.
CREATE TABLE cierre_checklist (
  cierre_id text NOT NULL,
  item_id text NOT NULL,
  cumple boolean NOT NULL,
  CONSTRAINT cierre_checklist_pk PRIMARY KEY (cierre_id, item_id),
  CONSTRAINT cierre_checklist_cierre_id_fk FOREIGN KEY (cierre_id) REFERENCES cierres (cierre_id),
  CONSTRAINT cierre_checklist_item_id_fk FOREIGN KEY (item_id) REFERENCES checklist_items (item_id)
);
COMMENT ON TABLE cierre_checklist IS 'Respuesta a cada punto del chequeo en un cierre.';
COMMENT ON COLUMN cierre_checklist.cierre_id IS 'Cierre.';
COMMENT ON COLUMN cierre_checklist.item_id IS 'Punto del chequeo.';
COMMENT ON COLUMN cierre_checklist.cumple IS 'Marcado.';
CREATE INDEX cierre_checklist_cierre_id_ix ON cierre_checklist (cierre_id);
CREATE INDEX cierre_checklist_item_id_ix ON cierre_checklist (item_id);

-- Breakers identificados en el cierre.
CREATE TABLE cierre_breakers (
  breaker_id text NOT NULL,
  cierre_id text NOT NULL,
  numero text NOT NULL,
  alimenta text,
  CONSTRAINT cierre_breakers_pk PRIMARY KEY (breaker_id),
  CONSTRAINT cierre_breakers_cierre_id_fk FOREIGN KEY (cierre_id) REFERENCES cierres (cierre_id)
);
COMMENT ON TABLE cierre_breakers IS 'Breakers identificados en el cierre.';
COMMENT ON COLUMN cierre_breakers.breaker_id IS 'Código: cierre + B + n.';
COMMENT ON COLUMN cierre_breakers.cierre_id IS 'Cierre.';
COMMENT ON COLUMN cierre_breakers.numero IS 'Número o rango del breaker.';
COMMENT ON COLUMN cierre_breakers.alimenta IS 'Qué alimenta.';
CREATE INDEX cierre_breakers_cierre_id_ix ON cierre_breakers (cierre_id);

-- Fotos, informes de visita y firmas: el archivo queda en la carpeta del proyecto dentro de "Evidencias de obra".
CREATE TABLE evidencias (
  evidencia_id text NOT NULL,
  tipo text NOT NULL CHECK (tipo IN ('foto_visita', 'informe_visita', 'foto_cierre', 'firma')),
  proyecto_id text NOT NULL,
  visita_id text,
  cierre_id text,
  nombre_archivo text NOT NULL,
  archivo_id text,
  url text,
  subido_en timestamptz NOT NULL,
  CONSTRAINT evidencias_pk PRIMARY KEY (evidencia_id),
  CONSTRAINT evidencias_proyecto_id_fk FOREIGN KEY (proyecto_id) REFERENCES proyectos (proyecto_id),
  CONSTRAINT evidencias_visita_id_fk FOREIGN KEY (visita_id) REFERENCES visitas (visita_id),
  CONSTRAINT evidencias_cierre_id_fk FOREIGN KEY (cierre_id) REFERENCES cierres (cierre_id),
  CHECK ((tipo IN ('foto_visita','informe_visita') AND visita_id IS NOT NULL) OR (tipo IN ('foto_cierre','firma') AND cierre_id IS NOT NULL))
);
COMMENT ON TABLE evidencias IS 'Fotos, informes de visita y firmas: el archivo queda en la carpeta del proyecto dentro de "Evidencias de obra".';
COMMENT ON COLUMN evidencias.evidencia_id IS 'Código: visita o cierre + F/FIRMA + n.';
COMMENT ON COLUMN evidencias.tipo IS 'Qué es (fotos, informe de visita en PDF o firma).';
COMMENT ON COLUMN evidencias.proyecto_id IS 'Proyecto.';
COMMENT ON COLUMN evidencias.visita_id IS 'Visita (si es foto de visita).';
COMMENT ON COLUMN evidencias.cierre_id IS 'Cierre (si es foto de cierre o firma).';
COMMENT ON COLUMN evidencias.nombre_archivo IS 'Ruta del archivo dentro de "Evidencias de obra": carpeta del proyecto / archivo.';
COMMENT ON COLUMN evidencias.archivo_id IS 'Id del archivo en OneDrive (lo llena la app).';
COMMENT ON COLUMN evidencias.url IS 'Enlace para abrirlo.';
COMMENT ON COLUMN evidencias.subido_en IS 'Cuándo se subió.';
CREATE INDEX evidencias_proyecto_id_ix ON evidencias (proyecto_id);
CREATE INDEX evidencias_visita_id_ix ON evidencias (visita_id);
CREATE INDEX evidencias_cierre_id_ix ON evidencias (cierre_id);

-- Bitácora: quién hizo qué y cuándo (no se edita).
CREATE TABLE eventos (
  evento_id text NOT NULL,
  entidad text NOT NULL CHECK (entidad IN ('proyecto', 'requerimiento', 'cierre', 'item_nuevo')),
  entidad_id text NOT NULL,
  accion text NOT NULL,
  actor text NOT NULL,
  ocurrido_en timestamptz NOT NULL,
  CONSTRAINT eventos_pk PRIMARY KEY (evento_id)
);
COMMENT ON TABLE eventos IS 'Bitácora: quién hizo qué y cuándo (no se edita).';
COMMENT ON COLUMN eventos.evento_id IS 'Código: entidad + E + n.';
COMMENT ON COLUMN eventos.entidad IS 'Sobre qué.';
COMMENT ON COLUMN eventos.entidad_id IS 'Código del proyecto, pedido, cierre o ítem.';
COMMENT ON COLUMN eventos.accion IS 'Qué pasó.';
COMMENT ON COLUMN eventos.actor IS 'Quién (nombre o rol).';
COMMENT ON COLUMN eventos.ocurrido_en IS 'Cuándo.';

-- ===================== HISTORIAL =====================

-- Obras pasadas que sirven para comparar pedidos nuevos.
CREATE TABLE historial_obras (
  obra_id text NOT NULL,
  nombre text NOT NULL,
  cliente_nombre text,
  tipo_id text NOT NULL,
  tamano numeric(10,2) NOT NULL,
  mes text,
  CONSTRAINT historial_obras_pk PRIMARY KEY (obra_id),
  CONSTRAINT historial_obras_tipo_id_fk FOREIGN KEY (tipo_id) REFERENCES tipos_trabajo (tipo_id)
);
COMMENT ON TABLE historial_obras IS 'Obras pasadas que sirven para comparar pedidos nuevos.';
COMMENT ON COLUMN historial_obras.obra_id IS 'Código (H-2025-01).';
COMMENT ON COLUMN historial_obras.nombre IS 'Nombre.';
COMMENT ON COLUMN historial_obras.cliente_nombre IS 'Cliente (texto).';
COMMENT ON COLUMN historial_obras.tipo_id IS 'Tipo de trabajo.';
COMMENT ON COLUMN historial_obras.tamano IS 'Tamaño.';
COMMENT ON COLUMN historial_obras.mes IS 'Mes (AAAA-MM).';
CREATE INDEX historial_obras_tipo_id_ix ON historial_obras (tipo_id);

-- Materiales usados en cada obra pasada.
CREATE TABLE historial_items (
  obra_id text NOT NULL,
  material_id text NOT NULL,
  fue_adicional boolean NOT NULL,
  cantidad numeric(12,2) NOT NULL,
  CONSTRAINT historial_items_pk PRIMARY KEY (obra_id, material_id, fue_adicional),
  CONSTRAINT historial_items_obra_id_fk FOREIGN KEY (obra_id) REFERENCES historial_obras (obra_id),
  CONSTRAINT historial_items_material_id_fk FOREIGN KEY (material_id) REFERENCES materiales (material_id)
);
COMMENT ON TABLE historial_items IS 'Materiales usados en cada obra pasada.';
COMMENT ON COLUMN historial_items.obra_id IS 'Obra.';
COMMENT ON COLUMN historial_items.material_id IS 'Material.';
COMMENT ON COLUMN historial_items.fue_adicional IS 'Se pidió después, como adicional.';
COMMENT ON COLUMN historial_items.cantidad IS 'Cantidad.';
CREATE INDEX historial_items_obra_id_ix ON historial_items (obra_id);
CREATE INDEX historial_items_material_id_ix ON historial_items (material_id);

-- ===================== VISTAS (lo que calcula la app) =====================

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
