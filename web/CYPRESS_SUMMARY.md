# Suite de Pruebas E2E - Envíos (Shipments)

Esta suite de pruebas utiliza Cypress para validar el flujo completo de gestión de envíos en la aplicación web.

## Cobertura de Pruebas

| Spec | Caso de Prueba | Validación |
| :--- | :--- | :--- |
| `01-list-shipments.cy.ts` | Listado de Envíos | Valida que la tabla de envíos sea visible y maneje estados vacíos. |
| `02-create-shipment.cy.ts` | Creación de Envío | Valida la apertura del formulario, llenado de datos y persistencia. |
| `03-edit-shipment.cy.ts` | Edición de Envío | Valida la modificación de datos de un envío existente y su actualización. |
| `04-delete-shipment.cy.ts` | Eliminación de Envío | Valida el borrado de un registro tras la confirmación del usuario. |

## Comando de Ejecución

Para ejecutar la suite completa en modo headless:

```bash
pnpm -C web cypress:run
```

Para ejecutar la suite en modo interactivo (UI):

```bash
pnpm -C web exec cypress open
```
