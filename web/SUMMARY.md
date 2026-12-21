# Suite de Pruebas E2E - Validaciones de Envíos

Esta suite de pruebas utiliza Cypress para validar el flujo de creación de envíos, asegurando que las reglas de negocio y validaciones de formulario se cumplan estrictamente.

## Casos de Prueba Cubiertos

### 1. Campos Obligatorios y Estado Inicial
- **Botón de Envío Deshabilitado**: Se verifica que el botón "Generar Guía" permanezca deshabilitado hasta que se agregue al menos un paquete.
- **Validación de Destinatario**: Al intentar enviar sin datos, se verifica la aparición de los mensajes:
  - "Ingrese el nombre del destinatario"
  - "Ingrese el teléfono"
  - "Ingrese la dirección"

### 2. Formatos y Validaciones de Paquetes
- **Contenido Obligatorio**: Intento de agregar paquete sin descripción $\rightarrow$ Mensaje: "Ingrese el contenido del paquete".
- **Peso Obligatorio**: Intento de agregar paquete sin peso $\rightarrow$ Mensaje: "Ingrese el peso del paquete".
- **Cantidad Obligatoria**: Intento de agregar paquete sin cantidad $\rightarrow$ Mensaje: "Ingrese la cantidad".

### 3. Flujo Exitoso
- **Creación Completa**: Llenado de datos válidos de paquete y destinatario $\rightarrow$ Verificación de mensaje de éxito "creada con éxito".

## Comando de Ejecución

Para ejecutar esta suite desde la raíz del proyecto:

```bash
pnpm -C web cypress:run
```

O entrando a la carpeta web:

```bash
cd web && pnpm cypress:run
```
