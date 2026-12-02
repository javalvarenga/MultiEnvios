# Suite de Pruebas E2E - Flujo de Login

Esta suite valida el proceso de autenticación de MultiEnvios.

## Casos de Prueba
1. **Acceso Válido (`login_valid.cy.ts`)**: 
   - Verifica que un usuario con credenciales correctas pueda ingresar al Dashboard.
2. **Credenciales Inválidas (`login_invalid.cy.ts`)**: 
   - Verifica que el sistema muestre un mensaje de "Credenciales inválidas" al ingresar datos incorrectos.
3. **Validación de Campos (`login_validation.cy.ts`)**: 
   - Verifica el comportamiento del sistema ante el envío de formularios vacíos.

## Comando de Ejecución
Para ejecutar la suite completa en modo headless:
```bash
pnpm -C web cypress:run
```
