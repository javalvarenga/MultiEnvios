# Suite de Pruebas E2E - Autenticación

Esta suite valida el flujo de login de MultiEnvios.

## Casos de Prueba
1. **Acceso Válido** (`login_success.spec.ts`): 
   - Valida que un usuario con credenciales correctas sea redirigido al dashboard.
2. **Credenciales Inválidas** (`login_invalid_credentials.spec.ts`): 
   - Valida que se muestre el mensaje "Credenciales inválidas" al usar datos incorrectos.
3. **Mensajes de Error** (`login_error_messages.spec.ts`): 
   - Valida que se muestren alertas de campos requeridos cuando el correo o la contraseña están vacíos.

## Comando de Ejecución
Para ejecutar la suite completa desde la raíz del proyecto:
```bash
pnpm -C web cypress:run
```
