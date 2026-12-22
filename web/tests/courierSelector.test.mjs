/**
 * Test del mapeo que alimenta el selector de couriers de Nuevo Envio.
 * Recorre el camino real de la pantalla: la respuesta de GET /api/settings
 * (con la fila `caex` como la guarda la Configuracion) entra a
 * `toCourierOptions` y debe producir al menos una opcion; al elegirla, el
 * POST a /api/guides debe recibir la clave de guia y el courierId correctos.
 *
 * Se ejecuta con `node --test` (sin dependencias nuevas).
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { toCourierOptions, toGuideCourierKey } from "../src/shared/couriers.ts";

/** Respuesta real observada de GET /api/settings con CAEX activo (driver real). */
const SETTINGS_RESPONSE = [
  { courier: "caex", isEnabled: true },
  { courier: "forza", isEnabled: false },
];

test("el selector muestra la fila caex habilitada como opcion", () => {
  const options = toCourierOptions(SETTINGS_RESPONSE);
  assert.ok(options.length >= 1, "el selector debe mostrar al menos una opcion");
  assert.deepEqual(options[0], { value: "1", label: "Cargo Expreso" });
});

test("una fila deshabilitada no aparece como opcion", () => {
  const options = toCourierOptions(SETTINGS_RESPONSE);
  assert.equal(options.find((o) => o.label === "Forza"), undefined);
});

test("al elegir la opcion el POST envia la clave de guia y el courierId", () => {
  const options = toCourierOptions(SETTINGS_RESPONSE);
  const selected = options[0];
  const body = {
    courier: toGuideCourierKey(selected.value),
    courierId: Number(selected.value),
  };
  assert.deepEqual(body, { courier: "cargo_expreso", courierId: 1 });
});
