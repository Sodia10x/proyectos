# Guía para agentes de código

Proyecto: prototipo de control de proyectos para SODIA (ver `README.md`). Interfaz y textos en **español de Colombia**.

## Reglas de trabajo

- Edita `src/` y `datos/`, nunca `app/` a mano: `app/` se regenera con `python src/build.py`.
- `src/js1.js` a `js4.js` se concatenan dentro de un solo bloque `{ … }`: no hay módulos ni dependencias. Orden: js1 (datos, almacén, reglas), js2 (Campo), js3 (Oficina), js4 (pintar, acciones, arranque).
- Marcadores que reemplaza el build: `/*BASE*/null`, `/*SEED*/null`, `/*LOGO*/''`, `/*FIJA*/null` (`'campo'`, `'oficina'` o `null` para la versión con las dos partes).
- Todo valor que venga de datos se escapa con `esc()` antes de entrar en HTML.
- La capa de datos pasa por `escribir(col,id,data,'set'|'update')` y `get(col)` (que suma la cola sin señal). Para OneDrive, reemplazar ahí el uso de `DB` por Microsoft Graph sin tocar las vistas.
- Colores de marca: verde #57B33E / #78B436 (logo), botones #2F7A22, azul #11539C, oscuro #1F242C. Fuentes Teko (títulos) y Rubik (texto).
- Accesibilidad: objetivos táctiles de 44 px, texto mínimo 13 px (14 px en Campo), contraste AA.

## Prioridades abiertas

1. Arreglos de prioridad alta de `docs/AUDITORIA_UX_UI.md` (C1–C4, O1–O2, colores C7/O6).
2. Conexión con OneDrive según `docs/PLAN_DESPLIEGUE_GITHUB_ONEDRIVE.md` (no subir secretos: la app de página única no usa secreto de cliente).
3. Service worker + manifiesto para Campo sin señal.

## Verificación

Después de cambiar algo: `python src/build.py`, abrir `app/campo.html` y `app/oficina.html` a 390 px y 1280 px, y recorrer: montar proyecto → aprobar → cotizar 2 veces y despachar → recibir → cerrar obra → cerrar en coordinación.
