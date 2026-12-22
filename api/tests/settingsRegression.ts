/**
 * Test de regresion con el driver REAL (BD temporal con el esquema real del
 * proyecto, sin datos). Reproduce el camino del usuario en la pantalla de
 * Configuracion de Couriers:
 *
 * 1. Guarda la configuracion (PUT /api/settings/:courier -> upsertSettingsHandler,
 *    que llama sp_UpsertIntegrationSettings y relee con sp_GetIntegrationSettings).
 * 2. Recarga la pantalla (GET /api/settings -> listSettingsHandler).
 * 3. Vuelve a abrir el courier (GET /api/settings/:courier -> getSettingsHandler).
 * 4. Compara campo por campo lo que el usuario envio con lo que devuelve la
 *    recarga, incluido el identificador.
 *
 * Tambien cubre el mismo fallo de collations en los SP hermanos que comparan
 * una columna VARCHAR con su parametro (login y listado de envios).
 *
 * Se ejecuta con la herramienta de BD temporal del workspace; el nombre de la
 * BD se toma de las variables de entorno (DATABASE), nunca se toca la BD real.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { Response } from "express";
import { pool } from "../db/client.js";
import {
  upsertSettingsHandler,
  listSettingsHandler,
  getSettingsHandler,
} from "../controllers/settingsController.js";
import type { AuthedRequest } from "../middleware/auth.js";
import { userRepository } from "../repositories/userRepository.js";
import { shipmentRepository } from "../repositories/shipmentRepository.js";

function mockRes() {
  const res: Record<string, unknown> = {};
  res.statusCode = 200;
  res.status = (code: number) => {
    res.statusCode = code;
    return res;
  };
  res.json = (body: unknown) => {
    res.body = body;
    return res;
  };
  return res as unknown as Response & { statusCode: number; body: unknown };
}

/**
 * Aplica la migracion de collations en la BD temporal tal como lo haria el
 * cliente MySQL con DELIMITER: cada bloque "DROP ... CREATE ... END" es una
 * sentencia. El delimitador se toma de la propia migracion (DELIMITER <x>).
 */
async function applyCollationMigration(): Promise<void> {
  const sql = readFileSync(
    new URL("../db/migrations/20261222000001_sp_collation_fix.sql", import.meta.url),
    "utf8",
  );
  const open = sql.match(/DELIMITER\s+(\S+)\s*\n/);
  const delimiter = open?.[1] ?? ";";
  const body = sql.split(`DELIMITER ${delimiter}`)[1]?.split("DELIMITER ;")[0] ?? "";
  const statements = body
    .split(delimiter)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  for (const statement of statements) {
    await pool.query(statement);
  }
  console.log("MIGRATION_APPLIED=" + statements.length + " statements");
}

async function main(): Promise<void> {
  const courier = "caex";
  const body = {
    isEnabled: true,
    config: { usuario: "usuario_editado", password: "clave_editada", remitente: "CATTLEYA" },
  };

  // 0. Estado de la BD real (SP sin corregir): el PUT debe funcionar igual
  //    gracias al fallback a SELECT directo cuando el SP falla por collations.
  const putRes = mockRes();
  await upsertSettingsHandler(
    { params: { courier }, body } as unknown as AuthedRequest,
    putRes,
  );
  console.log("PUT_STATUS=" + putRes.statusCode);
  console.log("PUT_BODY=" + JSON.stringify(putRes.body));

  // 1. Recargar la pantalla (lo que hace ConfigScreen al montarse).
  const listRes = mockRes();
  await listSettingsHandler({} as AuthedRequest, listRes);
  console.log("LIST_STATUS=" + listRes.statusCode);
  console.log("LIST_BODY=" + JSON.stringify(listRes.body));

  // 2. Volver a abrir el courier (lo que hace el modal al editar).
  const getRes = mockRes();
  await getSettingsHandler({ params: { courier } } as unknown as AuthedRequest, getRes);
  console.log("GET_STATUS=" + getRes.statusCode);
  console.log("GET_BODY=" + JSON.stringify(getRes.body));

  // 3. Aserciones: 200 y el JSON coincide con los datos enviados.
  assert.equal(putRes.statusCode, 200, "PUT /api/settings/:courier debe devolver 200");
  assert.deepEqual(
    putRes.body,
    { courier, isEnabled: true, config: body.config },
    "el cuerpo del PUT debe coincidir con los datos enviados",
  );

  const reloaded = (listRes.body as Array<{ courier: string; isEnabled: boolean; config: unknown }>)
    .find((s) => s.courier === courier);
  assert.deepEqual(
    reloaded,
    { courier, isEnabled: true, config: body.config },
    "la recarga (GET /api/settings) debe mostrar la configuracion guardada",
  );

  assert.equal(getRes.statusCode, 200, "GET /api/settings/:courier debe devolver 200");
  assert.deepEqual(
    getRes.body,
    { courier, isEnabled: true, config: body.config },
    "GET /api/settings/:courier debe devolver la configuracion guardada",
  );

  // 4. Edicion repetida: el segundo guardado debe sobrescribir la misma fila.
  const secondBody = { isEnabled: false, config: { usuario: "otro", remitente: "OTRO" } };
  const put2Res = mockRes();
  await upsertSettingsHandler(
    { params: { courier }, body: secondBody } as unknown as AuthedRequest,
    put2Res,
  );
  console.log("SECOND_PUT_BODY=" + JSON.stringify(put2Res.body));
  assert.equal(put2Res.statusCode, 200, "la segunda edicion debe devolver 200");
  assert.deepEqual(put2Res.body, { courier, isEnabled: false, config: secondBody.config });

  // 5. Tras aplicar la migracion de collations, los SP deben funcionar sin el
  //    fallback (estado de la BD una vez aplicada la migracion).
  await applyCollationMigration();
  const migratedGetRes = mockRes();
  await getSettingsHandler({ params: { courier } } as unknown as AuthedRequest, migratedGetRes);
  console.log("MIGRATED_GET_STATUS=" + migratedGetRes.statusCode);
  console.log("MIGRATED_GET_BODY=" + JSON.stringify(migratedGetRes.body));
  assert.equal(migratedGetRes.statusCode, 200, "GET /api/settings/:courier tras la migracion debe devolver 200");
  assert.deepEqual(
    migratedGetRes.body,
    { courier, isEnabled: false, config: secondBody.config },
    "GET /api/settings/:courier tras la migracion debe devolver la config editada",
  );

  // SP hermanos con el mismo patron (columna VARCHAR = parametro).
  const email = `regression_${Date.now()}@example.com`;
  await pool.query(
    "INSERT INTO users (id, email, password, name, balance) VALUES (UUID(), ?, ?, ?, 0)",
    [email, "hash", "Regresion"],
  );
  const user = await userRepository.findByEmail(email);
  console.log("USER_BY_EMAIL=" + JSON.stringify(user));
  assert.ok(user, "sp_GetUserByEmail debe encontrar el usuario insertado");

  await pool.query(
    "INSERT INTO shipments (id, userId, recipientName, address, status, cost, createdAt) VALUES (?, ?, ?, ?, ?, ?, NOW())",
    ["ship-reg-1", user!.id, "Destinatario", "Direccion 1", "created", 30],
  );
  const shipments = await shipmentRepository.findByUser(user!.id);
  console.log("SHIPMENTS_BY_USER=" + JSON.stringify(shipments));
  assert.equal(shipments.length, 1, "sp_GetShipmentsByUser debe devolver el envio insertado");

  console.log("REGRESSION_OK: PUT responde 200 con el JSON guardado y la recarga devuelve lo mismo");
  await pool.end();
}

main().catch(async (err) => {
  console.error("REGRESSION_FAIL=" + JSON.stringify(String(err)));
  await pool.end();
  process.exit(1);
});
