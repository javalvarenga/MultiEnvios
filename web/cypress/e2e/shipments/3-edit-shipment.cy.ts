// @ts-nocheck
describe('3-edit-shipment', () => {
  beforeEach(() => {
    cy.visit('/');
    cy.contains('Envíos').click();
  });

  it('should edit an existing shipment', () => {
    cy.get('[data-testid="edit-shipment"]').first().click();
    cy.get('input[name="customerName"]').clear().type('E2E Updated Customer');
    cy.get('button').contains('Guardar').click();
    cy.contains('Envío actualizado exitosamente').should('be.visible');
    cy.contains('E2E Updated Customer').should('be.visible');
  });
});
