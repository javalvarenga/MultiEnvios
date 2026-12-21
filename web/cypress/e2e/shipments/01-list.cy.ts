// @ts-nocheck
describe('01 - List Shipments', () => {
  beforeEach(() => {
    cy.visit('/');
    // Asumimos que hay un proceso de login previo o bypass en ambiente de test
    cy.contains('Envíos').click();
  });

  it('should load the shipments list and display data', () => {
    cy.get('[data-testid="shipments-table"]').should('be.visible');
    cy.get('[data-testid="shipment-row"]').should('have.length.at.least', 1);
  });
});
