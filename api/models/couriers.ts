import type { CourierType } from "../models/types.js";

/**
 * Claves con las que cada courier esta guardado en `integration_settings`
 * (columna `courier`, escrita por la pantalla de Configuracion) y que
 * `getIntegrationRaw` lee para la integracion (ver controllers/Shipping/Caex.ts).
 *
 * El tipo `CourierType` de las guias usa `cargo_expreso`, pero la fila real de
 * Cargo Expreso se guarda como `caex`; este mapa alinea ambos nombres.
 */
export const COURIER_SETTING_KEYS: Record<CourierType, string> = {
  cargo_expreso: "caex",
  forza: "forza",
  guatex: "guatex",
  mock: "mock",
};

/** Devuelve la clave de `integration_settings` para un courier de guia. */
export function toCourierSettingKey(courier: CourierType): string {
  return COURIER_SETTING_KEYS[courier] ?? courier;
}

/**
 * Normaliza el nombre recibido en la guia al `CourierType` del backend.
 * Acepta el alias de la configuracion (`caex`) y el nombre para mostrar
 * (`Cargo Expreso`), ademas de la clave canonica (`cargo_expreso`).
 */
export function normalizeCourier(courier: string): CourierType | undefined {
  const key = courier.trim().toLowerCase().replace(/\s+/g, "_");
  if (key === "cargo_expreso" || key === "caex") return "cargo_expreso";
  if (key === "forza" || key === "forza_express") return "forza";
  if (key === "guatex") return "guatex";
  if (key === "mock") return "mock";
  return undefined;
}
