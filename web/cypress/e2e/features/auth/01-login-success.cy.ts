// @ts-nocheck
/**
 * Escenario crítico: login válido (un spec → un video).
 * Preferir data-testid cuando existan en la UI.
 */
describe("Auth / acceso", () => {
  it("permite login con credenciales válidas", () => {
    cy.visit("/");
    cy.get('input[placeholder="Correo electrónico"]').type(
      "demo@multienvios.gt",
    );
    cy.get('input[type="password"]').type("demo123");
    cy.get("button").contains("Ingresar").click();
    cy.url().should("not.include", "/login");
  });
});
