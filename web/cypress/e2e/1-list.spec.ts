// @ts-nocheck
describe('1-List Shipments', () => {
  beforeEach(() => {
    cy.visit('/');
    cy.contains('Envíos').click();
  });

  it('should load the shipments list', () => {
    cy.get('table').should('be.visible');
    cy.contains('Nombre del Cliente').should('be.visible');
  });
});