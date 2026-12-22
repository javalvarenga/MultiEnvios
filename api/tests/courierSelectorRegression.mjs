/**
 * Reproduce el fallo reportado: "el selector de courier no muestra ninguna
 * opcion" en Nuevo Envio.
 *
 * Camino del usuario, con el driver REAL de mysql2 y la BD temporal:
 *   1. La pantalla de Configuracion guarda CAEX en `integration_settings` con la
 *      clave `caex` (PUT /api/settings/caex -> sp_UpsertIntegrationSettings).
 *   2. Nuevo Envio carga el selector desde GET /api/settings
 *      (settingsRepository.list -> sp_ListIntegrationSettings).
 *   3. El selector debe mostrar al menos una opcion.
 *
 * La unica pieza sustituida es `fetchCourierSettings`: en el navegador es una
 * llamada HTTP; aqui se le entrega la respuesta real del repositorio, tal como
 * la devuelve GET /api/settings (res.json(settings)).
 *
 * Es JavaScript puro (.mjs) porque cruza dos paquetes (api + web) y el tsconfig
 * del api tiene rootDir propio; se ejecuta con:
 *   npx tsx --test tests/courierSelector.e2e.test.mjs
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { settingsRepository } from "../repositories/SettingsRepository.js";
import { toCourierOptions } from "../../web/src/shared/couriers.ts";

test("Nuevo Envio muestra couriers cuando Configuracion guardo CAEX como caex", async () => {
  // 1. Lo que hace la pantalla de Configuracion al guardar CAEX.
  await settingsRepository.upsert({
    courier: "caex",
    isEnabled: true,
    config: { usuario: "CATTLEYA" },
  });

  // 2. Lo que devuelve GET /api/settings y consume el selector al cargar.
  const settingsFromApi = await settingsRepository.list();
  console.log("SETTINGS_FROM_API=" + JSON.stringify(settingsFromApi));

  const options = toCourierOptions(settingsFromApi);
  console.log("OPTIONS=" + JSON.stringify(options));

  // 3. Lo que ve el usuario: el Select con opciones, no vacio.
  assert.ok(Array.isArray(options), "el selector debe construir un arreglo de opciones");
  assert.ok(options.length >= 1, "el selector debe mostrar al menos una opcion");
  assert.deepEqual(options, [{ value: "1", label: "Cargo Expreso" }]);
});
