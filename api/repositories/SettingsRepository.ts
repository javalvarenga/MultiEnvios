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
  config: string | null;
}

function toSettings(row: SettingsRow): IntegrationSettings {
  return {
    courier: row.courier,
    isEnabled: Boolean(row.isEnabled),
    config: row.config ? (JSON.parse(row.config) as Record<string, string>) : {},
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
    // `CALL` devuelve un arreglo de resultsets (filas del SP, campos y OK
    // packet), no las filas directamente: las filas estan en result[0] y la
    // primera fila en result[0][0] (mismo patron que userRepository).
    const result = rows as any;
    return (result && result[0] && result[0][0]) ? toSettings(result[0][0]) : undefined;
  },

  async list(): Promise<IntegrationSettings[]> {
    const rows = await query<SettingsRow>(
      "CALL sp_ListIntegrationSettings()",
    );
    // Mismo formato de resultset que `find`: result[0] son las filas del SP.
    const result = rows as any;
    return (result && Array.isArray(result[0]))
      ? (result[0] as SettingsRow[]).map(toSettings)
      : [];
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