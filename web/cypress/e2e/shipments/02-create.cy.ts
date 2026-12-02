// @ts-nocheck
describe('02 - Create Shipment', () => {
  beforeEach(() => {
    cy.visit('/');
    cy.contains('Envíos').click();
  });

  it('should create a new shipment successfully', () => {
    cy.get('button').contains('Nuevo Envío').click();
    cy.get('input[name="customerName"]').type('Cypress Test Customer');
    cy.get('input[name="customerAddress"]').type('Cypress Test Address');
    cy.get('button').contains('Guardar').click();
    cy.contains('Envío creado exitosamente').should('be.visible');
  });
});
