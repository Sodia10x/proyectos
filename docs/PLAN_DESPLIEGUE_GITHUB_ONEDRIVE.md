> **Actualización 4-dic-2026:** la conexión ya está construida. El paso a paso vigente es `GUIA_CONEXION_ONEDRIVE.md` (piloto en el OneDrive de 10X; luego se migra a SODIA).

# Plan de despliegue: GitHub Pages + OneDrive (Microsoft 365 de SODIA)

## Arquitectura

- **GitHub Pages** publica `app/` (archivos estáticos: portada, Campo y Oficina). Sin servidor.
- **Inicio de sesión** con la cuenta Microsoft 365 de SODIA (MSAL.js, flujo de código con PKCE, sin secreto).
- **OneDrive** guarda los datos: un Excel base con tablas (CAMPO, OFICINA, CONFIG, HISTORIAL) y la carpeta de fotos. Lectura y escritura con Microsoft Graph.
- **Campo funciona sin señal** como app web instalable (service worker + cola local); envía todo al volver la conexión.

## Pasos del administrador de Microsoft 365 de SODIA (≈10 min)

1. Entrar a portal.azure.com con la cuenta administradora.
2. Microsoft Entra ID → Registros de aplicaciones → Nuevo registro.
   - Nombre: SODIA Control de Proyectos.
   - Tipos de cuenta: solo cuentas de este directorio organizativo.
   - URI de redirección: plataforma *Aplicación de página única (SPA)* con la dirección de GitHub Pages (por ejemplo `https://<cuenta>.github.io/<repo>/`). Para pruebas locales se puede agregar `http://localhost:8080/`.
3. Copiar **Id. de aplicación (cliente)** e **Id. de directorio (inquilino)**. No son secretos.
4. Permisos de API → Microsoft Graph → Permisos delegados: `User.Read`, `Files.ReadWrite.All`, `offline_access` → Conceder consentimiento de administrador.
5. No crear secreto de cliente.

## OneDrive

- Carpeta "SODIA Proyectos" en la OneDrive de una cuenta de la empresa (mejor una cuenta tipo proyectos@sodia.co que no dependa de una persona), con:
  - `Base_Proyectos.xlsx` (se genera desde `datos/`, con las hojas convertidas en tablas de Excel);
  - subcarpeta `Evidencias de obra`.
- Compartir la carpeta con permiso de edición a quienes usen la app.

## GitHub

- Cuenta u organización de SODIA, repositorio público (GitHub Free).
- Publicación automática con GitHub Actions (`.github/workflows/pages.yml`): en Settings → Pages → Source elegir **GitHub Actions**. Cada cambio que se sube a `main` arma las páginas con `src/build.py` y publica `app/` en uno o dos minutos. (Pages sin Actions solo publica desde la raíz o desde `docs/`, por eso se usa el flujo.)
- Ojo: los términos de GitHub Pages no lo permiten como hosting gratuito para operar un negocio en línea o un SaaS comercial; una herramienta interna es un punto gris. Alternativa sin cambios de código: Cloudflare Pages.

## Pendiente de decisión de SODIA

- Técnicos: ¿cada uno con cuenta @sodia.co (con licencia que incluya OneDrive) o una cuenta compartida "campo@sodia.co" + PIN?
- Nombre de los roles y de "requerimiento".
- ¿Una cotización por encima del valor de referencia vuelve al ingeniero? ¿Los urgentes se saltan la revisión?

## Trabajo técnico que falta

1. Capa de datos: reemplazar `db` del artefacto por Graph (leer tablas, agregar/actualizar filas, subir fotos a la carpeta).
2. MSAL.js para el ingreso y manejo de la sesión.
3. Service worker y manifiesto para instalar Campo y trabajar sin señal; fuentes servidas desde el sitio.
4. Arreglos de prioridad alta de `docs/AUDITORIA_UX_UI.md`.
5. Prueba con una obra real y medición de tiempos para los indicadores del contrato.
