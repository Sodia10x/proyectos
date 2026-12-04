# Guía: conectar SODIA con OneDrive (piloto en la cuenta de 10X)

**Quién la hace:** Sebastián (sebastian.jessie@10xthinking.com.co), una sola vez. Toma unos 30–40 minutos.
**Resultado:** campo.html y oficina.html guardan en un Excel de tu OneDrive, y las fotos y firmas en una carpeta. El equipo de SODIA entra con su propio correo como invitado.
**Después:** para pasarlo a SODIA se repiten los pasos 1–4 en su Microsoft 365 y se cambia `app/config.js`. El código no cambia.

---

## Paso 1 · Registrar la app en Azure (Entra ID) · 10 min

1. Entra a **portal.azure.com** con tu cuenta de 10X → busca **Microsoft Entra ID** → **Registros de aplicaciones** → **Nuevo registro**.
2. Llena el formulario:
   - Nombre: `SODIA Campo y Oficina (pruebas)`.
   - Tipos de cuenta: **Solo las cuentas de este directorio organizativo (solo 10X – inquilino único)**.
   - URI de redirección: plataforma **Aplicación de página única (SPA)**, con la dirección `https://sodia10x.github.io/proyectos/campo.html`.
3. Clic en **Registrar**. En **Información general** copia estos dos datos:
   - **Id. de aplicación (cliente)**;
   - **Id. de directorio (inquilino)**.
4. Ve a **Autenticación**. En la sección *Aplicación de página única* agrega estas dos URI más y guarda:
   - `https://sodia10x.github.io/proyectos/oficina.html`
   - `https://sodia10x.github.io/proyectos/configurar.html`
5. Ve a **Permisos de API** → **Agregar un permiso** → **Microsoft Graph** → **Permisos delegados**. Marca:
   - `User.Read` (ya viene marcado);
   - `Files.ReadWrite.All`;
   - `offline_access`.
6. Clic en **Conceder consentimiento de administrador para 10X** y confirma. Así ni tú ni los invitados verán la pantalla de permisos.
   - Si ese botón no está activo, no eres administrador del inquilino: pídeselo a quien lo sea.

> No se crea ningún secreto ni certificado: la app es de página única y usa el inicio de sesión de Microsoft (PKCE).

## Paso 2 · La carpeta en OneDrive · ya está hecho

En tu OneDrive (10X Consultores), la carpeta **`SODIA - Pruebas`** ya tiene todo lo que necesita la app:

- **`SODIA_BaseDatos.xlsx`**: la base de datos. Son 26 tablas, una por hoja, con el mismo nombre y las mismas columnas que `Modelo de datos/schema.sql`. Trae el catálogo (304 referencias), los kits, los tipos de trabajo, los 4 técnicos, el historial y 8 proyectos de ejemplo.
- **`Evidencias de obra/`**: aquí caen las fotos y las firmas. Ya trae las fotos de ejemplo.
- **`Modelo de datos/`**: `schema.sql`, `seed.sql` y `MODELO_DATOS.md`, con el diccionario y el diagrama, para cuando se pase a SQL.

No cambies los nombres de las hojas, las tablas o las columnas. Los encabezados tienen colores: **dorado** es la llave, **azul** es una referencia a otra tabla y **verde** es un dato.

## Paso 3 · Sacar los datos de conexión · 5 min

1. Abre `https://sodia10x.github.io/proyectos/configurar.html`.
2. Pega el Id. de aplicación y el Id. de inquilino → **Entrar con Microsoft**.
3. **Buscar en mi OneDrive** → elige **SODIA_BaseDatos.xlsx** y la carpeta **Evidencias de obra**. La página revisa que estén las 26 tablas.
4. Copia el bloque que aparece al final.

## Paso 4 · Pegarlo en GitHub · 3 min

1. En GitHub abre el repositorio **Sodia10x/proyectos**, luego el archivo **`app/config.js`** y clic en el **lápiz (Editar)**.
2. Borra todo, pega el bloque y haz clic en **Commit changes**.
3. Espera 1–2 minutos a que termine la acción (pestaña **Actions** en verde).
4. Prueba:
   - Abre `oficina.html` → **Entrar con Microsoft**. Debes ver los proyectos de ejemplo del Excel.
   - Abre `campo.html` en tu celular → entra → elige un técnico de la lista (se recuerda).

## Paso 5 · Invitar al equipo de SODIA · 10 min

Por cada persona de SODIA que vaya a probar:

1. **Entra ID → Usuarios → Nuevo usuario → Invitar usuario externo** → su correo (por ejemplo `jacobo@…`). No necesita licencia de 10X.
2. En OneDrive, comparte la carpeta **SODIA - Pruebas** con ese correo, con permiso **Puede editar**.
3. Si es técnico, escribe su correo en la hoja **tecnicos** del Excel (columna *correo*). Así la app lo reconoce sola al entrar. Si es de oficina, agrégalo en la hoja **usuarios** con su rol.
4. Mándale los enlaces:
   - Técnicos: `https://sodia10x.github.io/proyectos/campo.html`, y que en el celular elija *Agregar a pantalla de inicio*.
   - Oficina: `https://sodia10x.github.io/proyectos/oficina.html`.

   La primera vez Microsoft le manda un código a su correo para entrar.

> Si al compartir OneDrive dice que no se permite compartir con externos: **Centro de administración de SharePoint → Directivas → Uso compartido** → para OneDrive permitir *Invitados nuevos y existentes* (o *Invitados existentes*, si ya los invitaste en el paso 5.1).

---

## Cómo queda funcionando

| Qué | Dónde queda |
|---|---|
| Proyectos, pedidos, ítems de cada pedido, cotizaciones, despachos, recepciones y faltantes, visitas, cierres, chequeo, breakers e ítems nuevos | Una tabla por cada cosa, relacionadas por códigos (ver `MODELO_DATOS.md`). Ejemplo: el pedido R-2026-0061 está en *requerimientos*, y sus materiales en *requerimiento_items*, con lo pedido y lo aprobado. |
| Catálogo, kits, tipos de trabajo, técnicos, usuarios, proveedores, chequeo, historial | Tablas que SODIA edita a mano. La app las recarga cada 10 minutos o con **Actualizar**. |
| Bitácora | La tabla *eventos* registra quién hizo qué y cuándo. No se edita. |
| Fotos de visitas y cierres, firmas | Archivos en *Evidencias de obra*. La tabla *evidencias* guarda el nombre de cada archivo. |
| Sin señal | Campo guarda en el celular y envía solo cuando vuelve la conexión. |
| Actualización entre personas | Cada 30 segundos, y al volver a la pestaña. |

## Límites conocidos del piloto (aceptables para pruebas)

- **Pedidos al mismo tiempo:** si dos técnicos montan un pedido en el mismo minuto, pueden quedar con el mismo número (R-2026-00xx). Se corrige a mano en el Excel. Antes de producción se cambia a números por técnico.
- **No borrar filas mientras alguien envía:** se puede borrar en el Excel, pero mejor fuera de horas de prueba.
- **Fotos:** la app las reduce a 1280 px antes de subirlas. Sin señal, quedan en el celular hasta que vuelva la conexión. Si se acumulan muchas, el navegador puede pedir espacio.
- **Excel abierto:** se puede tener el Excel abierto en el navegador mientras la app escribe. Evitar dejarlo abierto con cambios sin guardar en Excel de escritorio.

## Migración a SODIA (cuando aprueben)

1. SODIA hace los pasos 1 y 2 en su Microsoft 365. Su administrador registra la app en su inquilino.
2. Se copia el Excel con los datos de las pruebas, o se carga directo en una base SQL con `schema.sql`. Cada hoja es una tabla con las mismas columnas.
3. Se corre `configurar.html` con los Id. de SODIA y se reemplaza `app/config.js`.
4. Se agregan las URI de redirección si cambia la dirección, por ejemplo con un dominio propio.
