# SODIA · Control de proyectos (prototipo)

Prototipo del Consultorio Intermedio CCB Barranquilla (Potencia 2) para **Soluciones de Ingeniería Aplicada S.A.S. (SODIA)**, hecho por 10X Thinking. Todos los datos son de ejemplo.

Dos partes separadas:

- **Campo** (`app/campo.html`): app web para el celular del técnico. Monta el proyecto en la visita con lista de materiales sugerida, revisa contra obras parecidas antes de enviar, confirma que recibió el material, reporta visitas con fotos y cierra la obra (chequeo, breakers, quién recibe y firma). Funciona sin señal con una cola.
- **Oficina** (`app/oficina.html`): ingeniero (aprueba con sugerencias del historial), almacén y compras (mínimo 2 cotizaciones, despacho), coordinación SGI (revisa cierres y obras sin reporte), gerencia (etapas, carga por técnico, actividad) y catálogo (ítems nuevos y anti-duplicados).

Flujo: técnico monta el proyecto → revisión con el historial → ingeniero ajusta y aprueba → almacén cotiza, compra y despacha → técnico recibe, instala y cierra → coordinación revisa y cierra.

## Estructura

```
app/        lo que se publica (lo arma y publica .github/workflows/pages.yml):
            index.html (portada), campo.html (app del técnico, instalable), oficina.html, configurar.html,
            config.js (conexión con OneDrive; vacío = muestra), sw.js + manifest.webmanifest + íconos (PWA),
            vendor/msal-browser.min.js (inicio de sesión de Microsoft), prototipo-claude.html (artefacto de Claude)
src/        código: head.html (estilos), js1.js (datos y reglas), jsG.js (OneDrive / Excel vía Microsoft Graph),
            js2.js (Campo), js3.js (Oficina), js4.js (acciones y arranque), landing.html, pwa/ (configurar, sw, íconos),
            vendor/, build.py
datos/      SODIA_BaseDatos.xlsx (la base para OneDrive: 26 tablas = sql/schema.sql), sql/ (schema.sql, seed.sql),
            ejemplo_evidencias/ (fotos de ejemplo), base.json, seed.json, generadores/modelo_datos.py (genera todo lo anterior),
            SODIA_Base_Proyectos.xlsx (versión Google Sheets del prototipo)
docs/       MODELO_DATOS.md (diccionario y diagrama), GUIA_CONEXION_ONEDRIVE.md (paso a paso), AUDITORIA_UX_UI.md, PLAN_DESPLIEGUE_GITHUB_ONEDRIVE.md
```

## Cómo armar las páginas

```
python src/build.py
```

Lee `src/` y `datos/` y escribe `app/` (no pisa `app/config.js` si ya existe). El modelo de datos (SQL + Excel + diccionario): `cd datos && python generadores/modelo_datos.py`. Para regenerar los datos de ejemplo: `cd datos && python generadores/gen.py && python generadores/seed.py && python generadores/xlsx.py` (requiere `openpyxl` y `Pillow`).

## Cómo probar

- **Sin conexión (muestra):** con `app/config.js` vacío, campo.html y oficina.html usan datos de ejemplo y no guardan. PIN de los técnicos: **1234**.
- **Con OneDrive:** seguir `docs/GUIA_CONEXION_ONEDRIVE.md`. Se entra con cuenta Microsoft (los de SODIA como invitados), los datos quedan en el Excel y las fotos en la carpeta *Evidencias de obra*.

## Versiones en línea (cuenta de 10X)

- Artefacto de Claude con las dos partes compartiendo datos: https://claude.ai/artifact/Pzb3P97u7Pu5LYywpsLYaK
- Carpeta de Google Drive con el Sheet base: https://drive.google.com/drive/folders/1brtZGPXcnGxO4TNLJZVDALAb2kvl2fT7

## Estado (4-dic-2026)

- Campo rehecho como app web real: pantalla completa, menú inferior (Obras / Nuevo / Pendientes), barra fija con Cancelar y Enviar, lista "Falta para enviar", botones grandes de foto, "Recibí todo" con Deshacer y "Falta algo" (recepción parcial → almacén despacha lo que faltó). Instalable en el celular y abre sin señal.
- Oficina: barra fija de Aprobar/Devolver con el total, marcas de lo que cambió el ingeniero, tablas que se leen bien en el celular.
- Modelo de datos relacional de 26 tablas: `datos/sql/schema.sql` (probado en PostgreSQL 16 con los datos de ejemplo) y el mismo modelo en `SODIA_BaseDatos.xlsx`, que ya está en OneDrive (carpeta *SODIA - Pruebas*). La app lee y escribe en esas tablas.
- Conexión con OneDrive lista (inicio de sesión Microsoft, Excel con tablas, fotos a la carpeta, cola sin señal). Falta: registro en Azure y config.js (guía en docs/).
- Pendiente: piloto con el equipo de SODIA y migración a su Microsoft 365.
