# SODIA · Control de proyectos (prototipo)

Prototipo del Consultorio Intermedio CCB Barranquilla (Potencia 2) para **Soluciones de Ingeniería Aplicada S.A.S. (SODIA)**, hecho por 10X Thinking. Todos los datos son de ejemplo.

Dos partes separadas:

- **Campo** (`app/campo.html`): app web para el celular del técnico. Monta el proyecto en la visita con lista de materiales sugerida, revisa contra obras parecidas antes de enviar, confirma que recibió el material, reporta visitas con fotos y cierra la obra (chequeo, breakers, quién recibe y firma). Funciona sin señal con una cola.
- **Oficina** (`app/oficina.html`): ingeniero (aprueba con sugerencias del historial), almacén y compras (mínimo 2 cotizaciones, despacho), coordinación SGI (revisa cierres y obras sin reporte), gerencia (etapas, carga por técnico, actividad) y catálogo (ítems nuevos y anti-duplicados).

Flujo: técnico monta el proyecto → revisión con el historial → ingeniero ajusta y aprueba → almacén cotiza, compra y despacha → técnico recibe, instala y cierra → coordinación revisa y cierra.

## Estructura

```
app/        páginas listas para publicar (las publica .github/workflows/pages.yml): index.html, campo.html, oficina.html,
            prototipo-claude.html (las dos partes juntas, para el artefacto de Claude)
src/        código fuente: head.html (estilos y marcado), js1–js4.js (datos, Campo, Oficina, acciones),
            landing.html (portada), logo.b64, build.py
datos/      base.json (catálogo de 304 referencias, kits por tipo, tipos, historial), seed.json (proyectos de ejemplo),
            SODIA_Base_Proyectos.xlsx (base con hojas CAMPO / OFICINA / CONFIG / HISTORIAL),
            SODIA_catalogo_y_kits.xlsx (plantilla para el ingeniero), generadores/ (scripts que los crean)
docs/       AUDITORIA_UX_UI.md (+ capturas), PLAN_DESPLIEGUE_GITHUB_ONEDRIVE.md
```

## Cómo armar las páginas

```
python src/build.py
```

Lee `src/` y `datos/` y escribe `app/`. Para regenerar los datos de ejemplo: `cd datos && python generadores/gen.py && python generadores/seed.py && python generadores/xlsx.py` (requiere `openpyxl` y `Pillow`).

## Cómo probar

Abrir `app/index.html` en el navegador. PIN de prueba de los técnicos: **1234**. En esta versión cada página usa su propia copia de los datos de ejemplo y no guarda al recargar; la conexión real va con OneDrive (ver `docs/PLAN_DESPLIEGUE_GITHUB_ONEDRIVE.md`).

## Versiones en línea (cuenta de 10X)

- Artefacto de Claude con las dos partes compartiendo datos: https://claude.ai/artifact/Pzb3P97u7Pu5LYywpsLYaK
- Carpeta de Google Drive con el Sheet base: https://drive.google.com/drive/folders/1brtZGPXcnGxO4TNLJZVDALAb2kvl2fT7

## Estado (3-dic-2026)

- Prototipo funcional con datos de ejemplo, revisado en pruebas automáticas sin errores.
- Auditoría UX/UI hecha: 6 arreglos de prioridad alta antes del piloto (ver `docs/AUDITORIA_UX_UI.md`).
- Pendiente: conexión con OneDrive (Microsoft Graph + registro de la app en Azure por parte de SODIA), modo sin señal real (service worker), piloto en enero de 2027.
