import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import type { QueryOptions, QueryValues, QueryResult, FieldPacket } from "mysql2/promise";
import { pool } from "../db/client.js";
import { settingsRepository } from "../repositories/SettingsRepository.js";

type StoredRow = { courier: string; isEnabled: number; config: unknown };

/**
 * Reproduce el camino del usuario: guardar la configuracion de un courier
 * (PUT /api/settings/:courier -> sp_UpsertIntegrationSettings) y volver a
 * leerla (GET /api/settings -> sp_ListIntegrationSettings / sp_GetIntegrationSettings).
 *
 * Solo se sustituye `pool.query`. MySQL guarda `config` como JSON y mysql2
 * (pool.query, protocolo texto) entrega esa columna ya parseada como objeto.
 */
function installMysqlStandIn(rows: StoredRow[]) {
  return vi.spyOn(pool, "query").mockImplementation(async (options: QueryOptions, values: QueryValues = []) => {
    const sql = String(options);
    const callValues = values as unknown[];
    if (sql.startsWith("CALL sp_UpsertIntegrationSettings")) {
      const [courier, isEnabled, config] = callValues as [string, number, string];
      const row: StoredRow = { courier, isEnabled, config: JSON.parse(config) };
      const index = rows.findIndex((r) => r.courier === courier);
      if (index === -1) rows.push(row);
      else rows[index] = row;
      return [{ affectedRows: 1, insertId: 0 }, []] as [QueryResult, FieldPacket[]];
    }
    if (sql.startsWith("CALL sp_GetIntegrationSettings")) {
      const [courier] = callValues as [string];
      return [rows.filter((r) => r.courier === courier), []] as unknown as [QueryResult, FieldPacket[]];
    }
    if (sql.startsWith("CALL sp_ListIntegrationSettings")) {
      return [[...rows], []] as unknown as [QueryResult, FieldPacket[]];
    }
    throw new Error(`SQL no esperado en el test: ${sql}`);
  });
}

describe("settingsRepository - guardar y releer la configuracion de un courier", () => {
  let rows: StoredRow[];
  let querySpy: ReturnType<typeof installMysqlStandIn>;

  beforeEach(() => {
    rows = [];
    querySpy = installMysqlStandIn(rows);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should return the saved config after reloading the list (JSON column already parsed by mysql2)", async () => {
    const config = { usuario: "nuevo_usuario", password: "secreto" };

    await settingsRepository.upsert({ courier: "caex", isEnabled: true, config });

    expect(querySpy).toHaveBeenCalledWith(
      "CALL sp_UpsertIntegrationSettings(?, ?, ?)",
      ["caex", 1, JSON.stringify(config)],
    );

    const listed = await settingsRepository.list();
    expect(listed).toEqual([{ courier: "caex", isEnabled: true, config }]);
  });

  it("should return the saved config from find(courier)", async () => {
    await settingsRepository.upsert({ courier: "forza", isEnabled: false, config: { remitente: "CATTLEYA" } });

    const found = await settingsRepository.find("forza");
    expect(found).toEqual({ courier: "forza", isEnabled: false, config: { remitente: "CATTLEYA" } });
  });

  it("should keep supporting JSON columns delivered as string (jsonStrings)", async () => {
    rows.push({ courier: "guatex", isEnabled: 1, config: JSON.stringify({ usuario: "guatex_user" }) });

    const found = await settingsRepository.find("guatex");
    expect(found).toEqual({ courier: "guatex", isEnabled: true, config: { usuario: "guatex_user" } });
  });

  it("should return undefined when the courier has no row", async () => {
    expect(await settingsRepository.find("inexistente")).toBeUndefined();
  });
});
