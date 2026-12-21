# Suite E2E de Login - Resumen de Cobertura

Esta suite de pruebas E2E valida el flujo de autenticación de la aplicación MultiEnvios.

## Casos de Prueba

| Spec | Descripción | Validación Principal |
| :--- | :--- | :--- |
| `login_success.spec.ts` | Acceso con credenciales válidas | Verifica que el usuario es redirigido al dashboard tras un login exitoso. |
| `login_invalid_credentials.spec.ts` | Acceso con credenciales incorrectas | Verifica que el sistema deniega el acceso y mantiene al usuario en la pantalla de login. |
| `login_error_messages.spec.ts` | Validación de mensajes de error | Verifica que se muestran los mensajes de error correctos (campos vacíos, formato inválido, etc.). |

## Ejecución Manual

Para ejecutar la suite completa de pruebas desde la raíz del proyecto, utiliza el siguiente comando:

```bash
pnpm -C web run cypress:run
```
