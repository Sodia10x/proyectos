# Guía para agentes de código

Proyecto: prototipo de control de proyectos para SODIA (ver `README.md`). Interfaz y textos en **español de Colombia**.

## Reglas de trabajo

- Edita `src/` y `datos/`, nunca `app/` a mano: `app/` se regenera con `python src/build.py`.
- `src/js1.js`, `jsG.js`, `js2.js`, `js3.js`, `js4.js` se concatenan en ese orden dentro de un solo bloque `{ … }`: no hay módulos. js1 (datos, almacén, reglas), jsG (OneDrive/Excel con Microsoft Graph: adaptador `GDB` con la misma forma que la base del artefacto), js2 (Campo), js3 (Oficina), js4 (pintar, acciones, arranque).
- Modo OneDrive solo si `FIJA` y `window.SODIA_CONFIG.clientId` (app/config.js). El Excel es el modelo relacional de `datos/sql/schema.sql` (26 tablas, mismos nombres y columnas; se genera con `datos/generadores/modelo_datos.py`). `jsG.js` arma los registros de la app desde las tablas (`armarRapido`, `armarConfig`) y los descompone en filas al guardar (`filasDe` → `aplicar`: agrega o actualiza por llave, nunca borra). Si cambias el modelo, cambia los dos lados. Imágenes nunca en celdas: van como archivos y la tabla `evidencias` guarda el nombre.
- Marcadores que reemplaza el build: `/*BASE*/null`, `/*SEED*/null`, `/*LOGO*/''`, `/*FIJA*/null` (`'campo'`, `'oficina'` o `null` para la versión con las dos partes).
- Todo valor que venga de datos se escapa con `esc()` antes de entrar en HTML.
- La capa de datos pasa por `escribir(col,id,data,'set'|'update')` y `get(col)` (que suma la cola sin señal). Las fotos/firmas se suben en `vaciarCola` (`subirAdjuntosGraph`) antes de escribir el registro.
- Colores de marca: verde #57B33E / #78B436 (logo), botones #2F7A22, azul #11539C, oscuro #1F242C. Fuentes Teko (títulos) y Rubik (texto).
- Accesibilidad: objetivos táctiles de 44 px, texto mínimo 13 px (14 px en Campo), contraste AA.

## Prioridades abiertas

1. Piloto con OneDrive (`docs/GUIA_CONEXION_ONEDRIVE.md`) y ajustes que salgan de las pruebas.
2. Números de pedido sin choque entre técnicos (hoy son consecutivos calculados en el celular).
3. Migración al Microsoft 365 de SODIA.

## Verificación

Después de cambiar algo: `python src/build.py`, abrir `app/campo.html` y `app/oficina.html` a 390 px y 1280 px (en modo muestra y con un Graph simulado), y recorrer: montar proyecto → aprobar → cotizar 2 veces y despachar → recibir → cerrar obra → cerrar en coordinación.
