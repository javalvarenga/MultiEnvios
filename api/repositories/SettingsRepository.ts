import { query, callProcedure } from "../db/client.js";

/**
 * Repositorio para la configuracion de integraciones por courier, persistido
 * en la tabla `integration_settings` de MySQL.
 *
 * Cada courier guarda una fila con su habilitacion y los campos del formulario
 * de configuracion (ver `CourierConfig` en la app web).
 */
export interface IntegrationSettings {
  courier: string;
  isEnabled: boolean;
  config: Record<string, string>;
}

interface SettingsRow {
  courier: string;
  isEnabled: number;
  /**
   * mysql2 entrega la columna JSON ya parseada (objeto) con `pool.query`;
   * llega como string solo si el pool se configura con `jsonStrings`.
   */
  config: Record<string, string> | string | null;
}

/**
 * Normaliza la columna `config` al objeto que consume la API. mysql2 entrega
 * las columnas JSON ya parseadas (objeto) con `pool.query`; solo llegan como
 * cadena si el pool se configura con `jsonStrings`. Acepta ambas formas.
 */
function parseJsonColumn(
  value: Record<string, string> | string | null | undefined,
): Record<string, string> {
  if (!value) return {};
  if (typeof value === "string") return JSON.parse(value) as Record<string, string>;
  return value;
}

function toSettings(row: SettingsRow): IntegrationSettings {
  return {
    courier: row.courier,
    isEnabled: Boolean(row.isEnabled),
    config: parseJsonColumn(row.config),
  };
}

export const settingsRepository = {
  async upsert(settings: IntegrationSettings): Promise<IntegrationSettings> {
    await callProcedure("CALL sp_UpsertIntegrationSettings(?, ?, ?)", [
      settings.courier,
      settings.isEnabled ? 1 : 0,
      JSON.stringify(settings.config),
    ]);
    return settings;
  },

  async find(courier: string): Promise<IntegrationSettings | undefined> {
    const rows = await query<SettingsRow>(
      "CALL sp_GetIntegrationSettings(?)",
      [courier],
    );
    return rows[0] ? toSettings(rows[0]) : undefined;
  },

  async list(): Promise<IntegrationSettings[]> {
    const rows = await query<SettingsRow>(
      "CALL sp_ListIntegrationSettings()",
    );
    return rows.map(toSettings);
  },
};

/**
 * Devuelve la configuracion cruda de la integracion de un courier:
 * `undefined` cuando no existe fila (causa que el llamador caiga a variables
 * de entorno), o `{ isEnabled, config }` cuando existe.
 */
export async function getIntegrationRaw(
  courier: string,
): Promise<IntegrationSettings | undefined> {
  return settingsRepository.find(courier);
}