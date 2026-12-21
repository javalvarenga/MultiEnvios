// @ts-nocheck
describe('1-list-shipments', () => {
  beforeEach(() => {
    cy.visit('/');
    cy.contains('Envíos').click();
  });

  it('should list shipments on the page', () => {
    cy.get('table').should('be.visible');
    cy.get('tbody tr').should('have.length.at.least', 0);
  });
});
