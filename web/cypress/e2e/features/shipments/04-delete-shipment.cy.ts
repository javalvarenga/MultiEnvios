// @ts-nocheck
describe('04 - Delete Shipment', () => {
  beforeEach(() => {
    cy.visit('/');
    cy.contains('Envíos').click();
  });

  it('should delete a shipment after confirmation', () => {
    cy.get('[data-testid="delete-shipment"]').first().click();
    
    // El flujo suele requerir una confirmación en un modal o prompt
    cy.get('button').contains('Confirmar').click();
    
    cy.contains('Envío eliminado exitosamente').should('be.visible');
  });
});
