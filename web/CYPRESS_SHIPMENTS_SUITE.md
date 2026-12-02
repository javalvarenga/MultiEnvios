# Suite de Pruebas E2E - Validaciones de Formulario de Envíos

Esta suite de pruebas utiliza **Cypress** para validar la robustez del formulario de creación de guías de envío en el frontend web.

## Cobertura de Casos
Se ha implementado el archivo `web/cypress/e2e/features/shipments/validations.cy.ts` que cubre:

1.  **Campos Obligatorios**: Valida que al intentar enviar el formulario vacío, se muestren los mensajes de error para Courier, Destinatario, Teléfono y Dirección.
2.  **Validación de Paquetes (Contenido)**: Verifica que no se pueda agregar un paquete a la lista si el campo de contenido está vacío.
3.  **Validación de Paquetes (Peso y Cantidad)**: Asegura que el sistema requiera un peso positivo y una cantidad válida antes de permitir la adición del paquete.
4.  **Estado del Botón de Envío**:
    *   Valida que el botón "Generar Guía" esté deshabilitado y se muestre un aviso si no hay paquetes agregados.
    *   Valida que el botón se habilite inmediatamente después de agregar el primer paquete válido.

## Configuración Técnica
- **Base URL**: `http://localhost:5173`
- **Configuración**: `web/cypress.config.js` (incluye grabación de video activada).
- **Ruta de Specs**: `web/cypress/e2e/features/shipments/`

## Ejecución Manual
Para ejecutar esta suite fuera de Ithaca, sigue estos pasos:

1. Navega a la carpeta del proyecto web:
   ```bash
   cd web
   ```
2. Instala las dependencias (si no lo has hecho):
   ```bash
   pnpm install
   ```
3. Ejecuta las pruebas en modo headless:
   ```bash
   pnpm cypress:run
   ```
   O abre la interfaz de Cypress para ejecutar el spec específico:
   ```bash
   npx cypress open
   ```
