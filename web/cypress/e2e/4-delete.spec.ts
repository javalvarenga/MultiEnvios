// @ts-nocheck
describe('4-Delete Shipment', () => {
  beforeEach(() => {
    cy.visit('/');
    cy.contains('Envíos').click();
  });

  it('should delete a shipment', () => {
    cy.get('[data-testid="delete-shipment"]').first().click();
    cy.get('button').contains('Confirmar').click();
    cy.contains('Envío eliminado exitosamente').should('be.visible');
  });
});