// @ts-nocheck
describe('Dashboard Load', () => {
  beforeEach(() => {
    cy.visit('/');
    cy.get('input[placeholder="Correo electrónico"]').type('demo@multienvios.gt');
    cy.get('input[type="password"]').type('demo123');
    cy.get('button').contains('Ingresar').click();
  });

  it('should load the dashboard and show key metrics', () => {
    cy.url().should('not.include', '/login');
    cy.get('h1').contains('Dashboard').should('be.visible');
    cy.get('div').contains('Total de Envíos').should('be.visible');
  });
});
