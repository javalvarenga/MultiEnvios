// @ts-nocheck
describe('4-delete-shipment', () => {
  beforeEach(() => {
    cy.visit('/');
    cy.contains('Envíos').click();
  });

  it('should delete a shipment', () => {
    // Capturar el nombre del envío para verificar que desaparece
    cy.get('tbody tr').first().find('td').first().invoke('text').then((text) => {
      const shipmentName = text.trim();
      cy.get('[data-testid="delete-shipment"]').first().click();
      cy.get('button').contains('Confirmar').click();
      cy.contains('Envío eliminado exitosamente').should('be.visible');
      cy.contains(shipmentName).should('not.exist');
    });
  });
});
