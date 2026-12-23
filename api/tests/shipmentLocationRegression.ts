/**
 * Test de regresion con el driver REAL (BD temporal con el esquema real del
 * proyecto, sin datos). Reproduce el camino del usuario en la app movil al
 * generar un envio desde "Nuevo Envio" (ShipmentWizard -> POST /api/shipments
 * -> createShipmentHandler -> sp_CreateShipment) y la relectura que hace el
 * historial (GET /api/shipments -> listShipmentsHandler -> sp_GetShipmentsByUser).
 *
 * Cubre el fallo reportado: "faltan los campos de departamento, municipio y
 * poblado y no se envian correctamente al backend". El handler solo extraia
 * recipientName/address y el SP no tenia columnas para el destino, por lo que
 * se perdia al recargar el historial.
 *
 * 1. town (poblado) vacio -> 400 "El poblado es requerido".
 * 2. Campos completos -> 201 y GET /api/shipments devuelve department,
 *    municipality y town tal como se enviaron.
 *
 * Se ejecuta con la herramienta de BD temporal del workspace; el nombre de la
 * BD se toma de las variables de entorno (DATABASE), nunca se toca la BD real.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { Response } from "express";
import { pool } from "../db/client.js";
import { createShipmentHandler, listShipmentsHandler } from "../controllers/shipmentController.js";
import type { AuthedRequest } from "../middleware/auth.js";
import type { Shipment } from "../models/types.js";

/**
 * Aplica en la BD temporal la migracion que agrega department/municipality a
 * `shipments` y redefine sp_CreateShipment/sp_GetShipmentsByUser con ellas
 * (misma convencion que guideRecipientRegression).
 */
async function applyShipmentsLocationMigration(): Promise<void> {
  let sql = readFileSync(
    new URL("../db/migrations/20261223000002_sp_shipments_location_columns.sql", import.meta.url),
    "utf8",
  );
  // Los comentarios `--` pueden contener `;`: se quitan antes de dividir.
  sql = sql
    .split("\n")
    .filter((line) => !line.trimStart().startsWith("--"))
    .join("\n");

  const statements: string[] = [];
  const open = sql.match(/DELIMITER\s+(\S+)\s*\n/);
  const delimiter = open?.[1] ?? ";";
  const openAt = open ? sql.indexOf(open[0]) : -1;
  // Sentencias `;` anteriores al bloque DELIMITER (el ALTER TABLE de esta
  // migracion) y posteriores a `DELIMITER ;`.
  const head = openAt >= 0 ? sql.slice(0, openAt) : sql;
  const rest = openAt >= 0 ? sql.slice(openAt + open![0].length) : "";
  const closeAt = rest.indexOf("DELIMITER ;");
  const body = openAt >= 0 ? (closeAt >= 0 ? rest.slice(0, closeAt) : rest) : "";
  const tail = closeAt >= 0 ? rest.slice(closeAt + "DELIMITER ;".length) : "";

  for (const part of [head, tail]) {
    for (const statement of part.split(";")) {
      const trimmed = statement.trim();
      if (trimmed.length > 0) statements.push(trimmed);
    }
  }
  for (const statement of body.split(delimiter)) {
    const trimmed = statement.trim();
    if (trimmed.length > 0) statements.push(trimmed);
  }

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

/** Payload como lo envia ShipmentWizard (expo) al confirmar el paso 3. */
const payload = {
  recipientName: "Destinatario Movil",
  department: "Guatemala",
  municipality: "Mixco",
  town: "San José Pinula",
  address: "Calle 1 Zona 1",
  packages: [{ type: "package", content: "Ropa", weight: 1.5, quantity: 1 }],
};

async function createUser(): Promise<string> {
  const email = `shipment_location_${Date.now()}@example.com`;
  await pool.query(
    "INSERT INTO users (id, email, password, name, balance) VALUES (UUID(), ?, ?, ?, 0)",
    [email, "hash", "Regresion Envio"],
  );
  const [rows] = (await pool.query("SELECT id FROM users WHERE email = ?", [email])) as [
    Array<{ id: string }>,
    unknown,
  ];
  return rows[0].id;
}

async function main(): Promise<void> {
  await applyShipmentsLocationMigration();
  const userId = await createUser();

  // 1. Poblado vacio: el campo es obligatorio y el backend debe rechazarlo.
  const emptyTownRes = mockRes();
  await createShipmentHandler(
    { body: { ...payload, town: "" }, userId } as unknown as AuthedRequest,
    emptyTownRes,
  );
  console.log("EMPTY_TOWN_STATUS=" + emptyTownRes.statusCode);
  console.log("EMPTY_TOWN_BODY=" + JSON.stringify(emptyTownRes.body));
  assert.equal(emptyTownRes.statusCode, 400, "con town vacio debe responder 400");
  assert.equal(
    (emptyTownRes.body as { error?: string }).error,
    "El poblado es requerido",
    "el mensaje debe indicar que el poblado es requerido",
  );

  // 2. Campos completos: el envio se crea y la respuesta trae el destino.
  const okRes = mockRes();
  await createShipmentHandler({ body: payload, userId } as unknown as AuthedRequest, okRes);
  console.log("OK_STATUS=" + okRes.statusCode);
  console.log("OK_BODY=" + JSON.stringify(okRes.body));
  assert.equal(okRes.statusCode, 201, "con los campos completos debe responder 201");
  const created = okRes.body as Shipment;
  assert.equal(created.department, payload.department);
  assert.equal(created.municipality, payload.municipality);
  assert.equal(created.town, payload.town);

  // Relectura: lo que hace el historial al recargar (GET /api/shipments).
  const listRes = mockRes();
  await listShipmentsHandler({ userId } as unknown as AuthedRequest, listRes);
  console.log("RELOAD_STATUS=" + listRes.statusCode);
  console.log("RELOAD_BODY=" + JSON.stringify(listRes.body));
  assert.equal(listRes.statusCode, 200, "el listado debe responder 200");
  const listed = (listRes.body as Shipment[]).find((s) => s.id === created.id);
  assert.ok(listed, "el envio creado debe aparecer en el listado del usuario");
  assert.equal(listed.department, payload.department, "el listado debe devolver el departamento");
  assert.equal(listed.municipality, payload.municipality, "el listado debe devolver el municipio");
  assert.equal(listed.town, payload.town, "el listado debe devolver el poblado");
  assert.equal(listed.recipientName, payload.recipientName);
  assert.equal(listed.address, payload.address);
  assert.equal(listed.packages.length, 1, "el listado debe devolver los paquetes del envio");

  console.log("REGRESSION_OK: POST /api/shipments persiste department/municipality/town y GET /api/shipments los devuelve");
  await pool.end();
}

main().catch(async (err) => {
  console.error("REGRESSION_FAIL=" + JSON.stringify(String(err)));
  await pool.end();
  process.exit(1);
});
