/**
 * Test de regresion con el driver REAL (BD temporal con el esquema real del
 * proyecto, sin datos). Reproduce el camino del usuario al generar una guia
 * desde "Nuevo Envio" (POST /api/guides -> createGuideHandler -> sp_CreateGuide)
 * y la relectura que hace la pantalla al recargar (GET /api/guides/:id ->
 * getGuideHandler -> sp_GetGuideById).
 *
 * Cubre el fallo reportado: "Faltan campos y los datos no se envian correctamente
 * al backend, impidiendo la creacion del envio". El formulario web enviaba
 * `department: ""` y `municipality: ""` hardcodeados y el backend responde 400.
 *
 * 1. department/municipality vacios (payload antiguo de la pantalla)
 *                             -> 400 "El departamento es requerido".
 * 2. Solo department vacio    -> 400 "El departamento es requerido".
 * 3. Solo municipality vacio  -> 400 "El municipio es requerido".
 * 4. Campos completos         -> 201 y el registro reledo trae el recipient
 *                                completo (name, phone, department,
 *                                municipality, address, reference).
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
import type { GuideRecipient } from "../models/types.js";

/**
 * Aplica en la BD temporal la migracion que alinea los SP de guias con la
 * columna real `courier_id` (misma convencion que guideCourierRegression).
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
  };
}

/** Recipient como lo llenaria el usuario en el paso 0 de "Nuevo Envio". */
const recipient: GuideRecipient = {
  name: "Destinatario Prueba",
  phone: "55551234",
  department: "Guatemala",
  municipality: "Mixco",
  town: "San José Pinula",
  address: "Calle 1 Zona 1",
  reference: "Casa color verde · Cerca de tienda X",
};
const parcel = {
  description: "Ropa",
  quantity: 1,
  codAmount: 0,
  weight: 1.5,
  type: "Paquete",
};

async function createUser(): Promise<string> {
  const email = `guide_recipient_${Date.now()}@example.com`;
  await pool.query(
    "INSERT INTO users (id, email, password, name, balance) VALUES (UUID(), ?, ?, ?, 0)",
    [email, "hash", "Regresion Destinatario"],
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
  await applyGuidesCourierIdMigration();
  const userId = await createUser();

  // La fila es la que escribe la pantalla de Configuracion para CAEX (clave
  // `caex`; ver ConfigScreen.COURIER_METADATA y COURIER_SETTING_KEYS en el
  // backend) y la guia se envia con la clave que valida el backend
  // (`cargo_expreso`, courierId 1) tal como lo hace el selector de Nuevo Envio.
  await pool.query(
    "INSERT INTO integration_settings (courier, isEnabled, config) VALUES (?, ?, ?) " +
      "ON DUPLICATE KEY UPDATE isEnabled = VALUES(isEnabled)",
    ["caex", 1, JSON.stringify({ usuario: "caex_user" })],
  );

  const courier = { courier: "cargo_expreso", courierId: 1 };

  // 1. Payload que enviaba la pantalla antes del arreglo: campos vacios.
  const emptyBoth = await createGuide(userId, {
    ...courier,
    recipient: { ...recipient, department: "", municipality: "" },
    parcel,
  });
  console.log("EMPTY_BOTH_STATUS=" + emptyBoth.statusCode);
  console.log("EMPTY_BOTH_BODY=" + JSON.stringify(emptyBoth.body));
  assert.equal(emptyBoth.statusCode, 400, "con department/municipality vacios debe responder 400");
  assert.equal(
    (emptyBoth.body as { error?: string }).error,
    "El departamento es requerido",
    "el mensaje debe indicar que el departamento es requerido",
  );

  // 2. Solo department vacio.
  const emptyDepartment = await createGuide(userId, {
    ...courier,
    recipient: { ...recipient, department: "" },
    parcel,
  });
  console.log("EMPTY_DEPARTMENT_STATUS=" + emptyDepartment.statusCode);
  assert.equal(emptyDepartment.statusCode, 400, "con department vacio debe responder 400");
  assert.equal(
    (emptyDepartment.body as { error?: string }).error,
    "El departamento es requerido",
  );

  // 3. Solo municipality vacio.
  const emptyMunicipality = await createGuide(userId, {
    ...courier,
    recipient: { ...recipient, municipality: "" },
    parcel,
  });
  console.log("EMPTY_MUNICIPALITY_STATUS=" + emptyMunicipality.statusCode);
  console.log("EMPTY_MUNICIPALITY_BODY=" + JSON.stringify(emptyMunicipality.body));
  assert.equal(emptyMunicipality.statusCode, 400, "con municipality vacio debe responder 400");
  assert.equal(
    (emptyMunicipality.body as { error?: string }).error,
    "El municipio es requerido",
    "el mensaje debe indicar que el municipio es requerido",
  );

  // 3b. Solo town (poblado) vacio: el selector de poblado es obligatorio.
  const emptyTown = await createGuide(userId, {
    ...courier,
    recipient: { ...recipient, town: "" },
    parcel,
  });
  console.log("EMPTY_TOWN_STATUS=" + emptyTown.statusCode);
  console.log("EMPTY_TOWN_BODY=" + JSON.stringify(emptyTown.body));
  assert.equal(emptyTown.statusCode, 400, "con town vacio debe responder 400");
  assert.equal(
    (emptyTown.body as { error?: string }).error,
    "El poblado es requerido",
    "el mensaje debe indicar que el poblado es requerido",
  );

  // 4. Campos completos: la guia se crea (201 + PDF) y el recipient queda
  // persistido completo en la columna JSON `recipient`.
  const okRes = await createGuide(userId, { ...courier, recipient, parcel });
  console.log("OK_STATUS=" + okRes.statusCode);
  assert.equal(okRes.statusCode, 201, "con los campos completos debe responder 201");
  assert.ok(Buffer.isBuffer(okRes.body) && okRes.body.length > 0, "debe devolver el PDF");
  assert.ok(
    (okRes.body as Buffer).includes(Buffer.from("Poblado: " + recipient.town, "latin1")),
    "el PDF debe imprimir el poblado del destinatario",
  );

  // Relectura: lo que hace la pantalla tras crear (createGuideApi -> fetchGuide).
  const [guideRows] = (await pool.query(
    "SELECT id, recipient FROM guides WHERE userId = ? ORDER BY createdAt DESC LIMIT 1",
    [userId],
  )) as [Array<{ id: string; recipient: GuideRecipient | string }>, unknown];
  console.log("GUIDE_ROW=" + JSON.stringify(guideRows[0]));
  assert.ok(guideRows[0], "la guia debe quedar persistida");

  const reloadRes = mockRes();
  await getGuideHandler(
    { params: { id: guideRows[0].id }, userId, headers: { accept: "application/json" } } as unknown as AuthedRequest,
    reloadRes,
  );
  console.log("RELOAD_STATUS=" + reloadRes.statusCode);
  console.log("RELOAD_BODY=" + JSON.stringify(reloadRes.body));
  assert.equal(reloadRes.statusCode, 200, "la relectura de la guia debe responder 200");
  const reloaded = reloadRes.body as { recipient: GuideRecipient };
  assert.deepEqual(
    reloaded.recipient,
    recipient,
    "la relectura debe devolver el recipient completo tal como se envio",
  );

  // Descarga del PDF: lo que hace el ultimo paso del asistente al pulsar
  // "Descargar Guia PDF" (GET /api/guides/:id pidiendo application/pdf, con el
  // token). Antes se abria /api/guides/pdf/<numero>, ruta inexistente.
  const pdfRes = mockRes();
  const pdfHeaders: Record<string, string> = {};
  pdfRes.setHeader = (name: string, value: string) => {
    pdfHeaders[name.toLowerCase()] = value;
    return pdfRes;
  };
  await getGuideHandler(
    { params: { id: guideRows[0].id }, userId, headers: { accept: "application/pdf" } } as unknown as AuthedRequest,
    pdfRes,
  );
  console.log("PDF_STATUS=" + pdfRes.statusCode);
  console.log("PDF_TYPE=" + pdfHeaders["content-type"]);
  assert.equal(pdfRes.statusCode, 200, "la descarga del PDF debe responder 200");
  assert.equal(pdfHeaders["content-type"], "application/pdf");
  assert.ok(
    Buffer.isBuffer(pdfRes.body) && pdfRes.body.length > 0,
    "la descarga debe devolver el PDF de la guia",
  );
  assert.ok(
    (pdfRes.body as Buffer).includes(Buffer.from("Poblado: " + recipient.town, "latin1")),
    "el PDF descargado debe imprimir el poblado del destinatario",
  );

  console.log("REGRESSION_OK: la guia se crea con departamento, municipio y poblado y la relectura los devuelve");
  await pool.end();
}

main().catch(async (err) => {
  console.error("REGRESSION_FAIL=" + JSON.stringify(String(err)));
  await pool.end();
  process.exit(1);
});
