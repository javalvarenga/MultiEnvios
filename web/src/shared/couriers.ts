import type { CourierSettings } from "./api";

/**
 * Couriers que ofrece el selector de "Nuevo Envío".
 *
 * - `id`: valor interno del selector; es el `courierId` que viaja al backend.
 * - `label`: nombre para mostrar.
 * - `settingKey`: clave con la que la pantalla de Configuración guarda el
 *   courier en `integration_settings` (columna `courier`); CAEX se guarda
 *   como `caex`.
 * - `courier`: clave del tipo de guía que el backend valida
 *   (ver api/models/couriers.ts); para CAEX es `cargo_expreso`.
 */
export interface CourierDefinition {
  id: string;
  label: string;
  settingKey: string;
  courier: string;
}

export const COURIER_DEFINITIONS: CourierDefinition[] = [
  { id: "1", label: "Cargo Expreso", settingKey: "caex", courier: "cargo_expreso" },
  { id: "2", label: "Forza", settingKey: "forza", courier: "forza" },
  { id: "3", label: "Guatex", settingKey: "guatex", courier: "guatex" },
];

export interface CourierOption {
  value: string;
  label: string;
}

/**
 * Localiza el courier de una fila de configuración por su clave real de
 * `integration_settings`; acepta además la clave del tipo de guía y el nombre
 * para mostrar (filas guardadas con esos nombres).
 */
export function findCourierDefinition(
  setting: Pick<CourierSettings, "courier">,
): CourierDefinition | undefined {
  const key = setting.courier.trim().toLowerCase();
  return COURIER_DEFINITIONS.find(
    (c) =>
      c.settingKey.toLowerCase() === key ||
      c.courier === key ||
      c.label.toLowerCase() === key,
  );
}

/**
 * Opciones del selector a partir de la configuración persistida: solo los
 * couriers habilitados, en el orden en que los devuelve la API.
 */
export function toCourierOptions(settings: CourierSettings[]): CourierOption[] {
  const options: CourierOption[] = [];
  for (const setting of settings) {
    if (!setting.isEnabled) continue;
    const definition = findCourierDefinition(setting);
    if (definition) options.push({ value: definition.id, label: definition.label });
  }
  return options;
}

/** Clave del tipo de guía que el backend valida para la opción seleccionada. */
export function toGuideCourierKey(id: string): string | undefined {
  return COURIER_DEFINITIONS.find((c) => c.id === id)?.courier;
}
