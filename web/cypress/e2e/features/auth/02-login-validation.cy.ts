// @ts-nocheck
/** Escenario crítico: validación de credenciales inválidas. */
describe("Auth / validación", () => {
  it("muestra error con credenciales inválidas", () => {
    cy.visit("/");
    cy.get('input[placeholder="Correo electrónico"]').type("wrong@example.com");
    cy.get('input[type="password"]').type("wrongpass");
    cy.get("button").contains("Ingresar").click();
    cy.contains("Credenciales inválidas").should("be.visible");
  });
});
