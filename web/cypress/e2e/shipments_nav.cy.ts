// @ts-nocheck
describe('Shipments Navigation', () => {
  beforeEach(() => {
    cy.visit('/');
    cy.get('input[placeholder="Correo electrónico"]').type('demo@multienvios.gt');
    cy.get('input[type="password"]').type('demo123');
    cy.get('button').contains('Ingresar').click();
  });

  it('should navigate from dashboard to shipments and verify content', () => {
    cy.contains('Envíos').click();
    cy.url().should('include', '/shipments');
    cy.get('h1').contains('Envíos').should('be.visible');
  });

  it('should navigate back to dashboard from shipments', () => {
    cy.contains('Envíos').click();
    cy.contains('Dashboard').click();
    cy.url().should('not.include', '/shipments');
    cy.get('h1').contains('Dashboard').should('be.visible');
  });
});
