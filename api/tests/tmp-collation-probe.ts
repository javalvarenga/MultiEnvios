/**
 * Sonda temporal (driver real, BD temporal): ubica en que salto exacto ocurre
 * el ER_CANT_AGGREGATE_2COLLATIONS restante tras la correccion del SP de
 * settings. Se borra cuando el test de regresion quede verde.
 */
import { pool } from "../db/client.js";

async function probe(label: string, fn: () => Promise<unknown>) {
  try {
    const out = await fn();
    console.log(label + "_OK=" + JSON.stringify(out));
  } catch (e) {
    const err = e as { code?: string; sqlMessage?: string; sql?: string };
    console.log(label + "_ERR=" + err.code + " | " + err.sqlMessage + " | " + err.sql);
  }
}

async function main() {
  await probe("SELECT_SETTINGS", async () => {
    const [r] = await pool.query("SELECT courier, isEnabled, config FROM integration_settings WHERE courier = ?", ["caex"]);
    return r;
  });
  await probe("SP_GET_SETTINGS", async () => {
    const [r] = await pool.query("CALL sp_GetIntegrationSettings(?)", ["caex"]);
    return r;
  });
  await probe("SELECT_USERS_EMAIL", async () => {
    const [r] = await pool.query("SELECT id FROM users WHERE email = ?", ["x@example.com"]);
    return r;
  });
  await probe("SP_GET_USER_BY_EMAIL", async () => {
    const [r] = await pool.query("CALL sp_GetUserByEmail(?)", ["x@example.com"]);
    return r;
  });
  await probe("SP_GET_USER_BY_ID", async () => {
    const [r] = await pool.query("CALL sp_GetUserById(?)", ["00000000-0000-0000-0000-000000000000"]);
    return r;
  });
  await probe("SP_GET_SHIPMENTS", async () => {
    const [r] = await pool.query("CALL sp_GetShipmentsByUser(?)", ["00000000-0000-0000-0000-000000000000"]);
    return r;
  });
  await probe("SP_GET_PACKAGES", async () => {
    const [r] = await pool.query("CALL sp_GetPackagesByUser(?)", ["00000000-0000-0000-0000-000000000000"]);
    return r;
  });
  await probe("SP_GET_GUIDES_BY_USER", async () => {
    const [r] = await pool.query("CALL sp_GetGuidesByUser(?)", ["00000000-0000-0000-0000-000000000000"]);
    return r;
  });
  await probe("SP_GET_GUIDE_BY_ID", async () => {
    const [r] = await pool.query("CALL sp_GetGuideById(?)", ["00000000-0000-0000-0000-000000000000"]);
    return r;
  });
  await probe("SHOW_COLLATIONS", async () => {
    const [r] = await pool.query(
      "SELECT TABLE_NAME, COLUMN_NAME, COLLATION_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND COLLATION_NAME IS NOT NULL ORDER BY TABLE_NAME, COLUMN_NAME",
    );
    return r;
  });
  await probe("SHOW_SP_COLLATIONS", async () => {
    const [r] = await pool.query(
      "SELECT ROUTINE_NAME, CHARACTER_SET_CLIENT, COLLATION_CONNECTION FROM information_schema.ROUTINES WHERE ROUTINE_SCHEMA = DATABASE() AND ROUTINE_NAME IN ('sp_GetIntegrationSettings','sp_GetUserByEmail','sp_GetShipmentsByUser')",
    );
    return r;
  });
  await pool.end();
}

main().catch(async (e) => {
  console.error("PROBE_FAIL=" + String(e));
  await pool.end();
  process.exit(1);
});
