/**
 * Test de regresion con el driver REAL (BD temporal con el esquema real del
 * proyecto, sin datos). Reproduce el camino del usuario al generar una guia
 * desde "Nuevo Envio" (POST /api/guides -> createGuideHandler -> sp_CreateGuide)
 * y la relectura que hace la pantalla al recargar (GET /api/guides/:id ->
 * getGuideHandler -> sp_GetGuideById).
 *
 * Cubre el fallo reportado: "No se puede generar una guia porque el campo
 * courier no se envia o no es valido".
 *
 * 1. Sin courier            -> 400 "El courier es requerido y debe ser valido".
 * 2. Courier no configurado -> 400 "El courier no existe".
 * 3. Courier valido        -> 201 y el registro reledo trae el courier y el
 *                             courierId correctos.
 *
 * Se ejecuta con la herramienta de BD temporal del workspace; el nombre de la
 * BD se toma de las variables de entorno (DATABASE), nunca se toca la BD real.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { Response } from "express";
import { pool } from "../db/client.js";
import { createGuideHandler, getGuideHandler } from "../controllers/guideController.js";
import type { AuthedRequest } from "../middleware/auth.js";

/**
 * Aplica en la BD temporal la migracion que alinea los SP de guias con la
 * columna real `courier_id`, tal como lo haria el cliente MySQL con
 * DELIMITER (misma convencion que settingsRegression.applyCollationMigration).
 */
async function applyGuidesCourierIdMigration(): Promise<void> {
  const sql = readFileSync(
    new URL("../db/migrations/20261223000001_sp_guides_courier_id_column.sql", import.meta.url),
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
  res.setHeader = () => res;
  res.send = (payload: unknown) => {
    res.body = payload;
    return res;
  };
  return res as unknown as Response & {
    statusCode: number;
    body: unknown;
    sentPdf: unknown;
  };
}

const recipient = {
  name: "Destinatario Prueba",
  phone: "55551234",
  department: "Quetzaltenango",
  municipality: "Quetzaltenango",
  town: "Quetzaltenango",
  address: "Calle 1 Zona 1",
};
const parcel = {
  description: "Ropa",
  quantity: 1,
  codAmount: 0,
  weight: 1.5,
  type: "Paquete",
};

async function createUser(): Promise<string> {
  const email = `guide_reg_${Date.now()}@example.com`;
  await pool.query(
    "INSERT INTO users (id, email, password, name, balance) VALUES (UUID(), ?, ?, ?, 0)",
    [email, "hash", "Regresion Guia"],
  );
  const [rows] = (await pool.query("SELECT id FROM users WHERE email = ?", [email])) as [
    Array<{ id: string }>,
    unknown,
  ];
  return rows[0].id;
}

async function createGuide(userId: string, body: Record<string, unknown>) {
  const res = mockRes();
  await createGuideHandler(
    { body, userId } as unknown as AuthedRequest,
    res,
  );
  return res;
}

async function main(): Promise<void> {
  // La BD temporal copia los SP existentes (que usan `courierId`); se aplica la
  // migracion que los alinea con la columna real `courier_id`.
  await applyGuidesCourierIdMigration();
  const userId = await createUser();

  // La fila es la que escribe la pantalla de Configuracion (clave `caex`, ver
  // COURIER_SETTING_KEYS en el backend); `courierExists` identifica el courier
  // `cargo_expreso` por esa clave.
  await pool.query(
    "INSERT INTO integration_settings (courier, isEnabled, config) VALUES (?, ?, ?) " +
      "ON DUPLICATE KEY UPDATE isEnabled = VALUES(isEnabled)",
    ["caex", 1, JSON.stringify({ usuario: "caex_user" })],
  );

  // 1. Sin campo courier (el caso que reporto el usuario).
  const noCourierRes = await createGuide(userId, { recipient, parcel });
  console.log("NO_COURIER_STATUS=" + noCourierRes.statusCode);
  console.log("NO_COURIER_BODY=" + JSON.stringify(noCourierRes.body));
  assert.equal(noCourierRes.statusCode, 400, "sin courier debe responder 400");
  assert.match(
    String((noCourierRes.body as { error?: string }).error),
    /courier es requerido/i,
    "sin courier el mensaje debe indicar que courier es requerido",
  );

  // 2. Courier con nombre que no esta configurado (inexistente).
  const unknownRes = await createGuide(userId, {
    courier: "guatex",
    courierId: 3,
    recipient,
    parcel,
  });
  console.log("UNKNOWN_COURIER_STATUS=" + unknownRes.statusCode);
  console.log("UNKNOWN_COURIER_BODY=" + JSON.stringify(unknownRes.body));
  assert.equal(unknownRes.statusCode, 400, "courier inexistente debe responder 400");
  assert.equal(
    (unknownRes.body as { error?: string }).error,
    "El courier no existe",
    "courier inexistente debe indicar que el courier no existe",
  );

  // 3. Courier valido: la guia se crea y el registro incluye el courier_id.
  const okRes = await createGuide(userId, {
    courier: "Cargo Expreso",
    courierId: 7,
    recipient,
    parcel,
  });
  console.log("OK_STATUS=" + okRes.statusCode);
  assert.equal(okRes.statusCode, 201, "courier valido debe responder 201");
  assert.ok(Buffer.isBuffer(okRes.body) && okRes.body.length > 0, "debe devolver el PDF");

  // Relectura: lo que hace la pantalla al recargar el historial / detalle.
  // La columna real de `guides` es `courier_id`.
  const [guideRows] = (await pool.query(
    "SELECT id, courier, courier_id FROM guides WHERE userId = ? ORDER BY createdAt DESC LIMIT 1",
    [userId],
  )) as [Array<{ id: string; courier: string; courier_id: number }>, unknown];
  console.log("GUIDE_ROW=" + JSON.stringify(guideRows[0]));
  assert.ok(guideRows[0], "la guia debe quedar persistida");
  assert.equal(guideRows[0].courier, "cargo_expreso", "el courier debe persistirse normalizado");
  assert.equal(guideRows[0].courier_id, 7, "el courier_id debe persistirse tal como se envio");

  const reloadRes = mockRes();
  await getGuideHandler(
    { params: { id: guideRows[0].id }, userId, headers: { accept: "application/json" } } as unknown as AuthedRequest,
    reloadRes,
  );
  console.log("RELOAD_STATUS=" + reloadRes.statusCode);
  console.log("RELOAD_BODY=" + JSON.stringify(reloadRes.body));
  assert.equal(reloadRes.statusCode, 200, "la relectura de la guia debe responder 200");
  const reloaded = reloadRes.body as { courier: string; courierId: number };
  assert.equal(reloaded.courier, "cargo_expreso", "la relectura debe devolver el courier");
  assert.equal(reloaded.courierId, 7, "la relectura debe devolver el courierId correcto");

  // 4. Sin courierId: el id ya no se silencia con 1 por defecto.
  const noIdRes = await createGuide(userId, { courier: "cargo_expreso", recipient, parcel });
  console.log("NO_COURIER_ID_STATUS=" + noIdRes.statusCode);
  assert.equal(noIdRes.statusCode, 400, "sin courierId debe responder 400");

  console.log("REGRESSION_OK: courier validado y courierId persistido al generar la guia");
  await pool.end();
}

main().catch(async (err) => {
  console.error("REGRESSION_FAIL=" + JSON.stringify(String(err)));
  await pool.end();
  process.exit(1);
});
