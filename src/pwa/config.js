/* Conexión de SODIA con Microsoft 365 (OneDrive + Excel).
   Vacío = la app funciona como MUESTRA con datos de ejemplo (no guarda nada).
   Para conectarla: abre configurar.html, sigue los pasos y pega aquí lo que te entregue. */
window.SODIA_CONFIG = {
  clientId: '',    // Id. de aplicación (cliente) del registro en Azure / Entra ID
  tenantId: '',    // Id. de directorio (inquilino) de la cuenta dueña del OneDrive
  driveId: '',     // lo entrega configurar.html
  workbookId: '',  // lo entrega configurar.html (Base_Proyectos.xlsx)
  fotosId: ''      // lo entrega configurar.html (carpeta Evidencias de obra)
};
