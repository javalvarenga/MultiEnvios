/**
 * Test de regresion (driver REAL, BD temporal): reproduce el camino del
 * usuario en la pantalla de Configuracion de Couriers.
 *
 * 1. Guarda la configuracion (PUT /api/settings/:courier -> upsertSettingsHandler).
 * 2. Recarga la pantalla (GET /api/settings -> listSettingsHandler).
 * 3. Compara campo por campo lo que el usuario envio con lo que la recarga
 *    devuelve, incluido el identificador.
 */
import assert from "node:assert/strict";
import type { Response } from "express";
import { pool } from "../db/client.js";
import {
  upsertSettingsHandler,
  listSettingsHandler,
  getSettingsHandler,
} from "../controllers/settingsController.js";
import type { AuthedRequest } from "../middleware/auth.js";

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

async function main(): Promise<void> {
  const courier = "caex";
  const body = {
    isEnabled: true,
    config: { usuario: "usuario_editado", password: "clave_editada", remitente: "CATTLEYA" },
  };

  // 1. Guardar (lo que hace el boton Guardar del modal).
  const putRes = mockRes();
  await upsertSettingsHandler(
    { params: { courier }, body } as unknown as AuthedRequest,
    putRes,
  );
  console.log("PUT_STATUS=" + putRes.statusCode);
  console.log("PUT_BODY=" + JSON.stringify(putRes.body));

  // 2. Recargar la pantalla (lo que hace ConfigScreen al montarse).
  const listRes = mockRes();
  await listSettingsHandler({} as AuthedRequest, listRes);
  console.log("LIST_STATUS=" + listRes.statusCode);
  console.log("LIST_BODY=" + JSON.stringify(listRes.body));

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

  console.log("REGRESSION_OK: PUT responde 200 con el JSON guardado y la recarga devuelve lo mismo");
  await pool.end();
}

main().catch(async (err) => {
  console.error("REGRESSION_FAIL=" + JSON.stringify(String(err)));
  await pool.end();
  process.exit(1);
});
