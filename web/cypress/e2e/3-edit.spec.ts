// @ts-nocheck
describe('3-Edit Shipment', () => {
  beforeEach(() => {
    cy.visit('/');
    cy.contains('Envíos').click();
  });

  it('should edit an existing shipment', () => {
    cy.get('[data-testid="edit-shipment"]').first().click();
    cy.get('input[name="customerName"]').clear().type('Updated Customer E2E');
    cy.get('button').contains('Guardar').click();
    cy.contains('Envío actualizado exitosamente').should('be.visible');
  });
});