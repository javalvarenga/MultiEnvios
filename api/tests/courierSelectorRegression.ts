/**
 * Test de regresion con el driver REAL (BD temporal con el esquema real del
 * proyecto, sin datos). Reproduce el camino del usuario en "Nuevo Envio":
 *
 * 1. La Configuracion guardo CAEX activo (fila `caex` en integration_settings,
 *    como hace ConfigScreen.tsx).
 * 2. La pantalla recarga (GET /api/settings -> listSettingsHandler): la fila
 *    `caex` habilitada debe estar en la respuesta que pinta el selector.
 * 3. El usuario elige esa opcion y confirma: POST /api/guides recibe la clave
 *    de guia (`cargo_expreso`) y el courierId de la opcion; la guia se crea.
 * 4. Relectura (GET /api/guides/:id -> getGuideHandler): courier y courierId.
 *
 * Cubre el fallo reportado: "El selector de courier no muestra ninguna opcion
 * al crear un nuevo envio".
 *
 * Se ejecuta con la herramienta de BD temporal del workspace; el nombre de la
 * BD se toma de las variables de entorno (DATABASE), nunca se toca la BD real.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { Response } from "express";
import { pool } from "../db/client.js";
import { listSettingsHandler } from "../controllers/settingsController.js";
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
  return res as unknown as Response & { statusCode: number; body: unknown };
}

const recipient = {
  name: "Destinatario Prueba",
  phone: "55551234",
  department: "Quetzaltenango",
  municipality: "Quetzaltenango",
  town: "Quetzaltenango",
  address: "Calle 1 Zona 1",
};
const parcel = { description: "Ropa", quantity: 1, codAmount: 0, weight: 1.5, type: "Paquete" };

async function createUser(): Promise<string> {
  const email = `selector_reg_${Date.now()}@example.com`;
  await pool.query(
    "INSERT INTO users (id, email, password, name, balance) VALUES (UUID(), ?, ?, ?, 0)",
    [email, "hash", "Regresion Selector"],
  );
  const [rows] = (await pool.query("SELECT id FROM users WHERE email = ?", [email])) as [
    Array<{ id: string }>,
    unknown,
  ];
  return rows[0].id;
}

async function main(): Promise<void> {
  // La BD temporal copia los SP existentes (que usan `courierId`); se aplica la
  // migracion que los alinea con la columna real `courier_id`.
  await applyGuidesCourierIdMigration();
  const userId = await createUser();

  // 1. Lo que deja la pantalla de Configuracion al guardar CAEX activo
  //    (ConfigScreen.tsx guarda la fila con la clave `caex`).
  await pool.query(
    "INSERT INTO integration_settings (courier, isEnabled, config) VALUES (?, ?, ?) " +
      "ON DUPLICATE KEY UPDATE isEnabled = VALUES(isEnabled)",
    ["caex", 1, JSON.stringify({ usuario: "caex_user" })],
  );

  // 2. Recarga de la pantalla: respuesta real que alimenta el selector.
  const listRes = mockRes();
  await listSettingsHandler({} as AuthedRequest, listRes);
  console.log("LIST_STATUS=" + listRes.statusCode);
  console.log("LIST_BODY=" + JSON.stringify(listRes.body));
  assert.equal(listRes.statusCode, 200, "GET /api/settings debe responder 200");

  const settings = listRes.body as Array<{ courier: string; isEnabled: boolean }>;
  const enabled = settings.filter((s) => s.isEnabled);
  console.log("ENABLED_COURIERS=" + JSON.stringify(enabled.map((s) => s.courier)));
  assert.ok(enabled.length >= 1, "GET /api/settings debe devolver al menos un courier habilitado");
  assert.ok(
    enabled.some((s) => s.courier === "caex"),
    "la fila `caex` habilitada debe estar en la respuesta (es la que pinta el selector)",
  );

  // 3. El usuario elige esa opcion y confirma. El selector resuelve la fila
  //    `caex` a la clave de guia `cargo_expreso` con id 1 y la envia al POST.
  const okRes = mockRes();
  await createGuideHandler(
    {
      body: { courier: "cargo_expreso", courierId: 1, recipient, parcel },
      userId,
    } as unknown as AuthedRequest,
    okRes,
  );
  console.log("OK_STATUS=" + okRes.statusCode);
  console.log("OK_BODY=" + JSON.stringify(okRes.body));
  assert.equal(okRes.statusCode, 201, "crear la guia con la opcion elegida debe responder 201");
  assert.ok(Buffer.isBuffer(okRes.body) && okRes.body.length > 0, "debe devolver el PDF");

  // 4. Relectura: lo que hace la pantalla al recargar historial / detalle.
  const [guideRows] = (await pool.query(
    "SELECT id, courier, courier_id FROM guides WHERE userId = ? ORDER BY createdAt DESC LIMIT 1",
    [userId],
  )) as [Array<{ id: string; courier: string; courier_id: number }>, unknown];
  console.log("GUIDE_ROW=" + JSON.stringify(guideRows[0]));
  assert.ok(guideRows[0], "la guia debe quedar persistida");
  assert.equal(guideRows[0].courier, "cargo_expreso", "el courier debe persistirse normalizado");
  assert.equal(guideRows[0].courier_id, 1, "el courier_id debe persistirse tal como se envio");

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
  assert.equal(reloaded.courierId, 1, "la relectura debe devolver el courierId correcto");

  console.log("REGRESSION_OK: la fila caex alimenta el selector y la guia se crea con su courierId");
  await pool.end();
}

main().catch(async (err) => {
  console.error("REGRESSION_FAIL=" + JSON.stringify(String(err)));
  await pool.end();
  process.exit(1);
});
