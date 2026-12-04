# Modelo de datos de SODIA · Control de proyectos

Una sola estructura con dos formas: **`datos/sql/schema.sql`** (base SQL, PostgreSQL) y **`datos/SODIA_BaseDatos.xlsx`** (las mismas tablas en Excel, para el piloto en OneDrive). Cada hoja del Excel es una tabla: mismo nombre, mismas columnas, mismo orden. Pasar a SQL es copiar filas.

Lo genera `datos/generadores/modelo_datos.py` (también `sql/seed.sql` con los datos de ejemplo y `modelo_tablas.json`).

## Diagrama

```mermaid
erDiagram
  categorias ||--o{ materiales : "categoria_id"
  tipos_trabajo ||--o{ kit_lineas : "tipo_id"
  materiales ||--o{ kit_lineas : "material_id"
  clientes ||--o{ proyectos : "cliente_id"
  tipos_trabajo ||--o{ proyectos : "tipo_id"
  tecnicos ||--o{ proyectos : "montado_por"
  proyectos ||--o{ proyecto_tecnicos : "proyecto_id"
  tecnicos ||--o{ proyecto_tecnicos : "tecnico_id"
  proyectos ||--o{ requerimientos : "proyecto_id"
  tecnicos ||--o{ requerimientos : "pedido_por"
  usuarios ||--o{ requerimientos : "aprobado_por"
  requerimientos ||--o{ cotizaciones : "req_id"
  proveedores ||--o{ cotizaciones : "proveedor_id"
  requerimientos ||--o{ despachos : "req_id"
  usuarios ||--o{ despachos : "despachado_por"
  requerimientos ||--o{ recepciones : "req_id"
  despachos ||--o{ recepciones : "despacho_id"
  tecnicos ||--o{ recepciones : "recibido_por"
  tecnicos ||--o{ items_nuevos : "pedido_por"
  proyectos ||--o{ items_nuevos : "proyecto_id"
  materiales ||--o{ items_nuevos : "material_parecido_id"
  materiales ||--o{ items_nuevos : "material_destino_id"
  requerimientos ||--o{ requerimiento_items : "req_id"
  materiales ||--o{ requerimiento_items : "material_id"
  items_nuevos ||--o{ requerimiento_items : "item_nuevo_id"
  recepciones ||--o{ recepcion_faltantes : "recepcion_id"
  requerimiento_items ||--o{ recepcion_faltantes : "req_item_id"
  proyectos ||--o{ visitas : "proyecto_id"
  tecnicos ||--o{ visitas : "tecnico_id"
  proyectos ||--o{ cierres : "proyecto_id"
  tecnicos ||--o{ cierres : "tecnico_id"
  cierres ||--o{ cierre_checklist : "cierre_id"
  checklist_items ||--o{ cierre_checklist : "item_id"
  cierres ||--o{ cierre_breakers : "cierre_id"
  proyectos ||--o{ evidencias : "proyecto_id"
  visitas ||--o{ evidencias : "visita_id"
  cierres ||--o{ evidencias : "cierre_id"
  tipos_trabajo ||--o{ historial_obras : "tipo_id"
  historial_obras ||--o{ historial_items : "obra_id"
  materiales ||--o{ historial_items : "material_id"
```

## Cómo se usa en la app

| Momento | Tablas que se escriben |
|---|---|
| El técnico monta un proyecto | clientes (si es nuevo), proyectos, proyecto_tecnicos, requerimientos, requerimiento_items, items_nuevos, eventos |
| El ingeniero aprueba o devuelve | requerimientos (estado, aprobado_por), requerimiento_items.cantidad_aprobada, eventos |
| Almacén cotiza, compra y despacha | cotizaciones, despachos, requerimientos.estado, eventos |
| El técnico recibe (todo o incompleto) | recepciones, recepcion_faltantes, requerimientos.estado |
| El técnico reporta una visita | visitas (qué se hizo, pendientes, novedades), evidencias (fotos + informe PDF en la carpeta del proyecto), proyectos.estado |
| El técnico cierra la obra | cierres, cierre_checklist, cierre_breakers, evidencias (fotos y firma) |
| Coordinación cierra o devuelve | cierres.estado, proyectos.estado |
| Almacén valida un ítem nuevo | materiales (nuevo) o items_nuevos.material_destino_id |

## Diccionario

### clientes

Clientes de SODIA.

| Columna | Tipo | Llave | Obligatoria | Valores / referencia | Descripción |
|---|---|---|---|---|---|
| `cliente_id` | text | PK | sí |  | Código del cliente (CL-001). |
| `nombre` | text |  | sí |  | Razón social o nombre. |
| `nit` | text |  |  |  | NIT. |
| `contacto` | text |  |  |  | Persona de contacto. |
| `telefono` | text |  |  |  | Teléfono. |
| `correo` | text |  |  |  | Correo. |
| `ciudad` | text |  |  |  | Ciudad. |
| `activo` | boolean |  | sí |  | Si se puede usar en proyectos nuevos. |

### tecnicos

Técnicos que usan SODIA Campo.

| Columna | Tipo | Llave | Obligatoria | Valores / referencia | Descripción |
|---|---|---|---|---|---|
| `tecnico_id` | text | PK | sí |  | Código (T01). |
| `nombre` | text |  | sí |  | Nombre como se muestra en la app. |
| `zona` | text |  |  |  | Zona habitual. |
| `celular` | text |  |  |  | Celular (para avisos por WhatsApp). |
| `correo` | text |  |  |  | Correo con el que entra a la app (cuenta Microsoft). |
| `activo` | boolean |  | sí |  | Si aparece en la app. |

### usuarios

Personas de oficina y su rol.

| Columna | Tipo | Llave | Obligatoria | Valores / referencia | Descripción |
|---|---|---|---|---|---|
| `usuario_id` | text | PK | sí |  | Código (U-01). |
| `nombre` | text |  | sí |  | Nombre. |
| `correo` | text |  |  |  | Correo con el que entra a la app. |
| `rol` | text |  | sí | ingeniero, almacen, coordinacion, gerencia, administrador | Rol en Oficina. |
| `activo` | boolean |  | sí |  | Si puede entrar. |

### categorias

Categorías del catálogo de materiales.

| Columna | Tipo | Llave | Obligatoria | Valores / referencia | Descripción |
|---|---|---|---|---|---|
| `categoria_id` | text | PK | sí |  | Código (CAT-01). |
| `nombre` | text |  | sí |  | Nombre de la categoría. |
| `prefijo_codigo` | text |  | sí |  | Letra con la que empiezan los códigos de material (E, R, C, U, A). |

### materiales

Catálogo de materiales (referencias).

| Columna | Tipo | Llave | Obligatoria | Valores / referencia | Descripción |
|---|---|---|---|---|---|
| `material_id` | text | PK | sí |  | Código del material (E01). |
| `nombre` | text |  | sí |  | Descripción. |
| `unidad` | text |  | sí |  | Unidad (und, m, rollo, paq…). |
| `categoria_id` | text |  FK | sí | → categorias.categoria_id | Categoría. |
| `precio_ref` | numeric(14,2) |  | sí |  | Precio de referencia en COP, sin IVA. |
| `estado` | text |  | sí | activo, inactivo | Inactivo = no aparece en el buscador. |
| `creado_en` | timestamptz |  |  |  | Cuándo se agregó. |

### tipos_trabajo

Tipos de trabajo y cómo se mide su tamaño.

| Columna | Tipo | Llave | Obligatoria | Valores / referencia | Descripción |
|---|---|---|---|---|---|
| `tipo_id` | text | PK | sí |  | Código (tablero, cctv, red, ups, acceso). |
| `nombre` | text |  | sí |  | Nombre. |
| `unidad_medida` | text |  | sí |  | Cómo se mide el tamaño (circuitos, cámaras, puntos…). |
| `tamano_tipico` | integer |  |  |  | Tamaño que se propone por defecto. |

### kit_lineas

Lista de materiales sugerida por tipo de trabajo. Cantidad = cant_fija + cant_por_unidad × tamaño.

| Columna | Tipo | Llave | Obligatoria | Valores / referencia | Descripción |
|---|---|---|---|---|---|
| `kit_linea_id` | text | PK | sí |  | Código (K-001). |
| `tipo_id` | text |  FK | sí | → tipos_trabajo.tipo_id | Tipo de trabajo. |
| `material_id` | text |  FK | sí | → materiales.material_id | Material sugerido. |
| `cant_fija` | numeric(12,2) |  | sí |  | Cantidad fija. |
| `cant_por_unidad` | numeric(12,3) |  | sí |  | Cantidad por cada unidad de tamaño. |
| `tamano_desde` | integer |  |  |  | Aplica desde este tamaño (vacío = sin límite). |
| `tamano_hasta` | integer |  |  |  | Aplica hasta este tamaño (vacío = sin límite). |
| `se_suele_olvidar` | boolean |  | sí |  | Se avisa al técnico si lo quita. |

### proveedores

Proveedores para cotizar.

| Columna | Tipo | Llave | Obligatoria | Valores / referencia | Descripción |
|---|---|---|---|---|---|
| `proveedor_id` | text | PK | sí |  | Código (PR-01). |
| `nombre` | text |  | sí |  | Nombre. |
| `nit` | text |  |  |  | NIT. |
| `contacto` | text |  |  |  | Contacto. |
| `telefono` | text |  |  |  | Teléfono. |
| `activo` | boolean |  | sí |  | Si se usa. |

### checklist_items

Puntos del chequeo de cierre de obra.

| Columna | Tipo | Llave | Obligatoria | Valores / referencia | Descripción |
|---|---|---|---|---|---|
| `item_id` | text | PK | sí |  | Código (circuitos, pruebas…). |
| `texto` | text |  | sí |  | Lo que ve el técnico. |
| `obligatorio` | boolean |  | sí |  | Si es obligatorio para enviar el cierre. |
| `orden` | integer |  | sí |  | Orden en pantalla. |
| `activo` | boolean |  | sí |  | Si aparece. |

### proyectos

Proyectos (obras) montados desde Campo.

| Columna | Tipo | Llave | Obligatoria | Valores / referencia | Descripción |
|---|---|---|---|---|---|
| `proyecto_id` | text | PK | sí |  | Código (P-2026-021). |
| `nombre` | text |  | sí |  | Nombre del proyecto. |
| `cliente_id` | text |  FK | sí | → clientes.cliente_id | Cliente. |
| `tipo_id` | text |  FK | sí | → tipos_trabajo.tipo_id | Tipo de trabajo. |
| `tamano` | numeric(10,2) |  | sí |  | Tamaño (en la unidad del tipo de trabajo). |
| `sitio` | text |  |  |  | Dirección o sitio. |
| `restriccion` | text |  |  |  | Condiciones del sitio (horario, permisos…). |
| `tecnicos_requeridos` | integer |  | sí |  | Cuántos técnicos necesita. |
| `estado` | text |  | sí | planeacion, en_ejecucion, entregado, cerrado | Etapa del proyecto. |
| `montado_por` | text |  FK |  | → tecnicos.tecnico_id | Técnico que lo montó. |
| `creado_en` | timestamptz |  | sí |  | Cuándo se montó. |
| `actualizado_en` | timestamptz |  |  |  | Último cambio. |

### proyecto_tecnicos

Técnicos asignados a cada proyecto.

| Columna | Tipo | Llave | Obligatoria | Valores / referencia | Descripción |
|---|---|---|---|---|---|
| `proyecto_id` | text | PK FK | sí | → proyectos.proyecto_id | Proyecto. |
| `tecnico_id` | text | PK FK | sí | → tecnicos.tecnico_id | Técnico. |
| `rol` | text |  | sí | responsable, apoyo | Responsable o apoyo. |

### requerimientos

Pedidos de material de una obra.

| Columna | Tipo | Llave | Obligatoria | Valores / referencia | Descripción |
|---|---|---|---|---|---|
| `req_id` | text | PK | sí |  | Código (R-2026-0061). |
| `proyecto_id` | text |  FK | sí | → proyectos.proyecto_id | Proyecto. |
| `estado` | text |  | sí | por_aprobar, devuelto, aprobado, despachado, incompleto, recibido | Estado del pedido. |
| `es_adicional` | boolean |  | sí |  | Pedido después del primero de la obra. |
| `urgente` | boolean |  | sí |  | Marcado como urgente por el técnico. |
| `nota_tecnico` | text |  |  |  | Nota del técnico para el ingeniero. |
| `nota_devolucion` | text |  |  |  | Qué debe corregir (si el ingeniero lo devolvió). |
| `pedido_por` | text |  FK | sí | → tecnicos.tecnico_id | Técnico que lo pidió. |
| `creado_en` | timestamptz |  | sí |  | Cuándo se pidió. |
| `aprobado_por` | text |  FK |  | → usuarios.usuario_id | Ingeniero que aprobó. |
| `aprobado_en` | timestamptz |  |  |  | Cuándo se aprobó. |

### cotizaciones

Cotizaciones de almacén (mínimo 2 por pedido).

| Columna | Tipo | Llave | Obligatoria | Valores / referencia | Descripción |
|---|---|---|---|---|---|
| `cotizacion_id` | text | PK | sí |  | Código: req_id + C + n (R-2026-0058-C1). |
| `req_id` | text |  FK | sí | → requerimientos.req_id | Pedido. |
| `proveedor_id` | text |  FK | sí | → proveedores.proveedor_id | Proveedor. |
| `valor` | numeric(14,2) |  | sí |  | Valor total cotizado en COP. |
| `registrada_en` | timestamptz |  | sí |  | Cuándo se registró. |
| `elegida` | boolean |  | sí |  | La que se compró. |

Regla: `CHECK (valor > 0)`

### despachos

Salidas de material hacia la obra.

| Columna | Tipo | Llave | Obligatoria | Valores / referencia | Descripción |
|---|---|---|---|---|---|
| `despacho_id` | text | PK | sí |  | Código: req_id + D + n. |
| `req_id` | text |  FK | sí | → requerimientos.req_id | Pedido. |
| `tipo` | text |  | sí | completo, faltantes | Despacho del pedido o de lo que faltó. |
| `despachado_en` | timestamptz |  | sí |  | Cuándo salió. |
| `despachado_por` | text |  FK |  | → usuarios.usuario_id | Quién despachó. |

### recepciones

Confirmaciones del técnico de lo que llegó a obra.

| Columna | Tipo | Llave | Obligatoria | Valores / referencia | Descripción |
|---|---|---|---|---|---|
| `recepcion_id` | text | PK | sí |  | Código: req_id + RC + n. |
| `req_id` | text |  FK | sí | → requerimientos.req_id | Pedido. |
| `despacho_id` | text |  FK |  | → despachos.despacho_id | Despacho que se recibe. |
| `recibido_en` | timestamptz |  | sí |  | Cuándo confirmó. |
| `recibido_por` | text |  FK |  | → tecnicos.tecnico_id | Técnico. |
| `completo` | boolean |  | sí |  | Llegó todo. |
| `nota` | text |  |  |  | Nota para almacén. |

### items_nuevos

Materiales que el técnico pidió y no estaban en el catálogo (almacén los valida).

| Columna | Tipo | Llave | Obligatoria | Valores / referencia | Descripción |
|---|---|---|---|---|---|
| `item_nuevo_id` | text | PK | sí |  | Código (N-001). |
| `nombre_escrito` | text |  | sí |  | Como lo escribió el técnico. |
| `unidad` | text |  | sí |  | Unidad. |
| `pedido_por` | text |  FK |  | → tecnicos.tecnico_id | Técnico. |
| `proyecto_id` | text |  FK |  | → proyectos.proyecto_id | Proyecto donde se pidió. |
| `creado_en` | timestamptz |  | sí |  | Cuándo. |
| `estado` | text |  | sí | provisional, validado, fusionado | Provisional, validado (nuevo en catálogo) o fusionado (era uno existente). |
| `material_parecido_id` | text |  FK |  | → materiales.material_id | Material del catálogo más parecido. |
| `material_destino_id` | text |  FK |  | → materiales.material_id | Material en que quedó. |
| `revisado_en` | timestamptz |  |  |  | Cuándo lo revisó almacén. |

### requerimiento_items

Materiales de cada pedido: lo que pidió el técnico y lo que aprobó el ingeniero.

| Columna | Tipo | Llave | Obligatoria | Valores / referencia | Descripción |
|---|---|---|---|---|---|
| `req_item_id` | text | PK | sí |  | Código: req_id + material (R-2026-0061-E01). |
| `req_id` | text |  FK | sí | → requerimientos.req_id | Pedido. |
| `material_id` | text |  FK |  | → materiales.material_id | Material del catálogo (o vacío si es ítem nuevo). |
| `item_nuevo_id` | text |  FK |  | → items_nuevos.item_nuevo_id | Ítem que no estaba en el catálogo. |
| `cantidad_pedida` | numeric(12,2) |  | sí |  | Lo que pidió el técnico (0 = lo agregó el ingeniero). |
| `cantidad_aprobada` | numeric(12,2) |  |  |  | Lo que aprobó el ingeniero (vacío = sin aprobar; 0 = lo quitó). |

Regla: `CHECK (material_id IS NOT NULL OR item_nuevo_id IS NOT NULL)`

### recepcion_faltantes

Lo que no llegó en una recepción incompleta.

| Columna | Tipo | Llave | Obligatoria | Valores / referencia | Descripción |
|---|---|---|---|---|---|
| `recepcion_id` | text | PK FK | sí | → recepciones.recepcion_id | Recepción. |
| `req_item_id` | text | PK FK | sí | → requerimiento_items.req_item_id | Ítem del pedido. |
| `cantidad_faltante` | numeric(12,2) |  | sí |  | Cuánto faltó. |

Regla: `CHECK (cantidad_faltante > 0)`

### visitas

Reportes de avance desde Campo.

| Columna | Tipo | Llave | Obligatoria | Valores / referencia | Descripción |
|---|---|---|---|---|---|
| `visita_id` | text | PK | sí |  | Código (V-0101). |
| `proyecto_id` | text |  FK | sí | → proyectos.proyecto_id | Proyecto. |
| `tecnico_id` | text |  FK | sí | → tecnicos.tecnico_id | Técnico. |
| `fecha` | timestamptz |  | sí |  | Cuándo se reportó. |
| `avance_pct` | integer |  | sí |  | Avance de la obra (0–100). |
| `nota` | text |  |  |  | Qué se hizo. |
| `pendientes` | text |  |  |  | Pendientes y próximos pasos. |
| `novedades` | text |  |  |  | Novedades o problemas encontrados. |

Regla: `CHECK (avance_pct BETWEEN 0 AND 100)`

### cierres

Cierre de obra enviado por el técnico y revisado por coordinación.

| Columna | Tipo | Llave | Obligatoria | Valores / referencia | Descripción |
|---|---|---|---|---|---|
| `cierre_id` | text | PK | sí |  | Igual al proyecto (un cierre por obra). |
| `proyecto_id` | text |  FK | sí | → proyectos.proyecto_id | Proyecto. |
| `tecnico_id` | text |  FK | sí | → tecnicos.tecnico_id | Técnico. |
| `enviado_en` | timestamptz |  | sí |  | Cuándo lo envió. |
| `estado` | text |  | sí | por_revisar, devuelto, cerrado | Estado. |
| `recibe_nombre` | text |  | sí |  | Quién recibe la obra. |
| `recibe_cargo` | text |  |  |  | Cargo de quien recibe. |
| `observaciones` | text |  |  |  | Observaciones del técnico. |
| `nota_devolucion` | text |  |  |  | Qué debe corregir (si coordinación lo devolvió). |
| `revisado_en` | timestamptz |  |  |  | Cuándo lo revisó coordinación. |

### cierre_checklist

Respuesta a cada punto del chequeo en un cierre.

| Columna | Tipo | Llave | Obligatoria | Valores / referencia | Descripción |
|---|---|---|---|---|---|
| `cierre_id` | text | PK FK | sí | → cierres.cierre_id | Cierre. |
| `item_id` | text | PK FK | sí | → checklist_items.item_id | Punto del chequeo. |
| `cumple` | boolean |  | sí |  | Marcado. |

### cierre_breakers

Breakers identificados en el cierre.

| Columna | Tipo | Llave | Obligatoria | Valores / referencia | Descripción |
|---|---|---|---|---|---|
| `breaker_id` | text | PK | sí |  | Código: cierre + B + n. |
| `cierre_id` | text |  FK | sí | → cierres.cierre_id | Cierre. |
| `numero` | text |  | sí |  | Número o rango del breaker. |
| `alimenta` | text |  |  |  | Qué alimenta. |

### evidencias

Fotos, informes de visita y firmas: el archivo queda en la carpeta del proyecto dentro de "Evidencias de obra".

| Columna | Tipo | Llave | Obligatoria | Valores / referencia | Descripción |
|---|---|---|---|---|---|
| `evidencia_id` | text | PK | sí |  | Código: visita o cierre + F/FIRMA + n. |
| `tipo` | text |  | sí | foto_visita, informe_visita, foto_cierre, firma | Qué es (fotos, informe de visita en PDF o firma). |
| `proyecto_id` | text |  FK | sí | → proyectos.proyecto_id | Proyecto. |
| `visita_id` | text |  FK |  | → visitas.visita_id | Visita (si es foto de visita). |
| `cierre_id` | text |  FK |  | → cierres.cierre_id | Cierre (si es foto de cierre o firma). |
| `nombre_archivo` | text |  | sí |  | Ruta del archivo dentro de "Evidencias de obra": carpeta del proyecto / archivo. |
| `archivo_id` | text |  |  |  | Id del archivo en OneDrive (lo llena la app). |
| `url` | text |  |  |  | Enlace para abrirlo. |
| `subido_en` | timestamptz |  | sí |  | Cuándo se subió. |

Regla: `CHECK ((tipo IN ('foto_visita','informe_visita') AND visita_id IS NOT NULL) OR (tipo IN ('foto_cierre','firma') AND cierre_id IS NOT NULL))`

### eventos

Bitácora: quién hizo qué y cuándo (no se edita).

| Columna | Tipo | Llave | Obligatoria | Valores / referencia | Descripción |
|---|---|---|---|---|---|
| `evento_id` | text | PK | sí |  | Código: entidad + E + n. |
| `entidad` | text |  | sí | proyecto, requerimiento, cierre, item_nuevo | Sobre qué. |
| `entidad_id` | text |  | sí |  | Código del proyecto, pedido, cierre o ítem. |
| `accion` | text |  | sí |  | Qué pasó. |
| `actor` | text |  | sí |  | Quién (nombre o rol). |
| `ocurrido_en` | timestamptz |  | sí |  | Cuándo. |

### historial_obras

Obras pasadas que sirven para comparar pedidos nuevos.

| Columna | Tipo | Llave | Obligatoria | Valores / referencia | Descripción |
|---|---|---|---|---|---|
| `obra_id` | text | PK | sí |  | Código (H-2025-01). |
| `nombre` | text |  | sí |  | Nombre. |
| `cliente_nombre` | text |  |  |  | Cliente (texto). |
| `tipo_id` | text |  FK | sí | → tipos_trabajo.tipo_id | Tipo de trabajo. |
| `tamano` | numeric(10,2) |  | sí |  | Tamaño. |
| `mes` | text |  |  |  | Mes (AAAA-MM). |

### historial_items

Materiales usados en cada obra pasada.

| Columna | Tipo | Llave | Obligatoria | Valores / referencia | Descripción |
|---|---|---|---|---|---|
| `obra_id` | text | PK FK | sí | → historial_obras.obra_id | Obra. |
| `material_id` | text | PK FK | sí | → materiales.material_id | Material. |
| `fue_adicional` | boolean | PK | sí |  | Se pidió después, como adicional. |
| `cantidad` | numeric(12,2) |  | sí |  | Cantidad. |

## Vistas (en SQL)

- `v_requerimientos`: estado de cada pedido con valor estimado y cotizaciones.
- `v_ajustes_ingeniero`: lo que cambió el ingeniero frente a lo pedido.
- `v_carga_tecnico`: obras activas y último reporte por técnico.
- `v_obras_sin_reporte`: días sin reporte de cada obra en ejecución.

## Decisiones

- **Códigos de negocio como llave** (P-2026-021, R-2026-0061, T01): son los que la gente ve y usa en WhatsApp; Excel no tiene autonumérico.
- **Llaves de detalle derivadas** (R-2026-0061-E01, R-2026-0058-C1): se arman con el código del padre, así la app puede escribir sin consultar un contador.
- **Lo pedido y lo aprobado en la misma fila** (`cantidad_pedida`, `cantidad_aprobada`): los ajustes del ingeniero salen de comparar las dos, sin texto suelto.
- **Nada se borra:** quitar un material = cantidad 0; la bitácora (`eventos`) solo crece.
- **Fotos fuera de las celdas:** Excel admite máx. 32.767 caracteres por celda; las imágenes van como archivos y la tabla guarda el nombre.
- **Fechas como texto ISO con zona** (2026-12-03T14:00:00-05:00): Excel no las cambia de formato y SQL las lee directo como `timestamptz`.
