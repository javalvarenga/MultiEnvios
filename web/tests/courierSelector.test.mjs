/**
 * Test de regresion del selector de courier de "Nuevo Envio".
 *
 * Reproduce el fallo reportado: la pantalla de Configuracion guarda CAEX en
 * `integration_settings` con la clave `caex`, pero el selector solo
 * reconocia `cargo_expreso` y el nombre para mostrar, descartaba la fila y
 * quedaba sin ninguna opcion.
 *
 * Recorre el mismo camino que el componente: la lista que devuelve
 * GET /api/settings -> opciones del Select -> courierId y courier que viajan
 * en el POST /api/guides.
 *
 * Es JavaScript puro (sin tipos de Node) porque la web no declara @types/node;
 * se ejecuta con `node --test` sobre el modulo real de la web via tsx:
 *   npx tsx --test tests/courierSelector.test.mjs
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { toCourierOptions, toGuideCourierKey, findCourierDefinition } from "../src/shared/couriers.ts";

/** Filas tal como las devuelve GET /api/settings para la Configuracion. */
const SETTINGS_FROM_API = [
  { courier: "caex", isEnabled: true, config: { usuario: "CATTLEYA" } },
  { courier: "forza", isEnabled: false, config: {} },
  { courier: "guatex", isEnabled: true, config: {} },
];

test("el selector muestra los couriers habilitados, incluido CAEX guardado como caex", () => {
  const options = toCourierOptions(SETTINGS_FROM_API);
  console.log("OPTIONS=" + JSON.stringify(options));

  assert.ok(options.length >= 1, "el selector debe mostrar al menos una opcion");
  assert.deepEqual(options, [
    { value: "1", label: "Cargo Expreso" },
    { value: "3", label: "Guatex" },
  ], "solo los habilitados, con nombre para mostrar");
});

test("acepta filas guardadas con la clave del tipo de guia o el nombre", () => {  const options = toCourierOptions([
    { courier: "cargo_expreso", isEnabled: true, config: {} },
    { courier: "Forza", isEnabled: true, config: {} },
    { courier: "desconocido", isEnabled: true, config: {} },
  ]);
  assert.deepEqual(options, [
    { value: "1", label: "Cargo Expreso" },
    { value: "2", label: "Forza" },
  ]);
});

test("sin couriers habilitados queda vacio sin lanzar errores", () => {
  assert.deepEqual(toCourierOptions([]), []);
  assert.deepEqual(toCourierOptions([{ courier: "caex", isEnabled: false, config: {} }]), []);
});

test("el valor seleccionado viaja como courierId y courier valido en el POST", () => {
  const options = toCourierOptions(SETTINGS_FROM_API);
  const selected = options[0];

  // Cuerpo que arma createGuideApi (web/src/shared/api.ts) para POST /api/guides.
  const body = {
    courier: toGuideCourierKey(selected.value),
    courierId: Number(selected.value),
  };
  console.log("POST_BODY=" + JSON.stringify(body));

  assert.equal(body.courierId, 1, "courierId debe ser el id de la opcion seleccionada");
  assert.equal(body.courier, "cargo_expreso", "debe enviarse la clave que el backend valida");
  assert.equal(toGuideCourierKey("3"), "guatex");
  assert.equal(toGuideCourierKey("2"), "forza");
  assert.equal(toGuideCourierKey("unknown"), undefined);
  assert.equal(findCourierDefinition({ courier: "caex" })?.id, "1");
});

test("documenta la causa: el mapeo anterior descartaba la fila caex y dejaba el selector vacio", () => {
  // Mapeo que tenia el componente antes del arreglo (solo la clave del tipo de
  // guia y el nombre para mostrar).
  const KEY = { "1": "cargo_expreso", "2": "forza", "3": "guatex" };
  const MAP = { "1": "Cargo Expreso", "2": "Forza", "3": "Guatex" };
  const oldOptions = SETTINGS_FROM_API.filter((s) => s.isEnabled)
    .map((s) => {
      const id = Object.keys(KEY).find((k) => KEY[k] === s.courier || MAP[k] === s.courier);
      return { value: id || "unknown", label: s.courier };
    })
    .filter((c) => c.value !== "unknown");

  // Con solo CAEX habilitado (el caso del usuario) el selector no tenia opciones.
  console.log("OLD_OPTIONS=" + JSON.stringify(oldOptions));
  assert.deepEqual(oldOptions, [{ value: "3", label: "guatex" }]);
  assert.deepEqual(
    toCourierOptions([{ courier: "caex", isEnabled: true, config: {} }]),
    [{ value: "1", label: "Cargo Expreso" }],
  );
});
