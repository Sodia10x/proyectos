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

## Paso 2 · Preparar la carpeta en tu OneDrive · 5 min

1. En OneDrive crea la carpeta **`SODIA Proyectos (pruebas)`**.
2. Sube a esa carpeta el archivo **`datos/Base_Proyectos.xlsx`** de esta carpeta del proyecto.
   - El Excel ya trae las 10 tablas, el catálogo de 304 referencias, los kits, los tipos de trabajo, los 4 técnicos de ejemplo y el historial.
   - **No le cambies el nombre a las tablas ni a los encabezados.**
3. Dentro de esa carpeta crea la subcarpeta **`Evidencias de obra`**. Ahí caen las fotos y firmas.

## Paso 3 · Sacar los datos de conexión · 5 min

1. Abre `https://sodia10x.github.io/proyectos/configurar.html`.
2. Pega el Id. de aplicación y el Id. de inquilino → **Entrar con Microsoft**.
3. **Buscar en mi OneDrive** → elige **Base_Proyectos.xlsx** y la carpeta **Evidencias de obra**. La página revisa que estén las 10 tablas.
4. Copia el bloque que aparece al final.

## Paso 4 · Pegarlo en GitHub · 3 min

1. En GitHub abre el repositorio **Sodia10x/proyectos**, luego el archivo **`app/config.js`** y clic en el **lápiz (Editar)**.
2. Borra todo, pega el bloque y haz clic en **Commit changes**.
3. Espera 1–2 minutos a que termine la acción (pestaña **Actions** en verde).
4. Prueba:
   - Abre `oficina.html` → **Entrar con Microsoft** → como el Excel está vacío te ofrece **Cargar datos de ejemplo**. Si lo usas, quedan 8 proyectos de muestra en el Excel; luego puedes borrar esas filas.
   - Abre `campo.html` en tu celular → entra → elige un técnico de la lista (se recuerda).

## Paso 5 · Invitar al equipo de SODIA · 10 min

Por cada persona de SODIA que vaya a probar:

1. **Entra ID → Usuarios → Nuevo usuario → Invitar usuario externo** → su correo (por ejemplo `jacobo@…`). No necesita licencia de 10X.
2. En OneDrive, comparte la carpeta **SODIA Proyectos (pruebas)** con ese correo, con permiso **Puede editar**.
3. Si es técnico, escribe su correo en la hoja **Técnicos** del Excel (columna *Correo*), en la fila del técnico que le corresponde. Así la app lo reconoce sola al entrar.
4. Mándale los enlaces:
   - Técnicos: `https://sodia10x.github.io/proyectos/campo.html`, y que en el celular elija *Agregar a pantalla de inicio*.
   - Oficina: `https://sodia10x.github.io/proyectos/oficina.html`.

   La primera vez Microsoft le manda un código a su correo para entrar.

> Si al compartir OneDrive dice que no se permite compartir con externos: **Centro de administración de SharePoint → Directivas → Uso compartido** → para OneDrive permitir *Invitados nuevos y existentes* (o *Invitados existentes*, si ya los invitaste en el paso 5.1).

---

## Cómo queda funcionando

| Qué | Dónde queda |
|---|---|
| Proyectos, pedidos de material, visitas, cierres, ítems nuevos | Hojas del Excel. Cada fila es un registro. Las columnas se pueden leer y filtrar; **"Datos (no editar)"** guarda el registro completo. |
| Catálogo, kits, tipos de trabajo, técnicos, historial | Hojas del Excel que SODIA edita a mano. La app las recarga cada 10 minutos o con el botón **Actualizar**. |
| Fotos de visitas y cierres, firmas | Archivos en *Evidencias de obra*, con nombres como `P-2026-021_V-0106_foto1.jpg`. |
| Sin señal | Campo guarda en el celular y envía solo cuando vuelve la conexión. La app abre sin señal si ya se abrió antes. |
| Actualización entre personas | Cada 30 segundos, y al volver a la pestaña. |

## Límites conocidos del piloto (aceptables para pruebas)

- **Pedidos al mismo tiempo:** si dos técnicos montan un pedido en el mismo minuto, pueden quedar con el mismo número (R-2026-00xx). Se corrige a mano en el Excel. Antes de producción se cambia a números por técnico.
- **No borrar filas mientras alguien envía:** se puede borrar en el Excel, pero mejor fuera de horas de prueba.
- **Fotos:** la app las reduce a 1280 px antes de subirlas. Sin señal, quedan en el celular hasta que vuelva la conexión. Si se acumulan muchas, el navegador puede pedir espacio.
- **Excel abierto:** se puede tener el Excel abierto en el navegador mientras la app escribe. Evitar dejarlo abierto con cambios sin guardar en Excel de escritorio.

## Migración a SODIA (cuando aprueben)

1. SODIA hace los pasos 1 y 2 en su Microsoft 365. Su administrador registra la app en su inquilino.
2. Se copia el Excel con los datos de las pruebas, o uno limpio.
3. Se corre `configurar.html` con los Id. de SODIA y se reemplaza `app/config.js`.
4. Se agregan las URI de redirección si cambia la dirección, por ejemplo con un dominio propio.
