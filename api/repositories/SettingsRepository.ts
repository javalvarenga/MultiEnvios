import { query, callProcedure, callRows } from "../db/client.js";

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

/**
 * Codigo de error de mysql2 para "Illegal mix of collations ... for
 * operation '='" (ER_CANT_AGGREGATE_2COLLATIONS), que lanza un SP cuando la
 * BD aun no tiene aplicada la correccion de collations.
 */
function isCollationMismatch(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    (err as { code?: unknown }).code === "ER_CANT_AGGREGATE_2COLLATIONS"
  );
}

export const settingsRepository = {
  async upsert(settings: IntegrationSettings): Promise<IntegrationSettings> {
    // Correccion (SettingsRepository.ts:48): el PUT si escribía la fila (el
    // SP hace INSERT ... ON DUPLICATE KEY UPDATE), pero devolvía el objeto
    // recibido sin releer; ahora se relee con `find` para responder el JSON
    // persistido y que la UI lo muestre tras guardar.
    await callProcedure("CALL sp_UpsertIntegrationSettings(?, ?, ?)", [
      settings.courier,
      settings.isEnabled ? 1 : 0,
      JSON.stringify(settings.config),
    ]);
    const saved = await settingsRepository.find(settings.courier);
    return saved ?? settings;
  },

  async find(courier: string): Promise<IntegrationSettings | undefined> {
    // Correccion (SettingsRepository.ts:57): `query` devolvía el arreglo de
    // resultsets del CALL y `rows[0]` era la lista de filas, no una fila; por
    // eso la recarga mostraba `courier: undefined`. `callRows` toma el primer
    // resultset real observado con el driver mysql2.
    //
    // Correccion (SettingsRepository.ts:62): sp_GetIntegrationSettings comparaba
    // `courier = p_courier` con collations distintas (columna utf8mb4_0900_ai_ci
    // y parametro de la conexion utf8mb4_unicode_ci) y MySQL lanzaba
    // ER_CANT_AGGREGATE_2COLLATIONS (errno 1267), por lo que el PUT respondia
    // 500 al releer. La migracion 20261222000001_sp_collation_fix.sql corrige el
    // SP; mientras esa migracion no se aplique en una BD dada, se relee con un
    // SELECT directo parametrizado sobre la misma tabla, que no mezcla
    // collations (observado con el driver real).
    let rows: SettingsRow[];
    try {
      rows = await callRows<SettingsRow>(
        "CALL sp_GetIntegrationSettings(?)",
        [courier],
      );
    } catch (err) {
      if (!isCollationMismatch(err)) throw err;
      rows = await query<SettingsRow>(
        "SELECT courier, isEnabled, config FROM integration_settings WHERE courier = ?",
        [courier],
      );
    }
    return rows[0] ? toSettings(rows[0]) : undefined;
  },

  async list(): Promise<IntegrationSettings[]> {
    // Correccion (SettingsRepository.ts:65): misma causa que `find`; la lista
    // de la pantalla recargada venia con objetos vacios.
    const rows = await callRows<SettingsRow>(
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