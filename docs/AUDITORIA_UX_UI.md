# Auditoría UX/UI · Prototipo SODIA Campo y Oficina

**Fecha:** 3 de diciembre de 2026 · **Versión revisada:** `app/campo.html` y `app/oficina.html` (mismo código que el artefacto "SODIA Campo y Oficina").
**Cómo se hizo:** recorrido automático de 22 pantallas en Chromium (13 de Campo a 390 px de ancho, como un celular; 9 de Oficina a 1280, 768 y 390 px), en modo claro y oscuro; pruebas de accesibilidad con axe-core (WCAG 2.1 AA); medición de tamaños táctiles y de texto; revisión heurística pensando en dos usuarios: el técnico en obra (poca paciencia, sol, guantes, a veces sin señal) y el ingeniero que aprueba desde el celular (en la reunión del 27-nov Jacob se conectó desde el carro).
**Evidencia:** capturas en `docs/auditoria/` y resultados de axe en `docs/auditoria/axe_resultados.json`.

## Veredicto

La base es buena: no hubo errores de ejecución ni desbordes horizontales en ningún ancho, el flujo se entiende y cada obra dice qué le toca al técnico. **Antes del piloto de enero hay 6 arreglos de prioridad alta**: 4 en Campo (fotos, errores, recepción de material y espacio en pantalla) y 2 en la aprobación del ingeniero desde el celular. Además hay que corregir el contraste del verde de los botones.

| Prioridad | Campo | Oficina | Total |
|---|---|---|---|
| Alta | 4 | 2 | 6 |
| Media | 5 | 4 | 9 |
| Baja | 3 | 2 | 5 |

## Lo que ya funciona bien

- Cada obra muestra la siguiente acción en lenguaje claro ("Confirma que recibiste el material", "Corrige el requerimiento devuelto").
- La barra de avance del pedido (Pedido → Aprobado → Cotizado → En camino → Recibido) se entiende sin explicación.
- El estado "Sin señal · 1 en cola" es visible y el envío pendiente se marca "en cola".
- Las sugerencias del historial dicen por qué ("Está en 5 de 5 obras parecidas; en 3 se pidió después como adicional").
- La regla de 2 cotizaciones se explica en el botón deshabilitado en vez de fallar en silencio.
- Nada se sale de la pantalla a 390 px.

## Hallazgos de Campo (celular del técnico)

| # | Prioridad | Hallazgo | Evidencia | Arreglo propuesto |
|---|---|---|---|---|
| C1 | Alta | **Tomar fotos es la acción más importante y el control más pobre:** es el botón nativo del navegador ("Choose Files / No file chosen"), pequeño, sin icono y en el idioma del navegador. | `campo_cierre.png` | Botón grande "Tomar foto" con icono de cámara (etiqueta sobre el input oculto), contador "3 fotos", miniaturas grandes con opción de quitar. |
| C2 | Alta | **Los errores salen en un aviso flotante que desaparece**, de a uno, lejos del campo que falta. En el cierre hay 5 condiciones y el técnico las descubre una por una. | `campo_error_validacion.png` | Lista "Falta para enviar" junto al botón (fotos, chequeo, breakers, quién recibe, firma), campos marcados en rojo y salto al primero. |
| C3 | Alta | **La recepción es todo o nada.** "Sí, ya recibí el material" no permite decir que llegó incompleto ni deshacer un toque por error. En obra es común que falte algo. | `campo_devuelto_y_aviso.png` | Dos botones: "Recibí todo" y "Falta algo" (marcar ítems faltantes, que vuelven a almacén). Deshacer durante 10 segundos. |
| C4 | Alta | **El trabajo empieza a 345 px de la parte de arriba** (40 % de la pantalla): banda oscura de marca + aviso de muestra + encabezado verde. Debajo de la app aparece la explicación "Lo que ve el técnico" y los botones de simulación de señal. | `campo_obra.png` | En la versión de producción de Campo: solo el encabezado verde compacto (nombre, señal, salir). Quitar la explicación, los enlaces al Sheet y el simulador de señal. |
| C5 | Media | **El formulario de montaje mide 3.200 px** y el botón Enviar queda al final. | `campo_montar_proyecto.png` | Tres pasos (Datos de la visita → Materiales → Revisar y enviar) con barra inferior fija "Siguiente / Enviar". |
| C6 | Media | **Objetivos táctiles menores a 44 px:** casillas de materiales de 22 px (fuera de la etiqueta), "×" de quitar de 30 px, Salir/Volver/Simular de 36 px, "11 ítems" de 21 px. | axe/medición | Toda la fila del material tocable; mínimo 44 × 44 px en todo Campo. |
| C7 | Media | **Contraste insuficiente:** blanco sobre el verde SODIA #3D8E2A da 4,12:1 (botones principales, avatares, subtítulo); botones del encabezado verde 3,23:1; etiqueta "se suele olvidar" 4,44:1. WCAG AA pide 4,5:1. | axe | Usar #2F7A22 para botones y encabezado (5,35:1). Dejar el verde de marca para iconos y detalles. Ámbar de texto #8A4F00 (5,83:1). |
| C8 | Media | **Textos de 11–12 px** en los pasos del avance y en etiquetas de estado; difíciles de leer al sol. | medición | Mínimo 13 px en Oficina y 14 px en Campo. |
| C9 | Media | **Lenguaje de oficina en Campo:** el código "R-2026-0061" es lo más grande de la tarjeta y "Requerimientos" es palabra técnica. | `campo_obra.png` | Título "Pedido de material · 1 dic", código como dato secundario. Validar las palabras con los técnicos. |
| C10 | Baja | La firma no dice dónde ni cómo firmar. | `campo_cierre.png` | Texto de fondo "Firme aquí con el dedo" que desaparece al empezar. |
| C11 | Baja | El aviso flotante sale angosto (≈195 px, 4 líneas) en el celular. | `campo_devuelto_y_aviso.png` | Ancho completo menos márgenes, encima de la barra inferior. |
| C12 | Baja | Sin señal, la cola no dice cuánto falta subir. | — | "2 envíos y 3 fotos por subir (1,2 MB)". |

## Hallazgos de Oficina

| # | Prioridad | Hallazgo | Evidencia | Arreglo propuesto |
|---|---|---|---|---|
| O1 | Alta | **Aprobar desde el celular no funciona bien:** la tabla de materiales se corta (precio y subtotal quedan fuera), los botones Aplicar/Descartar se salen del panel y el menú de roles se corta sin pista de que hay más. | `oficina_ingeniero_celular.png` | Vista móvil de aprobación en tarjetas (material, cantidad con − / +, precio), sugerencias apiladas y barra fija Aprobar / Devolver. |
| O2 | Alta | **Aprobar y Devolver quedan al final** de un detalle de ~1.700 px; en escritorio hay que bajar toda la tabla para decidir. | `oficina_ingeniero_escritorio.png` | Barra de acciones fija con total estimado y número de ajustes. |
| O3 | Media | Al aplicar una sugerencia no se ve qué fila cambió. | — | Marcar filas agregadas o ajustadas ("80 → 110 m") hasta aprobar. |
| O4 | Media | El enlace "Avisar por WhatsApp" vive en un aviso que se cierra a los 9 segundos y se pierde. | — | Botón "Avisar al técnico" que queda en el detalle después de aprobar, devolver o despachar. |
| O5 | Media | El valor de la cotización se escribe sin formato (10100000). | `oficina_almacen.png` | Separador de miles al escribir; proveedor desde una lista. |
| O6 | Media | **Modo oscuro:** botones azules con texto blanco a 2,31:1 (Exportar, Sincronizar, filtros del catálogo). | axe | Texto oscuro #0B1F33 sobre el azul claro (7,2:1) o azul #11539C con blanco (7,66:1). |
| O7 | Baja | En almacén, la columna "Recibidos" compite con las columnas de trabajo y las tarjetas repiten mucho texto. | `oficina_almacen.png` | "Recibidos" plegada; tarjetas más cortas (código, obra, valor, cotizaciones). |
| O8 | Baja | Detalles de accesibilidad estructural: encabezado vacío en la columna "quitar", aviso superior fuera de regiones, salto de títulos h2 → h4 en almacén. | axe | Etiqueta oculta "Quitar", envolver el aviso en `<aside>`, usar h3. |

## Transversal

- **Fuentes sin conexión:** Teko y Rubik se cargan de Google Fonts. Sin señal, el técnico ve la fuente del sistema (funciona, pero cambia el aspecto). En GitHub Pages hay que servir las fuentes desde el mismo sitio para que el modo sin señal sea completo.
- **Nombres por confirmar con SODIA:** "Montaje de proyecto", "Requerimiento", "Coordinación SGI".

## Orden recomendado

1. **Antes del piloto (enero):** C1, C2, C3, C4, O1, O2, y el cambio de colores de C7 y O6.
2. **Durante el piloto:** C5, C6, C8, C9, O3, O4, O5, más lo que digan los técnicos.
3. **Después:** C10, C11, C12, O7, O8.

Se recomienda repetir esta revisión con 2 técnicos reales en obra (10 minutos cada uno, cronometrando el montaje de un pedido), que además da el dato de tiempo para los indicadores del contrato.
