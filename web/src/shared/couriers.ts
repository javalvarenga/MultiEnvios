/**
 * Definicion de cada courier que la app reconoce en `integration_settings`.
 *
 * La pantalla de Configuracion guarda cada fila con la clave de la tabla
 * (`caex`, `forza`, `guatex`; ver ConfigScreen.COURIER_METADATA), mientras que el
 * backend valida el courier de la guia por su `CourierType` (`cargo_expreso`,
 * `forza`, `guatex`; ver api/models/types.ts). Este modulo alinea ambos nombres
 * para que el selector de Nuevo Envio muestre la fila real que devuelve
 * GET /api/settings y envie la clave que acepta POST /api/guides.
 */

export interface CourierDefinition {
  /** Clave con la que la fila esta guardada en `integration_settings`. */
  settingKey: string;
  /** Clave del `CourierType` que valida el backend al crear la guia. */
  guideKey: string;
  /** Nombre para mostrar en el selector. */
  label: string;
}

/** Ids estables del selector de Nuevo Envio (1 = CAEX, 2 = Forza, 3 = Guatex). */
export const COURIER_DEFINITIONS: CourierDefinition[] = [
  { settingKey: "caex", guideKey: "cargo_expreso", label: "Cargo Expreso" },
  { settingKey: "forza", guideKey: "forza", label: "Forza" },
  { settingKey: "guatex", guideKey: "guatex", label: "Guatex" },
];

/** Opcion del Select de Nuevo Envio: `value` es el id del courier. */
export interface CourierOption {
  value: string;
  label: string;
}

/**
 * Convierte la respuesta de GET /api/settings en las opciones del selector,
 * incluyendo solo los couriers habilitados. Reconoce la fila por la clave con
 * que la guardo la Configuracion y tambien por el nombre visible, para no
 * descartar filas guardadas con un formato anterior.
 */
export function toCourierOptions(
  settings: Array<{ courier: string; isEnabled: boolean }>,
): CourierOption[] {
  return settings
    .filter((s) => s.isEnabled)
    .map((s) => {
      const definition = COURIER_DEFINITIONS.find(
        (c) => c.settingKey === s.courier || c.guideKey === s.courier || c.label === s.courier,
      );
      return definition ? { value: String(COURIER_DEFINITIONS.indexOf(definition) + 1), label: definition.label } : undefined;
    })
    .filter((c): c is CourierOption => c !== undefined);
}

/** Devuelve la clave de guia (`cargo_expreso`, ...) para una opcion del selector. */
export function toGuideCourierKey(optionValue: string): string | undefined {
  const definition = COURIER_DEFINITIONS[Number(optionValue) - 1];
  return definition ? definition.guideKey : undefined;
}
