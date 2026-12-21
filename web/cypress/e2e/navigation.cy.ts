// @ts-nocheck
describe('Access and Navigation', () => {
  beforeEach(() => {
    // Bypass login if necessary or assume simple session for these tests
    cy.visit('/');
    // Mocking login for navigation tests
    cy.get('input[placeholder="Correo electrónico"]').type('demo@multienvios.gt');
    cy.get('input[type="password"]').type('demo123');
    cy.get('button').contains('Ingresar').click();
  });

  it('should load the dashboard and show key metrics', () => {
    cy.url().should('not.include', '/login');
    cy.get('h1').contains('Dashboard').should('be.visible');
    // Validating key elements like a chart or total count
    cy.get('div').contains('Total de Envíos').should('be.visible');
  });

  it('should navigate from dashboard to shipments and back', () => {
    // Go to shipments
    cy.contains('Envíos').click();
    cy.url().should('include', '/shipments'); // Assuming the route is /shipments
    cy.get('h1').contains('Envíos').should('be.visible');

    // Go back to dashboard
    cy.contains('Dashboard').click();
    cy.url().should('not.include', '/shipments');
    cy.get('h1').contains('Dashboard').should('be.visible');
  });
});
