// @ts-nocheck
describe('03 - Edit Shipment', () => {
  beforeEach(() => {
    cy.visit('/');
    cy.contains('Envíos').click();
  });

  it('should edit an existing shipment successfully', () => {
    // Seleccionamos el primer envío disponible para editar
    cy.get('[data-testid="edit-shipment"]').first().click();
    cy.get('input[name="customerName"]').clear().type('Cypress Updated Customer');
    cy.get('button').contains('Guardar').click();
    cy.contains('Envío actualizado exitosamente').should('be.visible');
  });
});
