// @ts-nocheck
describe('2-Create Shipment', () => {
  beforeEach(() => {
    cy.visit('/');
    cy.contains('Envíos').click();
  });

  it('should create a new shipment', () => {
    cy.get('button').contains('Nuevo Envío').click();
    cy.get('input[name="customerName"]').type('Test Customer E2E');
    cy.get('input[name="customerAddress"]').type('Test Address E2E');
    cy.get('button').contains('Guardar').click();
    cy.contains('Envío creado exitosamente').should('be.visible');
  });
});