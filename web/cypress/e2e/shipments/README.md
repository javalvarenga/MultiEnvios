# Suite de Pruebas E2E - Envíos (Shipments)

Esta suite cubre el ciclo de vida completo (CRUD) de la gestión de envíos.

## Casos de Prueba
1. **01-list.cy.ts**: Valida que la tabla de envíos cargue correctamente y muestre al menos un registro.
2. **02-create.cy.ts**: Valida el flujo de creación de un nuevo envío mediante el formulario.
3. **03-edit.cy.ts**: Valida la edición de los datos de un envío existente.
4. **04-delete.cy.ts**: Valida la eliminación de un envío y la confirmación del proceso.

## Ejecución
Para ejecutar la suite completa en modo headless:
```bash
pnpm -C web cypress:run
```

Para ejecutar la suite en modo interactivo (Open):
```bash
pnpm -C web exec cypress open
```
