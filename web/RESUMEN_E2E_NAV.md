# Suite de Pruebas E2E - Acceso y Navegación

Esta suite valida que el usuario pueda acceder a las rutas principales de la aplicación y navegar entre ellas sin errores.

## Casos de Prueba
| Spec | Caso de Prueba | Validación |
|------|----------------|------------|
| `main_navigation.cy.ts` | Carga de Dashboard | Valida que la ruta `/dashboard` cargue y el título sea visible. |
| `main_navigation.cy.ts` | Carga de Envíos | Valida que la ruta `/shipments` cargue y el título sea visible. |
| `main_navigation.cy.ts` | Navegación Sidebar | Valida que hacer clic en los enlaces del Sidebar cambie la ruta correctamente. |

## Comando de Ejecución
Para ejecutar esta suite manualmente fuera de Ithaca:
```bash
pnpm -C web cypress:run
```
