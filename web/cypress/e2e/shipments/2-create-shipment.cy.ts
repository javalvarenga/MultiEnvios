// @ts-nocheck
describe('2-create-shipment', () => {
  beforeEach(() => {
    cy.visit('/');
    cy.contains('Envíos').click();
  });

  it('should create a new shipment', () => {
    cy.get('button').contains('Nuevo Envío').click();
    cy.get('input[name="customerName"]').type('E2E Test Customer');
    cy.get('input[name="customerAddress"]').type('E2E Test Address');
    cy.get('button').contains('Guardar').click();
    cy.contains('Envío creado exitosamente').should('be.visible');
    cy.contains('E2E Test Customer').should('be.visible');
  });
});
